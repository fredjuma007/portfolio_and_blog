import type { ReceiptRenderInput } from "./types"

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export function formatKes(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0
  return `KES ${safe.toLocaleString("en-KE")}`
}

export function formatReceiptDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

export function buildReceiptEmail(input: ReceiptRenderInput): {
  subject: string
  html: string
  text: string
} {
  const pct = Math.min(100, Math.max(0, Math.round(input.completionPct)))
  const paidFormatted = formatKes(input.amountPaid)
  const totalFormatted = formatKes(input.agreedTotal)
  const previousFormatted = formatKes(input.previousPaid)
  const balanceFormatted = formatKes(input.balanceAfter)
  const dateFormatted = formatReceiptDate(input.paidAt)
  const isPaidInFull = input.balanceAfter <= 0
  const isTest = Boolean(input.isTest)

  const subjectPrefix = isTest ? "[TEST] " : ""
  const subject = `${subjectPrefix}Payment Receipt (${input.receiptNo}) — ${input.projectName} · ${paidFormatted}`

  const safeClientName = escapeHtml(input.clientName)
  const safeClientEmail = escapeHtml(input.clientEmail)
  const safeProjectName = escapeHtml(input.projectName)
  const safeReceiptNo = escapeHtml(input.receiptNo)
  const safeQuotationRef = escapeHtml(input.quotationRef?.trim() || "—")
  const safeStage = escapeHtml(input.currentStage.trim() || "In Progress")
  const safeMethod = escapeHtml(input.paymentMethod?.trim() || "Direct Payment")
  const safeRef = escapeHtml(input.paymentRef?.trim() || "—")
  const safeDate = escapeHtml(dateFormatted)
  const safeNote = input.clientNote?.trim()
    ? escapeHtml(input.clientNote.trim()).replace(/\r?\n/g, "<br />")
    : ""

  const progressColor = isPaidInFull && pct === 100 ? "#10b981" : "#2563eb"
  const statusBannerBg = isPaidInFull ? "#065f46" : "#0f172a"
  const statusLabel = isPaidInFull ? "PAID IN FULL · REMAINING BALANCE" : "REMAINING BALANCE"
  const badgeText = isTest ? "TEST PREVIEW RECEIPT" : "PAYMENT RECEIPT"
  const badgeBg = isTest ? "#fef3c7" : "#eff6ff"
  const badgeFg = isTest ? "#b45309" : "#1d4ed8"

  const previousRowHtml =
    input.previousPaid > 0
      ? `
              <tr>
                <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;">
                  Previous Payments Received
                </td>
                <td align="right" style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;font-weight:600;">
                  ${previousFormatted}
                </td>
              </tr>`
      : ""

  const noteBlockHtml = safeNote
    ? `
        <tr>
          <td style="padding:0 32px 20px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#fffbeb;border:1px solid #fde68a;border-left:4px solid #d97706;border-radius:6px;">
              <tr>
                <td style="padding:14px 16px;">
                  <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#b45309;margin-bottom:6px;">
                    Developer Note
                  </div>
                  <div style="font-size:13px;line-height:1.55;color:#334155;">
                    ${safeNote}
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>`
    : ""

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f1f5f9;padding:28px 14px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
          <!-- Top Brand Rule -->
          <tr>
            <td style="height:4px;background-color:#2563eb;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="padding:24px 32px 16px 32px;border-bottom:2px solid #2563eb;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td valign="middle">
                    <span style="font-size:14px;font-weight:800;letter-spacing:0.04em;color:#2563eb;">FRED JUMA</span>
                    <span style="font-size:12px;font-weight:600;letter-spacing:0.06em;color:#64748b;">&nbsp;·&nbsp;SOFTWARE DEVELOPER</span>
                    <div style="font-size:11px;color:#64748b;margin-top:3px;">fredjuma-dev.vercel.app</div>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:5px 10px;border-radius:999px;background-color:${badgeBg};color:${badgeFg};font-size:11px;font-weight:700;letter-spacing:0.06em;">
                      ${badgeText}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Intro -->
          <tr>
            <td style="padding:26px 32px 18px 32px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#d97706;margin-bottom:6px;">
                01 / PAYMENT CONFIRMATION
              </div>
              <h1 style="margin:0 0 10px 0;font-size:24px;line-height:1.25;font-weight:800;color:#1d4ed8;">
                Payment Received
              </h1>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">
                Hello <strong style="color:#0f172a;">${safeClientName}</strong>, thank you for your payment of
                <strong style="color:#0f172a;">${paidFormatted}</strong> toward
                <strong style="color:#0f172a;">${safeProjectName}</strong>. Below is your updated payment summary and current project progress.
              </p>
            </td>
          </tr>

          <!-- Metadata Grid -->
          <tr>
            <td style="padding:0 32px 22px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #cbd5e1;background-color:#f8fafc;">
                <tr>
                  <td width="50%" valign="top" style="padding:12px 14px;border-right:1px solid #cbd5e1;border-bottom:1px solid #cbd5e1;">
                    <div style="font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;margin-bottom:4px;">CLIENT</div>
                    <div style="font-size:13px;font-weight:700;color:#0f172a;">${safeClientName}</div>
                    <div style="font-size:12px;color:#475569;margin-top:2px;">${safeClientEmail}</div>
                  </td>
                  <td width="50%" valign="top" style="padding:12px 14px;border-bottom:1px solid #cbd5e1;">
                    <div style="font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;margin-bottom:4px;">PROJECT</div>
                    <div style="font-size:13px;font-weight:700;color:#0f172a;">${safeProjectName}</div>
                    <div style="font-size:12px;color:#475569;margin-top:2px;">Quotation Ref: ${safeQuotationRef}</div>
                  </td>
                </tr>
                <tr>
                  <td width="50%" valign="top" style="padding:12px 14px;border-right:1px solid #cbd5e1;">
                    <div style="font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;margin-bottom:4px;">RECEIPT NO.</div>
                    <div style="font-size:13px;font-weight:700;color:#0f172a;font-family:Consolas,Monaco,monospace;">${safeReceiptNo}</div>
                  </td>
                  <td width="50%" valign="top" style="padding:12px 14px;">
                    <div style="font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;margin-bottom:4px;">PAYMENT DATE</div>
                    <div style="font-size:13px;font-weight:700;color:#0f172a;">${safeDate}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Financial Summary Table -->
          <tr>
            <td style="padding:0 32px 22px 32px;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#d97706;margin-bottom:8px;">
                02 / FINANCIAL SUMMARY
              </div>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #cbd5e1;">
                <tr>
                  <th align="left" style="padding:10px 14px;background-color:#2563eb;color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
                    DESCRIPTION
                  </th>
                  <th align="right" style="padding:10px 14px;background-color:#2563eb;color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
                    AMOUNT (KES)
                  </th>
                </tr>
                <tr>
                  <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#475569;font-size:13px;">
                    Agreed Project Total
                  </td>
                  <td align="right" style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13px;font-weight:600;">
                    ${totalFormatted}
                  </td>
                </tr>
                ${previousRowHtml}
                <tr style="background-color:#f8fafc;">
                  <td style="padding:11px 14px;border-bottom:1px solid #cbd5e1;color:#0f172a;font-size:13px;font-weight:700;">
                    Payment Received Now
                    <div style="font-size:11px;font-weight:400;color:#64748b;margin-top:2px;">
                      Method: ${safeMethod}${safeRef !== "—" ? ` · Ref: ${safeRef}` : ""}
                    </div>
                  </td>
                  <td align="right" style="padding:11px 14px;border-bottom:1px solid #cbd5e1;color:#1d4ed8;font-size:14px;font-weight:800;">
                    ${paidFormatted}
                  </td>
                </tr>
                <tr style="background-color:${statusBannerBg};">
                  <td style="padding:12px 14px;color:#ffffff;font-size:12px;font-weight:800;letter-spacing:0.04em;">
                    ${statusLabel}
                  </td>
                  <td align="right" style="padding:12px 14px;color:#ffffff;font-size:15px;font-weight:800;">
                    ${balanceFormatted}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Project Completion Callout -->
          <tr>
            <td style="padding:0 32px 22px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eff6ff;border-left:4px solid #2563eb;border-radius:4px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#1e40af;">
                          PROJECT COMPLETION PROGRESS
                        </td>
                        <td align="right" style="font-size:16px;font-weight:800;color:${progressColor};">
                          ${pct}%
                        </td>
                      </tr>
                    </table>
                    <!-- Progress Bar -->
                    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px;margin-bottom:10px;background-color:#dbeafe;border-radius:999px;overflow:hidden;">
                      <tr>
                        <td width="${pct}%" style="height:8px;background-color:${progressColor};font-size:0;line-height:0;">&nbsp;</td>
                        <td width="${100 - pct}%" style="height:8px;font-size:0;line-height:0;">&nbsp;</td>
                      </tr>
                    </table>
                    <div style="font-size:13px;color:#1e293b;line-height:1.5;">
                      <strong>Current Stage:</strong> ${safeStage}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          ${noteBlockHtml}

          <!-- Footer -->
          <tr>
            <td style="padding:18px 32px 24px 32px;border-top:1px solid #e2e8f0;background-color:#f8fafc;">
              <div style="font-size:12px;color:#475569;line-height:1.6;">
                A matching PDF copy of this payment receipt is attached for your records.<br />
                Questions? Reply directly to this email or contact
                <a href="mailto:fredjuma8@gmail.com" style="color:#2563eb;text-decoration:none;font-weight:600;">fredjuma8@gmail.com</a>
                · WhatsApp: <strong style="color:#0f172a;">+254 710 730 243</strong>
              </div>
              <div style="margin-top:12px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
                FRED JUMA | SOFTWARE DEVELOPER · <a href="https://fredjuma-dev.vercel.app" style="color:#2563eb;text-decoration:none;">fredjuma-dev.vercel.app</a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  const textLines = [
    `FRED JUMA | SOFTWARE DEVELOPER`,
    `PAYMENT RECEIPT${isTest ? " [TEST]" : ""}: ${input.receiptNo}`,
    `==========================================`,
    `Client: ${input.clientName} (${input.clientEmail})`,
    `Project: ${input.projectName}`,
    ...(input.quotationRef?.trim() ? [`Quotation Ref: ${input.quotationRef.trim()}`] : []),
    `Payment Date: ${dateFormatted}`,
    ``,
    `FINANCIAL SUMMARY`,
    `Agreed Project Total: ${totalFormatted}`,
    ...(input.previousPaid > 0 ? [`Previous Payments: ${previousFormatted}`] : []),
    `Payment Received Now: ${paidFormatted} (${input.paymentMethod?.trim() || "Direct Payment"}${input.paymentRef?.trim() ? ` · Ref: ${input.paymentRef.trim()}` : ""})`,
    `${isPaidInFull ? "PAID IN FULL — " : ""}Balance Remaining: ${balanceFormatted}`,
    ``,
    `PROJECT COMPLETION`,
    `Progress: ${pct}%`,
    `Current Stage: ${input.currentStage.trim() || "In Progress"}`,
    ...(input.clientNote?.trim() ? [``, `Note: ${input.clientNote.trim()}`] : []),
    ``,
    `A PDF copy of this receipt is attached for your records.`,
    `Fred Juma · fredjuma8@gmail.com · +254 710 730 243 · https://fredjuma-dev.vercel.app`,
  ]

  return {
    subject,
    html,
    text: textLines.join("\n"),
  }
}
