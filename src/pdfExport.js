import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { montserratBoldBase64, montserratRegularBase64 } from './montserratFontData'
import { gstForCommodity } from './gstRates'
import { amountInWords } from './numberToWords'

const MARGIN_X = 48
const PAGE_WIDTH = 595.28 // A4 pt

function createDoc() {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  doc.addFileToVFS('Montserrat-Regular.ttf', montserratRegularBase64)
  doc.addFont('Montserrat-Regular.ttf', 'Montserrat', 'normal')
  doc.addFileToVFS('Montserrat-Bold.ttf', montserratBoldBase64)
  doc.addFont('Montserrat-Bold.ttf', 'Montserrat', 'bold')
  doc.setFont('Montserrat', 'normal')
  return doc
}

function drawEmblem(doc, x, y, radius = 13) {
  doc.setFillColor(20, 58, 62)
  doc.circle(x, y, radius, 'F')
  doc.setFont('Montserrat', 'bold')
  doc.setFontSize(radius * 1.1)
  doc.setTextColor(255, 255, 255)
  doc.text('A', x, y + radius * 0.35, { align: 'center' })
}

export function downloadDocumentPdf({ filename, eyebrow, title, reference, rows = [], notes = [] }) {
  const doc = createDoc()
  let y = 58

  drawEmblem(doc, MARGIN_X + 12, y - 8)
  doc.setFont('Montserrat', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(140)
  doc.text((eyebrow || 'APMC DIGITAL MANDI').toUpperCase(), MARGIN_X + 34, y - 12)
  y += 20

  doc.setFont('Montserrat', 'bold')
  doc.setFontSize(17)
  doc.setTextColor(25, 45, 48)
  doc.text(title, MARGIN_X, y)
  y += 16

  if (reference) {
    doc.setFont('Montserrat', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(100)
    doc.text(reference, MARGIN_X, y)
    y += 18
  } else {
    y += 6
  }

  doc.setDrawColor(212, 178, 84)
  doc.setLineWidth(1.4)
  doc.line(MARGIN_X, y, PAGE_WIDTH - MARGIN_X, y)
  y += 22

  doc.setFontSize(10.5)
  rows.forEach(([label, value]) => {
    doc.setFont('Montserrat', 'normal')
    doc.setTextColor(115, 130, 132)
    doc.text(String(label), MARGIN_X, y)
    doc.setFont('Montserrat', 'bold')
    doc.setTextColor(25, 45, 48)
    const text = doc.splitTextToSize(String(value ?? '—'), PAGE_WIDTH - MARGIN_X - 210)
    doc.text(text, MARGIN_X + 200, y)
    y += 20 * text.length
  })

  if (notes.length) {
    y += 8
    doc.setDrawColor(230)
    doc.line(MARGIN_X, y, PAGE_WIDTH - MARGIN_X, y)
    y += 20
    doc.setFont('Montserrat', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(130)
    notes.forEach((note) => {
      const text = doc.splitTextToSize(String(note), PAGE_WIDTH - MARGIN_X * 2)
      doc.text(text, MARGIN_X, y)
      y += 14 * text.length + 4
    })
  }

  doc.setFont('Montserrat', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(175)
  doc.text('Generated through APMC Digital Mandi — a digital market operations prototype.', MARGIN_X, 800)

  doc.save(filename)
}

// Real wholesale-trader tax-invoice layout: letterhead, seller/buyer boxes, HSN-coded item table
// with CGST + SGST breakdown, amount in words, and a signature block.
export function downloadInvoicePdf({ filename, invoiceNo, date, time, copyLabel, seller, buyer, items, status }) {
  const doc = createDoc()
  const right = PAGE_WIDTH - MARGIN_X
  let y = 54

  drawEmblem(doc, MARGIN_X + 12, y - 10, 14)
  doc.setFont('Montserrat', 'bold')
  doc.setFontSize(12.5)
  doc.setTextColor(20, 58, 62)
  doc.text('AGRICULTURAL PRODUCE MARKET COMMITTEE, VASHI', MARGIN_X + 36, y - 14)
  doc.setFont('Montserrat', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(125)
  doc.text('Sector 19, APMC Market Yard, Vashi, Navi Mumbai - 400705 · GSTIN: 27AAAAA0000A1Z5', MARGIN_X + 36, y)
  if (copyLabel) { doc.setFont('Montserrat', 'bold'); doc.setFontSize(9); doc.setTextColor(29, 75, 84); doc.text(copyLabel.toUpperCase(), right, y - 14, { align: 'right' }) }
  y += 12
  doc.setDrawColor(212, 178, 84)
  doc.setLineWidth(1.6)
  doc.line(MARGIN_X, y, right, y)
  y += 26

  doc.setFont('Montserrat', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(25, 45, 48)
  doc.text('TAX INVOICE', MARGIN_X, y)
  doc.setFont('Montserrat', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(105)
  doc.text(`Invoice No: ${invoiceNo}`, right, y - 13, { align: 'right' })
  doc.text(`Date: ${date}, ${time}`, right, y, { align: 'right' })
  y += 22

  const boxTop = y
  const boxHeight = 66
  const colGap = 16
  const colWidth = (right - MARGIN_X - colGap) / 2
  doc.setDrawColor(222)
  doc.setLineWidth(0.75)
  doc.rect(MARGIN_X, boxTop, colWidth, boxHeight)
  doc.rect(MARGIN_X + colWidth + colGap, boxTop, colWidth, boxHeight)
  const writeParty = (label, name, lines, x) => {
    doc.setFont('Montserrat', 'bold'); doc.setFontSize(8); doc.setTextColor(150)
    doc.text(label, x + 10, boxTop + 16)
    doc.setFont('Montserrat', 'bold'); doc.setFontSize(10.5); doc.setTextColor(25, 45, 48)
    doc.text(name, x + 10, boxTop + 32)
    doc.setFont('Montserrat', 'normal'); doc.setFontSize(8.5); doc.setTextColor(115)
    lines.forEach((line, i) => doc.text(line, x + 10, boxTop + 46 + i * 11))
  }
  writeParty('SOLD BY', seller.name, seller.lines, MARGIN_X)
  writeParty('BILLED TO', buyer.name || 'Cash Buyer', buyer.lines, MARGIN_X + colWidth + colGap)
  y = boxTop + boxHeight + 22

  const gstItems = items.map((item) => { const gst = gstForCommodity(item.commodity); return { ...item, hsn: gst.hsn, gstRate: gst.rate } })
  const taxableTotal = gstItems.reduce((sum, item) => sum + item.amount, 0)
  const cgstTotal = gstItems.reduce((sum, item) => sum + (item.amount * item.gstRate) / 200, 0)
  const sgstTotal = cgstTotal
  const grandTotal = taxableTotal + cgstTotal + sgstTotal
  const primaryGstRate = gstItems[0]?.gstRate ?? 5

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['Sr', 'HSN', 'Description of Goods', 'Qty', 'Unit', 'Rate (Rs)', 'Taxable Value (Rs)']],
    body: gstItems.map((item, index) => [index + 1, item.hsn, item.commodity, item.quantity, item.unit, item.rate.toLocaleString('en-IN'), item.amount.toLocaleString('en-IN')]),
    theme: 'grid',
    styles: { font: 'Montserrat', lineColor: [222, 222, 222], lineWidth: 0.75 },
    headStyles: { fillColor: [232, 242, 239], textColor: [25, 45, 48], fontStyle: 'bold', fontSize: 8.5 },
    bodyStyles: { fontSize: 9, textColor: [55, 70, 72] },
    columnStyles: { 0: { cellWidth: 24, halign: 'center' }, 1: { cellWidth: 42, halign: 'center' }, 3: { cellWidth: 42, halign: 'right' }, 4: { cellWidth: 38 }, 5: { cellWidth: 66, halign: 'right' }, 6: { cellWidth: 90, halign: 'right' } },
  })

  const tableEndY = doc.lastAutoTable.finalY
  const summaryWidth = 230
  const summaryX = right - summaryWidth
  const summaryRows = [
    ['Taxable Value', `Rs ${taxableTotal.toLocaleString('en-IN')}`],
    [`CGST @ ${(primaryGstRate / 2).toFixed(1)}%`, `Rs ${cgstTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`],
    [`SGST @ ${(primaryGstRate / 2).toFixed(1)}%`, `Rs ${sgstTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`],
  ]
  let sy = tableEndY + 16
  doc.setFontSize(9)
  summaryRows.forEach(([label, value]) => {
    doc.setFont('Montserrat', 'normal'); doc.setTextColor(110)
    doc.text(label, summaryX, sy)
    doc.setFont('Montserrat', 'bold'); doc.setTextColor(55, 70, 72)
    doc.text(value, right, sy, { align: 'right' })
    sy += 15
  })
  doc.setDrawColor(200)
  doc.line(summaryX, sy - 2, right, sy - 2)
  sy += 14
  doc.setFont('Montserrat', 'bold'); doc.setFontSize(11); doc.setTextColor(25, 45, 48)
  doc.text('Grand Total', summaryX, sy)
  doc.text(`Rs ${grandTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, right, sy, { align: 'right' })

  const wordsY = sy + 24
  doc.setFont('Montserrat', 'normal'); doc.setFontSize(8.5); doc.setTextColor(120)
  doc.text('Amount in Words:', MARGIN_X, wordsY)
  doc.setFont('Montserrat', 'bold'); doc.setTextColor(55, 70, 72)
  const wordsText = doc.splitTextToSize(amountInWords(grandTotal), 300)
  doc.text(wordsText, MARGIN_X, wordsY + 12)

  const finalY = wordsY + 12 + wordsText.length * 11 + 26
  doc.setFont('Montserrat', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(140)
  doc.text('Declaration: Goods once sold will not be taken back. Subject to Vashi jurisdiction only.', MARGIN_X, finalY)
  doc.text('GST rates shown are illustrative, per common HSN classification, for demonstration only.', MARGIN_X, finalY + 12)
  doc.text('This is a system-generated invoice through APMC Digital Mandi.', MARGIN_X, finalY + 24)

  const statusColor = status === 'Cancelled' ? [164, 64, 44] : status === 'Draft' ? [180, 83, 9] : [31, 122, 82]
  doc.setFont('Montserrat', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(...statusColor)
  doc.text(`Status: ${status}`, MARGIN_X, finalY + 44)

  doc.setFont('Montserrat', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(25, 45, 48)
  doc.text(`For ${seller.name}`, right, finalY, { align: 'right' })
  doc.setDrawColor(190)
  doc.line(right - 140, finalY + 34, right, finalY + 34)
  doc.setFont('Montserrat', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(120)
  doc.text('Authorised Signatory', right, finalY + 46, { align: 'right' })

  doc.save(filename)
}

// APMC Market Fee Receipt — modelled on the market committee's real paper "M Fee / S Fee"
// gala receipt/challan. Shared by Accounts Officer (Fee Ledger, Receipt Management) and
// Trader (Payments, Receipts) so the printed document looks identical from either login.
export function downloadFeeReceiptPdf({ filename, number, date, trader, statementNumber, method, bankName, reference, referenceLabel, marketFee, governmentFee, totalAmount, status }) {
  const doc = createDoc()
  const right = PAGE_WIDTH - MARGIN_X
  const total = totalAmount ?? (marketFee + governmentFee)
  let y = 54

  drawEmblem(doc, MARGIN_X + 12, y - 10, 14)
  doc.setFont('Montserrat', 'bold')
  doc.setFontSize(12.5)
  doc.setTextColor(20, 58, 62)
  doc.text('AGRICULTURAL PRODUCE MARKET COMMITTEE, VASHI', MARGIN_X + 36, y - 14)
  doc.setFont('Montserrat', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(125)
  doc.text('Sector 19, APMC Market Yard, Vashi, Navi Mumbai - 400705', MARGIN_X + 36, y)
  y += 12
  doc.setDrawColor(212, 178, 84)
  doc.setLineWidth(1.6)
  doc.line(MARGIN_X, y, right, y)
  y += 26

  doc.setFont('Montserrat', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(25, 45, 48)
  doc.text('MARKET FEE RECEIPT', MARGIN_X, y)
  doc.setFont('Montserrat', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(105)
  doc.text(`Receipt No: ${number}`, right, y - 13, { align: 'right' })
  doc.text(`Date: ${date}`, right, y, { align: 'right' })
  y += 22

  const boxTop = y
  const boxHeight = 66
  const colGap = 16
  const colWidth = (right - MARGIN_X - colGap) / 2
  doc.setDrawColor(222)
  doc.setLineWidth(0.75)
  doc.rect(MARGIN_X, boxTop, colWidth, boxHeight)
  doc.rect(MARGIN_X + colWidth + colGap, boxTop, colWidth, boxHeight)
  doc.setFont('Montserrat', 'bold'); doc.setFontSize(8); doc.setTextColor(150)
  doc.text('RECEIVED FROM', MARGIN_X + 10, boxTop + 16)
  doc.text('PAYMENT DETAILS', MARGIN_X + colWidth + colGap + 10, boxTop + 16)
  doc.setFont('Montserrat', 'bold'); doc.setFontSize(10.5); doc.setTextColor(25, 45, 48)
  doc.text(trader?.name || '—', MARGIN_X + 10, boxTop + 32)
  doc.text(method || '—', MARGIN_X + colWidth + colGap + 10, boxTop + 32)
  doc.setFont('Montserrat', 'normal'); doc.setFontSize(8.5); doc.setTextColor(115)
  const leftLines = [trader?.license ? `License: ${trader.license}` : null, `Statement: ${statementNumber}`].filter(Boolean)
  leftLines.forEach((line, i) => doc.text(line, MARGIN_X + 10, boxTop + 46 + i * 11))
  const rightLines = [bankName ? `Bank: ${bankName}` : null, reference ? `${referenceLabel || 'Reference'}: ${reference}` : null].filter(Boolean)
  rightLines.forEach((line, i) => doc.text(line, MARGIN_X + colWidth + colGap + 10, boxTop + 46 + i * 11))
  y = boxTop + boxHeight + 26

  const summaryWidth = 230
  const summaryX = right - summaryWidth
  const summaryRows = [
    ['Market Fee (M Fee)', `Rs ${marketFee.toLocaleString('en-IN')}`],
    ['Government Fee (S Fee)', `Rs ${governmentFee.toLocaleString('en-IN')}`],
  ]
  let sy = y
  doc.setFontSize(9.5)
  summaryRows.forEach(([label, value]) => {
    doc.setFont('Montserrat', 'normal'); doc.setTextColor(110)
    doc.text(label, summaryX, sy)
    doc.setFont('Montserrat', 'bold'); doc.setTextColor(55, 70, 72)
    doc.text(value, right, sy, { align: 'right' })
    sy += 16
  })
  doc.setDrawColor(200)
  doc.line(summaryX, sy - 2, right, sy - 2)
  sy += 15
  doc.setFont('Montserrat', 'bold'); doc.setFontSize(11.5); doc.setTextColor(25, 45, 48)
  doc.text('Total Amount', summaryX, sy)
  doc.text(`Rs ${total.toLocaleString('en-IN')}`, right, sy, { align: 'right' })

  const wordsY = y
  doc.setFont('Montserrat', 'normal'); doc.setFontSize(8.5); doc.setTextColor(120)
  doc.text('Amount in Words:', MARGIN_X, wordsY)
  doc.setFont('Montserrat', 'bold'); doc.setTextColor(55, 70, 72)
  const wordsText = doc.splitTextToSize(amountInWords(total), summaryX - MARGIN_X - 20)
  doc.text(wordsText, MARGIN_X, wordsY + 12)

  const finalY = Math.max(sy, wordsY + 12 + wordsText.length * 11) + 30
  doc.setFont('Montserrat', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(140)
  doc.text('Received towards Market Fee and Government Fee, as applicable under APMC regulations.', MARGIN_X, finalY)
  doc.text('This is a system-generated receipt through APMC Digital Mandi.', MARGIN_X, finalY + 12)

  const statusColor = status === 'Cancelled' || status === 'Failed' ? [164, 64, 44] : [31, 122, 82]
  doc.setFont('Montserrat', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(...statusColor)
  doc.text(`Status: ${status}`, MARGIN_X, finalY + 30)

  doc.setFont('Montserrat', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(25, 45, 48)
  doc.text('For APMC Vashi', right, finalY, { align: 'right' })
  doc.setDrawColor(190)
  doc.line(right - 140, finalY + 34, right, finalY + 34)
  doc.setFont('Montserrat', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(120)
  doc.text('Authorised Signatory', right, finalY + 46, { align: 'right' })

  doc.save(filename)
}
