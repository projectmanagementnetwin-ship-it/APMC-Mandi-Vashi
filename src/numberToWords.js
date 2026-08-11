const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

function twoDigitsToWords(value) {
  if (value < 20) return ONES[value]
  return `${TENS[Math.floor(value / 10)]}${value % 10 ? ' ' + ONES[value % 10] : ''}`
}
function threeDigitsToWords(value) {
  const hundreds = Math.floor(value / 100)
  const rest = value % 100
  if (!hundreds) return twoDigitsToWords(rest)
  return `${ONES[hundreds]} Hundred${rest ? ' ' + twoDigitsToWords(rest) : ''}`
}

// Indian numbering (lakh/crore), matching how amounts are conventionally spelled out on Indian invoices.
export function amountInWords(value) {
  const rupees = Math.round(Math.abs(value))
  if (rupees === 0) return 'Rupees Zero Only'
  let remaining = rupees
  const crore = Math.floor(remaining / 10000000); remaining %= 10000000
  const lakh = Math.floor(remaining / 100000); remaining %= 100000
  const thousand = Math.floor(remaining / 1000); remaining %= 1000
  const hundred = remaining
  const parts = []
  if (crore) parts.push(`${threeDigitsToWords(crore)} Crore`)
  if (lakh) parts.push(`${threeDigitsToWords(lakh)} Lakh`)
  if (thousand) parts.push(`${threeDigitsToWords(thousand)} Thousand`)
  if (hundred) parts.push(threeDigitsToWords(hundred))
  return `Rupees ${parts.join(' ')} Only`
}
