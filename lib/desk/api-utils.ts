import { NextResponse, type NextRequest } from "next/server"
import { ZodError } from "zod"
import { isDeskAuthenticated } from "./auth"
import { DeskConfigError } from "./d1"
import type { DeskPayment, DeskProject, ReceiptRenderInput } from "./types"

export const DESK_PRIVATE_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
  "Cache-Control": "private, no-store, max-age=0",
}

export function privateJson(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: DESK_PRIVATE_HEADERS,
  })
}

export async function requireDeskAuth(): Promise<NextResponse | null> {
  const authed = await isDeskAuthenticated()
  if (!authed) {
    return privateJson({ error: "Unauthorized" }, 401)
  }
  return null
}

export function handleDeskError(error: unknown, fallback = "Operation failed"): NextResponse {
  if (error instanceof DeskConfigError) {
    return privateJson(
      { error: error.message, missing: error.missing, code: "NOT_CONFIGURED" },
      503,
    )
  }
  if (error instanceof ZodError) {
    return privateJson(
      { error: error.issues[0]?.message || "Invalid input", issues: error.issues },
      400,
    )
  }
  if (error instanceof Error) {
    return privateJson({ error: error.message || fallback }, 500)
  }
  return privateJson({ error: fallback }, 500)
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown"
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown"
}

export function buildReceiptInputFromPayment(
  project: DeskProject,
  payment: DeskPayment,
  isTest = false,
): ReceiptRenderInput {
  // Compute sum of payments recorded chronologically prior to this payment
  const ordered = [...project.payments].sort((a, b) => {
    const tDiff = Date.parse(a.paidAt) - Date.parse(b.paidAt)
    if (tDiff !== 0) return tDiff
    return Date.parse(a.createdAt) - Date.parse(b.createdAt)
  })

  let previousPaid = 0
  for (const item of ordered) {
    if (item.id === payment.id) break
    previousPaid += item.amountPaid
  }

  return {
    receiptNo: payment.receiptNo,
    clientName: project.clientName,
    clientEmail: project.clientEmail,
    projectName: project.projectName,
    quotationRef: project.quotationRef,
    agreedTotal: project.agreedTotal,
    previousPaid,
    amountPaid: payment.amountPaid,
    balanceAfter: payment.balanceAfter,
    completionPct: payment.completionPctSnapshot,
    currentStage: payment.stageSnapshot,
    paymentMethod: payment.paymentMethod,
    paymentRef: payment.paymentRef,
    clientNote: payment.clientNote,
    paidAt: payment.paidAt,
    isTest,
  }
}
