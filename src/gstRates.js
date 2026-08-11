// Illustrative Indian GST classification (HSN + rate) for the dry-fruit & spice commodities
// traded through APMC Vashi. Rates follow the commonly published GST Council slabs for these
// goods (HSN Chapter 8 — edible fruit & nuts, Chapter 9 — spices). Shown for demonstration
// purposes on the prototype's Tax Invoice — not a substitute for an authoritative GST lookup.
const gstTable = [
  { match: 'cashew', hsn: '0801', rate: 5 },
  { match: 'almond', hsn: '0802', rate: 12 },
  { match: 'pistachio', hsn: '0802', rate: 12 },
  { match: 'raisin', hsn: '0806', rate: 12 },
  { match: 'pepper', hsn: '0904', rate: 5 },
  { match: 'cardamom', hsn: '0908', rate: 5 },
  { match: 'turmeric', hsn: '0910', rate: 5 },
  { match: 'ginger', hsn: '0910', rate: 5 },
]
const DEFAULT_GST = { hsn: '—', rate: 5 }

export function gstForCommodity(commodityName = '') {
  const name = commodityName.toLowerCase()
  const match = gstTable.find((row) => name.includes(row.match))
  return match ? { hsn: match.hsn, rate: match.rate } : DEFAULT_GST
}
