import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import {
  DESK_PRIVATE_HEADERS,
  handleDeskError,
  requireDeskAuth,
} from "@/lib/desk/api-utils"
import { dispatchReceiptEmail } from "@/lib/desk/mailer"
import { generateReceiptPdf } from "@/lib/desk/receipt-pdf"
import { privateJson } from "@/lib/desk/api-utils"

export const runtime = "nodejs"

const draftReceiptSchema = z.object({
  mode: z.enum(["pdf", "test-email"]).optional().default("pdf"),
  receiptNo: z.string().trim().min(1).max(60).optional().default("DRAFT-PREVIEW"),
  clientName: z.string().trim().min(1),
  clientEmail: z.string().trim().email(),
  projectName: z.string().trim().min(1),
  quotationRef: z.string().trim().optional().default(""),
  agreedTotal: z.coerce.number().int().min(0),
  previousPaid: z.coerce.number().int().min(0).optional().default(0),
  amountPaid: z.coerce.number().int().min(1),
  balanceAfter: z.coerce.number().int().min(0),
  completionPct: z.coerce.number().int().min(0).max(100),
  currentStage: z.string().trim().min(1),
  paymentMethod: z.string().trim().optional().default("M-Pesa"),
  paymentRef: z.string().trim().optional().default(""),
  clientNote: z.string().trim().optional().default(""),
  paidAt: z.string().trim().optional(),
})

export async function POST(request: NextRequest) {
  const unauth = await requireDeskAuth()
  if (unauth) return unauth

  try {
    const body = await request.json()
    const parsed = draftReceiptSchema.parse(body)
    const receiptInput = {
      receiptNo: parsed.receiptNo,
      clientName: parsed.clientName,
      clientEmail: parsed.clientEmail,
      projectName: parsed.projectName,
      quotationRef: parsed.quotationRef,
      agreedTotal: parsed.agreedTotal,
      previousPaid: parsed.previousPaid,
      amountPaid: parsed.amountPaid,
      balanceAfter: parsed.balanceAfter,
      completionPct: parsed.completionPct,
      currentStage: parsed.currentStage,
      paymentMethod: parsed.paymentMethod,
      paymentRef: parsed.paymentRef,
      clientNote: parsed.clientNote,
      paidAt: parsed.paidAt || new Date().toISOString(),
      isTest: parsed.mode === "test-email",
    }

    if (parsed.mode === "test-email") {
      const { messageId } = await dispatchReceiptEmail({
        receipt: receiptInput,
        sendToSelfOnly: true,
      })
      return privateJson({ ok: true, messageId })
    }

    const pdfBytes = await generateReceiptPdf({ ...receiptInput, isTest: true })
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        ...DESK_PRIVATE_HEADERS,
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="receipt-preview.pdf"',
      },
    })
  } catch (error) {
    return handleDeskError(error, "Failed to generate preview")
  }
}
