import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Activity, AlertTriangle, BarChart3, Bell, CheckCircle2, ClipboardCheck, Download, Eye, GitCompare, Landmark, LayoutDashboard, Megaphone, Search, TrendingUp, UserCheck, Users, X } from 'lucide-react'
import { pushApprovalEvent, setTraderStatus, useTraders } from './traderApprovals'
import { useEntryFees } from './entryFees'
import { useGoodsMovementSummary } from './goodsMovement'
import { requestFollowUp, useFollowUps } from './followUps'
import { DateRangeField, marketOptions, matchesDateRange } from './filters'
import { useApp } from './state'
import { translateLabel } from './i18n'
import { useLedger } from './accountsOperations'
import { useReconciliationChain, useCommodityReconciliationChain } from './reconciliationChain'

export const managementOperationsNav = [
  { label: 'Dashboard', path: '/management/dashboard', icon: LayoutDashboard },
  { label: 'Trader Approval', path: '/management/trader-approval', icon: UserCheck },
  { label: 'Market Operations', path: '/management/market-operations', icon: Activity },
  { label: 'Trader Monitoring', path: '/management/trader-monitoring', icon: Users },
  { label: 'Inspection Monitoring', path: '/management/inspection-monitoring', icon: ClipboardCheck },
  { label: 'Financial Monitoring', path: '/management/financial-monitoring', icon: Landmark },
  { label: 'Bank Reconciliation', path: '/management/bank-reconciliation', icon: GitCompare },
  { label: 'Reports & Analytics', path: '/management/reports', icon: BarChart3 },
  { label: 'Circulars & Announcements', path: '/management/circulars', icon: Megaphone },
  { label: 'Notifications', path: '/management/notifications', icon: Bell },
]

const currentManager = { name: 'Anjali Rane', title: 'Market Secretary' }
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
const pct = (value) => `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`
const palette = {
  revenue: '#5b9bd5', fees: '#4caf82', outstanding: '#e0a34e', escalated: '#e08c84', completed: '#5cb98c', pending: '#e0b158',
  attentionBg: '#fdecea', attentionBorder: '#f2c6bd', warningBg: '#fff6e5', warningBorder: '#f0d99a',
}

/* ---------------------------------------------------------------------- */
/* Single-source mock dataset. Every screen in this module reads from     */
/* these same objects — no page redefines a trader's sales / outstanding  */
/* / status independently, so figures always match across the module.    */
/* Self-contained (not a live read of Trader/Inspector/Accounts — that    */
/* cross-module wiring was not authorized), but kept numerically          */
/* consistent with the figures already established there.                */
/* ---------------------------------------------------------------------- */

const traderBase = [
  { name: 'Shree Ganesh Dry Fruits', license: 'APMC/DF/2018/214', shop: 'Shop A-124', mobile: '98765 43210', gstin: '27AAECS1234F1Z5', category: 'Licensed Trader · Dry Fruits' },
  { name: 'Vardhman Spices', license: 'APMC/SP/2020/088', shop: 'Shop B-018', mobile: '98221 44567', gstin: '27AABCV5678G1Z2', category: 'Licensed Trader · Spices' },
  { name: 'Mahalaxmi Foods', license: 'APMC/DF/2015/097', shop: 'Shop C-032', mobile: '90210 33218', gstin: '27AACFM9012H1Z8', category: 'Licensed Trader · Dry Fruits' },
  { name: 'Konkan Cashew House', license: 'APMC/DF/2019/145', shop: 'Shop D-011', mobile: '99870 12456', gstin: '27AADCK3456J1Z4', category: 'Licensed Trader · Dry Fruits' },
  { name: 'Sindhu Spice Traders', license: 'APMC/SP/2021/063', shop: 'Shop A-206', mobile: '98111 22334', gstin: '27AAFCS7890K1Z1', category: 'Licensed Trader · Spices' },
]
const traderFinance = {
  'Shree Ganesh Dry Fruits': { statementNumber: 'CS-2026-9001', sales: 1576800, localPurchase: 0, fees: 19710, outstanding: 19710, status: 'Pending', lastPayment: '25 Jul 2026', daysPending: 12, paymentMode: '—', receiptNumber: '—' },
  'Vardhman Spices': { statementNumber: 'CS-2026-9002', sales: 850000, localPurchase: 20000, fees: 10375, outstanding: 0, status: 'Paid', lastPayment: '06 Aug 2026', daysPending: 0, paymentMode: 'NEFT', receiptNumber: 'RCPT-2026-7002' },
  'Mahalaxmi Foods': { statementNumber: 'CS-2026-9003', sales: 620000, localPurchase: 0, fees: 7750, outstanding: 4750, status: 'Partial', lastPayment: '05 Aug 2026', daysPending: 8, paymentMode: 'Cheque', receiptNumber: 'RCPT-2026-7003' },
  'Konkan Cashew House': { statementNumber: 'CS-2026-9004', sales: 310000, localPurchase: 0, fees: 3875, outstanding: 3875, status: 'Pending', lastPayment: '—', daysPending: 20, paymentMode: '—', receiptNumber: '—' },
  'Sindhu Spice Traders': { statementNumber: 'CS-2026-9005', sales: 176000, localPurchase: 0, fees: 2200, outstanding: 0, status: 'Paid', lastPayment: '06 Aug 2026', daysPending: 0, paymentMode: 'ICICI QR', receiptNumber: 'RCPT-2026-7004' },
}
const traderGateHistory = {
  'Shree Ganesh Dry Fruits': [{ dmt: 'DMT-2026-00481', vehicle: 'MH 43 BK 7812', commodity: 'Cashew W320', gate: 'GATE-02', date: '05 Aug 2026, 09:42 AM' }],
  'Vardhman Spices': [{ dmt: 'DMT-2026-00480', vehicle: 'MH 04 AN 5521', commodity: 'Black Pepper', gate: 'GATE-02', date: '05 Aug 2026, 09:28 AM' }],
  'Mahalaxmi Foods': [{ dmt: 'DMT-2026-00479', vehicle: 'MH 43 CR 8407', commodity: 'Almonds Mamra', gate: 'GATE-02', date: '05 Aug 2026, 09:04 AM' }],
  'Konkan Cashew House': [{ dmt: 'DMT-2026-00476', vehicle: 'MH 43 DD 1934', commodity: 'Raisins Golden', gate: 'GATE-02', date: '05 Aug 2026, 08:39 AM' }],
  'Sindhu Spice Traders': [{ dmt: 'DMT-2026-00478', vehicle: 'MH 46 CL 2038', commodity: 'Black Pepper', gate: 'GATE-02', date: '04 Aug 2026, 05:47 PM' }],
}
const traderExitHistory = {
  'Shree Ganesh Dry Fruits': [{ id: 'ER-2026-1045', vehicle: 'MH 43 BK 7812', purchaser: 'Anand Wholesale Traders', gate: 'GATE-04', date: '05 Aug 2026, 04:18 PM' }],
  'Vardhman Spices': [{ id: 'ER-2026-1044', vehicle: 'MH 04 AN 5521', purchaser: 'Konkan Traders Pune', gate: 'GATE-04', date: '05 Aug 2026, 03:54 PM' }],
  'Mahalaxmi Foods': [{ id: 'ER-2026-1043', vehicle: 'MH 43 CR 8407', purchaser: 'Rajesh Dry Fruit Traders', gate: 'GATE-03', date: '05 Aug 2026, 02:38 PM' }],
  'Konkan Cashew House': [{ id: 'ER-2026-1042', vehicle: 'MH 46 CL 2038', purchaser: 'Global Spice Traders', gate: 'GATE-03', date: '04 Aug 2026, 05:47 PM' }],
  'Sindhu Spice Traders': [{ id: 'ER-2026-1046', vehicle: 'MH 46 CL 2038', purchaser: 'Sindhu Buyer Co.', gate: 'GATE-04', date: '06 Aug 2026, 10:20 AM' }],
}
const traderInvoices = {
  'Shree Ganesh Dry Fruits': [{ id: 'INV-2026-4101', date: '05 Aug 2026', commodity: 'Cashew W320', amount: 508400, status: 'Generated' }, { id: 'INV-2026-4099', date: '04 Aug 2026', commodity: 'Almonds Mamra', amount: 861000, status: 'Generated' }],
  'Vardhman Spices': [{ id: 'INV-2026-4100', date: '05 Aug 2026', commodity: 'Black Pepper', amount: 207400, status: 'Generated' }],
  'Mahalaxmi Foods': [{ id: 'INV-2026-4098', date: '20 Jul 2026', commodity: 'Turmeric Fingers', amount: 292800, status: 'Generated' }],
  'Konkan Cashew House': [{ id: 'INV-2026-4097', date: '18 Jul 2026', commodity: 'Raisins Green', amount: 156000, status: 'Generated' }],
  'Sindhu Spice Traders': [{ id: 'INV-2026-4102', date: '06 Aug 2026', commodity: 'Black Pepper', amount: 176000, status: 'Generated' }],
}
const traderInspectionHistory = {
  'Shree Ganesh Dry Fruits': [{ id: 'FV-2026-6103', date: '05 Aug 2026', commodity: 'Cashew W320', status: 'Submitted', notes: 'Stock tally matches recent purchase records.', inspector: 'Suresh Kadam', issue: 'Stock verification', actionTaken: 'No discrepancy — case closed' }],
  'Vardhman Spices': [{ id: 'FV-2026-6102', date: '04 Aug 2026', commodity: 'Black Pepper', status: 'Submitted', notes: 'Minor variance flagged for review.', inspector: 'Meera Joshi', issue: 'Minor stock variance', actionTaken: 'Flagged for follow-up' }],
  'Mahalaxmi Foods': [{ id: 'FV-2026-6101', date: '03 Aug 2026', commodity: 'Almonds Mamra', status: 'Submitted', notes: 'Physical verification completed against complaint.', inspector: 'Suresh Kadam', issue: 'Buyer complaint — short weight', actionTaken: 'Escalated to management' }],
  'Konkan Cashew House': [{ id: 'FV-2026-6100', date: '02 Aug 2026', commodity: 'Raisins Green', status: 'Draft', notes: 'Draft started, pending completion.', inspector: 'Vikram Patil', issue: 'Random inspection', actionTaken: 'Draft — pending completion' }],
  'Sindhu Spice Traders': [{ id: 'FV-2026-6104', date: '06 Aug 2026', commodity: 'Black Pepper', status: 'Submitted', notes: 'Follow-up visit; stock and records verified.', inspector: 'Meera Joshi', issue: 'Follow-up verification', actionTaken: 'Stock and records verified' }],
}
const traderCommoditySummary = {
  'Shree Ganesh Dry Fruits': [{ commodity: 'Cashew W320', quantity: '620 Kg', value: 508400 }, { commodity: 'Almonds Mamra', quantity: '210 Bags', value: 861000 }],
  'Vardhman Spices': [{ commodity: 'Black Pepper', quantity: '340 Kg', value: 207400 }],
  'Mahalaxmi Foods': [{ commodity: 'Turmeric Fingers', quantity: '480 Kg', value: 292800 }],
  'Konkan Cashew House': [{ commodity: 'Raisins Green', quantity: '600 Kg', value: 156000 }],
  'Sindhu Spice Traders': [{ commodity: 'Black Pepper', quantity: '410 Kg', value: 176000 }],
}
const traderFlags = {
  'Shree Ganesh Dry Fruits': { reasons: ['Large outstanding balance', 'Frequent invoice cancellation case open'] },
  'Mahalaxmi Foods': { reasons: ['Partial payment overdue', 'Suspicious billing pattern flagged'] },
  'Konkan Cashew House': { reasons: ['Outstanding balance pending'] },
}
function riskLevelFor(outstanding, caseCount) { if (outstanding > 15000 || caseCount >= 2) return 'High'; if (outstanding > 0) return 'Medium'; return 'Low' }
const topTraders = Object.entries(traderFinance).map(([name, fin]) => ({ name, ...fin })).sort((a, b) => b.sales - a.sales)

