import { useSyncExternalStore } from 'react'

export const ENTRY_FEE_AMOUNT = 150

let feeSeq = 8804
let feeRows = [
  { id: 'GEF-2026-8801', dmt: 'DMT-2026-00481', vehicle: 'MH 43 BK 7812', trader: 'Shree Ganesh Dry Fruits', amount: ENTRY_FEE_AMOUNT, method: 'QR', qrCode: 'GEF-8801-7F3A', date: '05 Aug 2026', time: '09:42 AM', gate: 'GATE-02', operator: 'APMC User' },
  { id: 'GEF-2026-8802', dmt: 'DMT-2026-00480', vehicle: 'MH 04 AN 5521', trader: 'Vardhman Spices', amount: ENTRY_FEE_AMOUNT, method: 'Cash', qrCode: 'GEF-8802-C19D', date: '05 Aug 2026', time: '09:28 AM', gate: 'GATE-02', operator: 'APMC User' },
  { id: 'GEF-2026-8803', dmt: 'DMT-2026-00479', vehicle: 'MH 43 CR 8407', trader: 'Mahalaxmi Foods', amount: ENTRY_FEE_AMOUNT, method: 'QR', qrCode: 'GEF-8803-51EE', date: '05 Aug 2026', time: '09:04 AM', gate: 'GATE-02', operator: 'APMC User' },
]

const listeners = new Set()
function notify() { listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getFees() { return feeRows }

export function useEntryFees() { return useSyncExternalStore(subscribe, getFees) }
export function getEntryFees() { return feeRows }
export function nextEntryFeeId() { return `GEF-2026-${feeSeq++}` }
export function generateQrCode() { return `GEF-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}` }

export function addEntryFee(row) { feeRows = [row, ...feeRows]; notify() }

export function feesForTrader(traderName) { return feeRows.filter((row) => row.trader === traderName) }
