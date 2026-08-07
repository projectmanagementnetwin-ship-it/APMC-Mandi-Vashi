import { useSyncExternalStore } from 'react'

let invoiceSeq = 4102
let invoiceRows = [
  { id: 'INV-2026-4101', date: '05 Aug 2026', time: '10:12 AM', monthKey: 'August 2026', commodity: 'Cashew W320', quantity: 620, unit: 'Kg', rate: 820, totalAmount: 508400, buyerName: 'Anand Wholesale Traders', buyerMobile: '98765 22110', remarks: '', status: 'Generated', exitStatus: 'Pending Exit' },
  { id: 'INV-2026-4100', date: '05 Aug 2026', time: '09:40 AM', monthKey: 'August 2026', commodity: 'Black Pepper', quantity: 340, unit: 'Kg', rate: 610, totalAmount: 207400, buyerName: 'Konkan Traders Pune', buyerMobile: '98221 44567', remarks: '', status: 'Generated', exitStatus: 'Pending Exit' },
  { id: 'INV-2026-4099', date: '04 Aug 2026', time: '04:55 PM', monthKey: 'August 2026', commodity: 'Almonds Mamra', quantity: 210, unit: 'Bags', rate: 4100, totalAmount: 861000, buyerName: 'Rajesh Dry Fruit Traders', buyerMobile: '', remarks: 'Bulk order for festival season.', status: 'Generated', exitStatus: 'Exited' },
  { id: 'INV-2026-4098', date: '20 Jul 2026', time: '11:20 AM', monthKey: 'July 2026', commodity: 'Turmeric Fingers', quantity: 480, unit: 'Kg', rate: 610, totalAmount: 292800, buyerName: 'Global Spice Traders', buyerMobile: '90210 33218', remarks: '', status: 'Generated', exitStatus: 'Exited' },
  { id: 'INV-2026-4097', date: '18 Jul 2026', time: '03:10 PM', monthKey: 'July 2026', commodity: 'Raisins Green', quantity: 600, unit: 'Kg', rate: 260, totalAmount: 156000, buyerName: 'Konkan Traders Pune', buyerMobile: '', remarks: '', status: 'Generated', exitStatus: 'Exited' },
  { id: 'INV-2026-4096', date: '15 Jul 2026', time: '01:05 PM', monthKey: 'July 2026', commodity: 'Dry Ginger', quantity: 90, unit: 'Kg', rate: 210, totalAmount: 18900, buyerName: 'Pune Spice House', buyerMobile: '', remarks: 'Buyer cancelled the order.', status: 'Cancelled', exitStatus: 'Pending Exit' },
  { id: 'INV-2026-4095', date: '14 Jul 2026', time: '09:15 AM', monthKey: 'July 2026', commodity: 'Cardamom', quantity: 40, unit: 'Kg', rate: 1800, totalAmount: 72000, buyerName: '', buyerMobile: '', remarks: 'Awaiting buyer confirmation.', status: 'Draft', exitStatus: 'Pending Exit' },
]

const listeners = new Set()
function notify() { listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getInvoices() { return invoiceRows }

export function useInvoices() { return useSyncExternalStore(subscribe, getInvoices) }
export { getInvoices }
export function addInvoice(row) { invoiceRows = [row, ...invoiceRows]; notify() }
export function nextInvoiceNo() { return `INV-2026-${invoiceSeq++}` }

export function findInvoiceByNumber(number) {
  const clean = number.trim().toUpperCase()
  return invoiceRows.find((row) => row.id.toUpperCase() === clean)
}

export function markInvoiceExited(id, exitDetails) {
  let updated = null
  invoiceRows = invoiceRows.map((row) => { if (row.id !== id) return row; updated = { ...row, exitStatus: 'Exited', exitGate: exitDetails.exitGate, exitDate: exitDetails.date, exitTime: exitDetails.time }; return updated })
  notify()
  return updated
}

export function updateInvoice(id, patch) {
  let updated = null
  invoiceRows = invoiceRows.map((row) => { if (row.id !== id) return row; updated = { ...row, ...patch, edited: true }; return updated })
  notify()
  return updated
}

export function cancelInvoice(id, reason) {
  return updateInvoice(id, { status: 'Cancelled', cancelReason: reason || '' })
}
