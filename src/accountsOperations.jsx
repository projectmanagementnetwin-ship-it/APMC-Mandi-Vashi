import { useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Banknote, Bell, BookOpen, CalendarCheck, CheckCircle2, Download, Eye, FileText, GitCompare, LayoutDashboard, Printer, Receipt, Search, Send, Users, X } from 'lucide-react'
import { useGoodsMovementSummary } from './goodsMovement'
import { DateRangeField, marketOptions, matchesDateRange } from './filters'
import { useApp } from './state'
import { translateLabel } from './i18n'
import { useLocalPurchases } from './localPurchases'
import { useReconciliationChain, useCommodityReconciliationChain } from './reconciliationChain'

export const accountsOperationsNav = [
  { label: 'Dashboard', path: '/accounts/dashboard', icon: LayoutDashboard },
  { label: 'Fee Ledger', path: '/accounts/fee-ledger', icon: BookOpen },
  { label: 'Record External Payment', path: '/accounts/manual-payment', icon: Banknote },
  { label: 'Reconciliation Dashboard', path: '/accounts/reconciliation', icon: GitCompare },
  { label: 'Receipt Management', path: '/accounts/receipts', icon: Receipt },
  { label: 'Trader Master', path: '/accounts/trader-master', icon: Users },
  { label: 'Monthly Closing Report', path: '/accounts/monthly-closing', icon: CalendarCheck },
  { label: 'Notifications', path: '/accounts/notifications', icon: Bell },
]

const currentOfficer = { name: 'Priya Deshmukh' }
const paymentModes = ['NEFT', 'RTGS', 'IMPS', 'Cheque', 'Offline Bank Transfer']
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const todayLabel = () => new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

const traderMaster = [
  { name: 'Shree Ganesh Dry Fruits', license: 'APMC/DF/2018/214', shopNumber: 'Shop A-124', gstin: '27AAECS1234F1Z5', mobile: '98765 43210', address: 'Gala 12, APMC Dry Fruit Market, Vashi', category: 'Licensed Trader · Dry Fruits', status: 'Active' },
  { name: 'Vardhman Spices', license: 'APMC/SP/2020/088', shopNumber: 'Shop B-018', gstin: '27AABCV5678G1Z2', mobile: '98221 44567', address: 'Gala 5, APMC Spices Market, Vashi', category: 'Licensed Trader · Spices', status: 'Active' },
  { name: 'Mahalaxmi Foods', license: 'APMC/DF/2015/097', shopNumber: 'Shop C-032', gstin: '27AACFM9012H1Z8', mobile: '90210 33218', address: 'Gala 8, APMC Dry Fruit Market, Vashi', category: 'Licensed Trader · Dry Fruits', status: 'Active' },
  { name: 'Konkan Cashew House', license: 'APMC/DF/2019/145', shopNumber: 'Shop D-011', gstin: '27AADCK3456J1Z4', mobile: '99870 12456', address: 'Gala 21, APMC Dry Fruit Market, Vashi', category: 'Licensed Trader · Dry Fruits', status: 'Active' },
  { name: 'Sindhu Spice Traders', license: 'APMC/SP/2021/063', shopNumber: 'Shop A-206', gstin: '27AAFCS7890K1Z1', mobile: '98111 22334', address: 'Gala 3, APMC Spices Market, Vashi', category: 'Licensed Trader · Spices', status: 'Active' },
]

let ledgerRows = [
  { id: 'LG-1', trader: 'Shree Ganesh Dry Fruits', license: 'APMC/DF/2018/214', month: 'August 2026', statementNumber: 'CS-2026-9001', grossSales: 1576800, localPurchase: 0, netSales: 1576800, marketFee: 11826, governmentFee: 7884, totalPayable: 19710, amountPaid: 0, outstanding: 19710, paymentDate: '', paymentStatus: 'Pending' },
  { id: 'LG-2', trader: 'Shree Ganesh Dry Fruits', license: 'APMC/DF/2018/214', month: 'July 2026', statementNumber: 'CS-2026-9000', grossSales: 448800, localPurchase: 48800, netSales: 400000, marketFee: 3000, governmentFee: 2000, totalPayable: 5000, amountPaid: 5000, outstanding: 0, paymentDate: '25 Jul 2026', paymentStatus: 'Paid' },
  { id: 'LG-3', trader: 'Vardhman Spices', license: 'APMC/SP/2020/088', month: 'August 2026', statementNumber: 'CS-2026-9002', grossSales: 850000, localPurchase: 20000, netSales: 830000, marketFee: 6225, governmentFee: 4150, totalPayable: 10375, amountPaid: 10400, outstanding: 0, paymentDate: '06 Aug 2026', paymentStatus: 'Paid' },
  { id: 'LG-4', trader: 'Mahalaxmi Foods', license: 'APMC/DF/2015/097', month: 'August 2026', statementNumber: 'CS-2026-9003', grossSales: 620000, localPurchase: 0, netSales: 620000, marketFee: 4650, governmentFee: 3100, totalPayable: 7750, amountPaid: 3000, outstanding: 4750, paymentDate: '05 Aug 2026', paymentStatus: 'Partial' },
  { id: 'LG-5', trader: 'Konkan Cashew House', license: 'APMC/DF/2019/145', month: 'August 2026', statementNumber: 'CS-2026-9004', grossSales: 310000, localPurchase: 0, netSales: 310000, marketFee: 2325, governmentFee: 1550, totalPayable: 3875, amountPaid: 0, outstanding: 3875, paymentDate: '', paymentStatus: 'Pending' },
  { id: 'LG-6', trader: 'Sindhu Spice Traders', license: 'APMC/SP/2021/063', month: 'August 2026', statementNumber: 'CS-2026-9005', grossSales: 176000, localPurchase: 0, netSales: 176000, marketFee: 1320, governmentFee: 880, totalPayable: 2200, amountPaid: 2200, outstanding: 0, paymentDate: '06 Aug 2026', paymentStatus: 'Paid' },
]
const ledgerListeners = new Set()
function ledgerNotify() { ledgerListeners.forEach((fn) => fn()) }
function ledgerSubscribe(fn) { ledgerListeners.add(fn); return () => ledgerListeners.delete(fn) }
function getLedger() { return ledgerRows }
function useLedger() { return useSyncExternalStore(ledgerSubscribe, getLedger) }
export { useLedger, getLedger }
function updateLedgerRow(statementNumber, patch) { ledgerRows = ledgerRows.map((row) => row.statementNumber === statementNumber ? { ...row, ...patch } : row); ledgerNotify() }
function reconciliationStatus(row) { if (row.amountPaid <= 0) return 'Pending'; if (row.amountPaid < row.totalPayable) return 'Short Payment'; if (row.amountPaid > row.totalPayable) return 'Over Payment'; return 'Matched' }