let bankReconSeq = 1
let bankTransactions = [
  { id: 'BANK-88341987', date: '25 Jul 2026', bank: 'ICICI Bank', type: 'Credit', amount: 5000, reference: 'ICICI-TXN-88341987', matchedTrader: 'Shree Ganesh Dry Fruits', matchedReceipt: 'RCPT-2026-7001', status: 'Matched' },
  { id: 'BANK-08061140', date: '06 Aug 2026', bank: 'HDFC Bank', type: 'Credit', amount: 10400, reference: 'NEFT-VS-08061140', matchedTrader: 'Vardhman Spices', matchedReceipt: 'RCPT-2026-7002', status: 'Matched' },
  { id: 'BANK-004521', date: '05 Aug 2026', bank: 'Bank of Maharashtra', type: 'Credit', amount: 3000, reference: 'CHQ-004521', matchedTrader: 'Mahalaxmi Foods', matchedReceipt: 'RCPT-2026-7003', status: 'Matched' },
  { id: 'BANK-88342115', date: '06 Aug 2026', bank: 'ICICI Bank', type: 'Credit', amount: 2200, reference: 'ICICI-TXN-88342115', matchedTrader: 'Sindhu Spice Traders', matchedReceipt: 'RCPT-2026-7004', status: 'Matched' },
  { id: 'BANK-88345501', date: '06 Aug 2026', bank: 'ICICI Bank', type: 'Credit', amount: 4750, reference: 'ICICI-TXN-88345501', matchedTrader: null, matchedReceipt: null, status: 'Unmatched' },
  { id: 'BANK-88345720', date: '06 Aug 2026', bank: 'ICICI Bank', type: 'Debit', amount: 150, reference: 'BANK-CHG-08061', matchedTrader: null, matchedReceipt: null, status: 'Unmatched' },
]
const bankReconListeners = new Set()
function bankReconNotify() { bankReconListeners.forEach((fn) => fn()) }
function bankReconSubscribe(fn) { bankReconListeners.add(fn); return () => bankReconListeners.delete(fn) }
function getBankTransactions() { return bankTransactions }
function useBankTransactions() { return useSyncExternalStore(bankReconSubscribe, getBankTransactions) }
function reconcileBankTransaction(id, trader) { bankTransactions = bankTransactions.map((row) => row.id === id ? { ...row, status: 'Matched', matchedTrader: trader, matchedReceipt: `MANUAL-${bankReconSeq++}` } : row); bankReconNotify() }
const highAttentionTraders = Object.entries(traderFlags).map(([name, flag]) => ({ name, reasons: flag.reasons, caseCount: flag.reasons.length, outstanding: traderFinance[name].outstanding, status: traderFinance[name].status, pendingDays: traderFinance[name].daysPending, riskLevel: riskLevelFor(traderFinance[name].outstanding, flag.reasons.length) }))

const todaySnapshot = { dateKey: '2026-08-06', entryVehicles: 3, exitVehicles: 2, transactions: 14, revenue: 715800, feesCollected: 12600, receiptsGenerated: 2 }

const monthlyTrend = [
  { month: 'Mar 2026', revenue: 2150000, fees: 26875, outstanding: 8200 },
  { month: 'Apr 2026', revenue: 2480000, fees: 31000, outstanding: 6500 },
  { month: 'May 2026', revenue: 2890000, fees: 36125, outstanding: 9800 },
  { month: 'Jun 2026', revenue: 3120000, fees: 39000, outstanding: 11200 },
  { month: 'Jul 2026', revenue: 3340000, fees: 41750, outstanding: 7400 },
  { month: 'Aug 2026', revenue: 3532800, fees: 43910, outstanding: 28335 },
]
const currentMonth = monthlyTrend[monthlyTrend.length - 1]
const previousMonth = monthlyTrend[monthlyTrend.length - 2]
const revenueGrowthPct = ((currentMonth.revenue - previousMonth.revenue) / previousMonth.revenue) * 100
const outstandingGrowthPct = ((currentMonth.outstanding - previousMonth.outstanding) / previousMonth.outstanding) * 100
const traderCountWithOutstanding = topTraders.filter((row) => row.outstanding > 0).length
const previousInspectionPending = 7
const inspectionPendingChangePct = ((6 - previousInspectionPending) / previousInspectionPending) * 100
const durationOptions = ['Last 3 Months', 'Last 6 Months']
function sliceTrend(trend, duration) { return duration === 'Last 3 Months' ? trend.slice(-3) : trend }

const commodityData = [
  { label: 'Cashew', value: 986000, vehicles: 120, grossWeight: '1,20,000 Kg', transactions: 18, avgRate: 820, unit: 'Kg', status: 'Active' },
  { label: 'Black Pepper', value: 742000, vehicles: 95, grossWeight: '95,000 Kg', transactions: 22, avgRate: 610, unit: 'Kg', status: 'Active' },
  { label: 'Turmeric', value: 415000, vehicles: 33, grossWeight: '33,000 Kg', transactions: 14, avgRate: 610, unit: 'Kg', status: 'Active' },
  { label: 'Cardamom', value: 268000, vehicles: 12, grossWeight: '4,800 Kg', transactions: 9, avgRate: 1800, unit: 'Kg', status: 'Active' },
  { label: 'Almonds', value: 861000, vehicles: 58, grossWeight: '11,600 Kg', transactions: 11, avgRate: 4100, unit: 'Bags', status: 'Active' },
]
const commodityTotal = commodityData.reduce((sum, row) => sum + row.value, 0)

const entryGateToday = [{ gate: 'Entry Gate 1', value: 2 }, { gate: 'Entry Gate 2', value: 1 }, { gate: 'Entry Gate 3', value: 0 }]
const entryGateMonthly = [{ label: 'Entry Gate 1', value: 132 }, { label: 'Entry Gate 2', value: 98 }, { label: 'Entry Gate 3', value: 76 }]
const exitGateToday = [{ gate: 'Exit Gate 1', value: 1 }, { gate: 'Exit Gate 2', value: 1 }, { gate: 'Exit Gate 3', value: 0 }]
const exitTransactionsMonthly = 289
const entryCommodityVolume = [{ label: 'Cashew', value: 120 }, { label: 'Black Pepper', value: 95 }, { label: 'Almonds', value: 58 }, { label: 'Turmeric', value: 33 }]
const exitCommodityVolume = [{ label: 'Cashew', value: 112 }, { label: 'Black Pepper', value: 92 }, { label: 'Almonds', value: 55 }, { label: 'Turmeric', value: 30 }]
const entryTrend = [
  { month: 'Mar 2026', value: 280 }, { month: 'Apr 2026', value: 305 }, { month: 'May 2026', value: 342 }, { month: 'Jun 2026', value: 298 }, { month: 'Jul 2026', value: 315 }, { month: 'Aug 2026', value: entryGateMonthly.reduce((s, r) => s + r.value, 0) },
]
const exitTrend = [
  { month: 'Mar 2026', value: 271 }, { month: 'Apr 2026', value: 296 }, { month: 'May 2026', value: 335 }, { month: 'Jun 2026', value: 287 }, { month: 'Jul 2026', value: 302 }, { month: 'Aug 2026', value: exitTransactionsMonthly },
]
const gateActivity = [
  { gate: 'Entry Gate 1', vehicles: 132, entryCount: 132, exitCount: 0, commodityQty: '3,120 Kg', peakHour: '09:00 – 10:00 AM', avgProcessingTime: '4 min 10 sec', officer: 'APMC User' },
  { gate: 'Entry Gate 2', vehicles: 98, entryCount: 98, exitCount: 0, commodityQty: '2,340 Kg', peakHour: '10:00 – 11:00 AM', avgProcessingTime: '4 min 40 sec', officer: 'APMC User' },
  { gate: 'Entry Gate 3', vehicles: 76, entryCount: 76, exitCount: 0, commodityQty: '1,810 Kg', peakHour: '08:00 – 09:00 AM', avgProcessingTime: '3 min 55 sec', officer: 'APMC User' },
  { gate: 'Exit Gate', vehicles: exitTransactionsMonthly, entryCount: 0, exitCount: exitTransactionsMonthly, commodityQty: '6,890 Kg', peakHour: '03:00 – 05:00 PM', avgProcessingTime: '5 min 05 sec', officer: 'APMC User' },
]

const revenueDistribution = [
  { label: 'APMC Market Fee Collection', value: 26346, color: palette.revenue, type: 'Statutory Fee' },
  { label: 'Government Fee Collection', value: 17564, color: palette.fees, type: 'Statutory Fee' },
  { label: 'Outstanding Amount', value: 28335, color: palette.outstanding, type: 'Pending' },
]

const inspectorStats = [
  { name: 'Suresh Kadam', visits: 5, pendingCases: 4, escalatedCases: 1, resolved: 1, rateUpdates: 3, avgResolutionHours: 18 },
  { name: 'Meera Joshi', visits: 4, pendingCases: 1, escalatedCases: 0, resolved: 3, rateUpdates: 2, avgResolutionHours: 12 },
  { name: 'Vikram Patil', visits: 3, pendingCases: 1, escalatedCases: 0, resolved: 2, rateUpdates: 1, avgResolutionHours: 15 },
]
const inspectionTotals = inspectorStats.reduce((acc, row) => ({ visits: acc.visits + row.visits, pending: acc.pending + row.pendingCases, escalated: acc.escalated + row.escalatedCases, resolved: acc.resolved + row.resolved, rateUpdates: acc.rateUpdates + row.rateUpdates }), { visits: 0, pending: 0, escalated: 0, resolved: 0, rateUpdates: 0 })
const inspectionStatusData = [
  { label: 'Completed', value: inspectionTotals.resolved, color: palette.completed },
  { label: 'Pending', value: inspectionTotals.pending, color: palette.pending },
  { label: 'Escalated', value: inspectionTotals.escalated, color: palette.escalated },
]
function performanceRatingFor(pctValue) { return pctValue >= 90 ? 'Excellent' : pctValue >= 70 ? 'Good' : 'Average' }
const officerPerformance = [
  ...inspectorStats.map((row) => { const completedPct = Math.round((row.resolved / row.visits) * 100); return { officer: row.name, department: 'Inspection', tasks: row.visits, transactionsHandled: row.visits, avgTime: `${row.avgResolutionHours} hrs`, casesClosed: row.resolved, completedPct, pending: row.pendingCases, efficiency: `${Math.max(60, 100 - row.avgResolutionHours)}%`, rating: performanceRatingFor(completedPct) } }),
  { officer: 'Priya Deshmukh', department: 'Accounts', tasks: 2, transactionsHandled: 2, avgTime: '45 min', casesClosed: 2, completedPct: 100, pending: 0, efficiency: '96%', rating: 'Excellent' },
]
const varianceData = traderBase.map((row) => {
  const declared = traderFinance[row.name].sales
  const variance = row.name === 'Mahalaxmi Foods' ? -18200 : 0
  return { trader: row.name, declared, system: declared + variance, variance, reason: variance !== 0 ? 'Suspicious billing pattern under review' : 'Within tolerance', inspectionStatus: traderInspectionHistory[row.name][0].status }
})
const outstandingReminders = {
  'Shree Ganesh Dry Fruits': { count: 2, lastReminder: '05 Aug 2026' },
  'Mahalaxmi Foods': { count: 1, lastReminder: '05 Aug 2026' },
  'Konkan Cashew House': { count: 3, lastReminder: '06 Aug 2026' },
}

const activityRows = [
  { id: 'MA-1', time: '09:30 AM', date: '06 Aug 2026', type: 'Trader invoice generated', trader: 'Sindhu Spice Traders', amount: 176000 },
  { id: 'MA-2', time: '11:05 AM', date: '06 Aug 2026', type: 'Fees paid', trader: 'Vardhman Spices', amount: 10400 },
  { id: 'MA-3', time: '08:05 AM', date: '06 Aug 2026', type: 'Rate band updated', trader: null, amount: null },
  { id: 'MA-4', time: '03:20 PM', date: '05 Aug 2026', type: 'Manual payment recorded', trader: 'Mahalaxmi Foods', amount: 3000 },
  { id: 'MA-5', time: '09:10 AM', date: '05 Aug 2026', type: 'Inspection completed', trader: 'Shree Ganesh Dry Fruits', amount: null },
  { id: 'MA-6', time: '10:00 AM', date: '01 Aug 2026', type: 'Report exported', trader: null, amount: null },
]

let circularSeq = 102
let circulars = [
  { id: 'CIR-2026-101', title: 'Ganesh Chaturthi Market Holiday', type: 'Holiday Notice', description: 'APMC Vashi market will remain closed on account of Ganesh Chaturthi.', effectiveDate: '27 Aug 2026', expiryDate: '27 Aug 2026', audience: 'All Roles', status: 'Published', publishedBy: currentManager.name, publishedDate: '04 Aug 2026' },
  { id: 'CIR-2026-100', title: 'Revised Gate Timings', type: 'Market Timing Update', description: 'Entry and Exit gate operating hours revised to 6:00 AM - 8:00 PM effective immediately.', effectiveDate: '10 Aug 2026', expiryDate: '', audience: 'Entry Gate Operator, Exit Gate Operator', status: 'Published', publishedBy: currentManager.name, publishedDate: '02 Aug 2026' },
  { id: 'CIR-2026-099', title: 'Fee Payment Reminder', type: 'General Announcement', description: 'Traders are reminded to clear outstanding fees dues before month-end closing.', effectiveDate: '05 Aug 2026', expiryDate: '31 Aug 2026', audience: 'Trader / Shopkeeper', status: 'Published', publishedBy: currentManager.name, publishedDate: '05 Aug 2026' },
]
const circularTypes = ['Holiday Notice', 'Market Timing Update', 'General Announcement', 'Emergency Notice']
const audiences = ['All Roles', 'Trader / Shopkeeper', 'Entry Gate Operator', 'Exit Gate Operator', 'Inspector', 'Accounts Officer']

