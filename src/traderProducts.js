import { useSyncExternalStore } from 'react'

let productSeq = 12
let productRows = [
  { id: 'PR-1', commodity: 'Cashew', type: 'W320', unit: 'Kg', price: 820, status: 'Active', createdDate: '01 Apr 2026' },
  { id: 'PR-2', commodity: 'Cashew', type: 'W240', unit: 'Kg', price: 960, status: 'Active', createdDate: '01 Apr 2026' },
  { id: 'PR-3', commodity: 'Cashew', type: 'Kaju Special', unit: 'Kg', price: 1080, status: 'Active', createdDate: '01 Apr 2026' },
  { id: 'PR-4', commodity: 'Black Pepper', type: 'Malabar Garbled', unit: 'Kg', price: 610, status: 'Active', createdDate: '01 Apr 2026' },
  { id: 'PR-5', commodity: 'Black Pepper', type: 'MG-1', unit: 'Kg', price: 640, status: 'Active', createdDate: '01 Apr 2026' },
  { id: 'PR-6', commodity: 'Cardamom', type: '8mm Bold', unit: 'Kg', price: 1800, status: 'Active', createdDate: '01 Apr 2026' },
  { id: 'PR-7', commodity: 'Cardamom', type: '6mm', unit: 'Kg', price: 1550, status: 'Active', createdDate: '01 Apr 2026' },
  { id: 'PR-8', commodity: 'Almonds', type: 'Mamra', unit: 'Bags', price: 4100, status: 'Active', createdDate: '01 Apr 2026' },
  { id: 'PR-9', commodity: 'Almonds', type: 'California', unit: 'Bags', price: 3400, status: 'Active', createdDate: '01 Apr 2026' },
  { id: 'PR-10', commodity: 'Raisins', type: 'Green', unit: 'Kg', price: 260, status: 'Active', createdDate: '01 Apr 2026' },
  { id: 'PR-11', commodity: 'Turmeric', type: 'Fingers', unit: 'Kg', price: 605, status: 'Inactive', createdDate: '01 Apr 2026' },
]

let activeProductRows = productRows.filter((row) => row.status === 'Active')

const listeners = new Set()
function notify() { activeProductRows = productRows.filter((row) => row.status === 'Active'); listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getProducts() { return productRows }
function getActiveProducts() { return activeProductRows }

export function useProducts() { return useSyncExternalStore(subscribe, getProducts) }
export function useActiveProducts() { return useSyncExternalStore(subscribe, getActiveProducts) }
export function getActiveProductsSnapshot() { return getActiveProducts() }

export function productLabel(row) { return `${row.commodity} ${row.type}` }

export function isDuplicateProduct(commodity, type, excludeId) {
  const c = commodity.trim().toLowerCase(); const t = type.trim().toLowerCase()
  return productRows.some((row) => row.id !== excludeId && row.commodity.trim().toLowerCase() === c && row.type.trim().toLowerCase() === t)
}

export function addProduct({ commodity, type, unit, price }) {
  const stamp = new Date()
  const row = { id: `PR-${productSeq++}`, commodity: commodity.trim(), type: type.trim(), unit, price: Number(price), status: 'Active', createdDate: stamp.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
  productRows = [row, ...productRows]
  notify()
  return row
}

export function updateProduct(id, patch) {
  productRows = productRows.map((row) => row.id === id ? { ...row, ...patch, price: patch.price != null ? Number(patch.price) : row.price } : row)
  notify()
}

export function toggleProductStatus(id) {
  let updated = null
  productRows = productRows.map((row) => { if (row.id !== id) return row; updated = { ...row, status: row.status === 'Active' ? 'Inactive' : 'Active' }; return updated })
  notify()
  return updated
}

export function importProducts(rows) {
  const stamp = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  const imported = rows.map((row) => ({ id: `PR-${productSeq++}`, commodity: row.commodity, type: row.type, unit: row.unit || 'Kg', price: Number(row.price) || 0, status: row.status === 'Inactive' ? 'Inactive' : 'Active', createdDate: stamp }))
  productRows = [...imported, ...productRows]
  notify()
  return imported
}
