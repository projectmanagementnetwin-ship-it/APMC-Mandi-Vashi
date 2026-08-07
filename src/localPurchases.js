import { useSyncExternalStore } from 'react'

let localPurchaseSeq = 6002
let localPurchaseRows = [
  { id: 'LP-2026-6001', trader: 'Shree Ganesh Dry Fruits', vendor: 'Konkan Farm Suppliers', billNumber: 'LPB/2026/301', amount: 48800, date: '28 Jul 2026', monthKey: 'July 2026', method: 'Cash', document: 'Local Purchase Bill LPB-301.pdf', verified: false, verificationNote: 'Konkan Farm Suppliers is not a registered APMC trader — no market activity to verify this claim against.' },
]

const listeners = new Set()
function notify() { listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getLocalPurchases() { return localPurchaseRows }

export function useLocalPurchases() { return useSyncExternalStore(subscribe, getLocalPurchases) }
export function nextLocalPurchaseId() { return `LP-2026-${localPurchaseSeq++}` }
export function addLocalPurchase(row) { localPurchaseRows = [row, ...localPurchaseRows]; notify() }
export function totalLocalPurchaseForMonth(trader, monthKey, rows = localPurchaseRows) {
  return rows.filter((row) => row.trader === trader && row.monthKey === monthKey).reduce((sum, row) => sum + row.amount, 0)
}