let notifications = [
  { id: 'MN-1', title: 'Large Outstanding Collection', message: 'Shree Ganesh Dry Fruits has an outstanding fees of ₹19,710 for August 2026.', date: '06 Aug 2026', time: '09:00 AM', read: false, category: 'Finance' },
  { id: 'MN-2', title: 'Inspection Escalated', message: 'Case RC-2026-5499 (Mahalaxmi Foods) has been escalated for management review.', date: '03 Aug 2026', time: '03:45 PM', read: true, category: 'Inspection' },
  { id: 'MN-3', title: 'Monthly Closing Pending', message: 'August 2026 monthly closing is due by 05 Sep 2026.', date: '06 Aug 2026', time: '08:00 AM', read: false, category: 'Finance' },
  { id: 'MN-4', title: 'High Revenue Day', message: 'Today’s gate revenue exceeded the daily average by 18%.', date: '05 Aug 2026', time: '06:00 PM', read: true, category: 'Operations' },
  { id: 'MN-5', title: 'Commodity Rate Updated', message: 'Cashew W320 rate band updated to ₹780 – ₹860 per Kg.', date: '06 Aug 2026', time: '08:05 AM', read: false, category: 'Inspection' },
  { id: 'MN-6', title: 'Manual Payment Recorded', message: 'NEFT payment of ₹10,400 recorded for Vardhman Spices.', date: '06 Aug 2026', time: '11:05 AM', read: true, category: 'Finance' },
  { id: 'MN-7', title: 'Report Generated', message: 'Monthly Closing Report for July 2026 was exported.', date: '01 Aug 2026', time: '10:00 AM', read: true, category: 'Reports' },
]
const notificationCategories = ['Finance', 'Inspection', 'Operations', 'Reports', 'Announcements', 'Trader Onboarding']

/* ---------------------------------------------------------------------- */
/* Shared small helpers (per-file convention used throughout this portal) */
/* ---------------------------------------------------------------------- */

function Head({ title, children }) { const { language } = useApp(); return <div className="page-heading ops-head"><div><h1>{translateLabel(title, language)}</h1></div>{children && <div className="page-actions">{children}</div>}</div> }
function PanelTitle({ title, note }) { const { language } = useApp(); return <div className="panel-title"><div><h2>{translateLabel(title, language)}</h2><p>{note}</p></div></div> }
function Insight({ children, tone = 'positive' }) { const color = tone === 'positive' ? '#1f7a52' : tone === 'warning' ? '#b45309' : '#29647a'; const Icon = tone === 'warning' ? AlertTriangle : TrendingUp; return <p style={{ margin: '.15rem 0 .9rem', fontSize: '.78rem', color, fontWeight: 600, display: 'flex', alignItems: 'center', gap: '.4rem' }}><Icon size={14}/> {children}</p> }
function Kpi({ label, value, note, tone = 'teal', badge }) { const { language } = useApp(); return <article className={`ops-kpi ${tone}`} style={{ position: 'relative' }}>{badge && <span className="status" style={{ position: 'absolute', top: '.7rem', right: '.7rem', background: '#fff3d8', color: '#b45309' }}>{badge}</span>}<span>{translateLabel(label, language)}</span><strong style={{ fontFamily: "'Montserrat', sans-serif" }}>{value}</strong><small>{note}</small></article> }
function Toast({ message, onClose }) {
  useEffect(() => { const timer = setTimeout(onClose, 4000); return () => clearTimeout(timer) }, [message])
  return <div className="success-banner"><CheckCircle2 size={19}/><span style={{ flex: 1 }}>{message}</span><button onClick={onClose} aria-label="Dismiss" style={{ background: 'none', border: 0, cursor: 'pointer', color: 'inherit', padding: 0 }}><X size={16}/></button></div>
}
function Status({ children }) {
  const { language } = useApp()
  const tone = ['Paid', 'Matched', 'Generated', 'Published', 'Completed', 'Submitted', 'Read', 'Low', 'Excellent', 'Active', 'Approved by Management'].includes(children) ? { background: '#e3f4ea', color: '#1f7a52' }
    : ['Escalated', 'Short Payment', 'High', 'Rejected'].includes(children) ? { background: '#fbe4e0', color: '#a4402c' }
    : ['Pending', 'Draft', 'Unread', 'Info', 'Pending Approval'].includes(children) ? { background: '#e3f0f4', color: '#29647a' }
    : { background: '#fff3d8', color: '#b45309' }
  return <span className="status" style={tone}>{translateLabel(children, language)}</span>
}
function SectionHeading({ children }) { return <h2 style={{ fontSize: '1rem', color: '#28484e', margin: '1.4rem 0 .6rem', paddingLeft: '.1rem', borderLeft: '4px solid #15716e' }}><span style={{ marginLeft: '.5rem' }}>{children}</span></h2> }
function ChartStyles() { return <style>{'.mgmt-chart-bar{transition:opacity .15s ease,filter .15s ease}.mgmt-chart-bar:hover{opacity:.82}.mgmt-hover-col{transition:fill .15s ease}.mgmt-hover-col:hover{fill:#0f6d7812}.mgmt-tooltip{position:absolute;z-index:30;pointer-events:none;background:var(--surface,#fff);border:1px solid #e0ebe8;border-radius:10px;box-shadow:0 12px 30px rgba(15,45,53,.2);padding:.65rem .8rem;min-width:170px;font-size:.74rem;color:#294b52;animation:mgmtTipIn .12s ease-out}@keyframes mgmtTipIn{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}.mgmt-tooltip-title{font-weight:700;color:#15716e;margin-bottom:.35rem;font-size:.78rem}.mgmt-tooltip-row{display:flex;justify-content:space-between;gap:1rem;padding:.1rem 0}.mgmt-tooltip hr{border:0;border-top:1px solid #e6edeb;margin:.35rem 0}.mgmt-table-zebra tbody tr:nth-child(even){background:#f7fafa}'}</style> }

/* Shared hover-tooltip positioning: every chart renders inside a relatively */
/* positioned wrapper; hovering a bar/point/slice reports its content here.  */
function useHoverTip() {
  const ref = useRef(null)
  const [tip, setTip] = useState(null)
  const show = (event, title, rows) => {
    const rect = ref.current.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const flip = x > rect.width * 0.6
    setTip({ x: flip ? Math.max(4, x - 190) : x + 14, y: Math.max(0, y - 6), title, rows })
  }
  const hide = () => setTip(null)
  return { ref, tip, show, hide }
}
function ChartTooltip({ x, y, title, rows }) {
  return <div className="mgmt-tooltip" style={{ left: x, top: y }}>
    {title && <div className="mgmt-tooltip-title">{title}</div>}
    {rows.map((row, i) => row.divider ? <hr key={i}/> : <div className="mgmt-tooltip-row" key={i}><span>{row.label}</span><strong style={row.tone ? { color: row.tone } : undefined}>{row.value}</strong></div>)}
  </div>
}

const traderNames = traderBase.map((row) => row.name)
const inspectorNames = inspectorStats.map((row) => row.name)
const commodityNames = commodityData.map((row) => row.label)
const gateNames = ['Entry Gate 1', 'Entry Gate 2', 'Entry Gate 3', 'Exit Gate']
const monthNames = monthlyTrend.map((row) => row.month)

function FilterBar({ fields, values, onChange, onClear }) {
  return <div className="dashboard-filters">
    {fields.includes('market') && <label>Market<select value={values.market || 'All Markets'} onChange={(event) => onChange('market', event.target.value)}>{marketOptions.map((m) => <option key={m}>{m}</option>)}</select></label>}
    {fields.includes('daterange') && <DateRangeField value={values.daterange || 'All Time'} onChange={(value) => onChange('daterange', value)} custom={values.customRange} onCustomChange={(key, value) => onChange('customRange', { ...values.customRange, [key]: value })}/>}
    {fields.includes('month') && <label>Month<select value={values.month || 'All Months'} onChange={(event) => onChange('month', event.target.value)}><option>All Months</option>{monthNames.map((m) => <option key={m}>{m}</option>)}</select></label>}
    {fields.includes('fy') && <label>Financial Year<select value={values.fy || 'FY 2026-27'} onChange={(event) => onChange('fy', event.target.value)}><option>FY 2026-27</option><option>FY 2025-26</option></select></label>}
    {fields.includes('commodity') && <label>Commodity<select value={values.commodity || 'All Commodities'} onChange={(event) => onChange('commodity', event.target.value)}><option>All Commodities</option>{commodityNames.map((c) => <option key={c}>{c}</option>)}</select></label>}
    {fields.includes('trader') && <label>Trader<select value={values.trader || 'All Traders'} onChange={(event) => onChange('trader', event.target.value)}><option>All Traders</option>{traderNames.map((t) => <option key={t}>{t}</option>)}</select></label>}
    {fields.includes('inspector') && <label>Inspector<select value={values.inspector || 'All Inspectors'} onChange={(event) => onChange('inspector', event.target.value)}><option>All Inspectors</option>{inspectorNames.map((i) => <option key={i}>{i}</option>)}</select></label>}
    {fields.includes('gate') && <label>Gate<select value={values.gate || 'All Gates'} onChange={(event) => onChange('gate', event.target.value)}><option>All Gates</option>{gateNames.map((g) => <option key={g}>{g}</option>)}</select></label>}
    {fields.includes('status') && <label>Status<select value={values.status || 'All Statuses'} onChange={(event) => onChange('status', event.target.value)}><option>All Statuses</option><option>Pending</option><option>Partial</option><option>Paid</option></select></label>}
    <label className="filter-actions"><button className="button secondary" onClick={onClear}>Clear Filters</button></label>
  </div>
}

