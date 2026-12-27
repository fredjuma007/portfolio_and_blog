import { NextResponse, type NextRequest } from "next/server"
import {
  DESK_PRIVATE_HEADERS,
  buildReceiptInputFromPayment,
  handleDeskError,
  privateJson,
  requireDeskAuth,
} from "@/lib/desk/api-utils"
import { getPaymentById, getProjectWithPayments } from "@/lib/desk/d1"
import { generateReceiptPdf } from "@/lib/desk/receipt-pdf"

export const runtime = "nodejs"

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireDeskAuth()
  if (unauth) return unauth

  try {
    const { id } = await context.params
    const payment = await getPaymentById(id)
    if (!payment) {
      return privateJson({ error: "Payment record not found" }, 404)
    }

    const project = await getProjectWithPayments(payment.projectId)
    if (!project) {
      return privateJson({ error: "Parent project not found" }, 404)
    }

    const receiptInput = buildReceiptInputFromPayment(project, payment, false)
    const pdfBytes = await generateReceiptPdf(receiptInput)
    const filename = `${payment.receiptNo.replace(/[^A-Za-z0-9_-]/g, "_")}.pdf`

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        ...DESK_PRIVATE_HEADERS,
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
      },
    })
  } catch (error) {
    return handleDeskError(error, "Failed to generate receipt PDF")
  }
}