let paymentSeq = 6
let paymentRows = [
  { id: 'PM-1', trader: 'Shree Ganesh Dry Fruits', statementNumber: 'CS-2026-9000', amount: 5000, method: 'ICICI QR', bankName: 'ICICI Bank', reference: 'ICICI-TXN-88341987', paymentDate: '25 Jul 2026', recordedBy: 'System (Auto-Reconciled)', status: 'Auto-Reconciled' },
  { id: 'PM-2', trader: 'Vardhman Spices', statementNumber: 'CS-2026-9002', amount: 10400, method: 'NEFT', bankName: 'HDFC Bank', reference: 'NEFT-VS-08061140', paymentDate: '06 Aug 2026', recordedBy: 'Priya Deshmukh', status: 'Recorded' },
  { id: 'PM-3', trader: 'Mahalaxmi Foods', statementNumber: 'CS-2026-9003', amount: 3000, method: 'Cheque', bankName: 'Bank of Maharashtra', reference: 'CHQ-004521', paymentDate: '05 Aug 2026', recordedBy: 'Priya Deshmukh', status: 'Recorded' },
  { id: 'PM-4', trader: 'Sindhu Spice Traders', statementNumber: 'CS-2026-9005', amount: 2200, method: 'ICICI QR', bankName: 'ICICI Bank', reference: 'ICICI-TXN-88342115', paymentDate: '06 Aug 2026', recordedBy: 'System (Auto-Reconciled)', status: 'Auto-Reconciled' },
]
const paymentListeners = new Set()
function paymentNotify() { paymentListeners.forEach((fn) => fn()) }
function paymentSubscribe(fn) { paymentListeners.add(fn); return () => paymentListeners.delete(fn) }
function getPayments() { return paymentRows }
function usePayments() { return useSyncExternalStore(paymentSubscribe, getPayments) }
function addPayment(row) { paymentRows = [row, ...paymentRows]; paymentNotify() }
function nextPaymentId() { return `PM-${paymentSeq++}` }

let receiptSeq = 7005
let receiptRows = [
  { number: 'RCPT-2026-7001', trader: 'Shree Ganesh Dry Fruits', statementNumber: 'CS-2026-9000', amount: 5000, method: 'ICICI QR', paymentDate: '25 Jul 2026', status: 'Generated' },
  { number: 'RCPT-2026-7002', trader: 'Vardhman Spices', statementNumber: 'CS-2026-9002', amount: 10400, method: 'NEFT', paymentDate: '06 Aug 2026', status: 'Generated' },
  { number: 'RCPT-2026-7003', trader: 'Mahalaxmi Foods', statementNumber: 'CS-2026-9003', amount: 3000, method: 'Cheque', paymentDate: '05 Aug 2026', status: 'Generated' },
  { number: 'RCPT-2026-7004', trader: 'Sindhu Spice Traders', statementNumber: 'CS-2026-9005', amount: 2200, method: 'ICICI QR', paymentDate: '06 Aug 2026', status: 'Generated' },
]
const receiptListeners = new Set()
function receiptNotify() { receiptListeners.forEach((fn) => fn()) }
function receiptSubscribe(fn) { receiptListeners.add(fn); return () => receiptListeners.delete(fn) }
function getReceipts() { return receiptRows }
function useReceipts() { return useSyncExternalStore(receiptSubscribe, getReceipts) }
function addReceipt(row) { receiptRows = [row, ...receiptRows]; receiptNotify() }
function nextReceiptNo() { return `RCPT-2026-${receiptSeq++}` }

let auditSeq = 9
let auditRows = [
  { id: 'AU-1', statementNumber: 'CS-2026-9000', action: 'Payment Verified (Auto — ICICI QR)', by: 'System', date: '25 Jul 2026', time: '02:31 PM' },
  { id: 'AU-2', statementNumber: 'CS-2026-9000', action: 'Receipt Generated', by: 'System', date: '25 Jul 2026', time: '02:31 PM' },
  { id: 'AU-3', statementNumber: 'CS-2026-9002', action: 'External Payment Recorded (NEFT)', by: 'Priya Deshmukh', date: '06 Aug 2026', time: '11:05 AM' },
  { id: 'AU-4', statementNumber: 'CS-2026-9002', action: 'Receipt Generated', by: 'Priya Deshmukh', date: '06 Aug 2026', time: '11:06 AM' },
  { id: 'AU-5', statementNumber: 'CS-2026-9003', action: 'External Payment Recorded (Cheque)', by: 'Priya Deshmukh', date: '05 Aug 2026', time: '03:20 PM' },
  { id: 'AU-6', statementNumber: 'CS-2026-9003', action: 'Receipt Generated', by: 'Priya Deshmukh', date: '05 Aug 2026', time: '03:21 PM' },
  { id: 'AU-7', statementNumber: 'CS-2026-9005', action: 'Payment Verified (Auto — ICICI QR)', by: 'System', date: '06 Aug 2026', time: '09:15 AM' },
  { id: 'AU-8', statementNumber: 'CS-2026-9005', action: 'Receipt Generated', by: 'System', date: '06 Aug 2026', time: '09:15 AM' },
]
const auditListeners = new Set()
function auditNotify() { auditListeners.forEach((fn) => fn()) }
function auditSubscribe(fn) { auditListeners.add(fn); return () => auditListeners.delete(fn) }
function getAudit() { return auditRows }
function useAudit() { return useSyncExternalStore(auditSubscribe, getAudit) }
function pushAudit(statementNumber, action, by) { const now = new Date(); auditRows = [...auditRows, { id: `AU-${auditSeq++}`, statementNumber, action, by, date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) }]; auditNotify() }

let activitySeq = 7
let activityRows = [
  { id: 'AC-1', type: 'Payment Received', detail: 'CS-2026-9005 · Sindhu Spice Traders · ₹2,200 via ICICI QR', date: '06 Aug 2026', time: '09:15 AM' },
  { id: 'AC-2', type: 'External Payment Recorded', detail: 'CS-2026-9002 · Vardhman Spices · ₹10,400 via NEFT', date: '06 Aug 2026', time: '11:05 AM' },
  { id: 'AC-3', type: 'Receipt Generated', detail: 'RCPT-2026-7002 · Vardhman Spices', date: '06 Aug 2026', time: '11:06 AM' },
  { id: 'AC-4', type: 'External Payment Recorded', detail: 'CS-2026-9003 · Mahalaxmi Foods · ₹3,000 via Cheque', date: '05 Aug 2026', time: '03:20 PM' },
  { id: 'AC-5', type: 'Monthly Closing Updated', detail: 'July 2026 closing summary finalized', date: '01 Aug 2026', time: '10:00 AM' },
  { id: 'AC-6', type: 'Payment Received', detail: 'CS-2026-9000 · Shree Ganesh Dry Fruits · ₹5,000 via ICICI QR', date: '25 Jul 2026', time: '02:31 PM' },
]
const activityListeners = new Set()
function activityNotify() { activityListeners.forEach((fn) => fn()) }
function activitySubscribe(fn) { activityListeners.add(fn); return () => activityListeners.delete(fn) }
function getActivity() { return activityRows }
function useActivity() { return useSyncExternalStore(activitySubscribe, getActivity) }
function pushActivity(type, detail) { const now = new Date(); activityRows = [{ id: `AC-${activitySeq++}`, type, detail, date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) }, ...activityRows]; activityNotify() }