function smoothPath(coords) {
  if (coords.length < 2) return ''
  if (coords.length === 2) return `M ${coords[0].x} ${coords[0].y} L ${coords[1].x} ${coords[1].y}`
  let d = `M ${coords[0].x} ${coords[0].y}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i === 0 ? 0 : i - 1], p1 = coords[i], p2 = coords[i + 1], p3 = coords[i + 2 >= coords.length ? i + 1 : i + 2]
    const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

function LineChart({ series, height = 230, showMoM = true }) {
  const { ref, tip, show, hide } = useHoverTip()
  const [hoverIndex, setHoverIndex] = useState(null)
  const width = 640
  const padding = { top: 22, right: 20, bottom: 30, left: 20 }
  const w = width - padding.left - padding.right
  const h = height - padding.top - padding.bottom
  const labels = series[0].points.map((p) => p.label)
  const gridLines = [0, 0.25, 0.5, 0.75, 1]
  const slot = labels.length > 1 ? w / (labels.length - 1) : 0
  const seriesCoords = series.map((s) => { const max = Math.max(...s.points.map((p) => p.value)) || 1; return s.points.map((p, i) => ({ x: padding.left + i * slot, y: padding.top + h - (p.value / max) * h, value: p.value, label: p.label })) })
  return <div ref={ref} className="mgmt-chart-wrap" style={{ position: 'relative' }} onMouseLeave={() => { hide(); setHoverIndex(null) }}>
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto' }} className="mgmt-chart">
      {gridLines.map((g) => <line key={g} x1={padding.left} x2={width - padding.right} y1={padding.top + h * (1 - g)} y2={padding.top + h * (1 - g)} stroke="#e6edeb" strokeDasharray="4 4"/>)}
      {hoverIndex !== null && <line x1={padding.left + hoverIndex * slot} x2={padding.left + hoverIndex * slot} y1={padding.top} y2={padding.top + h} stroke="#c7d6d3" strokeWidth="1"/>}
      {series.map((s, si) => <g key={s.name}>
        <path d={smoothPath(seriesCoords[si])} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        {seriesCoords[si].map((c, i) => <circle key={c.label} cx={c.x} cy={c.y} r={hoverIndex === i ? 5.5 : 3.5} fill={s.color} style={{ transition: 'r .15s ease' }}/>)}
      </g>)}
      {labels.map((label, i) => {
        const x = padding.left + i * slot
        const rows = []
        series.forEach((s) => rows.push({ label: s.name, value: typeof s.points[i].value === 'number' && s.points[i].value > 9999 ? money(s.points[i].value) : String(s.points[i].value) }))
        if (showMoM && i > 0) { const prev = series[0].points[i - 1].value; const cur = series[0].points[i].value; const change = prev ? ((cur - prev) / prev) * 100 : 0; rows.push({ divider: true }); rows.push({ label: `${series[0].name} vs ${labels[i - 1]}`, value: pct(change), tone: change >= 0 ? '#1f7a52' : '#a4402c' }) }
        return <g key={label}>
          <rect className="mgmt-hover-col" x={x - slot / 2} y={padding.top} width={slot || w} height={h} fill="transparent" onMouseMove={(event) => { show(event, label, rows); setHoverIndex(i) }}/>
          <text x={x} y={height - 8} fontSize="10" textAnchor="middle" fill="#7b8b8b">{label}</text>
        </g>
      })}
    </svg>
    {tip && <ChartTooltip x={tip.x} y={tip.y} title={tip.title} rows={tip.rows}/>}
    <div style={{ display: 'flex', gap: '1.2rem', flexWrap: 'wrap', marginTop: '.5rem' }}>{series.map((s, si) => <span key={s.name} style={{ display: 'flex', alignItems: 'center', gap: '.4rem', fontSize: '.74rem', color: '#506b6f' }}><i style={{ width: 10, height: 10, borderRadius: 2, background: s.color, display: 'inline-block' }}/>{s.name} <strong style={{ color: '#294b52' }}>{(() => { const v = seriesCoords[si][seriesCoords[si].length - 1].value; return v > 9999 ? money(v) : v })()}</strong></span>)}</div>
    <small style={{ display: 'block', marginTop: '.3rem', color: '#8a9999', fontSize: '.66rem' }}>Each line is scaled to its own monthly maximum to compare trend shape · hover any month for exact values{showMoM ? ' and month-over-month change' : ''}.</small>
  </div>
}

function BarChart({ data, maxHeight = 160, tooltip, color = palette.revenue }) {
  const { ref, tip, show, hide } = useHoverTip()
  const max = Math.max(...data.map((d) => d.value)) || 1
  return <div ref={ref} className="mgmt-chart-wrap" style={{ position: 'relative' }} onMouseLeave={hide}>
    <div className="mgmt-chart" style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', height: maxHeight + 40, padding: '0 .5rem' }}>
      {data.map((d) => <div key={d.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '.35rem', flex: 1 }}>
        <div className="mgmt-chart-bar" onMouseMove={(event) => show(event, d.label, tooltip ? tooltip(d) : [{ label: 'Value', value: d.value > 9999 ? money(d.value) : d.value }])} style={{ width: '100%', maxWidth: 52, height: `${Math.max(4, (d.value / max) * maxHeight)}px`, background: color, borderRadius: '4px 4px 0 0' }}/>
        <small style={{ fontSize: '.68rem', color: '#7b8b8b', textAlign: 'center' }}>{d.label}</small>
      </div>)}
    </div>
    {tip && <ChartTooltip x={tip.x} y={tip.y} title={tip.title} rows={tip.rows}/>}
  </div>
}

function HorizontalBarChart({ data, tooltip, color = palette.revenue }) {
  const { ref, tip, show, hide } = useHoverTip()
  const max = Math.max(...data.map((d) => d.value)) || 1
  return <div ref={ref} className="mgmt-chart-wrap" style={{ position: 'relative' }} onMouseLeave={hide}>
    <div className="mgmt-chart" style={{ display: 'grid', gap: '.65rem' }}>
      {data.map((d) => <div key={d.label} style={{ display: 'grid', gridTemplateColumns: '110px 1fr auto', alignItems: 'center', gap: '.6rem' }}>
        <span style={{ fontSize: '.75rem', color: '#506b6f' }}>{d.label}</span>
        <div style={{ background: '#eef4f2', borderRadius: 4, overflow: 'hidden', height: 16 }}><div className="mgmt-chart-bar" onMouseMove={(event) => show(event, d.label, tooltip ? tooltip(d) : [{ label: 'Value', value: d.value }])} style={{ width: `${(d.value / max) * 100}%`, height: '100%', background: color }}/></div>
        <strong style={{ fontSize: '.75rem', color: '#294b52' }}>{d.value}</strong>
      </div>)}
    </div>
    {tip && <ChartTooltip x={tip.x} y={tip.y} title={tip.title} rows={tip.rows}/>}
  </div>
}

function polarToCartesian(cx, cy, r, angleDeg) { const a = (angleDeg - 90) * Math.PI / 180; return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) } }
function arcPath(cx, cy, r, startAngle, endAngle) { const start = polarToCartesian(cx, cy, r, endAngle); const end = polarToCartesian(cx, cy, r, startAngle); const largeArc = endAngle - startAngle <= 180 ? 0 : 1; return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z` }
function PieChart({ data, size = 150, donut = false, centerLabel, tooltip }) {
  const { ref, tip, show, hide } = useHoverTip()
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1
  const r = size / 2
  let cursor = 0
  const slices = data.map((d) => { const start = (cursor / total) * 360; cursor += d.value; const end = (cursor / total) * 360; return { ...d, start, end } })
  return <div ref={ref} className="mgmt-chart-wrap" style={{ position: 'relative', display: 'flex', gap: '1.2rem', alignItems: 'center', flexWrap: 'wrap' }} onMouseLeave={hide}>
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mgmt-chart">
        {slices.map((s) => <path className="mgmt-chart-bar" key={s.label} d={arcPath(r, r, r, s.start, s.end)} fill={s.color} onMouseMove={(event) => show(event, s.label, tooltip ? tooltip(s, total) : [{ label: 'Value', value: money(s.value) }])}/>)}
        {donut && <circle cx={r} cy={r} r={r * 0.56} fill="var(--surface, #fff)"/>}
      </svg>
      {donut && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', pointerEvents: 'none' }}><div><strong style={{ display: 'block', fontSize: '1.1rem', color: '#234a52' }}>{centerLabel ?? total}</strong><small style={{ fontSize: '.6rem', color: '#8a9999' }}>Total</small></div></div>}
    </div>
    <div style={{ display: 'grid', gap: '.45rem' }}>{data.map((d) => <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: '.5rem', fontSize: '.78rem' }}><i style={{ width: 10, height: 10, borderRadius: 2, background: d.color, display: 'inline-block' }}/><span>{d.label}</span><strong style={{ marginLeft: 'auto' }}>{Math.round((d.value / total) * 100)}%</strong></div>)}</div>
    {tip && <ChartTooltip x={tip.x} y={tip.y} title={tip.title} rows={tip.rows}/>}
  </div>
}

function ScrollModal({ title, eyebrow, subtitle, close, children, actions, maxWidth = '900px' }) {
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal" style={{ maxWidth }}><button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="modal-pass-head"><div><p>{eyebrow}</p><h2>{title}</h2><span>{subtitle}</span></div></div>
    <div style={{ padding: '0 1.4rem 1.4rem', display: 'grid', gap: '1rem' }}>{children}</div>
    <div className="modal-actions">{actions || <button className="button primary" onClick={close}>Close</button>}</div>
  </section></div>
}

function AttentionCard({ trader, outstanding, caseCount, status, onView }) {
  return <div style={{ background: palette.attentionBg, border: `1px solid ${palette.attentionBorder}`, borderRadius: 10, padding: '1rem', display: 'grid', gap: '.5rem' }}>
    <strong style={{ color: '#7a2e22', fontSize: '.92rem' }}>{trader}</strong>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.76rem', color: '#8a4a3d' }}><span>Outstanding</span><strong>{money(outstanding)}</strong></div>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.76rem', color: '#8a4a3d' }}><span>Inspection Cases</span><strong>{caseCount}</strong></div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '.76rem', color: '#8a4a3d' }}><span>Status</span><Status>{status}</Status></div>
    <button className="button secondary" style={{ justifySelf: 'start' }} onClick={onView}><Eye size={14}/> View</button>
  </div>
}

function WarningCard({ trader, reason, pendingDays, riskLevel }) {
  return <div style={{ background: palette.warningBg, border: `1px solid ${palette.warningBorder}`, borderRadius: 10, padding: '1rem', display: 'grid', gap: '.45rem' }}>
    <strong style={{ color: '#7a5a12', fontSize: '.92rem' }}>{trader}</strong>
    <span style={{ fontSize: '.74rem', color: '#8a6a2f' }}>{reason}</span>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.76rem', color: '#8a6a2f' }}><span>Pending Days</span><strong>{pendingDays}</strong></div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '.76rem', color: '#8a6a2f' }}><span>Risk Level</span><Status>{riskLevel}</Status></div>
  </div>
}

/* ---------------------------------------------------------------------- */
/* 1. Dashboard                                                           */
/* ---------------------------------------------------------------------- */

