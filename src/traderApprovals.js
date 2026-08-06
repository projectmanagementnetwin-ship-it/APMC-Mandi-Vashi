import { useSyncExternalStore } from 'react'

let traderSeq = 8
let traders = [
  { id: 'TR-1', license: 'APMC/DF/2018/214', name: 'Shree Ganesh Dry Fruits', business: 'Shree Ganesh Dry Fruits', businessType: 'Sole Proprietorship', gstin: '27AAECS1234F1Z5', pan: 'AAECS1234F', mobile: '98765 43210', email: 'ganesh.dryfruits@example.com', market: 'APMC Vashi Main Market', shop: 'Shop A-124', category: 'Licensed Trader · Dry Fruits', commodities: 'Cashew W320, Almonds Mamra', address: 'Gala 12, APMC Dry Fruit Market, Vashi', status: 'Active', applicationDate: '10 Jan 2018', assignedOfficer: 'Anjali Rane', documents: ['License.pdf', 'GST Certificate.pdf'], userLogin: 'ganesh.trader', lastLogin: '05 Aug 2026, 09:15 AM', remarks: '' },
  { id: 'TR-2', license: 'APMC/SP/2020/088', name: 'Vardhman Spices', business: 'Vardhman Spices', businessType: 'Partnership', gstin: '27AABCV5678G1Z2', pan: 'AABCV5678G', mobile: '98221 44567', email: 'vardhman.spices@example.com', market: 'APMC Vashi Main Market', shop: 'Shop B-018', category: 'Licensed Trader · Spices', commodities: 'Black Pepper, Cardamom', address: 'Gala 5, APMC Spices Market, Vashi', status: 'Active', applicationDate: '14 Feb 2020', assignedOfficer: 'Anjali Rane', documents: ['License.pdf', 'GST Certificate.pdf'], userLogin: 'vardhman.trader', lastLogin: '05 Aug 2026, 09:28 AM', remarks: '' },
  { id: 'TR-3', license: 'APMC/DF/2015/097', name: 'Mahalaxmi Foods', business: 'Mahalaxmi Foods', businessType: 'Sole Proprietorship', gstin: '27AACFM9012H1Z8', pan: 'AACFM9012H', mobile: '90210 33218', email: 'mahalaxmi.foods@example.com', market: 'APMC Vashi Main Market', shop: 'Shop C-032', category: 'Licensed Trader · Dry Fruits', commodities: 'Almonds Mamra', address: 'Gala 8, APMC Dry Fruit Market, Vashi', status: 'Active', applicationDate: '02 Mar 2015', assignedOfficer: 'Anjali Rane', documents: ['License.pdf'], userLogin: 'mahalaxmi.trader', lastLogin: '05 Aug 2026, 09:04 AM', remarks: '' },
  { id: 'TR-4', license: 'APMC/DF/2019/145', name: 'Konkan Cashew House', business: 'Konkan Cashew House', businessType: 'Sole Proprietorship', gstin: '27AADCK3456J1Z4', pan: 'AADCK3456J', mobile: '99870 12456', email: 'konkan.cashew@example.com', market: 'APMC Vashi Main Market', shop: 'Shop D-011', category: 'Licensed Trader · Dry Fruits', commodities: 'Raisins Green', address: 'Gala 21, APMC Dry Fruit Market, Vashi', status: 'Active', applicationDate: '18 Apr 2019', assignedOfficer: 'Anjali Rane', documents: ['License.pdf', 'GST Certificate.pdf'], userLogin: 'konkan.trader', lastLogin: '05 Aug 2026, 08:39 AM', remarks: '' },
  { id: 'TR-5', license: 'APMC/SP/2021/063', name: 'Sindhu Spice Traders', business: 'Sindhu Spice Traders', businessType: 'Partnership', gstin: '27AAFCS7890K1Z1', pan: 'AAFCS7890K', mobile: '98111 22334', email: 'sindhu.spices@example.com', market: 'APMC Vashi Main Market', shop: 'Shop A-206', category: 'Licensed Trader · Spices', commodities: 'Black Pepper', address: 'Gala 3, APMC Spices Market, Vashi', status: 'Active', applicationDate: '25 May 2021', assignedOfficer: 'Anjali Rane', documents: ['License.pdf'], userLogin: 'sindhu.trader', lastLogin: '06 Aug 2026, 08:50 AM', remarks: '' },
  { id: 'TR-6', license: 'APMC/SP/2026/210', name: 'Konkan Spice Junction', business: 'Konkan Spice Junction Pvt Ltd', businessType: 'Private Limited', gstin: '27AAGCK1122L1Z9', pan: 'AAGCK1122L', mobile: '90112 65534', email: 'konkan.spicejunction@example.com', market: 'APMC Vashi Main Market', shop: 'Shop B-045', category: 'Licensed Trader · Spices', commodities: 'Turmeric Fingers, Dry Ginger', address: 'Gala 17, APMC Spices Market, Vashi', status: 'Pending Approval', applicationDate: '04 Aug 2026', assignedOfficer: 'Anjali Rane', documents: ['License Application.pdf'], userLogin: '—', lastLogin: '—', remarks: '' },
  { id: 'TR-7', license: 'APMC/DF/2026/198', name: 'Ratnagiri Dry Fruits Co.', business: 'Ratnagiri Dry Fruits Co.', businessType: 'Partnership', gstin: '27AAHCR3344M1Z6', pan: 'AAHCR3344M', mobile: '90332 78812', email: 'ratnagiri.dryfruits@example.com', market: 'APMC Vashi Main Market', shop: 'Shop C-051', category: 'Licensed Trader · Dry Fruits', commodities: 'Pistachios Roasted, Raisins Green', address: 'Gala 30, APMC Dry Fruit Market, Vashi', status: 'Approved by Management', applicationDate: '28 Jul 2026', assignedOfficer: 'Anjali Rane', documents: ['License.pdf', 'GST Certificate.pdf', 'PAN Card.pdf'], userLogin: '—', lastLogin: '—', remarks: '' },
]

let approvalEvents = [
  { id: 'AE-1', message: 'Ratnagiri Dry Fruits Co. has been approved by Management. Activate login to complete onboarding.', timestamp: '05 Aug 2026, 04:10 PM' },
]

const listeners = new Set()
function notify() { listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getTraders() { return traders }
function getEvents() { return approvalEvents }

export function useTraders() { return useSyncExternalStore(subscribe, getTraders) }
export function useApprovalEvents() { return useSyncExternalStore(subscribe, getEvents) }

export function nextTraderId() { return `TR-${traderSeq++}` }

export function addTrader(row) { traders = [row, ...traders]; notify() }

export function setTraderStatus(id, status, extra = {}) {
  let updated = null
  traders = traders.map((row) => { if (row.id !== id) return row; updated = { ...row, status, ...extra }; return updated })
  notify()
  return updated
}

export function pushApprovalEvent(message) {
  const stamp = new Date()
  approvalEvents = [{ id: `AE-${approvalEvents.length + 1}`, message, timestamp: `${stamp.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}, ${stamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}` }, ...approvalEvents]
  notify()
}
