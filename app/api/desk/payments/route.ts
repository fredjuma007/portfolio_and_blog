import { type NextRequest } from "next/server"
import { z } from "zod"
import {
  buildReceiptInputFromPayment,
  handleDeskError,
  privateJson,
  requireDeskAuth,
} from "@/lib/desk/api-utils"
import {
  createPaymentRecord,
  getProjectWithPayments,
  updatePaymentEmailStatus,
} from "@/lib/desk/d1"
import { dispatchReceiptEmail } from "@/lib/desk/mailer"

export const runtime = "nodejs"

const createPaymentSchema = z.object({
  projectId: z.string().trim().min(1, "Project is required"),
  amountPaid: z.coerce.number().int().min(1, "Payment amount must be at least KES 1"),
  completionPct: z.coerce.number().int().min(0).max(100),
  currentStage: z.string().trim().min(1, "Current stage is required").max(180),
  paymentMethod: z.string().trim().max(80).optional().default("M-Pesa"),
  paymentRef: z.string().trim().max(120).optional().default(""),
  clientNote: z.string().trim().max(1500).optional().default(""),
  paidAt: z.string().trim().optional(),
  sendEmail: z.boolean().optional().default(true),
})

export async function POST(request: NextRequest) {
  const unauth = await requireDeskAuth()
  if (unauth) return unauth

  try {
    const body = await request.json()
    const parsed = createPaymentSchema.parse(body)

    const { project, payment } = await createPaymentRecord({
      projectId: parsed.projectId,
      amountPaid: parsed.amountPaid,
      completionPct: parsed.completionPct,
      currentStage: parsed.currentStage,
      paymentMethod: parsed.paymentMethod,
      paymentRef: parsed.paymentRef,
      clientNote: parsed.clientNote,
      paidAt: parsed.paidAt,
    })

    if (!parsed.sendEmail) {
      return privateJson({ project, payment, emailSent: false }, 201)
    }

    const receiptInput = buildReceiptInputFromPayment(project, payment, false)
    try {
      const { messageId } = await dispatchReceiptEmail({
        receipt: receiptInput,
        sendToSelfOnly: false,
      })
      const updatedPayment = await updatePaymentEmailStatus(payment.id, "sent", {
        messageId,
        error: null,
        sentAt: new Date().toISOString(),
      })
      const refreshedProject = await getProjectWithPayments(project.id)
      return privateJson(
        {
          project: refreshedProject ?? project,
          payment: updatedPayment ?? payment,
          emailSent: true,
        },
        201,
      )
    } catch (mailError) {
      const errMsg = mailError instanceof Error ? mailError.message : "Email dispatch failed"
      const updatedPayment = await updatePaymentEmailStatus(payment.id, "failed", {
        messageId: null,
        error: errMsg,
        sentAt: null,
      })
      const refreshedProject = await getProjectWithPayments(project.id)
      return privateJson(
        {
          project: refreshedProject ?? project,
          payment: updatedPayment ?? payment,
          emailSent: false,
          emailError: errMsg,
        },
        201,
      )
    }
  } catch (error) {
    return handleDeskError(error, "Failed to record payment")
  }
}