export function ManagementDashboard() {
  const entryFees = useEntryFees()
  const entryFeeTotal = entryFees.reduce((sum, row) => sum + row.amount, 0)
  const [filters, setFilters] = useState({ daterange: 'Today', market: 'All Markets', month: 'All Months', fy: 'FY 2026-27', duration: 'Last 6 Months' })
  const [profile, setProfile] = useState(null)
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const clear = () => setFilters({ daterange: 'Today', market: 'All Markets', month: 'All Months', fy: 'FY 2026-27', duration: 'Last 6 Months' })
  const trend = sliceTrend(monthlyTrend, filters.duration)
  const revenueSeries = [
    { name: 'Revenue', color: palette.revenue, points: trend.map((row) => ({ label: row.month.split(' ')[0], value: row.revenue })) },
    { name: 'Fees Collected', color: palette.fees, points: trend.map((row) => ({ label: row.month.split(' ')[0], value: row.fees })) },
    { name: 'Outstanding Collection', color: palette.outstanding, points: trend.map((row) => ({ label: row.month.split(' ')[0], value: row.outstanding })) },
  ]
  return <section>
    <ChartStyles/>
    <Head title="Management Dashboard" description={`Executive overview · ${filters.fy}`}/>
    <FilterBar fields={['market', 'daterange', 'month', 'fy']} values={filters} onChange={update} onClear={clear}/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Today's Transactions" value={String(todaySnapshot.transactions).padStart(2, '0')} note="Invoices generated today"/>
      <Kpi label="Today's Revenue" value={money(todaySnapshot.revenue)} note="Generated invoices today"/>
      <Kpi label="Today's Fees Collection" value={money(todaySnapshot.feesCollected)} note="Payments received today"/>
      <Kpi label="Outstanding Collection" value={money(currentMonth.outstanding)} note="Across all traders this month"/>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginTop: '.75rem' }}>
      <Kpi label="Active Licensed Traders" value={String(traderBase.length).padStart(2, '0')} note="Currently active in the market"/>
      <Kpi label="Today's Gate Entries" value={String(todaySnapshot.entryVehicles).padStart(2, '0')} note="Vehicles entered today"/>
      <Kpi label="Today's Gate Exits" value={String(todaySnapshot.exitVehicles).padStart(2, '0')} note="Vehicles exited today"/>
      <Kpi label="Pending Inspection Cases" value={String(inspectionTotals.pending).padStart(2, '0')} note="Awaiting inspector review"/>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginTop: '.75rem' }}>
      <Kpi label="Goods Entry Fee Collection" value={money(entryFeeTotal)} note={`${entryFees.length} receipts tracked · ₹150 each`} tone="gold"/>
      <Kpi label="Entry Fee Payment Mix" value={`${entryFees.filter((row) => row.method === 'Cash').length} Cash / ${entryFees.filter((row) => row.method === 'QR').length} QR`} note="Cash vs QR collections"/>
    </div>

    <article className="panel" style={{ marginTop: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
        <PanelTitle title="Revenue Trend" note="Monthly revenue, fees collected and outstanding collection"/>
        <label style={{ fontSize: '.72rem', color: '#637b7e', fontWeight: 600 }}>Duration<select value={filters.duration} onChange={(event) => update('duration', event.target.value)} style={{ marginLeft: '.5rem', border: '1px solid #d8e2df', borderRadius: 6, padding: '.3rem .5rem', background: 'transparent' }}>{durationOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
      </div>
      <Insight tone="positive">Revenue increased by {pct(revenueGrowthPct)} compared to {previousMonth.month}.</Insight>
      <LineChart series={revenueSeries}/>
    </article>

    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Commodity-wise Transactions" note="Sales value by commodity, current month"/><BarChart data={commodityData} tooltip={(d) => [{ label: 'Vehicle Loads', value: d.vehicles }, { label: 'Sales', value: money(d.value) }, { label: 'Average Rate', value: `${money(d.avgRate)}/${d.unit}` }, { label: 'Contribution', value: `${Math.round((d.value / commodityTotal) * 100)}%` }]}/></article>
      <article className="panel"><PanelTitle title="Revenue Distribution" note="Market fee, government fee and outstanding"/><PieChart data={revenueDistribution} tooltip={(d, total) => [{ label: 'Amount', value: money(d.value) }, { label: 'Percentage', value: `${Math.round((d.value / total) * 100)}%` }, { label: 'Collection Type', value: d.type }]}/></article>
    </div>

    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Gate-wise Transactions" note="Vehicle movement by gate, current month"/><HorizontalBarChart data={[...entryGateMonthly, { label: 'Exit Gate', value: exitTransactionsMonthly }]}/></article>
      <article className="panel">
        <PanelTitle title="Inspection Status" note="Case outcomes across the market"/>
        <Insight tone={inspectionPendingChangePct <= 0 ? 'positive' : 'warning'}>Pending inspections {inspectionPendingChangePct <= 0 ? 'reduced' : 'increased'} by {Math.abs(inspectionPendingChangePct).toFixed(0)}% compared to previous month.</Insight>
        <PieChart data={inspectionStatusData} donut centerLabel={inspectionTotals.resolved + inspectionTotals.pending + inspectionTotals.escalated} tooltip={(d, total) => [{ label: 'Status', value: d.label }, { label: 'Count', value: d.value }, { label: 'Percentage', value: `${Math.round((d.value / total) * 100)}%` }]}/>
      </article>
    </div>

    <article className="panel">
      <PanelTitle title="Top Traders" note="Ranked by sales value, current month"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Sales</th><th>Fees</th><th>Outstanding</th><th>Status</th></tr></thead><tbody>{topTraders.map((row) => <tr key={row.name}><td>{row.name}</td><td>{money(row.sales)}</td><td>{money(row.fees)}</td><td>{money(row.outstanding)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>

    <article className="panel">
      <PanelTitle title="High Attention Traders" note="Flagged by outstanding payments, inspections or escalations"/>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '.8rem' }}>{highAttentionTraders.map((row) => <AttentionCard key={row.name} trader={row.name} outstanding={row.outstanding} caseCount={row.caseCount} status={row.status} onView={() => setProfile(row.name)}/>)}</div>
    </article>

    <article className="panel">
      <PanelTitle title="Recent Activities" note="Latest activity across the entire portal"/>
      <div className="timeline">{activityRows.map((row) => <div key={row.id}>
        <i className="dot blue"/>
        <div style={{ display: 'grid', gridTemplateColumns: '78px 1fr auto', gap: '.6rem', alignItems: 'baseline' }}>
          <strong style={{ fontSize: '.68rem', color: '#8a9999', fontWeight: 600 }}>{row.time}</strong>
          <strong>{row.type}{row.trader && <> · {row.trader}</>}</strong>
          {row.amount != null && <strong style={{ color: '#294b52' }}>{money(row.amount)}</strong>}
        </div>
        <span>{row.date}</span>
      </div>)}</div>
    </article>
    {profile && <TraderProfileModal name={profile} close={() => setProfile(null)}/>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 1B. Trader Approval                                                    */
/* ---------------------------------------------------------------------- */

export function TraderApproval() {
  const traders = useTraders()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [details, setDetails] = useState(null)
  const [actionRow, setActionRow] = useState(null)
  const [remarks, setRemarks] = useState('')
  const [message, setMessage] = useState('')
  const pending = traders.filter((row) => row.status === 'Pending Approval')
  const filtered = traders.filter((row) => `${row.name} ${row.license}`.toLowerCase().includes(search.toLowerCase()) && (statusFilter === 'All Statuses' || row.status === statusFilter))
  const notify = (title, message) => { notifications = [{ id: `MN-${notifications.length + 1}`, title, message, date: todayLabel(), time: '12:00 PM', read: false, category: 'Trader Onboarding' }, ...notifications] }
  const approve = (row) => {
    setTraderStatus(row.id, 'Approved by Management')
    notify('Trader Approved', `${row.name} has been approved. Super Admin can now activate login.`)
    pushApprovalEvent(`${row.name} has been approved by Management. Activate login to complete onboarding.`)
    setMessage(`${row.name} approved. Super Admin has been notified to activate login.`)
  }
  const openAction = (row, mode) => { setActionRow({ row, mode }); setRemarks('') }
  const submitAction = () => {
    const { row, mode } = actionRow
    if (mode === 'reject') {
      setTraderStatus(row.id, 'Rejected', { remarks: remarks.trim() })
      notify('Trader Rejected', `${row.name}'s application has been rejected.${remarks.trim() ? ` Reason: ${remarks.trim()}` : ''}`)
      pushApprovalEvent(`${row.name}'s trader application has been rejected by Management.`)
      setMessage(`${row.name} rejected.`)
    } else {
      setTraderStatus(row.id, 'Changes Requested', { remarks: remarks.trim() })
      notify('Changes Requested', `${row.name}'s application returned to Super Admin for changes.`)
      pushApprovalEvent(`Management requested changes on ${row.name}'s application: ${remarks.trim() || 'see remarks'}.`)
      setMessage(`Changes requested for ${row.name}. Returned to Super Admin.`)
    }
    setActionRow(null)
  }
  return <section>
    <Head title="Trader Approval" description="Review trader applications created by Super Admin. Approved traders are handed back for login activation."/>
    {message && <Toast message={message} onClose={() => setMessage('')}/>}
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Pending Approvals" value={String(pending.length).padStart(2, '0')} note="Awaiting your review" badge={pending.length > 0 ? 'Action Needed' : undefined}/>
      <Kpi label="Approved by Management" value={String(traders.filter((r) => r.status === 'Approved by Management').length).padStart(2, '0')} note="Awaiting login activation"/>
      <Kpi label="Active Traders" value={String(traders.filter((r) => r.status === 'Active').length).padStart(2, '0')} note="Fully onboarded"/>
      <Kpi label="Rejected / Changes Requested" value={String(traders.filter((r) => r.status === 'Rejected' || r.status === 'Changes Requested').length).padStart(2, '0')} note="Returned to Super Admin"/>
    </div>
    <article className="panel">
      <div className="filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search trader or license number" value={search} onChange={(event) => setSearch(event.target.value)}/></label>
        <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All Statuses</option><option>Pending Approval</option><option>Approved by Management</option><option>Active</option><option>Changes Requested</option><option>Rejected</option></select></label>
        <button className="button secondary" onClick={() => { setSearch(''); setStatusFilter('All Statuses') }}>Clear Filters</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader Name</th><th>License Number</th><th>Business Type</th><th>Application Date</th><th>Documents Submitted</th><th>Assigned Officer</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.license}</td><td>{row.businessType}</td><td>{row.applicationDate}</td><td>{row.documents.length}</td><td>{row.assignedOfficer}</td><td><Status>{row.status}</Status></td><td className="table-actions">
        <button title="View Details" onClick={() => setDetails(row)}><Eye size={15}/></button>
        {row.status === 'Pending Approval' && <>
          <button title="Approve" onClick={() => approve(row)}>Approve</button>
          <button title="Reject" onClick={() => openAction(row, 'reject')}>Reject</button>
          <button title="Request Changes" onClick={() => openAction(row, 'changes')}>Request Changes</button>
        </>}
      </td></tr>)}</tbody></table></div>
    </article>
    {details && <ScrollModal eyebrow="APMC MANAGEMENT · TRADER APPLICATION" title={details.name} subtitle={`${details.license} · ${details.businessType}`} close={() => setDetails(null)}>
      <div className="verification-groups">
        <section className="verify-group"><h3>Business Information</h3><div className="read-only"><span>Business Name</span><strong>{details.business}</strong></div><div className="read-only"><span>Business Type</span><strong>{details.businessType}</strong></div><div className="read-only"><span>GSTIN</span><strong>{details.gstin}</strong></div><div className="read-only"><span>PAN</span><strong>{details.pan}</strong></div><div className="read-only"><span>Category</span><strong>{details.category}</strong></div></section>
        <section className="verify-group"><h3>Shop Information</h3><div className="read-only"><span>Market</span><strong>{details.market}</strong></div><div className="read-only"><span>Shop Number</span><strong>{details.shop}</strong></div><div className="read-only"><span>Address</span><strong>{details.address}</strong></div></section>
      </div>
      <article className="panel"><PanelTitle title="Contact Details" note="Read-only"/><div className="read-only"><span>Mobile</span><strong>{details.mobile}</strong></div><div className="read-only"><span>Email</span><strong>{details.email || '—'}</strong></div></article>
      <article className="panel"><PanelTitle title="Commodity Details" note="Commodities dealt in"/><div className="read-only"><span>Commodities</span><strong>{details.commodities}</strong></div></article>
      <article className="panel"><PanelTitle title="Uploaded Documents" note="Submitted with application"/>{details.documents.length ? details.documents.map((doc) => <div className="document-row" key={doc}><span><strong>{doc}</strong></span></div>) : <p className="muted">No documents uploaded yet.</p>}</article>
      {details.remarks && <div className="alert warning"><AlertTriangle size={17}/><span>{details.remarks}</span></div>}
    </ScrollModal>}
    {actionRow && <ScrollModal eyebrow="APMC MANAGEMENT · TRADER APPROVAL" title={actionRow.mode === 'reject' ? `Reject ${actionRow.row.name}?` : `Request Changes — ${actionRow.row.name}`} subtitle="This is logged and visible to Super Admin." close={() => setActionRow(null)} actions={<><button className="button secondary" onClick={() => setActionRow(null)}>Cancel</button><button className="button primary" onClick={submitAction}>{actionRow.mode === 'reject' ? 'Confirm Rejection' : 'Send Back for Changes'}</button></>}>
      <label className="field" style={{ gridColumn: '1 / -1' }}><span>Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder={actionRow.mode === 'reject' ? 'Reason for rejection' : 'What needs to be corrected'}/></label>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 2. Market Operations                                                   */
/* ---------------------------------------------------------------------- */

export function MarketOperations() {
  const [filters, setFilters] = useState({ daterange: 'Today', market: 'All Markets', gate: 'All Gates', duration: 'Last 6 Months' })
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const clear = () => setFilters({ daterange: 'Today', market: 'All Markets', gate: 'All Gates', duration: 'Last 6 Months' })
  const entryTrendSliced = sliceTrend(entryTrend, filters.duration)
  const exitTrendSliced = sliceTrend(exitTrend, filters.duration)
  const entryTrendSeries = [{ name: 'Entry Vehicles', color: palette.revenue, points: entryTrendSliced.map((row) => ({ label: row.month.split(' ')[0], value: row.value })) }]
  const exitTrendSeries = [{ name: 'Exit Vehicles', color: palette.outstanding, points: exitTrendSliced.map((row) => ({ label: row.month.split(' ')[0], value: row.value })) }]
  return <section>
    <ChartStyles/>
    <Head title="Market Operations" description="Read-only monitoring of gate-wise vehicle movement. Entry Gate and Exit Gate are independent operations and are never combined."/>
    <FilterBar fields={['market', 'gate', 'daterange']} values={filters} onChange={update} onClear={clear}/>

    <SectionHeading>Entry Operations</SectionHeading>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Today's Entry Vehicles" value={String(todaySnapshot.entryVehicles).padStart(2, '0')} note="All entry gates"/>
      <Kpi label="Entry Gate 1" value={String(entryGateToday[0].value).padStart(2, '0')} note="Vehicles today"/>
      <Kpi label="Entry Gate 2" value={String(entryGateToday[1].value).padStart(2, '0')} note="Vehicles today"/>
      <Kpi label="Entry Gate 3" value={String(entryGateToday[2].value).padStart(2, '0')} note="Vehicles today"/>
    </div>
    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Entry Commodity Volume" note="Current month, by commodity (bags/loads)"/><BarChart data={entryCommodityVolume} color={palette.revenue}/></article>
      <article className="panel"><PanelTitle title="Entry Trend" note="Vehicles entered"/><LineChart series={entryTrendSeries} showMoM={false}/></article>
    </div>

    <SectionHeading>Exit Operations</SectionHeading>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Today's Exit Vehicles" value={String(todaySnapshot.exitVehicles).padStart(2, '0')} note="All exit gates"/>
      <Kpi label="Exit Gate 1" value={String(exitGateToday[0].value).padStart(2, '0')} note="Vehicles today"/>
      <Kpi label="Exit Gate 2" value={String(exitGateToday[1].value).padStart(2, '0')} note="Vehicles today"/>
      <Kpi label="Exit Gate 3" value={String(exitGateToday[2].value).padStart(2, '0')} note="Vehicles today"/>
    </div>
    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Exit Commodity Volume" note="Current month, by commodity (bags/loads)"/><BarChart data={exitCommodityVolume} color={palette.outstanding}/></article>
      <article className="panel"><PanelTitle title="Exit Trend" note="Vehicles exited"/><LineChart series={exitTrendSeries} showMoM={false}/></article>
    </div>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 3. Trader Monitoring                                                   */
/* ---------------------------------------------------------------------- */

export function TraderMonitoring() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All Statuses')
  const [sort, setSort] = useState({ key: 'name', dir: 1 })
  const [profile, setProfile] = useState(null)
  const toggleSort = (key) => setSort((current) => ({ key, dir: current.key === key ? -current.dir : 1 }))
  const rows = traderBase.map((row) => ({ ...row, outstanding: traderFinance[row.name].outstanding, status: traderFinance[row.name].status }))
    .filter((row) => `${row.name} ${row.license}`.toLowerCase().includes(search.toLowerCase()) && (status === 'All Statuses' || row.status === status))
    .sort((a, b) => { const va = a[sort.key], vb = b[sort.key]; return typeof va === 'number' ? (va - vb) * sort.dir : String(va).localeCompare(String(vb)) * sort.dir })
  const sortArrow = (key) => sort.key === key ? (sort.dir === 1 ? ' ▲' : ' ▼') : ''
  return <section>
    <Head title="Trader Monitoring" description="Search any trader for a complete, read-only 360-degree profile."/>
    <article className="panel">
      <div className="filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search trader or license number" value={search} onChange={(event) => setSearch(event.target.value)}/></label>
        <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option>All Statuses</option><option>Pending</option><option>Partial</option><option>Paid</option></select></label>
        <button className="button secondary" onClick={() => { setSearch(''); setStatus('All Statuses') }}>Clear Filters</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr>
        <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('name')}>Trader{sortArrow('name')}</th>
        <th>License Number</th><th>Category</th>
        <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('outstanding')}>Outstanding{sortArrow('outstanding')}</th>
        <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('status')}>Status{sortArrow('status')}</th>
        <th>Actions</th>
      </tr></thead><tbody>{rows.map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.license}</td><td>{row.category}</td><td>{money(row.outstanding)}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="View Profile" onClick={() => setProfile(row.name)}><Eye size={15}/></button></td></tr>)}</tbody></table></div>
    </article>
    {profile && <TraderProfileModal name={profile} close={() => setProfile(null)}/>}
  </section>
}