let notifications = [
  { id: 'NT-1', title: 'Payment Received', message: 'ICICI QR payment of ₹2,200 received and auto-reconciled for Sindhu Spice Traders.', date: '06 Aug 2026', time: '09:15 AM', read: false },
  { id: 'NT-2', title: 'External Payment Recorded', message: 'NEFT payment of ₹10,400 recorded for Vardhman Spices against CS-2026-9002.', date: '06 Aug 2026', time: '11:05 AM', read: false },
  { id: 'NT-3', title: 'Receipt Generated', message: 'Receipt RCPT-2026-7002 generated for Vardhman Spices.', date: '06 Aug 2026', time: '11:06 AM', read: true },
  { id: 'NT-4', title: 'Monthly Closing Due', message: 'Monthly closing for August 2026 is due by 05 Sep 2026.', date: '06 Aug 2026', time: '08:00 AM', read: false },
  { id: 'NT-5', title: 'Outstanding Payment Reminder', message: '3 traders have outstanding fees payments pending for August 2026.', date: '06 Aug 2026', time: '08:05 AM', read: false },
  { id: 'NT-6', title: 'Reconciliation Pending', message: '4 statements require reconciliation review this month.', date: '05 Aug 2026', time: '05:30 PM', read: true },
]
const notifListeners = new Set()
function notifNotify() { notifListeners.forEach((fn) => fn()) }
function notifSubscribe(fn) { notifListeners.add(fn); return () => notifListeners.delete(fn) }
function getNotifications() { return notifications }
function useNotifications() { return useSyncExternalStore(notifSubscribe, getNotifications) }
function markRead(id) { notifications = notifications.map((row) => row.id === id ? { ...row, read: true } : row); notifNotify() }
function markAllRead() { notifications = notifications.map((row) => ({ ...row, read: true })); notifNotify() }

function recordManualPayment({ statementNumber, trader, amount, mode, bankName, reference, paymentDate, remarks }) {
  const row = ledgerRows.find((item) => item.statementNumber === statementNumber)
  const amountPaid = row.amountPaid + amount
  const outstanding = Math.max(0, row.totalPayable - amountPaid)
  const paymentStatus = amountPaid <= 0 ? 'Pending' : outstanding <= 0 ? 'Paid' : 'Partial'
  updateLedgerRow(statementNumber, { amountPaid, outstanding, paymentStatus, paymentDate })
  const payment = { id: nextPaymentId(), trader, statementNumber, amount, method: mode, bankName, reference, paymentDate, recordedBy: currentOfficer.name, status: 'Recorded', remarks }
  addPayment(payment)
  const receipt = { number: nextReceiptNo(), trader, statementNumber, amount, method: mode, paymentDate, status: 'Generated' }
  addReceipt(receipt)
  pushAudit(statementNumber, `External Payment Recorded (${mode})`, currentOfficer.name)
  pushAudit(statementNumber, 'Receipt Generated', currentOfficer.name)
  pushActivity('External Payment Recorded', `${statementNumber} · ${trader} · ${money(amount)} via ${mode}`)
  pushActivity('Receipt Generated', `${receipt.number} · ${trader}`)
  return receipt
}

const ButtonLink = ({ to, children, primary = false }) => <Link className={`button ${primary ? 'primary' : 'secondary'}`} to={to}>{children}</Link>
function Head({ title, children }) { const { language } = useApp(); return <div className="page-heading ops-head"><div><h1>{translateLabel(title, language)}</h1></div>{children && <div className="page-actions">{children}</div>}</div> }
function PanelTitle({ title, note, link }) { const { language } = useApp(); return <div className="panel-title"><div><h2>{translateLabel(title, language)}</h2><p>{note}</p></div>{link && <ButtonLink to={link}>View all</ButtonLink>}</div> }
function Kpi({ label, value, note, tone = 'teal' }) { const { language } = useApp(); return <article className={`ops-kpi ${tone}`}><span>{translateLabel(label, language)}</span><strong style={{ fontFamily: "'Montserrat', sans-serif" }}>{value}</strong><small>{note}</small></article> }
function Field({ label, value, type = 'text', onChange, error, placeholder, full = false, readOnly = false }) { const { language } = useApp(); return <label className="field" style={full ? { gridColumn: '1 / -1' } : undefined}><span>{translateLabel(label, language)}</span><input type={type} value={value} placeholder={placeholder} readOnly={readOnly} onChange={(event) => onChange?.(event.target.value)}/>{error && <small className="field-error">{error}</small>}</label> }
function Select({ label, value, options, onChange, full = false }) { const { language } = useApp(); return <label className="field" style={full ? { gridColumn: '1 / -1' } : undefined}><span>{translateLabel(label, language)}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select></label> }
function PassItem({ label, value }) { const { language } = useApp(); return <div><span>{translateLabel(label, language)}</span><strong>{value}</strong></div> }
function Status({ children }) {
  const { language } = useApp()
  const tone = ['Paid', 'Matched', 'Auto-Reconciled', 'Generated', 'Read', 'Active'].includes(children) ? { background: '#e3f4ea', color: '#1f7a52' }
    : ['Short Payment'].includes(children) ? { background: '#fbe4e0', color: '#a4402c' }
    : ['Pending', 'Recorded', 'Unread', 'Info'].includes(children) ? { background: '#e3f0f4', color: '#29647a' }
    : { background: '#fff3d8', color: '#b45309' }
  return <span className="status" style={tone}>{translateLabel(children, language)}</span>
}

function ledgerFor(statementNumber) { return ledgerRows.find((row) => row.statementNumber === statementNumber) }

function StatementModal({ statementNumber, close }) {
  const row = ledgerFor(statementNumber)
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal"><button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="modal-pass-head"><div><p>APMC VASHI · FEE STATEMENT</p><h2>{row.statementNumber}</h2><span>{row.trader} · {row.month}</span></div></div>
    <div className="modal-pass-grid">
      <PassItem label="Gross Sales" value={money(row.grossSales)}/><PassItem label="Local Purchase" value={money(row.localPurchase)}/><PassItem label="Net Fee-Applicable Sales" value={money(row.netSales)}/>
      <PassItem label="APMC Market Fee (0.75%)" value={money(row.marketFee)}/><PassItem label="Government Fee (0.50%)" value={money(row.governmentFee)}/><PassItem label="Total Payable" value={money(row.totalPayable)}/>
      <PassItem label="Amount Paid" value={money(row.amountPaid)}/><PassItem label="Outstanding Amount" value={money(row.outstanding)}/><PassItem label="Payment Status" value={row.paymentStatus}/>
    </div>
    <div className="modal-actions"><button className="button secondary" onClick={() => window.print()}><Printer size={16}/> Print</button><button className="button primary" onClick={close}>Close</button></div>
  </section></div>
}

