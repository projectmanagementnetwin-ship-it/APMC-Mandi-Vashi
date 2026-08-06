import { useSyncExternalStore } from 'react'

function toDateKey(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }
export function todayDateKey() { return toDateKey(new Date()) }
export function formatDisplayDate(dateKey) { return new Date(`${dateKey}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }

let rateSeq = 3007
let rates = [
  { id: 'CR-2026-3006', commodity: 'Cashew W320', dateKey: '2026-08-06', minRate: 780, maxRate: 860, unit: 'Kg', remarks: '', enteredBy: 'Suresh Kadam', updatedAt: '06 Aug 2026, 08:05 AM' },
  { id: 'CR-2026-3005', commodity: 'Black Pepper', dateKey: '2026-08-06', minRate: 585, maxRate: 645, unit: 'Kg', remarks: '', enteredBy: 'Suresh Kadam', updatedAt: '06 Aug 2026, 08:08 AM' },
  { id: 'CR-2026-3004', commodity: 'Almonds Mamra', dateKey: '2026-08-06', minRate: 3980, maxRate: 4220, unit: 'Bags', remarks: '', enteredBy: 'Suresh Kadam', updatedAt: '06 Aug 2026, 08:10 AM' },
  { id: 'CR-2026-3001', commodity: 'Cashew W320', dateKey: '2026-08-05', minRate: 780, maxRate: 860, unit: 'Kg', remarks: 'Festival season demand.', enteredBy: 'Suresh Kadam', updatedAt: '05 Aug 2026, 08:15 AM' },
  { id: 'CR-2026-3002', commodity: 'Black Pepper', dateKey: '2026-08-05', minRate: 580, maxRate: 640, unit: 'Kg', remarks: '', enteredBy: 'Suresh Kadam', updatedAt: '05 Aug 2026, 08:20 AM' },
  { id: 'CR-2026-3003', commodity: 'Almonds Mamra', dateKey: '2026-08-05', minRate: 3950, maxRate: 4200, unit: 'Bags', remarks: '', enteredBy: 'Suresh Kadam', updatedAt: '05 Aug 2026, 08:22 AM' },
  { id: 'CR-2026-3000', commodity: 'Turmeric Fingers', dateKey: '2026-08-04', minRate: 590, maxRate: 630, unit: 'Kg', remarks: '', enteredBy: 'Suresh Kadam', updatedAt: '04 Aug 2026, 08:10 AM' },
]
const listeners = new Set()
function notify() { listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getRates() { return rates }
export function useCommodityRates() { return useSyncExternalStore(subscribe, getRates) }
export function nextRateId() { return `CR-2026-${rateSeq++}` }
export function getActiveRate(commodity, dateKey) { return rates.find((row) => row.commodity === commodity && row.dateKey === dateKey) }
export function upsertRate(entry) {
  const index = rates.findIndex((row) => row.commodity === entry.commodity && row.dateKey === entry.dateKey)
  if (index >= 0) { const existingId = rates[index].id; rates = rates.map((row, i) => i === index ? { ...entry, id: existingId } : row) }
  else { rates = [entry, ...rates] }
  notify()
  return index >= 0 ? 'updated' : 'created'
}