function TraderProfileModal({ name, close }) {
  const base = traderBase.find((row) => row.name === name)
  const fin = traderFinance[name]
  return <ScrollModal eyebrow="APMC VASHI · TRADER PROFILE" title={name} subtitle={`${base.license} · ${base.category}`} close={close}>
    <div className="verification-groups">
      <section className="verify-group"><h3>Basic Information</h3><div className="read-only"><span>License Number</span><strong>{base.license}</strong></div><div className="read-only"><span>Shop Number</span><strong>{base.shop}</strong></div><div className="read-only"><span>Mobile</span><strong>{base.mobile}</strong></div><div className="read-only"><span>GST</span><strong>{base.gstin}</strong></div><div className="read-only"><span>Trader Category</span><strong>{base.category}</strong></div></section>
      <section className="verify-group"><h3>Fees Statements &amp; Outstanding</h3><div className="read-only"><span>Statement Number</span><strong>{fin.statementNumber}</strong></div><div className="read-only"><span>Sales</span><strong>{money(fin.sales)}</strong></div><div className="read-only"><span>Fees</span><strong>{money(fin.fees)}</strong></div><div className="read-only"><span>Outstanding Balance</span><strong>{money(fin.outstanding)}</strong></div><div className="read-only"><span>Status</span><strong><Status>{fin.status}</Status></strong></div></section>
    </div>
    <article className="panel"><PanelTitle title="Entry Gate History" note="Read-only"/><div className="table-wrap"><table className="data-table"><thead><tr><th>DMT</th><th>Vehicle</th><th>Commodity</th><th>Gate</th><th>Date</th></tr></thead><tbody>{traderGateHistory[name].map((row) => <tr key={row.dmt}><td>{row.dmt}</td><td>{row.vehicle}</td><td>{row.commodity}</td><td>{row.gate}</td><td>{row.date}</td></tr>)}</tbody></table></div></article>
    <article className="panel"><PanelTitle title="Exit Gate History" note="Read-only"/><div className="table-wrap"><table className="data-table"><thead><tr><th>Register No.</th><th>Vehicle</th><th>Purchaser</th><th>Gate</th><th>Date</th></tr></thead><tbody>{traderExitHistory[name].map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.vehicle}</td><td>{row.purchaser}</td><td>{row.gate}</td><td>{row.date}</td></tr>)}</tbody></table></div></article>
    <article className="panel"><PanelTitle title="Invoices Generated" note="Read-only"/><div className="table-wrap"><table className="data-table"><thead><tr><th>Invoice No</th><th>Date</th><th>Commodity</th><th>Amount</th><th>Status</th></tr></thead><tbody>{traderInvoices[name].map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.date}</td><td>{row.commodity}</td><td>{money(row.amount)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div></article>
    <article className="panel"><PanelTitle title="Inspection History" note="Read-only"/><div className="table-wrap"><table className="data-table"><thead><tr><th>Visit No.</th><th>Date</th><th>Commodity</th><th>Status</th><th>Notes</th></tr></thead><tbody>{traderInspectionHistory[name].map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.date}</td><td>{row.commodity}</td><td><Status>{row.status}</Status></td><td>{row.notes}</td></tr>)}</tbody></table></div></article>
    <article className="panel"><PanelTitle title="Commodity-wise Sales Summary" note="Read-only"/><div className="table-wrap"><table className="data-table"><thead><tr><th>Commodity</th><th>Quantity</th><th>Value</th></tr></thead><tbody>{traderCommoditySummary[name].map((row) => <tr key={row.commodity}><td>{row.commodity}</td><td>{row.quantity}</td><td>{money(row.value)}</td></tr>)}</tbody></table></div></article>
    <article className="panel"><PanelTitle title="Recent Activity Timeline" note="Read-only"/><div className="timeline">
      <div><i className="dot blue"/><strong>Invoice {traderInvoices[name][0].id} generated</strong><span>{traderInvoices[name][0].date}</span></div>
      <div><i className="dot green"/><strong>Field visit {traderInspectionHistory[name][0].id} · {traderInspectionHistory[name][0].status}</strong><span>{traderInspectionHistory[name][0].date}</span></div>
      <div><i className="dot amber"/><strong>Fees statement {fin.statementNumber} · {fin.status}</strong><span>Current month</span></div>
    </div></article>
  </ScrollModal>
}

/* ---------------------------------------------------------------------- */
/* 4. Inspection Monitoring                                               */
/* ---------------------------------------------------------------------- */

export function InspectionMonitoring() {
  const [filters, setFilters] = useState({ daterange: 'All Time', market: 'All Markets', commodity: 'All Commodities', trader: 'All Traders', inspector: 'All Inspectors', status: 'All Statuses' })
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const clear = () => setFilters({ daterange: 'All Time', market: 'All Markets', commodity: 'All Commodities', trader: 'All Traders', inspector: 'All Inspectors', status: 'All Statuses' })
  const visitRows = Object.entries(traderInspectionHistory).flatMap(([trader, rows]) => rows.map((row) => ({ ...row, trader })))
    .filter((row) => (filters.commodity === 'All Commodities' || row.commodity === filters.commodity) && (filters.trader === 'All Traders' || row.trader === filters.trader) && (filters.inspector === 'All Inspectors' || row.inspector === filters.inspector) && (filters.status === 'All Statuses' || row.status === filters.status) && matchesDateRange(row.date, filters.daterange, filters.customRange))
  return <section>
    <ChartStyles/>
    <Head title="Inspection Monitoring" description="Read-only monitoring of inspector activity and case outcomes."/>
    <FilterBar fields={['market', 'daterange', 'commodity', 'trader', 'inspector', 'status']} values={filters} onChange={update} onClear={clear}/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Total Visits" value={String(inspectionTotals.visits).padStart(2, '0')} note="Field visits recorded"/>
      <Kpi label="Pending Cases" value={String(inspectionTotals.pending).padStart(2, '0')} note="Inspection cases open"/>
      <Kpi label="Escalated Cases" value={String(inspectionTotals.escalated).padStart(2, '0')} note="Visible to management"/>
      <Kpi label="Commodity Rate Updates" value={String(inspectionTotals.rateUpdates).padStart(2, '0')} note="Rate bands published this month"/>
    </div>
    <article className="panel">
      <PanelTitle title="Inspection Status" note="Case outcomes across the market"/>
      <Insight tone={inspectionPendingChangePct <= 0 ? 'positive' : 'warning'}>Pending inspections {inspectionPendingChangePct <= 0 ? 'reduced' : 'increased'} by {Math.abs(inspectionPendingChangePct).toFixed(0)}% compared to previous month.</Insight>
      <PieChart data={inspectionStatusData} donut centerLabel={inspectionTotals.resolved + inspectionTotals.pending + inspectionTotals.escalated} tooltip={(d, total) => [{ label: 'Status', value: d.label }, { label: 'Count', value: d.value }, { label: 'Percentage', value: `${Math.round((d.value / total) * 100)}%` }]}/>
    </article>
    <article className="panel">
      <PanelTitle title="Inspector-wise Statistics" note="Performance summary, read-only"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Inspector</th><th>Visits</th><th>Pending Cases</th><th>Escalated Cases</th><th>Rate Updates</th></tr></thead><tbody>{inspectorStats.filter((row) => filters.inspector === 'All Inspectors' || row.name === filters.inspector).map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.visits}</td><td>{row.pendingCases}</td><td>{row.escalatedCases}</td><td>{row.rateUpdates}</td></tr>)}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="Field Visit Summary" note="Filtered field visits, read-only"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Visit No.</th><th>Trader</th><th>Commodity</th><th>Date</th><th>Status</th></tr></thead><tbody>{visitRows.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.trader}</td><td>{row.commodity}</td><td>{row.date}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="Top Flagged Traders" note="Traders requiring inspection attention"/>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '.8rem' }}>{highAttentionTraders.map((row) => <WarningCard key={row.name} trader={row.name} reason={row.reasons.join(' · ')} pendingDays={row.pendingDays} riskLevel={row.riskLevel}/>)}</div>
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 5. Financial Monitoring                                                */
/* ---------------------------------------------------------------------- */

