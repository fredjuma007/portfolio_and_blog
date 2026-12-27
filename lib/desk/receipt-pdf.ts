import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib"
import { formatKes, formatReceiptDate } from "./receipt-template"
import type { ReceiptRenderInput } from "./types"

function toWinAnsiSafe(input: string): string {
  return input
    .replace(/\u2192/g, "->")
    .replace(/\u2713|\u2714/g, "OK")
    .replace(/\u2014/g, "-")
    .replace(/\u2013/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    // Strip characters outside Latin-1 / standard WinAnsi punctuation (e.g. emojis)
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2022]/g, "")
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safe = toWinAnsiSafe(text)
  const paragraphs = safe.split(/\r?\n/)
  const lines: string[] = []

  for (const para of paragraphs) {
    const trimmed = para.trim()
    if (!trimmed) {
      lines.push("")
      continue
    }
    const words = trimmed.split(/\s+/)
    let current = ""

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate
      } else {
        if (current) lines.push(current)
        // Break oversized single token if needed
        if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
          let chunk = ""
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
              chunk += ch
            } else {
              if (chunk) lines.push(chunk)
              chunk = ch
            }
          }
          current = chunk
        } else {
          current = word
        }
      }
    }
    if (current) lines.push(current)
  }

  return lines.length > 0 ? lines : [""]
}

