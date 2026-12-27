import { type NextRequest } from "next/server"
import { z } from "zod"
import {
  buildReceiptInputFromPayment,
  handleDeskError,
  privateJson,
  requireDeskAuth,
} from "@/lib/desk/api-utils"
import {
  getPaymentById,
  getProjectWithPayments,
  updatePaymentEmailStatus,
} from "@/lib/desk/d1"
import { dispatchReceiptEmail } from "@/lib/desk/mailer"

export const runtime = "nodejs"

const sendSchema = z.object({
  testOnly: z.boolean().optional().default(false),
})

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireDeskAuth()
  if (unauth) return unauth

  try {
    const { id } = await context.params
    const body = await request.json().catch(() => ({}))
    const { testOnly } = sendSchema.parse(body)

    const payment = await getPaymentById(id)
    if (!payment) {
      return privateJson({ error: "Payment record not found" }, 404)
    }

    const project = await getProjectWithPayments(payment.projectId)
    if (!project) {
      return privateJson({ error: "Parent project not found" }, 404)
    }

    const receiptInput = buildReceiptInputFromPayment(project, payment, testOnly)

    try {
      const { messageId } = await dispatchReceiptEmail({
        receipt: receiptInput,
        sendToSelfOnly: testOnly,
      })

      if (testOnly) {
        return privateJson({ ok: true, testOnly: true, messageId })
      }

      const updatedPayment = await updatePaymentEmailStatus(payment.id, "sent", {
        messageId,
        error: null,
        sentAt: new Date().toISOString(),
      })
      const refreshedProject = await getProjectWithPayments(project.id)

      return privateJson({
        ok: true,
        testOnly: false,
        messageId,
        payment: updatedPayment ?? payment,
        project: refreshedProject ?? project,
      })
    } catch (mailError) {
      const errMsg = mailError instanceof Error ? mailError.message : "Email dispatch failed"
      if (!testOnly) {
        await updatePaymentEmailStatus(payment.id, "failed", {
          messageId: null,
          error: errMsg,
          sentAt: null,
        })
      }
      return privateJson({ error: errMsg }, 502)
    }
  } catch (error) {
    return handleDeskError(error, "Failed to send receipt")
  }
}