export function FinancialMonitoring() {
  const goodsMovement = useGoodsMovementSummary()
  const followUps = useFollowUps()
  const ledger = useLedger()
  const chain = useReconciliationChain(ledger)
  const commodityChain = useCommodityReconciliationChain()
  const [showPendingFees, setShowPendingFees] = useState(false)
  const [followUpToast, setFollowUpToast] = useState('')
  const [filters, setFilters] = useState({ daterange: 'All Time', market: 'All Markets', month: 'All Months', fy: 'FY 2026-27', trader: 'All Traders', status: 'All Statuses', duration: 'Last 6 Months' })
  const [profile, setProfile] = useState(null)
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const clear = () => setFilters({ daterange: 'All Time', market: 'All Markets', month: 'All Months', fy: 'FY 2026-27', trader: 'All Traders', status: 'All Statuses', duration: 'Last 6 Months' })
  const grossSales = topTraders.reduce((sum, row) => sum + row.sales, 0)
  const totalLocalPurchase = topTraders.reduce((sum, row) => sum + row.localPurchase, 0)
  const recovered = topTraders.reduce((sum, row) => sum + (row.fees - row.outstanding), 0)
  const trend = sliceTrend(monthlyTrend, filters.duration)
  const outstandingTrendSeries = [{ name: 'Outstanding Collection', color: palette.outstanding, points: trend.map((row) => ({ label: row.month.split(' ')[0], value: row.outstanding })) }]
  const collectionTrendSeries = [{ name: 'Fees Collected', color: palette.fees, points: trend.map((row) => ({ label: row.month.split(' ')[0], value: row.fees })) }]
  const filteredTraders = topTraders.filter((row) => (filters.trader === 'All Traders' || row.name === filters.trader) && (filters.status === 'All Statuses' || row.status === filters.status))
  const highestOutstanding = [...filteredTraders].filter((row) => row.outstanding > 0).sort((a, b) => b.outstanding - a.outstanding)
  const highestPaying = [...filteredTraders].filter((row) => row.outstanding === 0).sort((a, b) => b.fees - a.fees)
  const followUpFor = (trader) => followUps.find((row) => row.trader === trader && row.status === 'Pending')
  const sendFollowUp = (row) => { requestFollowUp({ trader: row.name, outstanding: row.outstanding, requestedBy: currentManager.name }); setFollowUpToast(`Follow-up request sent to the Inspector team for ${row.name}.`) }
  return <section>
    <ChartStyles/>
    <Head title="Financial Monitoring" description="Executive financial overview, read-only."><button className="button primary" onClick={() => setShowPendingFees(true)}><AlertTriangle size={16}/> Pending Fees ({topTraders.filter((row) => row.outstanding > 0).length})</button></Head>
    <FilterBar fields={['market', 'daterange', 'month', 'fy', 'trader', 'status']} values={filters} onChange={update} onClear={clear}/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Gross Sales" value={money(grossSales)} note="Current month, all traders"/>
      <Kpi label="Net Fee-Applicable Sales" value={money(grossSales - totalLocalPurchase)} note="After local purchase deductions"/>
      <Kpi label="APMC Market Fee Collection" value={money(revenueDistribution[0].value)} note="0.75% portion"/>
      <Kpi label="Government Fee Collection" value={money(revenueDistribution[1].value)} note="0.50% portion"/>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginTop: '.75rem' }}>
      <Kpi label="Outstanding Collection" value={money(currentMonth.outstanding)} note="Across all traders this month"/>
      <Kpi label="Recovered Collection" value={money(recovered)} note="Fees already received"/>
      <Kpi label="Monthly Fees Generated" value={money(currentMonth.fees)} note="Market + government fee billed"/>
      <Kpi label="Traders With Outstanding" value={String(traderCountWithOutstanding).padStart(2, '0')} note="Out of 5 active traders"/>
    </div>
    <div className="ops-grid">
      <article className="panel">
        <PanelTitle title="Collection Trend" note="Fees collected"/>
        <Insight tone="positive">Fees collected increased by {pct(revenueGrowthPct)} compared to {previousMonth.month}.</Insight>
        <LineChart series={collectionTrendSeries}/>
      </article>
      <article className="panel">
        <PanelTitle title="Outstanding Trend" note="Outstanding collection"/>
        <Insight tone="warning">Outstanding fees increased by {pct(outstandingGrowthPct)} due to delayed payments from {traderCountWithOutstanding} traders.</Insight>
        <LineChart series={outstandingTrendSeries}/>
      </article>
    </div>
    <div className="ops-grid">
      <article className="panel">
        <PanelTitle title="Highest Paying Traders" note="Highest fees received"/>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>Rank</th><th>Trader</th><th>Fees Paid</th><th>Payment Mode</th><th>Last Payment Date</th></tr></thead><tbody>{highestPaying.map((row, index) => <tr key={row.name}><td>{index + 1}</td><td>{row.name}</td><td>{money(row.fees)}</td><td>{row.paymentMode}</td><td>{row.lastPayment}</td></tr>)}</tbody></table></div>
      </article>
      <article className="panel">
        <PanelTitle title="Highest Outstanding Traders" note="Traders with pending fees"/>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>Rank</th><th>Trader</th><th>Outstanding</th><th>Days Pending</th><th>Status</th><th>Actions</th></tr></thead><tbody>{highestOutstanding.map((row, index) => <tr key={row.name}><td>{index + 1}</td><td>{row.name}</td><td>{money(row.outstanding)}</td><td>{row.daysPending}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="View Profile" onClick={() => setProfile(row.name)}><Eye size={15}/></button>{followUpFor(row.name) ? <span className="status" style={{ background: '#e3f0f4', color: '#29647a' }}>Follow-up Sent</span> : <button className="link-button" onClick={() => sendFollowUp(row)}>Follow Up</button>}</td></tr>)}</tbody></table></div>
      </article>
    </div>
    {followUpToast && <Toast message={followUpToast} onClose={() => setFollowUpToast('')}/>}
    {showPendingFees && <ScrollModal eyebrow="APMC MANAGEMENT · PENDING FEES" title="Pending Fees — Traders" subtitle="Traders with outstanding fees. Send a follow-up to route collection to the Inspector team." close={() => setShowPendingFees(false)}>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Outstanding</th><th>Days Pending</th><th>Status</th><th>Action</th></tr></thead><tbody>{topTraders.filter((row) => row.outstanding > 0).sort((a, b) => b.outstanding - a.outstanding).map((row) => <tr key={row.name}><td>{row.name}</td><td>{money(row.outstanding)}</td><td>{row.daysPending}</td><td><Status>{row.status}</Status></td><td className="table-actions">{followUpFor(row.name) ? <span className="status" style={{ background: '#e3f0f4', color: '#29647a' }}>Follow-up Sent</span> : <button className="button secondary" onClick={() => sendFollowUp(row)}>Follow Up</button>}</td></tr>)}</tbody></table></div>
    </ScrollModal>}
    <article className="panel">
      <PanelTitle title="Monthly Financial Summary" note="Read-only, last 6 months"/>
      <div className="table-wrap mgmt-table-zebra"><table className="data-table"><thead><tr><th>Month</th><th>Revenue</th><th>Fees</th><th>Outstanding</th></tr></thead><tbody>{monthlyTrend.map((row) => <tr key={row.month}><td>{row.month}</td><td>{money(row.revenue)}</td><td>{money(row.fees)}</td><td>{money(row.outstanding)}</td></tr>)}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="Goods Movement Reconciliation" note="Goods entering the market (Entry Gate) vs goods sold and exited (Exit Gate), by trader"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Entries</th><th>Entry Weight</th><th>Exits</th><th>Exit Quantity</th><th>Status</th></tr></thead><tbody>{goodsMovement.map((row) => <tr key={row.trader}><td>{row.trader}</td><td>{row.entryCount}</td><td>{row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount}</td><td>{row.exitQuantity.toLocaleString('en-IN')}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="5-Point Market Reconciliation" note="Entry of Goods → Sale of Goods → Fees Calculation → Total Sale → Payment Received, joined per trader with any gaps highlighted"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>1. Entry of Goods</th><th>2. Sale of Goods</th><th>3. Total Sale</th><th>4. Fees Calculated</th><th>5. Payment Received</th><th>Status</th></tr></thead><tbody>{chain.filter((row) => filters.trader === 'All Traders' || row.trader === filters.trader).map((row) => <tr key={row.trader} style={row.gaps.length ? { background: '#fff5df' } : undefined}><td>{row.trader}</td><td>{row.entryCount} entries · {row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount} exits · {row.exitQuantity.toLocaleString('en-IN')} units</td><td>{money(row.totalSale)}</td><td>{money(row.totalFees)}</td><td>{money(row.totalPaid)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
      {chain.some((row) => row.gaps.length > 0) && <div style={{ marginTop: '.9rem', display: 'grid', gap: '.5rem' }}>{chain.filter((row) => row.gaps.length).map((row) => <div className="alert warning" key={row.trader}><AlertTriangle size={18}/><span><strong>{row.trader}:</strong> {row.gaps.join(' · ')}</span></div>)}</div>}
    </article>
    <article className="panel">
      <PanelTitle title="Reconciliation by Commodity" note="The same 5-point chain broken down by commodity across the whole market, so a gap can be traced to what was actually traded"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Commodity</th><th>Entry of Goods</th><th>Exit of Goods</th><th>Invoices</th><th>Total Sale</th><th>Fees Calculated (1.25%)</th><th>Status</th></tr></thead><tbody>{commodityChain.filter((row) => filters.commodity === 'All Commodities' || !filters.commodity || row.commodity === filters.commodity).map((row) => <tr key={row.commodity} style={row.gaps.length ? { background: '#fff5df' } : undefined}><td>{row.commodity}</td><td>{row.entryCount} lines · {row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount} exits · {row.exitQuantity.toLocaleString('en-IN')} units</td><td>{row.saleCount}</td><td>{money(row.totalSale)}</td><td>{money(row.totalFees)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
      {!commodityChain.length && <p className="muted">No commodity movement or sales recorded yet.</p>}
      {commodityChain.some((row) => row.gaps.length > 0) && <div style={{ marginTop: '.9rem', display: 'grid', gap: '.5rem' }}>{commodityChain.filter((row) => row.gaps.length).map((row) => <div className="alert warning" key={row.commodity}><AlertTriangle size={18}/><span><strong>{row.commodity}:</strong> {row.gaps.join(' · ')}</span></div>)}</div>}
    </article>
    {profile && <TraderProfileModal name={profile} close={() => setProfile(null)}/>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 5B. Bank Reconciliation                                                */
/* ---------------------------------------------------------------------- */

export function BankReconciliation() {
  const transactions = useBankTransactions()
  const [manualMatch, setManualMatch] = useState(null)
  const [selectedTrader, setSelectedTrader] = useState('')
  const [toast, setToast] = useState('')
  const matched = transactions.filter((row) => row.status === 'Matched')
  const unmatched = transactions.filter((row) => row.status === 'Unmatched')
  const totalCredits = transactions.filter((row) => row.type === 'Credit').reduce((sum, row) => sum + row.amount, 0)
  const openMatch = (row) => { setManualMatch(row); setSelectedTrader(topTraders[0]?.name || '') }
  const confirmMatch = () => { reconcileBankTransaction(manualMatch.id, selectedTrader); setToast(`${manualMatch.id} reconciled against ${selectedTrader}.`); setManualMatch(null) }
  return <section>
    <Head title="Bank Reconciliation" description="Every APMC payment reconciled against the bank statement."/>
    {toast && <Toast message={toast} onClose={() => setToast('')}/>}
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Total Bank Credits" value={money(totalCredits)} note="All incoming bank transactions"/>
      <Kpi label="Matched Transactions" value={String(matched.length).padStart(2, '0')} note="Reconciled against system receipts"/>
      <Kpi label="Unmatched Transactions" value={String(unmatched.length).padStart(2, '0')} note="Require manual reconciliation" tone={unmatched.length > 0 ? 'amber' : 'teal'}/>
      <Kpi label="Reconciliation Rate" value={`${transactions.length ? Math.round((matched.length / transactions.length) * 100) : 100}%`} note="Matched vs total transactions"/>
    </div>
    <article className="panel">
      <PanelTitle title="Bank Statement Reconciliation" note="ICICI Bank, HDFC Bank and Bank of Maharashtra — consolidated view"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Bank Transaction ID</th><th>Date</th><th>Bank</th><th>Type</th><th>Amount</th><th>Bank Reference</th><th>Matched Trader</th><th>Matched Receipt</th><th>Status</th><th>Actions</th></tr></thead><tbody>{transactions.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.date}</td><td>{row.bank}</td><td>{row.type}</td><td>{money(row.amount)}</td><td>{row.reference}</td><td>{row.matchedTrader || '—'}</td><td>{row.matchedReceipt || '—'}</td><td><Status>{row.status}</Status></td><td className="table-actions">{row.status === 'Unmatched' && row.type === 'Credit' ? <button className="button secondary" onClick={() => openMatch(row)}><GitCompare size={15}/> Reconcile</button> : <span className="muted">—</span>}</td></tr>)}</tbody></table></div>
    </article>
    {manualMatch && <ScrollModal eyebrow="APMC MANAGEMENT · BANK RECONCILIATION" title={`Reconcile ${manualMatch.id}`} subtitle={`${money(manualMatch.amount)} credited on ${manualMatch.date} · ${manualMatch.reference}`} close={() => setManualMatch(null)} actions={<><button className="button secondary" onClick={() => setManualMatch(null)}>Cancel</button><button className="button primary" onClick={confirmMatch}>Confirm Match</button></>}>
      <label className="field"><span>Match to Trader</span><select value={selectedTrader} onChange={(event) => setSelectedTrader(event.target.value)}>{topTraders.map((row) => <option key={row.name}>{row.name}</option>)}</select></label>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 6. Reports & Analytics                                                 */
/* ---------------------------------------------------------------------- */

const reportTypes = [
  ['trader', 'Trader Report'], ['commodity', 'Commodity Report'], ['gate', 'Gate Activity Report'], ['revenue', 'Revenue Report'], ['fees', 'Fees Report'],
  ['outstanding', 'Outstanding Report'], ['inspection', 'Inspection Report'], ['variance', 'Variance Report'], ['officer', 'Officer Performance Report'],
]

export function ManagementReports() {
  const [report, setReport] = useState('trader')
  const [filters, setFilters] = useState({ daterange: 'All Time', market: 'All Markets', month: 'All Months', fy: 'FY 2026-27', commodity: 'All Commodities', trader: 'All Traders' })
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const clear = () => setFilters({ daterange: 'All Time', market: 'All Markets', month: 'All Months', fy: 'FY 2026-27', commodity: 'All Commodities', trader: 'All Traders' })
  const exportFile = (format) => { const file = new Blob([`APMC Digital Mandi - ${reportTypes.find(([key]) => key === report)[1]}\nGenerated ${new Date().toISOString()}`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${report}-report.${format}`; link.click(); URL.revokeObjectURL(link.href) }
  return <section>
    <Head title="Reports & Analytics"><button className="button secondary" onClick={() => exportFile('pdf')}><Download size={16}/> PDF Export</button><button className="button secondary" onClick={() => exportFile('xlsx')}><Download size={16}/> Excel Export</button></Head>
    <FilterBar fields={['market', 'daterange', 'month', 'fy', 'commodity', 'trader']} values={filters} onChange={change} onClear={clear}/>
    <article className="panel">
      <div className="filters">{reportTypes.map(([key, label]) => <button key={key} className={`button ${report === key ? 'primary' : 'secondary'}`} onClick={() => setReport(key)}>{label}</button>)}</div>

      {report === 'trader' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>License</th><th>Gross Sales</th><th>Fees</th><th>Paid</th><th>Outstanding</th><th>Transactions</th><th>Last Payment</th><th>Status</th></tr></thead><tbody>{topTraders.map((row) => <tr key={row.name}><td>{row.name}</td><td>{traderBase.find((t) => t.name === row.name).license}</td><td>{money(row.sales)}</td><td>{money(row.fees)}</td><td>{money(row.fees - row.outstanding)}</td><td>{money(row.outstanding)}</td><td>{traderInvoices[row.name].length}</td><td>{row.lastPayment}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>}

      {report === 'commodity' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Commodity</th><th>Vehicle Count</th><th>Gross Weight</th><th>Sales Value</th><th>Average Rate</th><th>Fees</th><th>Government Fee</th><th>Market Fee</th><th>Transactions</th><th>Average Daily Volume</th><th>Status</th></tr></thead><tbody>{commodityData.map((row) => <tr key={row.label}><td>{row.label}</td><td>{row.vehicles}</td><td>{row.grossWeight}</td><td>{money(row.value)}</td><td>{money(row.avgRate)}/{row.unit}</td><td>{money(row.value * 0.0125)}</td><td>{money(row.value * 0.005)}</td><td>{money(row.value * 0.0075)}</td><td>{row.transactions}</td><td>{Math.round(row.vehicles / 30)} loads/day</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>}

      {report === 'gate' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Gate</th><th>Vehicle Count</th><th>Entry Count</th><th>Exit Count</th><th>Commodity Loads</th><th>Peak Hour</th><th>Average Processing Time</th><th>Officer Assigned</th></tr></thead><tbody>{gateActivity.map((row) => <tr key={row.gate}><td>{row.gate}</td><td>{row.vehicles}</td><td>{row.entryCount}</td><td>{row.exitCount}</td><td>{row.commodityQty}</td><td>{row.peakHour}</td><td>{row.avgProcessingTime}</td><td>{row.officer}</td></tr>)}</tbody></table></div>}

      {report === 'revenue' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Month</th><th>Gross Revenue</th><th>Net Revenue</th><th>Fees</th><th>Market Fee</th><th>Government Fee</th><th>Outstanding</th><th>Collected</th><th>Recovery %</th></tr></thead><tbody>{monthlyTrend.map((row) => { const netRevenue = row.revenue * 0.994; const marketFee = row.fees * (0.75 / 1.25); const govtFee = row.fees * (0.5 / 1.25); const collected = row.fees - row.outstanding; const recovery = (collected / row.fees) * 100; return <tr key={row.month}><td>{row.month}</td><td>{money(row.revenue)}</td><td>{money(netRevenue)}</td><td>{money(row.fees)}</td><td>{money(marketFee)}</td><td>{money(govtFee)}</td><td>{money(row.outstanding)}</td><td>{money(collected)}</td><td>{recovery.toFixed(1)}%</td></tr> })}</tbody></table></div>}

      {report === 'fees' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Fees Generated</th><th>Fees Paid</th><th>Outstanding</th><th>Payment Date</th><th>Payment Mode</th><th>Receipt Number</th></tr></thead><tbody>{topTraders.map((row) => <tr key={row.name}><td>{row.name}</td><td>{money(row.fees)}</td><td>{money(row.fees - row.outstanding)}</td><td>{money(row.outstanding)}</td><td>{row.lastPayment}</td><td>{row.paymentMode}</td><td>{row.receiptNumber}</td></tr>)}</tbody></table></div>}

      {report === 'outstanding' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Outstanding Amount</th><th>Days Pending</th><th>Reminder Count</th><th>Last Reminder Date</th><th>Risk Status</th></tr></thead><tbody>{topTraders.filter((row) => row.outstanding > 0).map((row) => { const reminder = outstandingReminders[row.name] || { count: 0, lastReminder: '—' }; return <tr key={row.name}><td>{row.name}</td><td>{money(row.outstanding)}</td><td>{row.daysPending}</td><td>{reminder.count}</td><td>{reminder.lastReminder}</td><td><Status>{riskLevelFor(row.outstanding, 1)}</Status></td></tr> })}</tbody></table></div>}

      {report === 'inspection' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Visit ID</th><th>Inspector</th><th>Trader</th><th>Commodity</th><th>Issue</th><th>Status</th><th>Action Taken</th><th>Visit Date</th></tr></thead><tbody>{Object.entries(traderInspectionHistory).flatMap(([trader, rows]) => rows.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.inspector}</td><td>{trader}</td><td>{row.commodity}</td><td>{row.issue}</td><td><Status>{row.status}</Status></td><td>{row.actionTaken}</td><td>{row.date}</td></tr>))}</tbody></table></div>}

      {report === 'variance' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Declared Value</th><th>System Value</th><th>Variance</th><th>Reason</th><th>Inspection Status</th></tr></thead><tbody>{varianceData.map((row) => <tr key={row.trader}><td>{row.trader}</td><td>{money(row.declared)}</td><td>{money(row.system)}</td><td>{money(row.variance)}</td><td>{row.reason}</td><td><Status>{row.inspectionStatus}</Status></td></tr>)}</tbody></table></div>}

      {report === 'officer' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Officer Name</th><th>Department</th><th>Transactions Handled</th><th>Average Time</th><th>Cases Closed</th><th>Pending</th><th>Performance Rating</th></tr></thead><tbody>{officerPerformance.map((row) => <tr key={row.officer}><td>{row.officer}</td><td>{row.department}</td><td>{row.transactionsHandled}</td><td>{row.avgTime}</td><td>{row.casesClosed}</td><td>{row.pending}</td><td><Status>{row.rating}</Status></td></tr>)}</tbody></table></div>}
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 7. Circulars & Announcements                                           */
/* ---------------------------------------------------------------------- */

const emptyCircular = () => ({ title: '', type: circularTypes[0], description: '', effectiveDate: '', expiryDate: '', audience: audiences[0] })

export function CircularsAndAnnouncements() {
  const [rows, setRows] = useState(circulars)
  const [form, setForm] = useState(emptyCircular())
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const validate = () => { const next = {}; if (!form.title.trim()) next.title = 'Enter a title.'; if (!form.description.trim()) next.description = 'Enter a description.'; if (!form.effectiveDate) next.effectiveDate = 'Select an effective date.'; return next }
  const publish = (status) => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const entry = { id: `CIR-2026-${circularSeq++}`, ...form, effectiveDate: new Date(form.effectiveDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), expiryDate: form.expiryDate ? new Date(form.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '', status, publishedBy: currentManager.name, publishedDate: todayLabel() }
    circulars = [entry, ...circulars]
    setRows(circulars)
    if (status === 'Published') notifications = [{ id: `MN-${notifications.length + 1}`, title: 'Announcement Published', message: `${entry.title} has been published for ${entry.audience}.`, date: entry.publishedDate, time: '12:00 PM', read: false, category: 'Announcements' }, ...notifications]
    setMessage(status === 'Published' ? `Circular published and visible to ${form.audience}.` : 'Circular saved as draft.')
    setForm(emptyCircular()); setErrors({})
  }
  return <section>
    <Head title="Circulars & Announcements" description="Publish market-wide notices. Published circulars become visible in the Notifications module of the targeted roles."/>
    {message && <Toast message={message} onClose={() => setMessage('')}/>}
    <section className="ops-section">
      <div className="form-grid">
        <label className="field" style={{ gridColumn: '1 / -1' }}><span>Title *</span><input value={form.title} onChange={(event) => update({ title: event.target.value })} placeholder="Revised Gate Timings"/>{errors.title && <small className="field-error">{errors.title}</small>}</label>
        <label className="field"><span>Type *</span><select value={form.type} onChange={(event) => update({ type: event.target.value })}>{circularTypes.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label className="field"><span>Target Audience *</span><select value={form.audience} onChange={(event) => update({ audience: event.target.value })}>{audiences.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label className="field"><span>Effective Date *</span><input type="date" value={form.effectiveDate} onChange={(event) => update({ effectiveDate: event.target.value })}/>{errors.effectiveDate && <small className="field-error">{errors.effectiveDate}</small>}</label>
        <label className="field"><span>Expiry Date (optional)</span><input type="date" value={form.expiryDate} onChange={(event) => update({ expiryDate: event.target.value })}/></label>
        <label className="field" style={{ gridColumn: '1 / -1' }}><span>Description *</span><textarea value={form.description} onChange={(event) => update({ description: event.target.value })} placeholder="Notice details"/>{errors.description && <small className="field-error">{errors.description}</small>}</label>
      </div>
    </section>
    <div className="page-actions form-submit-row" style={{ justifyContent: 'flex-end' }}>
      <button className="button secondary" type="button" onClick={() => publish('Draft')}>Save Draft</button>
      <button className="button primary" type="button" onClick={() => publish('Published')}><Megaphone size={18}/> Publish</button>
    </div>
    <article className="panel" style={{ marginTop: '1rem' }}>
      <PanelTitle title="Published & Draft Circulars" note="Most recent first"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Circular No.</th><th>Title</th><th>Type</th><th>Audience</th><th>Effective Date</th><th>Expiry Date</th><th>Status</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.title}</td><td>{row.type}</td><td>{row.audience}</td><td>{row.effectiveDate}</td><td>{row.expiryDate || '—'}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>
  </section>
}
function todayLabel() { return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }

/* ---------------------------------------------------------------------- */
/* 8. Notifications                                                       */
/* ---------------------------------------------------------------------- */

export function ManagementNotifications() {
  const [, setTick] = useState(0)
  const [category, setCategory] = useState('All Categories')
  const list = notifications.filter((row) => category === 'All Categories' || row.category === category)
  const markRead = (id) => { notifications = notifications.map((row) => row.id === id ? { ...row, read: true } : row); setTick((n) => n + 1) }
  const markAllRead = () => { notifications = notifications.map((row) => ({ ...row, read: true })); setTick((n) => n + 1) }
  const unreadCount = notifications.filter((row) => !row.read).length
  return <section>
    <Head title="Notifications"><label className="field" style={{ margin: 0 }}><select value={category} onChange={(event) => setCategory(event.target.value)}><option>All Categories</option>{notificationCategories.map((option) => <option key={option}>{option}</option>)}</select></label>{unreadCount > 0 && <button className="button secondary" onClick={markAllRead}>Mark All Read</button>}</Head>
    <article className="panel">
      <div style={{ display: 'grid', gap: '.6rem' }}>
        {list.map((row) => <div key={row.id} onClick={() => markRead(row.id)} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', padding: '.85rem 1rem', background: row.read ? 'transparent' : '#f4f8f7', border: '1px solid #e0ebe8', borderRadius: '7px' }}>
          <div><strong style={{ display: 'block', fontSize: '.85rem', color: '#28484e' }}>{row.title}</strong><span style={{ fontSize: '.78rem', color: '#647d7f' }}>{row.message}</span><small style={{ display: 'block', marginTop: '.3rem', fontSize: '.68rem', color: '#8a9999' }}>{row.category} · {row.date} · {row.time}</small></div>
          <Status>{row.read ? 'Read' : 'Unread'}</Status>
        </div>)}
      </div>
    </article>
  </section>
}
