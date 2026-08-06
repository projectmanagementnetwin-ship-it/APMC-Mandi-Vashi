import { useSyncExternalStore } from 'react'

let commoditySeq = 9
let commodities = [
  { id: 'MD-1', name: 'Cashew W320', category: 'Dry Fruits', unit: 'Kg', status: 'Active', usedInTransactions: true, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'MD-2', name: 'Black Pepper', category: 'Spices', unit: 'Kg', status: 'Active', usedInTransactions: true, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'MD-3', name: 'Cardamom', category: 'Spices', unit: 'Kg', status: 'Active', usedInTransactions: true, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'MD-4', name: 'Turmeric Fingers', category: 'Spices', unit: 'Kg', status: 'Active', usedInTransactions: true, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'MD-5', name: 'Almonds Mamra', category: 'Dry Fruits', unit: 'Bags', status: 'Active', usedInTransactions: true, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'MD-6', name: 'Raisins Green', category: 'Dry Fruits', unit: 'Kg', status: 'Active', usedInTransactions: true, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'MD-7', name: 'Pistachios Roasted', category: 'Dry Fruits', unit: 'Kg', status: 'Inactive', usedInTransactions: false, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'MD-8', name: 'Dry Ginger', category: 'Spices', unit: 'Kg', status: 'Active', usedInTransactions: true, createdBy: 'Rohan Kulkarni', createdDate: '06 Aug 2026' },
]
let activeNames = commodities.filter((row) => row.status === 'Active').map((row) => row.name)
const listeners = new Set()
function notify() { activeNames = commodities.filter((row) => row.status === 'Active').map((row) => row.name); listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getCommodities() { return commodities }
function getActiveNames() { return activeNames }

export function useMasterCommodities() { return useSyncExternalStore(subscribe, getCommodities) }
export function useActiveCommodityNames() { return useSyncExternalStore(subscribe, getActiveNames) }

export function isDuplicateCommodityName(name, excludeId) {
  const target = name.trim().toLowerCase()
  return commodities.some((row) => row.id !== excludeId && row.name.trim().toLowerCase() === target)
}

export function addCommodity({ name, category, unit }) {
  const stamp = new Date()
  const row = { id: `MD-${commoditySeq++}`, name: name.trim(), category, unit, status: 'Active', usedInTransactions: false, createdBy: 'Rohan Kulkarni', createdDate: stamp.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
  commodities = [row, ...commodities]
  notify()
  return row
}

export function updateCommodity(id, patch) {
  commodities = commodities.map((row) => row.id === id ? { ...row, ...patch } : row)
  notify()
}

export function toggleCommodityStatus(id) {
  let updated = null
  commodities = commodities.map((row) => { if (row.id !== id) return row; updated = { ...row, status: row.status === 'Active' ? 'Inactive' : 'Active' }; return updated })
  notify()
  return updated
}