function LedgerDetailModal({ statementNumber, close }) {
  const payments = usePayments()
  const receipts = useReceipts()
  const audit = useAudit()
  const row = ledgerFor(statementNumber)
  const trader = traderMaster.find((item) => item.name === row.trader)
  const rowPayments = payments.filter((item) => item.statementNumber === statementNumber)
  const rowReceipts = receipts.filter((item) => item.statementNumber === statementNumber)
  const rowAudit = audit.filter((item) => item.statementNumber === statementNumber)
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal" style={{ maxWidth: '900px' }}><button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="modal-pass-head"><div><p>APMC VASHI · PAYMENT DETAILS</p><h2>{row.trader}</h2><span>{row.statementNumber} · {row.month} · License {row.license}</span></div></div>
    <div style={{ padding: '0 1.4rem 1.4rem', display: 'grid', gap: '1rem' }}>
      <div className="verification-groups">
        <section className="verify-group"><h3>Trader Information</h3><div className="read-only"><span>Trader</span><strong>{row.trader}</strong></div><div className="read-only"><span>License Number</span><strong>{row.license}</strong></div><div className="read-only"><span>Shop</span><strong>{trader?.shopNumber || '—'}</strong></div><div className="read-only"><span>Mobile</span><strong>{trader?.mobile || '—'}</strong></div></section>
        <section className="verify-group"><h3>Statement Summary</h3><div className="read-only"><span>Statement Number</span><strong>{row.statementNumber}</strong></div><div className="read-only"><span>Gross Sales</span><strong>{money(row.grossSales)}</strong></div><div className="read-only"><span>Local Purchase</span><strong>{money(row.localPurchase)}</strong></div><div className="read-only"><span>Net Fee-Applicable Sales</span><strong>{money(row.netSales)}</strong></div></section>
      </div>
      <div className="verification-groups">
        <section className="verify-group"><h3>Fee Breakup</h3><div className="read-only"><span>APMC Fee (0.75%)</span><strong>{money(row.marketFee)}</strong></div><div className="read-only"><span>Government Fee (0.50%)</span><strong>{money(row.governmentFee)}</strong></div><div className="read-only"><span>Total Payable</span><strong>{money(row.totalPayable)}</strong></div><div className="read-only"><span>Outstanding Balance</span><strong>{money(row.outstanding)}</strong></div></section>
        <section className="verify-group"><h3>Receipt Number(s)</h3>{rowReceipts.length ? rowReceipts.map((receipt) => <div className="read-only" key={receipt.number}><span>{receipt.number} · {receipt.paymentDate}</span><strong>{money(receipt.amount)} · {receipt.method}</strong></div>) : <div className="read-only"><span>No receipts generated yet.</span></div>}</section>
      </div>
      <article className="panel">
        <PanelTitle title="Payment History (QR or Manual)" note="All payments recorded against this statement"/>
        {rowPayments.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Method</th><th>Amount</th><th>Bank</th><th>Reference</th><th>Date</th><th>Recorded By</th><th>Status</th></tr></thead><tbody>{rowPayments.map((payment) => <tr key={payment.id}><td>{payment.method}</td><td>{money(payment.amount)}</td><td>{payment.bankName}</td><td>{payment.reference}</td><td>{payment.paymentDate}</td><td>{payment.recordedBy}</td><td><Status>{payment.status}</Status></td></tr>)}</tbody></table></div> : <p className="muted">No payments recorded yet.</p>}
      </article>
      <article className="panel">
        <PanelTitle title="Audit Trail" note="Who recorded or verified this statement, and when"/>
        <div className="timeline">{rowAudit.length ? rowAudit.map((entry) => <div key={entry.id}><i className="dot blue"/><strong>{entry.action}</strong><span>{entry.by} · {entry.date}, {entry.time}</span></div>) : <div><i className="dot blue"/><strong>No audit events recorded yet.</strong></div>}</div>
      </article>
    </div>
    <div className="modal-actions"><button className="button secondary" onClick={() => window.print()}><Printer size={16}/> Print</button><button className="button primary" onClick={close}>Close</button></div>
  </section></div>
}

