import { useSyncExternalStore } from 'react'

let vehicleSeq = 8
let vehicleRows = [
  { id: 'VM-1', type: 'Goods Carrier / Truck', sizeCategory: 'Large', description: 'Standard multi-axle goods carrier / truck', entryFee: 150, status: 'Active', usedInTransactions: true, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'VM-2', type: 'Container', sizeCategory: 'Large', description: 'Closed container truck', entryFee: 150, status: 'Active', usedInTransactions: false, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'VM-3', type: 'Mini Truck', sizeCategory: 'Medium', description: 'Light commercial vehicle for smaller loads', entryFee: 100, status: 'Active', usedInTransactions: true, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'VM-4', type: 'Tractor', sizeCategory: 'Medium', description: 'Tractor-trolley for bulk produce', entryFee: 100, status: 'Active', usedInTransactions: false, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'VM-5', type: 'Other', sizeCategory: 'Medium', description: 'Any vehicle type not listed above', entryFee: 100, status: 'Active', usedInTransactions: false, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'VM-6', type: 'Tempo', sizeCategory: 'Small', description: 'Three-wheeler / small goods tempo', entryFee: 50, status: 'Active', usedInTransactions: true, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
  { id: 'VM-7', type: 'Pickup', sizeCategory: 'Small', description: 'Open-body pickup vehicle', entryFee: 50, status: 'Active', usedInTransactions: false, createdBy: 'Rohan Kulkarni', createdDate: '01 Apr 2026' },
]
const DEFAULT_FEE = 100
let activeVehicleRows = vehicleRows.filter((row) => row.status === 'Active')

const listeners = new Set()
function notify() { activeVehicleRows = vehicleRows.filter((row) => row.status === 'Active'); listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getVehicleTypes() { return vehicleRows }
function getActiveVehicleTypes() { return activeVehicleRows }

export function useVehicleTypes() { return useSyncExternalStore(subscribe, getVehicleTypes) }
export function useActiveVehicleTypes() { return useSyncExternalStore(subscribe, getActiveVehicleTypes) }

export function feeForVehicleType(type) {
  const row = vehicleRows.find((item) => item.type === type)
  return row ? row.entryFee : DEFAULT_FEE
}

export function isDuplicateVehicleType(type, excludeId) {
  const target = type.trim().toLowerCase()
  return vehicleRows.some((row) => row.id !== excludeId && row.type.trim().toLowerCase() === target)
}

export function addVehicleType({ type, sizeCategory, description, entryFee }) {
  const stamp = new Date()
  const row = { id: `VM-${vehicleSeq++}`, type: type.trim(), sizeCategory, description: description.trim(), entryFee: Number(entryFee), status: 'Active', usedInTransactions: false, createdBy: 'Rohan Kulkarni', createdDate: stamp.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
  vehicleRows = [row, ...vehicleRows]
  notify()
  return row
}

export function updateVehicleType(id, patch) {
  vehicleRows = vehicleRows.map((row) => row.id === id ? { ...row, ...patch, entryFee: patch.entryFee != null ? Number(patch.entryFee) : row.entryFee } : row)
  notify()
}

export function toggleVehicleTypeStatus(id) {
  let updated = null
  vehicleRows = vehicleRows.map((row) => { if (row.id !== id) return row; updated = { ...row, status: row.status === 'Active' ? 'Inactive' : 'Active' }; return updated })
  notify()
  return updated
}
