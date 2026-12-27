import nodemailer from "nodemailer"
import { generateReceiptPdf } from "./receipt-pdf"
import { buildReceiptEmail } from "./receipt-template"
import type { ReceiptRenderInput } from "./types"

export function getMailEnvStatus(): { configured: boolean; missing: string[]; user: string | null } {
  const user = process.env.GMAIL_USER?.trim() || null
  const pass = process.env.GMAIL_APP_PASSWORD?.trim() || null
  const missing: string[] = []
  if (!user) missing.push("GMAIL_USER")
  if (!pass) missing.push("GMAIL_APP_PASSWORD")
  return { configured: missing.length === 0, missing, user }
}

export async function dispatchReceiptEmail(options: {
  receipt: ReceiptRenderInput
  sendToSelfOnly?: boolean
}): Promise<{ messageId: string }> {
  const { configured, missing, user } = getMailEnvStatus()
  const pass = process.env.GMAIL_APP_PASSWORD?.trim()

  if (!configured || !user || !pass) {
    throw new Error(`Gmail SMTP is not configured (${missing.join(", ")}).`)
  }

  const isTest = Boolean(options.sendToSelfOnly)
  const renderInput: ReceiptRenderInput = {
    ...options.receipt,
    isTest,
  }

  const [{ subject, html, text }, pdfBytes] = await Promise.all([
    Promise.resolve(buildReceiptEmail(renderInput)),
    generateReceiptPdf(renderInput),
  ])

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass,
    },
  })

  const bccAddress = isTest ? undefined : process.env.DESK_BCC_EMAIL?.trim() || user
  const recipient = isTest ? user : options.receipt.clientEmail

  const info = await transporter.sendMail({
    from: `"Fred Juma | Software Developer" <${user}>`,
    to: recipient,
    bcc: bccAddress && bccAddress !== recipient ? bccAddress : undefined,
    replyTo: user,
    subject,
    text,
    html,
    attachments: [
      {
        filename: `${options.receipt.receiptNo.replace(/[^A-Za-z0-9_-]/g, "_")}.pdf`,
        content: Buffer.from(pdfBytes),
        contentType: "application/pdf",
      },
    ],
  })

  return { messageId: info.messageId || "sent" }
}