export function AccountsDashboard() {
  const ledger = useLedger()
  const payments = usePayments()
  const receipts = useReceipts()
  const activity = useActivity()
  const [market, setMarket] = useState('All Markets')
  const [dateRange, setDateRange] = useState('All Time')
  const [customRange, setCustomRange] = useState({ from: '', to: '' })
  const filteredPayments = payments.filter((row) => matchesDateRange(row.paymentDate, dateRange, customRange))
  const filteredReceipts = receipts.filter((row) => matchesDateRange(row.paymentDate, dateRange, customRange))
  const periodCollection = filteredPayments.reduce((sum, row) => sum + row.amount, 0)
  const augustLedger = ledger.filter((row) => row.month === 'August 2026')
  const outstandingFees = augustLedger.reduce((sum, row) => sum + row.outstanding, 0)
  const pendingReconciliation = augustLedger.filter((row) => reconciliationStatus(row) !== 'Matched').length
  const clear = () => { setMarket('All Markets'); setDateRange('All Time'); setCustomRange({ from: '', to: '' }) }
  return <section>
    <Head title="Accounts Dashboard"/>
    <div className="dashboard-filters">
      <label>Market<select value={market} onChange={(event) => setMarket(event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
      <DateRangeField value={dateRange} onChange={setDateRange} custom={customRange} onCustomChange={(key, value) => setCustomRange((current) => ({ ...current, [key]: value }))}/>
      <label className="filter-actions"><button className="button secondary" onClick={clear}>Clear filters</button></label>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Collection" value={money(periodCollection)} note={`Payments recorded · ${dateRange}`}/>
      <Kpi label="Outstanding Fees" value={money(outstandingFees)} note="Across all traders this month"/>
      <Kpi label="Pending Reconciliation" value={String(pendingReconciliation).padStart(2, '0')} note="Statements needing review"/>
      <Kpi label="Receipts Generated" value={String(filteredReceipts.length).padStart(2, '0')} note={`Digital receipts issued · ${dateRange}`}/>
    </div>
    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Recent Activity" note="Payments, receipts, external payment entries and closing updates"/><div className="timeline">{activity.slice(0, 6).map((row) => <div key={row.id}><i className={`dot ${row.type === 'Payment Received' ? 'green' : row.type === 'External Payment Recorded' ? 'amber' : 'blue'}`}/><strong>{row.type} · {row.detail}</strong><span>{row.date} · {row.time}</span></div>)}</div></article>
      <article className="panel"><PanelTitle title="Quick actions" note="Common financial tasks"/><div className="quick-actions">
        <ButtonLink primary to="/accounts/fee-ledger"><BookOpen size={17}/> Open Fee Ledger</ButtonLink>
        <ButtonLink to="/accounts/manual-payment"><Banknote size={17}/> Record External Payment</ButtonLink>
        <ButtonLink to="/accounts/monthly-closing"><CalendarCheck size={17}/> Open Monthly Closing Report</ButtonLink>
      </div></article>
    </div>
  </section>
}

export function FeeLedger() {
  const ledger = useLedger()
  const receipts = useReceipts()
  const navigate = useNavigate()
  const [statementView, setStatementView] = useState(null)
  const [ledgerView, setLedgerView] = useState(null)
  const [market, setMarket] = useState('All Markets')
  const [trader, setTrader] = useState('')
  const [status, setStatus] = useState('All Statuses')
  const [dateRange, setDateRange] = useState('All Time')
  const [customRange, setCustomRange] = useState({ from: '', to: '' })
  const downloadReceipt = (row) => { const receipt = receipts.find((item) => item.statementNumber === row.statementNumber); if (!receipt) return; const file = new Blob([`${receipt.number}\n${row.trader}\n${row.statementNumber}\nAmount: ${money(receipt.amount)}\nMethod: ${receipt.method}\nDate: ${receipt.paymentDate}`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${receipt.number}.pdf`; link.click(); URL.revokeObjectURL(link.href) }
  const disabledStyle = { opacity: .35, cursor: 'not-allowed' }
  const filteredLedger = ledger.filter((row) => row.trader.toLowerCase().includes(trader.toLowerCase()) && (status === 'All Statuses' || row.paymentStatus === status) && matchesDateRange(row.paymentDate, dateRange, customRange))
  const clear = () => { setMarket('All Markets'); setTrader(''); setStatus('All Statuses'); setDateRange('All Time'); setCustomRange({ from: '', to: '' }) }
  return <section>
    <Head title="Fee Ledger" description="Single source of truth for every trader's financial status."/>
    <article className="panel">
      <div className="filters">
        <label>Market<select value={market} onChange={(event) => setMarket(event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label className="filter-search"><Search size={17}/><input placeholder="Search trader" value={trader} onChange={(event) => setTrader(event.target.value)}/></label>
        <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option>All Statuses</option><option>Pending</option><option>Partial</option><option>Paid</option></select></label>
        <DateRangeField value={dateRange} onChange={setDateRange} custom={customRange} onCustomChange={(key, value) => setCustomRange((current) => ({ ...current, [key]: value }))}/>
        <label className="filter-actions"><button className="button secondary" onClick={clear}>Clear Filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>License Number</th><th>Gross Sales</th><th>Local Purchase</th><th>Net Fee-Applicable Sales</th><th>APMC Market Fee (0.75%)</th><th>Government Fee (0.50%)</th><th>Total Payable</th><th>Amount Paid</th><th>Outstanding Amount</th><th>Payment Date</th><th>Payment Status</th><th>Actions</th></tr></thead><tbody>{filteredLedger.map((row) => {
        const hasReceipt = receipts.some((item) => item.statementNumber === row.statementNumber)
        const canRecordPayment = row.paymentStatus === 'Pending' || row.paymentStatus === 'Partial'
        return <tr key={row.statementNumber}><td>{row.trader}</td><td>{row.license}</td><td>{money(row.grossSales)}</td><td>{money(row.localPurchase)}</td><td>{money(row.netSales)}</td><td>{money(row.marketFee)}</td><td>{money(row.governmentFee)}</td><td>{money(row.totalPayable)}</td><td>{money(row.amountPaid)}</td><td>{money(row.outstanding)}</td><td>{row.paymentDate || '—'}</td><td><Status>{row.paymentStatus}</Status></td><td className="table-actions">
          <button title="View Ledger" onClick={() => setLedgerView(row.statementNumber)}><Eye size={15}/></button>
          <button title="View Statement" onClick={() => setStatementView(row.statementNumber)}><FileText size={15}/></button>
          <button title="Download Receipt" disabled={!hasReceipt} style={hasReceipt ? undefined : disabledStyle} onClick={() => hasReceipt && downloadReceipt(row)}><Download size={15}/></button>
          <button title="Record External Payment" disabled={!canRecordPayment} style={canRecordPayment ? undefined : disabledStyle} onClick={() => canRecordPayment && navigate(`/accounts/manual-payment?trader=${encodeURIComponent(row.trader)}&statement=${encodeURIComponent(row.statementNumber)}`)}><Banknote size={15}/></button>
        </td></tr>
      })}</tbody></table></div>
    </article>
    {statementView && <StatementModal statementNumber={statementView} close={() => setStatementView(null)}/>}
    {ledgerView && <LedgerDetailModal statementNumber={ledgerView} close={() => setLedgerView(null)}/>}
  </section>
}

function byLatestMonth(a, b) { return new Date(`1 ${b.month}`) - new Date(`1 ${a.month}`) }

function TraderSearch({ value, options, onSelect }) {
  const [query, setQuery] = useState(value || '')
  const [open, setOpen] = useState(false)
  const matches = options.filter((name) => name.toLowerCase().includes(query.toLowerCase()))
  const choose = (name) => { onSelect(name); setQuery(name); setOpen(false) }
  return <div className="autocomplete" style={{ gridColumn: '1 / -1' }}>
    <label className="field"><span>Search Trader *</span>
      <input value={query} autoComplete="off" placeholder="Search trader with an outstanding balance" onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); if (!event.target.value) onSelect('') }} onKeyDown={(event) => { if (event.key === 'Enter' && matches[0]) { event.preventDefault(); choose(matches[0]) } }}/>
    </label>
    {open && <div className="suggestions">{matches.map((name) => <button type="button" key={name} onMouseDown={() => choose(name)}><strong>{name}</strong></button>)}{!matches.length && <span>No trader with an outstanding balance found</span>}</div>}
  </div>
}

export function ManualPaymentEntry() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const ledger = useLedger()
  const payable = ledger.filter((row) => row.outstanding > 0)
  const traderNames = useMemo(() => [...new Set(payable.map((row) => row.trader))], [payable])
  const queryStatement = searchParams.get('statement')
  const queryTrader = searchParams.get('trader')
  const prefilled = Boolean(queryTrader && queryStatement && payable.some((row) => row.trader === queryTrader && row.statementNumber === queryStatement))
  const [selectedTrader, setSelectedTrader] = useState(() => prefilled ? queryTrader : '')
  const traderStatements = useMemo(() => payable.filter((row) => row.trader === selectedTrader).sort(byLatestMonth), [payable, selectedTrader])
  const [selectedKey, setSelectedKey] = useState(() => prefilled ? queryStatement : (traderStatements[0]?.statementNumber || ''))
  const selected = ledger.find((row) => row.statementNumber === selectedKey)
  const chooseTrader = (name) => { setSelectedTrader(name); const latest = payable.filter((row) => row.trader === name).sort(byLatestMonth)[0]; setSelectedKey(latest ? latest.statementNumber : '') }
  const [amount, setAmount] = useState('')
  const [mode, setMode] = useState(paymentModes[0])
  const [bankName, setBankName] = useState('')
  const [reference, setReference] = useState('')
  const [paymentDate, setPaymentDate] = useState(todayKey())
  const [remarks, setRemarks] = useState('')
  const [errors, setErrors] = useState({})
  const [receiptResult, setReceiptResult] = useState(null)
  const validate = () => {
    const next = {}
    if (!selected) next.trader = 'Select a trader with an outstanding balance.'
    if (!amount || Number(amount) <= 0) next.amount = 'Enter payment amount.'
    if (!bankName.trim()) next.bankName = 'Enter bank name.'
    if (!reference.trim()) next.reference = 'Enter transaction reference / UTR.'
    if (!paymentDate) next.paymentDate = 'Select payment date.'
    return next
  }
  const save = () => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const receipt = recordManualPayment({ statementNumber: selected.statementNumber, trader: selected.trader, amount: Number(amount), mode, bankName: bankName.trim(), reference: reference.trim(), paymentDate: new Date(paymentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), remarks: remarks.trim() })
    setReceiptResult(receipt)
    reset()
  }
  const reset = () => { setAmount(''); setBankName(''); setReference(''); setPaymentDate(todayKey()); setRemarks(''); setErrors({}) }
  return <section>
    <Head title="Record External Payment" description="Record payments that have already been completed outside the ICICI QR payment flow (NEFT, RTGS, IMPS, Cheque or Offline Bank Transfer). This screen is only used to record verified external payments into the APMC ledger. It does not collect payments."/>
    <section className="ops-section">
      <div className="form-grid">
        {payable.length === 0 && <div style={{ gridColumn: '1 / -1' }}><p className="muted">No traders currently have an outstanding balance.</p></div>}
        {payable.length > 0 && (prefilled ? <>
          <Field label="Trader" value={selected.trader} readOnly full/>
          <Field label="Fees Statement" value={selected.statementNumber} readOnly full/>
        </> : <>
          <TraderSearch value={selectedTrader} options={traderNames} onSelect={chooseTrader}/>
          {errors.trader && <div style={{ gridColumn: '1 / -1' }}><small className="field-error">{errors.trader}</small></div>}
          {selectedTrader && traderStatements.length === 1 && <Field label="Fees Statement" value={traderStatements[0].statementNumber} readOnly full/>}
          {selectedTrader && traderStatements.length > 1 && <>
            <div style={{ gridColumn: '1 / -1' }}><div className="alert warning"><span>This trader has multiple unpaid Fees Statements — an exceptional case. Select the correct statement below.</span></div></div>
            <label className="field" style={{ gridColumn: '1 / -1' }}><span>Fees Statement *</span><select value={selectedKey} onChange={(event) => setSelectedKey(event.target.value)}>{traderStatements.map((row) => <option key={row.statementNumber} value={row.statementNumber}>{row.statementNumber}</option>)}</select></label>
          </>}
        </>)}
        {selected && <Field label="Outstanding Amount (auto populated)" value={money(selected.outstanding)} readOnly full/>}
        <Field label="Payment Amount *" type="number" value={amount} onChange={setAmount} error={errors.amount} placeholder="10400"/>
        <Select label="Payment Mode *" value={mode} options={paymentModes} onChange={setMode}/>
        <Field label="Bank Name *" value={bankName} onChange={setBankName} error={errors.bankName} placeholder="HDFC Bank"/>
        <Field label="Transaction Reference / UTR *" value={reference} onChange={setReference} error={errors.reference} placeholder="NEFT-VS-08061140"/>
        <Field label="Payment Date *" type="date" value={paymentDate} onChange={setPaymentDate} error={errors.paymentDate}/>
        <label className="field" style={{ gridColumn: '1 / -1' }}><span>Remarks (optional)</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder="Add any observation"/></label>
      </div>
    </section>
    <div className="page-actions form-submit-row" style={{ justifyContent: 'flex-end' }}>
      <button className="button primary" type="button" onClick={save} disabled={!selected}><CheckCircle2 size={18}/> Save</button>
      <button className="button secondary" type="button" onClick={reset}>Reset</button>
      <button className="button secondary" type="button" onClick={() => navigate('/accounts/fee-ledger')}>Cancel</button>
    </div>
    {receiptResult && <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal exit-success"><button className="modal-close" onClick={() => setReceiptResult(null)}><X size={19}/></button>
      <div className="success-head"><CheckCircle2 size={42}/><div><p>PAYMENT RECORDED</p><h2>External Payment Saved Successfully</h2><span>The fee ledger, receipt register and reports have been updated.</span></div></div>
      <div className="modal-pass-grid"><PassItem label="Receipt Number" value={receiptResult.number}/><PassItem label="Trader" value={receiptResult.trader}/><PassItem label="Statement Number" value={receiptResult.statementNumber}/><PassItem label="Amount" value={money(receiptResult.amount)}/><PassItem label="Method" value={receiptResult.method}/><PassItem label="Payment Date" value={receiptResult.paymentDate}/></div>
      <div className="modal-actions"><button className="button secondary" onClick={() => window.print()}><Printer size={16}/> Print Receipt</button><ButtonLink to="/accounts/fee-ledger">Return to Fee Ledger</ButtonLink><button className="button primary" onClick={() => setReceiptResult(null)}>Record Another Payment</button></div>
    </section></div>}
  </section>
}

export function ReconciliationDashboard() {
  const ledger = useLedger()
  const payments = usePayments()
  const goodsMovement = useGoodsMovementSummary()
  const localPurchases = useLocalPurchases()
  const chain = useReconciliationChain(ledger)
  const commodityChain = useCommodityReconciliationChain()
  const [commodityFilter, setCommodityFilter] = useState('')
  const [statementView, setStatementView] = useState(null)
  const [ledgerView, setLedgerView] = useState(null)
  const [marketFilter, setMarketFilter] = useState('All Markets')
  const [traderFilter, setTraderFilter] = useState('')
  const [dateRange, setDateRange] = useState('All Time')
  const [customRange, setCustomRange] = useState({ from: '', to: '' })
  const onlineCount = payments.filter((row) => row.method === 'ICICI QR' || row.method === 'NEFT' || row.method === 'RTGS' || row.method === 'IMPS').length
  const offlineCount = payments.filter((row) => row.method === 'Cheque' || row.method === 'Offline Bank Transfer').length
  const onlineAmount = payments.filter((row) => row.method === 'ICICI QR' || row.method === 'NEFT' || row.method === 'RTGS' || row.method === 'IMPS').reduce((sum, row) => sum + row.amount, 0)
  const offlineAmount = payments.filter((row) => row.method === 'Cheque' || row.method === 'Offline Bank Transfer').reduce((sum, row) => sum + row.amount, 0)
  const filteredLedger = ledger.filter((row) => row.trader.toLowerCase().includes(traderFilter.toLowerCase()) && matchesDateRange(row.paymentDate, dateRange, customRange))
  return <section>
    <Head title="Reconciliation Dashboard" description="Financial comparison between fees generated and fees received, across online and offline payments."/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Online Payments Reconciled" value={String(onlineCount).padStart(2, '0')} note={money(onlineAmount)}/>
      <Kpi label="Offline Payments Reconciled" value={String(offlineCount).padStart(2, '0')} note={money(offlineAmount)}/>
      <Kpi label="Total Local Purchase Declared" value={money(ledger.reduce((sum, row) => sum + row.localPurchase, 0))} note="Across all traders this month"/>
      <Kpi label="Traders with Local Purchase" value={String(ledger.filter((row) => row.localPurchase > 0).length).padStart(2, '0')} note="Deduction applied before fee calculation"/>
    </div>
    <article className="panel">
      <PanelTitle title="Fees Reconciliation" note="Fees generated vs fees actually received, by trader"/>
      <div className="filters">
        <label>Market<select value={marketFilter} onChange={(event) => setMarketFilter(event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label className="filter-search"><Search size={17}/><input placeholder="Search trader" value={traderFilter} onChange={(event) => setTraderFilter(event.target.value)}/></label>
        <DateRangeField value={dateRange} onChange={setDateRange} custom={customRange} onCustomChange={(key, value) => setCustomRange((current) => ({ ...current, [key]: value }))}/>
        <label className="filter-actions"><button className="button secondary" onClick={() => { setMarketFilter('All Markets'); setTraderFilter(''); setDateRange('All Time'); setCustomRange({ from: '', to: '' }) }}>Clear Filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Gross Sales</th><th>Fees Generated</th><th>Fees Received</th><th>Difference</th><th>Status</th><th>Last Payment Date</th><th>Actions</th></tr></thead><tbody>{filteredLedger.map((row) => <tr key={row.statementNumber}><td>{row.trader}</td><td>{money(row.grossSales)}</td><td>{money(row.totalPayable)}</td><td>{money(row.amountPaid)}</td><td>{money(row.totalPayable - row.amountPaid)}</td><td><Status>{reconciliationStatus(row)}</Status></td><td>{row.paymentDate || '—'}</td><td className="table-actions"><button title="View Ledger" onClick={() => setLedgerView(row.statementNumber)}><Eye size={15}/></button><button title="View Statement" onClick={() => setStatementView(row.statementNumber)}><FileText size={15}/></button></td></tr>)}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="Local Purchase Reconciliation" note="Local purchase entries recorded by traders, cross-checked against the selected seller trader's own market activity"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Bill Number</th><th>Trader</th><th>Purchased From</th><th>Amount</th><th>Month</th><th>Verification</th></tr></thead><tbody>{localPurchases.filter((row) => row.trader.toLowerCase().includes(traderFilter.toLowerCase())).map((row) => <tr key={row.id}><td>{row.billNumber}</td><td>{row.trader}</td><td>{row.vendor}</td><td>{money(row.amount)}</td><td>{row.monthKey}</td><td><Status>{row.verified === false ? 'Unverified' : row.verified === true ? 'Verified' : '—'}</Status></td></tr>)}</tbody></table></div>
      {!localPurchases.length && <p className="muted">No local purchase entries recorded yet.</p>}
    </article>
    <article className="panel">
      <PanelTitle title="Goods Movement Reconciliation" note="Goods entering the market (Entry Gate) vs goods sold and exited (Exit Gate), by trader"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Entries</th><th>Entry Weight</th><th>Exits</th><th>Exit Quantity</th><th>Status</th></tr></thead><tbody>{goodsMovement.map((row) => <tr key={row.trader}><td>{row.trader}</td><td>{row.entryCount}</td><td>{row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount}</td><td>{row.exitQuantity.toLocaleString('en-IN')}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="5-Point Market Reconciliation" note="Entry of Goods → Sale of Goods → Fees Calculation → Total Sale → Payment Received, joined per trader with any gaps highlighted"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>1. Entry of Goods</th><th>2. Sale of Goods</th><th>3. Total Sale</th><th>4. Fees Calculated</th><th>5. Payment Received</th><th>Status</th></tr></thead><tbody>{chain.filter((row) => row.trader.toLowerCase().includes(traderFilter.toLowerCase())).map((row) => <tr key={row.trader} style={row.gaps.length ? { background: '#fff5df' } : undefined}><td>{row.trader}</td><td>{row.entryCount} entries · {row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount} exits · {row.exitQuantity.toLocaleString('en-IN')} units</td><td>{money(row.totalSale)}</td><td>{money(row.totalFees)}</td><td>{money(row.totalPaid)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
      {chain.some((row) => row.gaps.length > 0) && <div style={{ marginTop: '.9rem', display: 'grid', gap: '.5rem' }}>{chain.filter((row) => row.gaps.length).map((row) => <div className="alert warning" key={row.trader}><AlertTriangle size={18}/><span><strong>{row.trader}:</strong> {row.gaps.join(' · ')}</span></div>)}</div>}
    </article>
    <article className="panel">
      <PanelTitle title="Reconciliation by Commodity" note="The same 5-point chain broken down by commodity across the whole market, so a gap can be traced to what was actually traded"/>
      <div className="filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search commodity" value={commodityFilter} onChange={(event) => setCommodityFilter(event.target.value)}/></label>
        <label className="filter-actions"><button className="button secondary" onClick={() => setCommodityFilter('')}>Clear Filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Commodity</th><th>Entry of Goods</th><th>Exit of Goods</th><th>Invoices</th><th>Total Sale</th><th>Fees Calculated (1.25%)</th><th>Status</th></tr></thead><tbody>{commodityChain.filter((row) => row.commodity.toLowerCase().includes(commodityFilter.toLowerCase())).map((row) => <tr key={row.commodity} style={row.gaps.length ? { background: '#fff5df' } : undefined}><td>{row.commodity}</td><td>{row.entryCount} lines · {row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount} exits · {row.exitQuantity.toLocaleString('en-IN')} units</td><td>{row.saleCount}</td><td>{money(row.totalSale)}</td><td>{money(row.totalFees)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
      {!commodityChain.length && <p className="muted">No commodity movement or sales recorded yet.</p>}
      {commodityChain.some((row) => row.gaps.length > 0) && <div style={{ marginTop: '.9rem', display: 'grid', gap: '.5rem' }}>{commodityChain.filter((row) => row.gaps.length).map((row) => <div className="alert warning" key={row.commodity}><AlertTriangle size={18}/><span><strong>{row.commodity}:</strong> {row.gaps.join(' · ')}</span></div>)}</div>}
    </article>
    {statementView && <StatementModal statementNumber={statementView} close={() => setStatementView(null)}/>}
    {ledgerView && <LedgerDetailModal statementNumber={ledgerView} close={() => setLedgerView(null)}/>}
  </section>
}

export function ReceiptManagement() {
  const receipts = useReceipts()
  const [filters, setFilters] = useState({ search: '', method: 'All Methods', status: 'All Statuses' })
  const [resent, setResent] = useState(null)
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const filtered = useMemo(() => receipts.filter((row) => `${row.number} ${row.trader} ${row.statementNumber}`.toLowerCase().includes(filters.search.toLowerCase()) && (filters.method === 'All Methods' || row.method === filters.method) && (filters.status === 'All Statuses' || row.status === filters.status)), [receipts, filters])
  const download = (row) => { const file = new Blob([`${row.number}\n${row.trader}\n${row.statementNumber}\nAmount: ${money(row.amount)}\nMethod: ${row.method}\nDate: ${row.paymentDate}`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${row.number}.pdf`; link.click(); URL.revokeObjectURL(link.href) }
  const resend = (row) => { setResent(row.number); pushActivity('Receipt Generated', `${row.number} re-sent to ${row.trader}`) }
  const clear = () => setFilters({ search: '', method: 'All Methods', status: 'All Statuses' })
  return <section>
    <Head title="Receipt Management" description="Central repository of all payment receipts."/>
    {resent && <div className="success-banner"><CheckCircle2 size={19}/> Receipt {resent} re-sent to the trader's registered contact.</div>}
    <article className="panel">
      <div className="filters extended-filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search receipt, trader or statement" value={filters.search} onChange={(event) => change('search', event.target.value)}/></label>
        <label>Method<select value={filters.method} onChange={(event) => change('method', event.target.value)}><option>All Methods</option><option>ICICI QR</option>{paymentModes.map((mode) => <option key={mode}>{mode}</option>)}</select></label>
        <label>Status<select value={filters.status} onChange={(event) => change('status', event.target.value)}><option>All Statuses</option><option>Generated</option></select></label>
        <button className="button secondary" onClick={clear}>Clear filters</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Receipt Number</th><th>Trader</th><th>Statement Number</th><th>Payment Amount</th><th>Payment Method</th><th>Payment Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.number}><td>{row.number}</td><td>{row.trader}</td><td>{row.statementNumber}</td><td>{money(row.amount)}</td><td>{row.method}</td><td>{row.paymentDate}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="Print" onClick={() => window.print()}><Printer size={15}/></button><button title="Download PDF" onClick={() => download(row)}><Download size={15}/></button><button title="Re-send Receipt" onClick={() => resend(row)}><Send size={15}/></button></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filtered.length} of {receipts.length} receipts</span><div><button disabled>‹</button><button className="current">1</button><button disabled>›</button></div></div>
    </article>
  </section>
}

export function TraderMasterView() {
  const [search, setSearch] = useState('')
  const filtered = traderMaster.filter((row) => `${row.name} ${row.license} ${row.gstin}`.toLowerCase().includes(search.toLowerCase()))
  return <section>
    <Head title="Trader Master" description="Read-only trader reference used for verification during reconciliation."/>
    <article className="panel">
      <div className="filters"><label className="filter-search"><Search size={17}/><input placeholder="Search trader, license or GSTIN" value={search} onChange={(event) => setSearch(event.target.value)}/></label></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader Name</th><th>License Number</th><th>Shop Number</th><th>GSTIN</th><th>Mobile</th><th>Shop Address</th><th>Trader Category</th><th>Status</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.license}</td><td>{row.shopNumber}</td><td>{row.gstin}</td><td>{row.mobile}</td><td>{row.address}</td><td>{row.category}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>
  </section>
}

const commodityCollection = [
  { commodity: 'Cashew W320', sales: 508400, fee: 6355 },
  { commodity: 'Black Pepper', sales: 383400, fee: 4793 },
  { commodity: 'Almonds Mamra', sales: 861000, fee: 10763 },
  { commodity: 'Turmeric Fingers', sales: 292800, fee: 3660 },
]

export function MonthlyClosingReport() {
  const ledger = useLedger()
  const months = useMemo(() => [...new Set(ledger.map((row) => row.month))].sort((a, b) => new Date(`1 ${b}`) - new Date(`1 ${a}`)), [ledger])
  const [month, setMonth] = useState(months[0])
  const [report, setReport] = useState('trader')
  const rows = ledger.filter((row) => row.month === month)
  const totalGross = rows.reduce((sum, row) => sum + row.grossSales, 0)
  const totalGenerated = rows.reduce((sum, row) => sum + row.totalPayable, 0)
  const marketFeeCollected = rows.reduce((sum, row) => sum + (row.totalPayable > 0 ? (row.marketFee / row.totalPayable) * row.amountPaid : 0), 0)
  const governmentFeeCollected = rows.reduce((sum, row) => sum + (row.totalPayable > 0 ? (row.governmentFee / row.totalPayable) * row.amountPaid : 0), 0)
  const totalCollection = rows.reduce((sum, row) => sum + row.amountPaid, 0)
  const outstandingCollection = rows.reduce((sum, row) => sum + row.outstanding, 0)
  const manualPayments = rows.length
  const pendingReconciliation = rows.filter((row) => reconciliationStatus(row) !== 'Matched').length
  const exportFile = (format) => { const file = new Blob([`APMC Digital Mandi - Monthly Closing Report\n${month}\nTotal Gross Sales: ${money(totalGross)}\nTotal Fees Generated: ${money(totalGenerated)}\nAPMC Market Fee Collection: ${money(marketFeeCollected)}\nGovernment Fee Collection: ${money(governmentFeeCollected)}\nTotal Collection: ${money(totalCollection)}\nOutstanding Collection: ${money(outstandingCollection)}`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `Monthly-Closing-${month.replace(' ', '-')}.${format}`; link.click(); URL.revokeObjectURL(link.href) }
  return <section>
    <Head title="Monthly Closing Report"><button className="button secondary" onClick={() => exportFile('pdf')}><Download size={16}/> Export PDF</button><button className="button secondary" onClick={() => exportFile('xlsx')}><Download size={16}/> Export Excel</button></Head>
    <div className="dashboard-filters"><label>Month<select value={month} onChange={(event) => setMonth(event.target.value)}>{months.map((option) => <option key={option}>{option}</option>)}</select></label></div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Total Gross Sales" value={money(totalGross)} note="All traders this month"/>
      <Kpi label="Total Fees Generated" value={money(totalGenerated)} note="APMC + Government fee billed"/>
      <Kpi label="APMC Market Fee Collection" value={money(marketFeeCollected)} note="0.75% portion received"/>
      <Kpi label="Government Fee Collection" value={money(governmentFeeCollected)} note="0.50% portion received"/>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginTop: '.75rem' }}>
      <Kpi label="Total Collection" value={money(totalCollection)} note="Amount received"/>
      <Kpi label="Outstanding Collection" value={money(outstandingCollection)} note="Amount pending"/>
      <Kpi label="Manual Payments" value={String(manualPayments).padStart(2, '0')} note="Statements this month"/>
      <Kpi label="Pending Reconciliation" value={String(pendingReconciliation).padStart(2, '0')} note="Not yet matched"/>
    </div>
    <article className="panel">
      <div className="filters">
        {[['trader', 'Trader-wise Collection'], ['commodity', 'Commodity-wise Collection'], ['outstanding', 'Outstanding Report'], ['collection', 'Collection Report'], ['variance', 'Variance Report']].map(([key, label]) => <button key={key} className={`button ${report === key ? 'primary' : 'secondary'}`} onClick={() => setReport(key)}>{label}</button>)}
      </div>
      {report === 'trader' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Gross Sales</th><th>Total Payable</th><th>Amount Paid</th><th>Outstanding</th><th>Status</th></tr></thead><tbody>{rows.map((row) => <tr key={row.statementNumber}><td>{row.trader}</td><td>{money(row.grossSales)}</td><td>{money(row.totalPayable)}</td><td>{money(row.amountPaid)}</td><td>{money(row.outstanding)}</td><td><Status>{row.paymentStatus}</Status></td></tr>)}</tbody></table></div>}
      {report === 'commodity' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Commodity</th><th>Sales Value</th><th>Fee Generated</th></tr></thead><tbody>{commodityCollection.map((row) => <tr key={row.commodity}><td>{row.commodity}</td><td>{money(row.sales)}</td><td>{money(row.fee)}</td></tr>)}</tbody></table></div>}
      {report === 'outstanding' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Statement Number</th><th>Outstanding Amount</th><th>Status</th></tr></thead><tbody>{rows.filter((row) => row.outstanding > 0).map((row) => <tr key={row.statementNumber}><td>{row.trader}</td><td>{row.statementNumber}</td><td>{money(row.outstanding)}</td><td><Status>{row.paymentStatus}</Status></td></tr>)}</tbody></table></div>}
      {report === 'collection' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Statement Number</th><th>Amount Paid</th><th>Payment Date</th></tr></thead><tbody>{rows.filter((row) => row.amountPaid > 0).map((row) => <tr key={row.statementNumber}><td>{row.trader}</td><td>{row.statementNumber}</td><td>{money(row.amountPaid)}</td><td>{row.paymentDate}</td></tr>)}</tbody></table></div>}
      {report === 'variance' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Fees Generated</th><th>Fees Received</th><th>Variance</th><th>Status</th></tr></thead><tbody>{rows.map((row) => <tr key={row.statementNumber}><td>{row.trader}</td><td>{money(row.totalPayable)}</td><td>{money(row.amountPaid)}</td><td>{money(row.totalPayable - row.amountPaid)}</td><td><Status>{reconciliationStatus(row)}</Status></td></tr>)}</tbody></table></div>}
    </article>
  </section>
}

export function AccountsNotifications() {
  const list = useNotifications()
  const unreadCount = list.filter((row) => !row.read).length
  return <section>
    <Head title="Notifications">{unreadCount > 0 && <button className="button secondary" onClick={markAllRead}>Mark all as read</button>}</Head>
    <article className="panel">
      <div style={{ display: 'grid', gap: '.6rem' }}>
        {list.map((row) => <div key={row.id} onClick={() => markRead(row.id)} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', padding: '.85rem 1rem', background: row.read ? 'transparent' : '#f4f8f7', border: '1px solid #e0ebe8', borderRadius: '7px' }}>
          <div><strong style={{ display: 'block', fontSize: '.85rem', color: '#28484e' }}>{row.title}</strong><span style={{ fontSize: '.78rem', color: '#647d7f' }}>{row.message}</span><small style={{ display: 'block', marginTop: '.3rem', fontSize: '.68rem', color: '#8a9999' }}>{row.date} · {row.time}</small></div>
          <Status>{row.read ? 'Read' : 'Unread'}</Status>
        </div>)}
      </div>
    </article>
  </section>
}