export async function generateReceiptPdf(input: ReceiptRenderInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const page = doc.addPage([595.28, 841.89]) // A4
  const { width, height } = page.getSize()

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica)
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold)
  const fontMono = await doc.embedFont(StandardFonts.CourierBold)

  const blue = rgb(0.145, 0.388, 0.922) // #2563EB
  const blueDark = rgb(0.114, 0.306, 0.847) // #1D4ED8
  const amber = rgb(0.851, 0.467, 0.024) // #D97706
  const slate900 = rgb(0.059, 0.09, 0.165) // #0F172A
  const slate700 = rgb(0.2, 0.255, 0.333) // #334155
  const slate600 = rgb(0.278, 0.333, 0.412) // #475569
  const slate500 = rgb(0.392, 0.455, 0.545) // #64748B
  const borderGray = rgb(0.796, 0.835, 0.882) // #CBD5E1
  const lightBorder = rgb(0.886, 0.91, 0.941) // #E2E8F0
  const bgSlate = rgb(0.973, 0.98, 0.988) // #F8FAFC
  const bgIceBlue = rgb(0.937, 0.965, 1.0) // #EFF6FF
  const trackBlue = rgb(0.859, 0.918, 0.996) // #DBEAFE
  const bgWarm = rgb(1.0, 0.984, 0.922) // #FFFBEB
  const borderWarm = rgb(0.992, 0.902, 0.541) // #FDE68A
  const emerald = rgb(0.024, 0.373, 0.275) // #065F46
  const emeraldBright = rgb(0.063, 0.725, 0.506) // #10B981
  const white = rgb(1, 1, 1)

  const margin = 48
  const contentWidth = width - margin * 2
  const rightEdge = width - margin

  const pct = Math.min(100, Math.max(0, Math.round(input.completionPct)))
  const isPaidInFull = input.balanceAfter <= 0
  const isTest = Boolean(input.isTest)
  const dateFormatted = formatReceiptDate(input.paidAt)

  // Top Header Bar (matching Fred's quotation PDFs)
  let y = height - 44
  page.drawText("FRED JUMA", { x: margin, y, size: 10.5, font: fontBold, color: blue })
  const fredWidth = fontBold.widthOfTextAtSize("FRED JUMA", 10.5)
  page.drawText("  SOFTWARE DEVELOPER", {
    x: margin + fredWidth + 4,
    y,
    size: 9.5,
    font: fontRegular,
    color: slate600,
  })

  const siteLabel = "fredjuma-dev.vercel.app"
  const siteWidth = fontRegular.widthOfTextAtSize(siteLabel, 9)
  page.drawText(siteLabel, {
    x: rightEdge - siteWidth,
    y,
    size: 9,
    font: fontRegular,
    color: slate500,
  })

  y -= 10
  page.drawRectangle({ x: margin, y, width: contentWidth, height: 1.8, color: blue })

  // Eyebrow + Title
  y -= 28
  const eyebrow = isTest ? "OFFICIAL PAYMENT RECEIPT  •  TEST PREVIEW" : "OFFICIAL PAYMENT RECEIPT"
  page.drawText(eyebrow, { x: margin, y, size: 8.5, font: fontBold, color: amber })

  y -= 28
  page.drawText("Payment Received", { x: margin, y, size: 24, font: fontBold, color: blue })

  // Intro line(s)
  y -= 22
  const introText = `Thank you, ${input.clientName}. This receipt confirms payment of ${formatKes(input.amountPaid)} toward ${input.projectName}.`
  const introLines = wrapText(introText, fontRegular, 10.5, contentWidth)
  for (const line of introLines) {
    page.drawText(line, { x: margin, y, size: 10.5, font: fontRegular, color: slate600 })
    y -= 15
  }

  // Metadata 2x2 Grid
  y -= 10
  const colHalf = contentWidth / 2
  const row1H = 48
  const row2H = 40
  const gridHeight = row1H + row2H
  const gridBottom = y - gridHeight

  page.drawRectangle({
    x: margin,
    y: gridBottom,
    width: contentWidth,
    height: gridHeight,
    color: bgSlate,
    borderColor: borderGray,
    borderWidth: 0.8,
  })
  // Internal dividers
  page.drawLine({
    start: { x: margin + colHalf, y: gridBottom },
    end: { x: margin + colHalf, y },
    thickness: 0.8,
    color: borderGray,
  })
  page.drawLine({
    start: { x: margin, y: y - row1H },
    end: { x: rightEdge, y: y - row1H },
    thickness: 0.8,
    color: borderGray,
  })

  // Cell 1: CLIENT
  page.drawText("PREPARED FOR", { x: margin + 10, y: y - 14, size: 7.5, font: fontBold, color: slate500 })
  page.drawText(toWinAnsiSafe(input.clientName), {
    x: margin + 10,
    y: y - 27,
    size: 10,
    font: fontBold,
    color: slate900,
  })
  page.drawText(toWinAnsiSafe(input.clientEmail), {
    x: margin + 10,
    y: y - 39,
    size: 8.5,
    font: fontRegular,
    color: slate600,
  })

  // Cell 2: PROJECT
  page.drawText("PROJECT", {
    x: margin + colHalf + 10,
    y: y - 14,
    size: 7.5,
    font: fontBold,
    color: slate500,
  })
  const projShort = wrapText(input.projectName, fontBold, 10, colHalf - 20)[0]
  page.drawText(projShort, {
    x: margin + colHalf + 10,
    y: y - 27,
    size: 10,
    font: fontBold,
    color: slate900,
  })
  const refLine = input.quotationRef?.trim()
    ? `Quotation Ref: ${input.quotationRef.trim()}`
    : "Quotation Ref: -"
  page.drawText(toWinAnsiSafe(refLine), {
    x: margin + colHalf + 10,
    y: y - 39,
    size: 8.5,
    font: fontRegular,
    color: slate600,
  })

  // Cell 3: RECEIPT NO
  const row2Top = y - row1H
  page.drawText("RECEIPT NO.", { x: margin + 10, y: row2Top - 14, size: 7.5, font: fontBold, color: slate500 })
  page.drawText(toWinAnsiSafe(input.receiptNo), {
    x: margin + 10,
    y: row2Top - 28,
    size: 10,
    font: fontMono,
    color: slate900,
  })

  // Cell 4: PAYMENT DATE
  page.drawText("PAYMENT DATE", {
    x: margin + colHalf + 10,
    y: row2Top - 14,
    size: 7.5,
    font: fontBold,
    color: slate500,
  })
  page.drawText(toWinAnsiSafe(dateFormatted), {
    x: margin + colHalf + 10,
    y: row2Top - 28,
    size: 10,
    font: fontBold,
    color: slate900,
  })

  // Section 01 / Financial Summary Table
  y = gridBottom - 28
  page.drawText("01 / FINANCIAL SUMMARY", { x: margin, y, size: 8.5, font: fontBold, color: amber })
  y -= 10

  const headerH = 26
  const stdRowH = 28
  const methodRowH = 38
  const summaryH = 32

  // Table header
  page.drawRectangle({ x: margin, y: y - headerH, width: contentWidth, height: headerH, color: blue })
  page.drawText("DESCRIPTION", { x: margin + 12, y: y - 17, size: 8.5, font: fontBold, color: white })
  const amtHdr = "AMOUNT (KES)"
  page.drawText(amtHdr, {
    x: rightEdge - 12 - fontBold.widthOfTextAtSize(amtHdr, 8.5),
    y: y - 17,
    size: 8.5,
    font: fontBold,
    color: white,
  })
  y -= headerH

  const drawFeeRow = (label: string, amountText: string, shaded = false) => {
    page.drawRectangle({
      x: margin,
      y: y - stdRowH,
      width: contentWidth,
      height: stdRowH,
      color: shaded ? bgSlate : white,
      borderColor: lightBorder,
      borderWidth: 0.7,
    })
    page.drawText(toWinAnsiSafe(label), {
      x: margin + 12,
      y: y - 18,
      size: 10,
      font: fontRegular,
      color: slate700,
    })
    page.drawText(toWinAnsiSafe(amountText), {
      x: rightEdge - 12 - fontBold.widthOfTextAtSize(amountText, 10),
      y: y - 18,
      size: 10,
      font: fontBold,
      color: slate900,
    })
    y -= stdRowH
  }

  drawFeeRow("Agreed Project Total", formatKes(input.agreedTotal), false)

  if (input.previousPaid > 0) {
    drawFeeRow("Previous Payments Received", formatKes(input.previousPaid), true)
  }

  // Current payment row
  page.drawRectangle({
    x: margin,
    y: y - methodRowH,
    width: contentWidth,
    height: methodRowH,
    color: bgSlate,
    borderColor: borderGray,
    borderWidth: 0.7,
  })
  page.drawText("Payment Received Now", {
    x: margin + 12,
    y: y - 16,
    size: 10.5,
    font: fontBold,
    color: slate900,
  })
  const methodDesc = `Method: ${input.paymentMethod?.trim() || "Direct Payment"}${
    input.paymentRef?.trim() ? `  •  Ref: ${input.paymentRef.trim()}` : ""
  }`
  page.drawText(toWinAnsiSafe(methodDesc), {
    x: margin + 12,
    y: y - 29,
    size: 8.5,
    font: fontRegular,
    color: slate500,
  })
  const paidStr = formatKes(input.amountPaid)
  page.drawText(paidStr, {
    x: rightEdge - 12 - fontBold.widthOfTextAtSize(paidStr, 11.5),
    y: y - 21,
    size: 11.5,
    font: fontBold,
    color: blueDark,
  })
  y -= methodRowH

  // Remaining Balance Bar
  const balanceBg = isPaidInFull ? emerald : slate900
  const balanceLabel = isPaidInFull ? "PAID IN FULL  •  REMAINING BALANCE" : "REMAINING BALANCE"
  const balanceVal = formatKes(input.balanceAfter)
  page.drawRectangle({ x: margin, y: y - summaryH, width: contentWidth, height: summaryH, color: balanceBg })
  page.drawText(balanceLabel, { x: margin + 12, y: y - 20, size: 9.5, font: fontBold, color: white })
  page.drawText(balanceVal, {
    x: rightEdge - 12 - fontBold.widthOfTextAtSize(balanceVal, 12),
    y: y - 20,
    size: 12,
    font: fontBold,
    color: white,
  })
  y -= summaryH

  // Section 02 / Project Completion Progress Box
  y -= 28
  page.drawText("02 / PROJECT COMPLETION", { x: margin, y, size: 8.5, font: fontBold, color: amber })
  y -= 10

  const stageLines = wrapText(`Current Stage: ${input.currentStage.trim() || "In Progress"}`, fontRegular, 10, contentWidth - 36)
  const calloutH = 54 + stageLines.length * 14
  const calloutBottom = y - calloutH

  page.drawRectangle({
    x: margin,
    y: calloutBottom,
    width: contentWidth,
    height: calloutH,
    color: bgIceBlue,
  })
  page.drawRectangle({
    x: margin,
    y: calloutBottom,
    width: 3.5,
    height: calloutH,
    color: blue,
  })

  page.drawText("COMPLETION PROGRESS", {
    x: margin + 16,
    y: y - 20,
    size: 8.5,
    font: fontBold,
    color: blueDark,
  })
  const pctStr = `${pct}%`
  const progressColor = isPaidInFull && pct === 100 ? emeraldBright : blue
  page.drawText(pctStr, {
    x: rightEdge - 16 - fontBold.widthOfTextAtSize(pctStr, 13),
    y: y - 21,
    size: 13,
    font: fontBold,
    color: progressColor,
  })

  // Progress bar
  const barW = contentWidth - 32
  const barY = y - 36
  page.drawRectangle({ x: margin + 16, y: barY, width: barW, height: 8, color: trackBlue })
  if (pct > 0) {
    page.drawRectangle({ x: margin + 16, y: barY, width: (barW * pct) / 100, height: 8, color: progressColor })
  }

  let stageY = barY - 18
  for (const line of stageLines) {
    page.drawText(line, { x: margin + 16, y: stageY, size: 10, font: fontRegular, color: slate900 })
    stageY -= 14
  }

  y = calloutBottom

  // Optional Developer Note
  if (input.clientNote?.trim()) {
    y -= 18
    const noteLines = wrapText(input.clientNote.trim(), fontRegular, 9.5, contentWidth - 36)
    const noteH = 30 + noteLines.length * 14
    const noteBottom = y - noteH

    if (noteBottom > 80) {
      page.drawRectangle({
        x: margin,
        y: noteBottom,
        width: contentWidth,
        height: noteH,
        color: bgWarm,
        borderColor: borderWarm,
        borderWidth: 0.7,
      })
      page.drawRectangle({
        x: margin,
        y: noteBottom,
        width: 3.5,
        height: noteH,
        color: amber,
      })
      page.drawText("DEVELOPER NOTE", {
        x: margin + 16,
        y: y - 16,
        size: 8,
        font: fontBold,
        color: amber,
      })
      let noteY = y - 30
      for (const line of noteLines) {
        page.drawText(line, { x: margin + 16, y: noteY, size: 9.5, font: fontRegular, color: slate700 })
        noteY -= 14
      }
      y = noteBottom
    }
  }

  // Contact block above footer
  const contactY = Math.min(y - 26, 98)
  if (contactY > 68) {
    page.drawText(
      "Questions regarding this receipt or project schedule? Contact fredjuma8@gmail.com  •  WhatsApp +254 710 730 243",
      {
        x: margin,
        y: contactY,
        size: 8.5,
        font: fontRegular,
        color: slate500,
      },
    )
  }

  // Footer
  page.drawLine({
    start: { x: margin, y: 52 },
    end: { x: rightEdge, y: 52 },
    thickness: 0.6,
    color: lightBorder,
  })
  const footerText = `FRED JUMA  |  PAYMENT RECEIPT  •  fredjuma-dev.vercel.app  •  ${toWinAnsiSafe(input.receiptNo)}`
  const footerW = fontRegular.widthOfTextAtSize(footerText, 8)
  page.drawText(footerText, {
    x: (width - footerW) / 2,
    y: 36,
    size: 8,
    font: fontRegular,
    color: slate500,
  })

  return doc.save()
}
