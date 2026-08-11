import { useSyncExternalStore } from 'react'

// Advance Truck Intimation: a trader submits expected truck/commodity details before the truck
// leaves for the mandi, and shares the generated reference number with the driver. The Entry Gate
// operator looks that number up to auto-fill the New Entry form — this is the shared store both
// sides read/write, closing the loop that used to be a hardcoded demo list in Entry Gate alone.

let intimationSeq = 45941
let intimationRows = [
  { memo: 'TM-45872', trader: 'Shree Ganesh Dry Fruits', vehicle: 'MH 43 BK 7812', vehicleType: 'Goods Carrier / Truck', driverName: 'Ramesh Patil', driverMobile: '98765 43210', fromPlace: 'Nashik, Maharashtra', items: [{ commodity: 'Cashew W320', bags: 48, weightPerBag: 25 }], createdAt: '04 Aug 2026, 06:10 PM', status: 'Pending Arrival' },
  { memo: 'TM-45901', trader: 'Vardhman Spices', vehicle: 'MH 04 AN 5521', vehicleType: 'Mini Truck', driverName: 'Suresh Jadhav', driverMobile: '90210 55678', fromPlace: 'Kolhapur, Maharashtra', items: [{ commodity: 'Black Pepper', bags: 30, weightPerBag: 20 }], createdAt: '05 Aug 2026, 07:00 AM', status: 'Pending Arrival' },
  { memo: 'TM-45922', trader: 'Mahalaxmi Foods', vehicle: 'MH 43 CR 8407', vehicleType: 'Goods Carrier / Truck', driverName: 'Vinod More', driverMobile: '99870 12233', fromPlace: 'Aurangabad, Maharashtra', items: [{ commodity: 'Almonds Mamra', bags: 20, weightPerBag: 25 }, { commodity: 'Turmeric Fingers', bags: 15, weightPerBag: 20 }], createdAt: '05 Aug 2026, 08:20 AM', status: 'Pending Arrival' },
  { memo: 'TM-45940', trader: 'Sindhu Spice Traders', vehicle: 'MH 12 DF 3345', vehicleType: 'Tempo', driverName: 'Ganesh Rane', driverMobile: '98111 44556', fromPlace: 'Sangli, Maharashtra', items: [{ commodity: 'Cardamom', bags: 10, weightPerBag: 15 }], createdAt: '05 Aug 2026, 09:15 AM', status: 'Pending Arrival' },
]

const listeners = new Set()
function notify() { listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getIntimations() { return intimationRows }

export function useIntimations() { return useSyncExternalStore(subscribe, getIntimations) }
export function nextIntimationMemo() { return `TM-${intimationSeq++}` }
export function addIntimation(row) { intimationRows = [row, ...intimationRows]; notify(); return row }
const cleanVehicle = (value) => value.toUpperCase().replace(/[^A-Z0-9]/g, '')
// Vehicle Number is the lookup key at the gate — it's always physically on the truck, so the operator
// never depends on the driver correctly carrying/remembering a separate reference code.
export function findIntimationByVehicle(vehicle) { return intimationRows.find((row) => row.status === 'Pending Arrival' && cleanVehicle(row.vehicle) === cleanVehicle(vehicle)) }
export function markIntimationArrived(memo) { intimationRows = intimationRows.map((row) => row.memo === memo ? { ...row, status: 'Arrived' } : row); notify() }
