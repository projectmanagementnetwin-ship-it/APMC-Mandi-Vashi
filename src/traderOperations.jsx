import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Bell, Camera, CheckCircle2, ClipboardList, CreditCard, Download, Eye, FileText, History, LayoutDashboard, Lock, Package, Percent, Plus, Printer, QrCode, Receipt as ReceiptIcon, Search, ShoppingBag, Trash2, Truck, Unlock, Upload, X } from 'lucide-react'
import { getActiveRate, todayDateKey } from './commodityRates'
import { addInvoice, cancelInvoice, invoiceItems, nextInvoiceNo, updateInvoice, useInvoices } from './traderInvoices'
import { useGoodsMovementSummary } from './goodsMovement'
import { DateRangeField, marketOptions, matchesDateRange } from './filters'
import { addLocalPurchase, nextLocalPurchaseId, totalLocalPurchaseForMonth, useLocalPurchases } from './localPurchases'
import { useApp } from './state'
import { translateLabel } from './i18n'
import { useTraders } from './traderApprovals'
import { validateLocalPurchaseSeller } from './reconciliationChain'
import { addProduct, importProducts, isDuplicateProduct, productLabel, toggleProductStatus, updateProduct, useActiveProducts, useProducts } from './traderProducts'
import { downloadDocumentPdf, downloadFeeReceiptPdf, downloadInvoicePdf } from './pdfExport'
import { gstForCommodity } from './gstRates'
import { amountInWords } from './numberToWords'
import { addReceipt, getLedger, nextReceiptNo, useReceipts } from './accountsOperations'
import { FeeReceiptTemplate } from './feeReceiptTemplate'
import { useActiveCommodityNames } from './masterCommodities'
import { useActiveVehicleTypes } from './vehicleMaster'
import { addIntimation, nextIntimationMemo, useIntimations } from './entryIntimations'

export const traderOperationsNav = [
  { label: 'Dashboard', path: '/trader/dashboard', icon: LayoutDashboard },
  { label: 'Truck Intimation', path: '/trader/truck-intimation', icon: Truck },
  { label: 'Billing', path: '/trader/billing', icon: FileText },
  { label: 'Invoice History', path: '/trader/invoices', icon: History },
  { label: 'Local Purchase', path: '/trader/local-purchase', icon: ShoppingBag },
  { label: 'Fees Summary', path: '/trader/fees', icon: Percent },
  { label: 'Product Management', path: '/trader/products', icon: Package },
  { label: 'Payments & Receipts', path: '/trader/payments', icon: QrCode },
  { label: 'Transaction History', path: '/trader/transactions', icon: ClipboardList },
  { label: 'Notifications', path: '/trader/notifications', icon: Bell },
]

function useProductCommodityOptions() {
  const products = useActiveProducts()
  return useMemo(() => [...new Set(products.map(productLabel))].sort(), [products])
}

const currentTrader = { name: 'Shree Ganesh Dry Fruits', shop: 'Shop A-124', license: 'APMC/DF/2018/214' }
const marketFeeRate = 0.75
const governmentFeeRate = 0.50
const units = ['Kg', 'Bags', 'Boxes']
const invoiceStatuses = ['Draft', 'Generated', 'Cancelled']
const activityTypes = ['Invoice Created', 'Invoice Edited', 'Invoice Cancelled', 'Fees Generated', 'Payment Completed', 'Payment Failed', 'Receipt Downloaded']
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)

function monthsFromInvoices(list) { return [...new Set(list.map((row) => row.monthKey))].sort((a, b) => new Date(`1 ${b}`) - new Date(`1 ${a}`)) }
function financialYearOf(monthKey) { const date = new Date(`1 ${monthKey}`); const year = date.getFullYear(); const startYear = date.getMonth() >= 3 ? year : year - 1; return `FY ${startYear}-${String(startYear + 1).slice(-2)}` }

function statementNumberFor(monthKey) { const [monthName, year] = monthKey.split(' '); return `CS-${year}-${monthName.slice(0, 3).toUpperCase()}` }
function dueDateFor(monthKey) { const date = new Date(`1 ${monthKey}`); date.setMonth(date.getMonth() + 1); date.setDate(10); return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
function defaultStatement(monthKey) { return { paidAmount: 0, statementNumber: statementNumberFor(monthKey), dueDate: dueDateFor(monthKey) } }
let statementState = { 'July 2026': { paidAmount: 5000, statementNumber: statementNumberFor('July 2026'), dueDate: dueDateFor('July 2026') } }
const statementListeners = new Set()
function stNotify() { statementListeners.forEach((fn) => fn()) }
function stSubscribe(fn) { statementListeners.add(fn); return () => statementListeners.delete(fn) }
function getStatements() { return statementState }
function useStatements() { return useSyncExternalStore(stSubscribe, getStatements) }
function updateStatement(monthKey, patch) { const current = statementState[monthKey] || defaultStatement(monthKey); statementState = { ...statementState, [monthKey]: { ...current, ...patch } }; stNotify() }
function computeStatement(monthKey, invoices, statements, localPurchases = []) {
  const st = statements[monthKey] || defaultStatement(monthKey)
  const grossSales = invoices.filter((row) => row.monthKey === monthKey && row.status === 'Generated').reduce((sum, row) => sum + row.totalAmount, 0)
  const localPurchase = totalLocalPurchaseForMonth(currentTrader.name, monthKey, localPurchases)
  const netSales = Math.max(0, grossSales - localPurchase)
  const marketFee = netSales * (marketFeeRate / 100)
  const governmentFee = netSales * (governmentFeeRate / 100)
  const totalPayable = marketFee + governmentFee
  const paidAmount = Number(st.paidAmount || 0)
  const outstanding = Math.max(0, totalPayable - paidAmount)
  const status = totalPayable <= 0 ? 'No Fees Due' : paidAmount <= 0 ? 'Pending' : outstanding <= 0 ? 'Paid' : 'Partially Paid'
  return { monthKey, statementNumber: st.statementNumber, dueDate: st.dueDate, grossSales, localPurchase, netSales, marketFeeRate, governmentFeeRate, marketFee, governmentFee, totalPayable, paidAmount, outstanding, status }
}

let auditSeq = 1002
let auditRows = [
  { id: 'AL-1001', date: '05 Aug 2026', time: '10:12 AM', activity: 'Invoice Created', reference: 'INV-2026-4101', status: 'Success', details: 'Invoice generated for Cashew W320 · ₹5,08,400' },
  { id: 'AL-1000', date: '05 Aug 2026', time: '09:40 AM', activity: 'Invoice Created', reference: 'INV-2026-4100', status: 'Success', details: 'Invoice generated for Black Pepper · ₹2,07,400' },
  { id: 'AL-0999', date: '04 Aug 2026', time: '04:55 PM', activity: 'Invoice Created', reference: 'INV-2026-4099', status: 'Success', details: 'Invoice generated for Almonds Mamra · ₹8,61,000' },
  { id: 'AL-0998', date: '20 Jul 2026', time: '11:20 AM', activity: 'Invoice Created', reference: 'INV-2026-4098', status: 'Success', details: 'Invoice generated for Turmeric Fingers · ₹2,92,800' },
  { id: 'AL-0997', date: '18 Jul 2026', time: '03:10 PM', activity: 'Invoice Created', reference: 'INV-2026-4097', status: 'Success', details: 'Invoice generated for Raisins Green · ₹1,56,000' },
  { id: 'AL-0996', date: '15 Jul 2026', time: '01:05 PM', activity: 'Invoice Cancelled', reference: 'INV-2026-4096', status: 'Info', details: 'Invoice cancelled for Dry Ginger · buyer withdrew order' },
  { id: 'AL-0995', date: '22 Jul 2026', time: '10:00 AM', activity: 'Fees Generated', reference: 'CS-2026-JUL', status: 'Success', details: 'Monthly fee statement generated for July 2026' },
  { id: 'AL-0994', date: '23 Jul 2026', time: '11:15 AM', activity: 'Payment Failed', reference: 'CS-2026-JUL', status: 'Failed', details: 'UPI payment timed out before confirmation' },
  { id: 'AL-0993', date: '25 Jul 2026', time: '02:30 PM', activity: 'Payment Completed', reference: 'CS-2026-JUL', status: 'Success', details: 'Fees payment of ₹5,000 completed via ICICI QR' },
  { id: 'AL-0992', date: '25 Jul 2026', time: '02:31 PM', activity: 'Receipt Downloaded', reference: 'RCPT-2026-5500', status: 'Info', details: 'Payment receipt downloaded' },
]
const auditListeners = new Set()
function auditNotify() { auditListeners.forEach((fn) => fn()) }
function auditSubscribe(fn) { auditListeners.add(fn); return () => auditListeners.delete(fn) }
function getAudit() { return auditRows }
function useAudit() { return useSyncExternalStore(auditSubscribe, getAudit) }
function pushAudit(partial) { const now = new Date(); const row = { id: `AL-${auditSeq++}`, date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }), status: 'Success', ...partial }; auditRows = [row, ...auditRows]; auditNotify() }

let txnSeq = 88342001
function nextTxnRef() { return `ICICI-TXN-${txnSeq++}` }

let notifications = [
  { id: 'NT-1', title: 'Fees Generated', message: 'Monthly fee statement for August 2026 is ready for review.', date: '05 Aug 2026', time: '12:00 PM', read: false },
  { id: 'NT-2', title: 'Payment Due Reminder', message: 'Fees payment for August 2026 is due by 10 Sep 2026.', date: '05 Aug 2026', time: '09:00 AM', read: false },
  { id: 'NT-3', title: 'Invoice Generated', message: 'Invoice INV-2026-4101 generated successfully for Cashew W320.', date: '05 Aug 2026', time: '10:12 AM', read: true },
  { id: 'NT-4', title: 'Payment Successful', message: 'Fees payment for July 2026 received. Receipt RCPT-2026-5500 generated.', date: '25 Jul 2026', time: '02:31 PM', read: true },
  { id: 'NT-5', title: 'APMC Circular', message: 'Revised market fee schedule effective from next quarter. Read the full circular.', date: '22 Jul 2026', time: '11:00 AM', read: true },
  { id: 'NT-6', title: 'License Renewal Reminder', message: 'Trading license APMC/DF/2018/214 is due for renewal in 45 days.', date: '20 Jul 2026', time: '09:30 AM', read: false },
  { id: 'NT-7', title: 'Announcement', message: 'APMC Vashi market will observe a holiday on the upcoming public holiday.', date: '15 Jul 2026', time: '08:00 AM', read: true },
]
const notifListeners = new Set()
function notifNotify() { notifListeners.forEach((fn) => fn()) }
function notifSubscribe(fn) { notifListeners.add(fn); return () => notifListeners.delete(fn) }
function getNotifications() { return notifications }
function useNotifications() { return useSyncExternalStore(notifSubscribe, getNotifications) }
function markRead(id) { notifications = notifications.map((row) => row.id === id ? { ...row, read: true } : row); notifNotify() }
function markAllRead() { notifications = notifications.map((row) => ({ ...row, read: true })); notifNotify() }
function pushNotification(row) { if (notifications.some((item) => item.id === row.id)) return; notifications = [row, ...notifications]; notifNotify() }
function parseDueDate(label) { const [day, mon, year] = label.split(' '); return new Date(`${mon} ${day}, ${year}`) }
function generateFeeReminders(invoices, statements, localPurchases) {
  const now = new Date()
  const stamp = { date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) }
  monthsFromInvoices(invoices).forEach((monthKey) => {
    const statement = computeStatement(monthKey, invoices, statements, localPurchases)
    if (statement.outstanding <= 0) return
    const daysToDue = Math.ceil((parseDueDate(statement.dueDate) - now) / 86400000)
    if (daysToDue < 0) {
      pushNotification({ id: `OVERDUE-${statement.statementNumber}`, title: 'Payment Due Date Passed', message: `Fees payment of ${money(statement.outstanding)} for ${monthKey} was due on ${statement.dueDate} and is now overdue.`, ...stamp, read: false })
    } else if (daysToDue <= 7) {
      pushNotification({ id: `DUE-${statement.statementNumber}`, title: 'Payment Due Amount Reminder', message: `Fees payment of ${money(statement.outstanding)} for ${monthKey} is due by ${statement.dueDate} (${daysToDue} day${daysToDue === 1 ? '' : 's'} left).`, ...stamp, read: false })
    }
  })
}

const ButtonLink = ({ to, children, primary = false }) => <Link className={`button ${primary ? 'primary' : 'secondary'}`} to={to}>{children}</Link>
function Head({ title, children }) { const { language } = useApp(); return <div className="page-heading ops-head"><div><h1>{translateLabel(title, language)}</h1></div>{children && <div className="page-actions">{children}</div>}</div> }
function PanelTitle({ title, note, link, children }) { const { language } = useApp(); return <div className="panel-title"><div><h2>{translateLabel(title, language)}</h2><p>{note}</p></div>{link && <ButtonLink to={link}>View history</ButtonLink>}{children}</div> }
function Kpi({ label, value, note, tone = 'teal' }) { const { language } = useApp(); return <article className={`ops-kpi ${tone}`}><span>{translateLabel(label, language)}</span><strong style={{ fontFamily: "'Montserrat', sans-serif" }}>{value}</strong><small>{note}</small></article> }
function Field({ label, value, type = 'text', onChange, onKeyDown, error, placeholder, full = false }) { const { language } = useApp(); return <label className="field" style={full ? { gridColumn: '1 / -1' } : undefined}><span>{translateLabel(label, language)}</span><input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange?.(event.target.value)} onKeyDown={onKeyDown}/>{error && <small className="field-error">{error}</small>}</label> }
function Select({ label, value, options, onChange, full = false }) { return <label className="field" style={full ? { gridColumn: '1 / -1' } : undefined}><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select></label> }
function PassItem({ label, value }) { return <div><span>{label}</span><strong>{value}</strong></div> }
function Status({ children }) {
  const { language } = useApp()
  const tone = ['Generated', 'Paid', 'Success', 'Read', 'Verified', 'Arrived'].includes(children) ? { background: '#e3f4ea', color: '#1f7a52' }
    : ['Cancelled', 'Failed'].includes(children) ? { background: '#fbe4e0', color: '#a4402c' }
    : ['Draft', 'Pending', 'Info', 'Unread', 'No Fees Due', 'Pending Arrival'].includes(children) ? { background: '#e3f0f4', color: '#29647a' }
    : { background: '#fff3d8', color: '#b45309' }
  return <span className="status" style={tone}>{translateLabel(children, language)}</span>
}

function InvoiceTemplate({ invoice, copyLabel }) {
  const lines = invoiceItems(invoice)
  const gstLines = lines.map((line) => { const gst = gstForCommodity(line.commodity); return { ...line, hsn: gst.hsn, gstRate: gst.rate } })
  const taxable = gstLines.reduce((sum, line) => sum + line.amount, 0)
  const cgst = gstLines.reduce((sum, line) => sum + (line.amount * line.gstRate) / 200, 0)
  const sgst = cgst
  const grandTotal = taxable + cgst + sgst
  const primaryGstRate = gstLines[0]?.gstRate ?? 5
  return <article className="tax-invoice">
    <div className="tax-invoice-letterhead">
      <div className="tax-invoice-emblem">A</div>
      <div className="tax-invoice-letterhead-text"><p className="tax-invoice-market">AGRICULTURAL PRODUCE MARKET COMMITTEE, VASHI</p><small>Sector 19, APMC Market Yard, Vashi, Navi Mumbai - 400705 · GSTIN: 27AAAAA0000A1Z5</small></div>
      {copyLabel && <span className="status status-blue">{copyLabel}</span>}
    </div>
    <div className="tax-invoice-title-row">
      <h2>Tax Invoice</h2>
      <div className="tax-invoice-meta"><span><strong>Invoice No.</strong> {invoice.id}</span><span><strong>Date</strong> {invoice.date}, {invoice.time}</span></div>
    </div>
    <div className="tax-invoice-parties">
      <div className="tax-invoice-party"><p>Sold By</p><strong>{currentTrader.name}</strong><span>{currentTrader.shop}</span><span>License: {currentTrader.license}</span></div>
      <div className="tax-invoice-party"><p>Billed To</p><strong>{invoice.buyerName || 'Cash Buyer'}</strong><span>{invoice.buyerMobile || '—'}</span>{invoice.buyerGstin && <span>GSTIN: {invoice.buyerGstin}</span>}<span>Payment Mode: {invoice.paymentMode || 'Cash'}</span></div>
      <div className="tax-invoice-qr"><QrCode size={64}/><small>Scan to verify</small></div>
    </div>
    <table className="tax-invoice-items">
      <thead><tr><th>Sr</th><th>HSN</th><th>Description of Goods</th><th>Qty</th><th>Unit</th><th>Rate (₹)</th><th>Taxable Value (₹)</th></tr></thead>
      <tbody>{gstLines.map((line, index) => <tr key={index}><td>{index + 1}</td><td>{line.hsn}</td><td>{line.commodity}</td><td>{line.quantity}</td><td>{line.unit}</td><td>{money(line.rate)}</td><td>{money(line.amount)}</td></tr>)}</tbody>
    </table>
    <div className="tax-invoice-summary">
      <div className="tax-invoice-words"><span>Amount in Words</span><strong>{amountInWords(grandTotal)}</strong></div>
      <div className="tax-invoice-totals">
        <div><span>Taxable Value</span><strong>{money(taxable)}</strong></div>
        <div><span>CGST @ {(primaryGstRate / 2).toFixed(1)}%</span><strong>{money(cgst)}</strong></div>
        <div><span>SGST @ {(primaryGstRate / 2).toFixed(1)}%</span><strong>{money(sgst)}</strong></div>
        <div className="tax-invoice-grand-total"><span>Grand Total</span><strong>{money(grandTotal)}</strong></div>
      </div>
    </div>
    <div className="tax-invoice-footer">
      <div className="tax-invoice-declaration">
        <p>Declaration: Goods once sold will not be taken back. Subject to Vashi jurisdiction only.</p>
        <p>GST rates shown are illustrative, per common HSN classification, for demonstration only.</p>
        <p>This is a system-generated invoice through APMC Digital Mandi.</p>
        <Status>{invoice.status}</Status>
      </div>
      <div className="tax-invoice-signature"><span>For {currentTrader.name}</span><div className="signature-line"/><span>Authorised Signatory</span></div>
    </div>
  </article>
}

function downloadInvoiceBillPdf(invoice, copyLabel) {
  downloadInvoicePdf({
    filename: `${invoice.id}.pdf`,
    invoiceNo: invoice.id,
    date: invoice.date,
    time: invoice.time,
    copyLabel,
    seller: { name: currentTrader.name, lines: [currentTrader.shop, `License: ${currentTrader.license}`] },
    buyer: { name: invoice.buyerName, lines: [invoice.buyerMobile || '—', ...(invoice.buyerGstin ? [`GSTIN: ${invoice.buyerGstin}`] : []), `Payment Mode: ${invoice.paymentMode || 'Cash'}`] },
    items: invoiceItems(invoice),
    status: invoice.status,
  })
}

function InvoiceModal({ invoice, close, justGenerated = false }) {
  const [copy, setCopy] = useState('Buyer Copy')
  const downloadPdf = () => downloadInvoiceBillPdf(invoice, copy)
  const printCopy = (label) => { setCopy(label); setTimeout(() => window.print(), 60) }
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal"><button className="modal-close" onClick={close}><X size={19}/></button>
    <InvoiceTemplate invoice={invoice} copyLabel={copy}/>
    <p className="muted" style={{ padding: '0 1.4rem', margin: '.9rem 0 0', fontSize: '.76rem' }}>Print two copies of this bill — one for the Exit Gate operator and one for the buyer's own reference.</p>
    <div className="modal-actions">
      <button className="button secondary" onClick={() => printCopy('Exit Gate Copy')}><Printer size={16}/> Print Exit Gate Copy</button>
      <button className="button secondary" onClick={() => printCopy('Buyer Copy')}><Printer size={16}/> Print Buyer Copy</button>
      <button className="button secondary" onClick={downloadPdf}><Download size={16}/> Download PDF</button>
      {justGenerated && <ButtonLink to="/trader/invoices">View Invoice History</ButtonLink>}
      <button className="button primary" onClick={close}>{justGenerated ? 'New Invoice' : 'Close'}</button>
    </div>
  </section></div>
}

function BillsTable({ rows }) { return <div className="table-wrap"><table className="data-table"><thead><tr><th>Invoice No</th><th>Date</th><th>Buyer</th><th>Commodity</th><th>Total Amount</th><th>Status</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.date}</td><td>{row.buyerName || '—'}</td><td>{row.commodity}</td><td>{money(row.totalAmount)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div> }

export function TraderDashboard() {
  const commodityTypes = useProductCommodityOptions()
  const invoices = useInvoices()
  const statements = useStatements()
  const localPurchases = useLocalPurchases()
  useEffect(() => { generateFeeReminders(invoices, statements, localPurchases) }, [invoices, statements, localPurchases])
  const [filters, setFilters] = useState({ date: todayDateKey(), commodity: 'All Commodities' })
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const filtered = useMemo(() => invoices.filter((row) => filters.commodity === 'All Commodities' || invoiceItems(row).some((item) => item.commodity === filters.commodity)), [invoices, filters])
  const selectedDateLabel = filters.date ? new Date(filters.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''
  const selectedMonthLabel = filters.date ? new Date(filters.date).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : ''
  const todayInvoices = filtered.filter((row) => row.status === 'Generated' && row.date === selectedDateLabel)
  const todaySales = todayInvoices.reduce((sum, row) => sum + row.totalAmount, 0)
  const monthlySales = filtered.filter((row) => row.status === 'Generated' && row.monthKey === selectedMonthLabel).reduce((sum, row) => sum + row.totalAmount, 0)
  const months = monthsFromInvoices(invoices)
  const totalFeesDue = months.reduce((sum, month) => sum + computeStatement(month, invoices, statements, localPurchases).outstanding, 0)
  const goodsMovement = useGoodsMovementSummary().filter((row) => row.trader === currentTrader.name)
  return <section>
    <Head title="Trader Dashboard"><ButtonLink primary to="/trader/billing"><Plus size={16}/> Create New Bill</ButtonLink></Head>
    <div className="dashboard-filters">
      <label>Date<input type="date" value={filters.date} onChange={(event) => update('date', event.target.value)}/></label>
      <label>Commodity<select value={filters.commodity} onChange={(event) => update('commodity', event.target.value)}><option>All Commodities</option>{commodityTypes.map((commodity) => <option key={commodity}>{commodity}</option>)}</select></label>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Today's Sales Amount" value={money(todaySales)} note="Generated invoices for selected date"/>
      <Kpi label="Monthly Sales Amount" value={money(monthlySales)} note={selectedMonthLabel || 'Selected month'}/>
      <Kpi label="Total Fees Due" value={money(totalFeesDue)} note="Across all fee statements"/>
      <Kpi label="Bills Generated Today" value={String(todayInvoices.length).padStart(2, '0')} note="Invoices generated"/>
    </div>
    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Recent bills" note="Latest generated invoices" link="/trader/invoices"/><BillsTable rows={filtered.filter((row) => row.status === 'Generated').slice(0, 6)}/></article>
      <article className="panel"><PanelTitle title="Quick actions" note="Start or continue billing tasks"/><div className="quick-actions">
        <ButtonLink primary to="/trader/billing"><FileText size={17}/> Create New Bill</ButtonLink>
        <ButtonLink to="/trader/invoices"><History size={17}/> View Invoice History</ButtonLink>
        <ButtonLink to="/trader/fees"><Percent size={17}/> View Fees Summary</ButtonLink>
        <ButtonLink to="/trader/payments"><QrCode size={17}/> Pay Fees</ButtonLink>
      </div></article>
    </div>
    <article className="panel">
      <PanelTitle title="Goods Movement Reconciliation" note="Goods brought into the market (Entry Gate) vs goods sold and exited (Exit Gate)"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Entries</th><th>Entry Weight</th><th>Exits</th><th>Exit Quantity</th><th>Status</th></tr></thead><tbody>{goodsMovement.map((row) => <tr key={row.trader}><td>{row.entryCount}</td><td>{row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount}</td><td>{row.exitQuantity.toLocaleString('en-IN')}</td><td><Status>{row.status}</Status></td></tr>)}{!goodsMovement.length && <tr><td colSpan="5" className="muted">No entry or exit records yet.</td></tr>}</tbody></table></div>
    </article>
  </section>
}

const billingUid = () => Math.random().toString(36).slice(2, 10)
const emptyDraftLine = () => ({ query: { text: '' }, commodity: '', unit: 'Kg', quantity: '', rate: '' })
const emptyInvoiceForm = () => ({ buyerName: '', buyerMobile: '', buyerGstin: '', paymentMode: 'Cash', remarks: '' })
const makeInvoiceMeta = () => { const now = new Date(); return { id: nextInvoiceNo(), date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }), monthKey: now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) } }
const paymentModes = ['Cash', 'UPI / QR', 'Bank Transfer', 'Cheque', 'Credit']

function ProductSearch({ query, onQueryChange, error }) {
  const products = useActiveProducts()
  const [open, setOpen] = useState(false)
  const options = products.filter((row) => `${row.commodity} ${row.type}`.toLowerCase().includes(query.text.toLowerCase()))
  return <div className="autocomplete commodity-search" style={{ gridColumn: '1 / -1' }}>
    <label className="field"><span>Commodity / Type *</span>
      <input value={query.text} autoComplete="off" placeholder="Search commodity or type — e.g. Cashew W320" onFocus={() => setOpen(true)} onChange={(event) => { onQueryChange({ text: event.target.value }); setOpen(true) }} onKeyDown={(event) => { if (event.key === 'Enter' && options[0]) { event.preventDefault(); onQueryChange({ pick: options[0] }); setOpen(false) } }}/>
      {error && <small className="field-error">{error}</small>}
    </label>
    {open && <div className="suggestions">{options.map((row) => <button type="button" key={row.id} onMouseDown={() => { onQueryChange({ pick: row }); setOpen(false) }}><strong>{row.commodity} · {row.type}</strong><span>{row.unit} · Reference {money(row.price)}</span></button>)}{!options.length && <span>No matching product — add it in Product Management</span>}</div>}
  </div>
}

const emptyIntimationForm = (vehicleType) => ({ vehicle: '', vehicleType, driverName: '', driverMobile: '', fromPlace: '' })
const emptyIntimationItem = (commodity) => ({ id: billingUid(), commodity, bags: '', weightPerBag: '' })

export function TruckIntimation() {
  const commodityTypes = useActiveCommodityNames()
  const activeVehicleTypes = useActiveVehicleTypes()
  const vehicleTypeOptions = activeVehicleTypes.length ? activeVehicleTypes.map((row) => row.type) : ['Goods Carrier / Truck', 'Mini Truck', 'Tempo', 'Tractor', 'Pickup', 'Container', 'Other']
  const myIntimations = useIntimations().filter((row) => row.trader === currentTrader.name)
  const [form, setForm] = useState(() => emptyIntimationForm(vehicleTypeOptions[0]))
  const [items, setItems] = useState(() => [emptyIntimationItem(commodityTypes[0])])
  const [errors, setErrors] = useState({})
  const [created, setCreated] = useState(null)
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const updateItem = (id, patch) => setItems((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item))
  const addItem = () => setItems((current) => [...current, emptyIntimationItem(commodityTypes[0])])
  const removeItem = (id) => setItems((current) => current.filter((item) => item.id !== id))
  const validate = () => {
    const next = {}
    if (!/^[A-Z]{2}\s?\d{2}\s?[A-Z]{1,3}\s?\d{4}$/i.test(form.vehicle.trim())) next.vehicle = 'Enter a valid vehicle number, e.g. MH 43 BK 7812.'
    if (!form.driverName.trim()) next.driverName = 'Enter driver name.'
    if (!form.driverMobile.trim()) next.driverMobile = 'Enter driver mobile number.'
    if (!form.fromPlace.trim()) next.fromPlace = 'Enter from place.'
    if (items.some((item) => !item.bags || Number(item.bags) <= 0 || !item.weightPerBag || Number(item.weightPerBag) <= 0)) next.items = 'Enter bags and weight per bag for every commodity.'
    return next
  }
  const submit = () => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const now = new Date()
    const row = addIntimation({
      memo: nextIntimationMemo(), trader: currentTrader.name, vehicle: form.vehicle.trim().toUpperCase(), vehicleType: form.vehicleType,
      driverName: form.driverName.trim(), driverMobile: form.driverMobile.trim(), fromPlace: form.fromPlace.trim(),
      items: items.map((item) => ({ commodity: item.commodity, bags: Number(item.bags), weightPerBag: Number(item.weightPerBag) })),
      createdAt: `${now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}`,
      status: 'Pending Arrival',
    })
    setCreated(row)
    setForm(emptyIntimationForm(vehicleTypeOptions[0])); setItems([emptyIntimationItem(commodityTypes[0])]); setErrors({})
  }
  return <section>
    <Head title="Truck Intimation"/>
    <p className="muted" style={{ marginTop: '-.7rem' }}>Notify the Entry Gate before your truck leaves — enter the vehicle number here and share it with your driver. The gate operator's New Entry form fills in automatically the moment that vehicle number is typed.</p>
    <section className="ops-section">
      <h2>New Truck Intimation</h2>
      <div className="form-grid">
        <Field label="Vehicle Number *" value={form.vehicle} onChange={(value) => update({ vehicle: value.toUpperCase() })} error={errors.vehicle} placeholder="MH 43 BK 7812"/>
        <Select label="Vehicle Type *" value={form.vehicleType} options={vehicleTypeOptions} onChange={(value) => update({ vehicleType: value })}/>
        <Field label="Driver Name *" value={form.driverName} onChange={(value) => update({ driverName: value })} error={errors.driverName} placeholder="Driver's full name"/>
        <Field label="Driver Mobile *" value={form.driverMobile} onChange={(value) => update({ driverMobile: value })} error={errors.driverMobile} placeholder="98765 43210"/>
        <Field label="From Place *" value={form.fromPlace} onChange={(value) => update({ fromPlace: value })} error={errors.fromPlace} placeholder="City, State" full/>
      </div>
    </section>
    <section className="ops-section">
      <div className="section-head"><div><h2>Commodities</h2><p>What this truck is bringing in.</p></div><button className="button secondary" type="button" onClick={addItem}><Plus size={16}/> Add Commodity</button></div>
      {errors.items && <p className="field-error">{errors.items}</p>}
      <div className="invoice-item-lines">{items.map((item, index) => <div className="invoice-item-line" key={item.id}>
        <div className="invoice-item-head"><strong>Commodity {index + 1}</strong>{items.length > 1 && <button className="line-delete" type="button" onClick={() => removeItem(item.id)}><X size={16}/></button>}</div>
        <div className="form-grid">
          <Select label="Commodity *" value={item.commodity} options={commodityTypes} onChange={(value) => updateItem(item.id, { commodity: value })}/>
          <Field label="Bags *" type="number" value={item.bags} onChange={(value) => updateItem(item.id, { bags: value })} placeholder="48"/>
          <Field label="Weight / Bag (kg) *" type="number" value={item.weightPerBag} onChange={(value) => updateItem(item.id, { weightPerBag: value })} placeholder="25"/>
        </div>
      </div>)}</div>
    </section>
    <div className="page-actions form-submit-row" style={{ justifyContent: 'flex-end' }}>
      <button className="button primary" type="button" onClick={submit}><CheckCircle2 size={18}/> Generate Intimation</button>
    </div>
    {created && <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal exit-success"><button className="modal-close" onClick={() => setCreated(null)}><X size={19}/></button>
      <div className="success-head"><CheckCircle2 size={42}/><div><p>TRUCK INTIMATION SAVED</p><h2>Vehicle {created.vehicle} Registered</h2><span>Share the vehicle number with your driver — the Entry Gate fetches these details automatically on arrival.</span></div></div>
      <div className="modal-pass-grid"><PassItem label="Vehicle Number" value={created.vehicle}/><PassItem label="Driver" value={created.driverName}/><PassItem label="From" value={created.fromPlace}/><PassItem label="Commodities" value={created.items.map((item) => item.commodity).join(', ')}/><PassItem label="Reference No." value={created.memo}/><PassItem label="Created" value={created.createdAt}/></div>
      <div className="modal-actions"><button className="button primary" onClick={() => setCreated(null)}>Create Another</button></div>
    </section></div>}
    <article className="panel">
      <PanelTitle title="My Truck Intimations" note="Vehicles you've registered ahead of arrival"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Vehicle</th><th>Driver</th><th>From</th><th>Commodities</th><th>Created</th><th>Status</th></tr></thead><tbody>{myIntimations.map((row) => <tr key={row.memo}><td>{row.vehicle}</td><td>{row.driverName}</td><td>{row.fromPlace}</td><td>{row.items.map((item) => item.commodity).join(', ')}</td><td>{row.createdAt}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
      {!myIntimations.length && <p className="muted">No truck intimations yet.</p>}
    </article>
  </section>
}

export function Billing() {
  const navigate = useNavigate()
  const [meta, setMeta] = useState(makeInvoiceMeta)
  const [form, setForm] = useState(emptyInvoiceForm())
  const [items, setItems] = useState([])
  const [draftLine, setDraftLine] = useState(emptyDraftLine)
  const [errors, setErrors] = useState({})
  const [previewInvoice, setPreviewInvoice] = useState(null)
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const removeItem = (id) => setItems((current) => current.filter((item) => item.id !== id))

  const approvedRate = getActiveRate(draftLine.commodity, todayDateKey())
  const draftRateIssue = approvedRate && draftLine.rate !== '' && Number(draftLine.rate) < approvedRate.minRate ? `⚠ Below today's approved minimum (${money(approvedRate.minRate)}/${approvedRate.unit}).`
    : approvedRate && draftLine.rate !== '' && Number(draftLine.rate) > approvedRate.maxRate ? `⚠ Above today's approved maximum (${money(approvedRate.maxRate)}/${approvedRate.unit}).`
    : null
  const draftAmount = Number(draftLine.quantity || 0) * Number(draftLine.rate || 0)
  const canAddLine = draftLine.commodity && Number(draftLine.quantity) > 0 && Number(draftLine.rate) > 0
  const handleDraftQuery = (next) => {
    if (next.pick) setDraftLine((current) => ({ ...current, query: { text: productLabel(next.pick) }, commodity: productLabel(next.pick), unit: next.pick.unit, rate: String(next.pick.price) }))
    else setDraftLine((current) => ({ ...current, query: next, commodity: '' }))
  }
  const addToInvoice = () => {
    if (!canAddLine) { setErrors((current) => ({ ...current, draft: 'Search a product and enter quantity + rate before adding.' })); return }
    setItems((current) => [...current, { id: billingUid(), commodity: draftLine.commodity, unit: draftLine.unit, quantity: Number(draftLine.quantity), rate: Number(draftLine.rate), amount: draftAmount }])
    setDraftLine(emptyDraftLine())
    setErrors((current) => ({ ...current, draft: undefined, items: undefined }))
  }
  const handleRateKeyDown = (event) => { if (event.key === 'Enter') { event.preventDefault(); addToInvoice() } }

  const totalAmount = items.reduce((sum, item) => sum + item.amount, 0)
  const gstLines = items.map((item) => { const gst = gstForCommodity(item.commodity); return { ...item, gstRate: gst.rate } })
  const cgst = gstLines.reduce((sum, item) => sum + (item.amount * item.gstRate) / 200, 0)
  const sgst = cgst
  const grandTotal = totalAmount + cgst + sgst
  const hasRateIssue = items.some((item) => {
    const rate = getActiveRate(item.commodity, todayDateKey())
    return rate && (item.rate < rate.minRate || item.rate > rate.maxRate)
  })
  const validate = () => {
    const next = {}
    if (!items.length) next.items = 'Add at least one product to the invoice.'
    if (!form.buyerName.trim()) next.buyerName = 'Enter buyer name.'
    return next
  }
  const buildEntry = (status) => {
    const lineItems = items.map(({ commodity, unit, quantity, rate, amount }) => ({ commodity, unit, quantity, rate, amount }))
    const primary = lineItems[0] || { commodity: '', quantity: 0, unit: 'Kg', rate: 0 }
    return { ...meta, commodity: lineItems.map((line) => line.commodity).join(', '), quantity: primary.quantity, unit: primary.unit, rate: primary.rate, totalAmount, items: lineItems, buyerName: form.buyerName.trim(), buyerMobile: form.buyerMobile.trim(), buyerGstin: form.buyerGstin.trim(), paymentMode: form.paymentMode, remarks: form.remarks.trim(), status }
  }
  const resetForm = () => { setForm(emptyInvoiceForm()); setItems([]); setDraftLine(emptyDraftLine()); setErrors({}) }
  const saveDraft = () => { addInvoice(buildEntry('Draft')); resetForm(); setMeta(makeInvoiceMeta()) }
  const generate = () => {
    if (hasRateIssue) { setErrors((current) => ({ ...current, rate: 'Fix the rate warnings on the added products before generating the invoice.' })); return }
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const entry = buildEntry('Generated')
    addInvoice(entry)
    pushAudit({ activity: 'Invoice Created', reference: entry.id, details: `Invoice generated for ${entry.commodity} · ${money(entry.totalAmount)}` })
    setPreviewInvoice(entry)
    resetForm(); setMeta(makeInvoiceMeta())
  }
  return <section>
    <Head title="Create Invoice"/>
    <div className="ops-system"><span><strong>Invoice Number:</strong> {meta.id}</span><span><strong>Invoice Date:</strong> {meta.date}</span><span><strong>Trader Name:</strong> {currentTrader.name}</span><span><strong>Shop Name:</strong> {currentTrader.shop}</span><span><strong>License Number:</strong> {currentTrader.license}</span><em>Auto-assigned</em></div>
    <div className="billing-layout">
      <div>
        <section className="ops-section">
          <div className="section-head"><div><h2>Add Item</h2><p>Search a product, enter quantity and rate, then add it to the invoice.</p></div><span className="muted" style={{ fontSize: '.7rem' }}>Press Enter on rate to add</span></div>
          <div className="form-grid">
            <ProductSearch query={draftLine.query} onQueryChange={handleDraftQuery} error={errors.draft}/>
            <Field label="Quantity *" type="number" value={draftLine.quantity} onChange={(value) => setDraftLine((current) => ({ ...current, quantity: value }))} placeholder="620"/>
            <Select label="Unit *" value={draftLine.unit} options={units} onChange={(value) => setDraftLine((current) => ({ ...current, unit: value }))}/>
            {draftLine.commodity && <div style={{ gridColumn: '1 / -1' }}>
              {approvedRate ? <div className="lookup-success"><CheckCircle2 size={18}/><span><strong>Today's Approved Market Rate</strong><small>{money(approvedRate.minRate)} – {money(approvedRate.maxRate)} per {approvedRate.unit}</small></span></div>
              : <div className="alert warning"><span>No approved market rate has been published for {draftLine.commodity} today. Rate entry will not be validated.</span></div>}
            </div>}
            <Field label="Rate per unit *" type="number" value={draftLine.rate} onChange={(value) => setDraftLine((current) => ({ ...current, rate: value }))} onKeyDown={handleRateKeyDown} error={draftRateIssue} placeholder="820"/>
            <label className="field read-field"><span>Line Amount</span><output>{money(draftAmount)}</output></label>
          </div>
          <div className="page-actions" style={{ justifyContent: 'flex-end', marginTop: '.7rem' }}>
            <button className="button primary" type="button" onClick={addToInvoice} disabled={!canAddLine}><Plus size={16}/> Add to Invoice</button>
          </div>
        </section>
        <section className="ops-section">
          <div className="section-head"><div><h2>Buyer Details</h2></div></div>
          <div className="form-grid">
            <Field label="Buyer Name *" value={form.buyerName} onChange={(value) => update({ buyerName: value })} error={errors.buyerName} placeholder="Buyer / purchaser name"/>
            <Field label="Buyer Mobile (optional)" value={form.buyerMobile} onChange={(value) => update({ buyerMobile: value })} placeholder="98765 43210"/>
            <Field label="Buyer GSTIN (optional)" value={form.buyerGstin} onChange={(value) => update({ buyerGstin: value })} placeholder="27ABCDE1234F1Z5"/>
            <Select label="Payment Mode" value={form.paymentMode} options={paymentModes} onChange={(value) => update({ paymentMode: value })}/>
            <label className="field" style={{ gridColumn: '1 / -1' }}><span>Remarks (optional)</span><textarea value={form.remarks} onChange={(event) => update({ remarks: event.target.value })} placeholder="Add any observation"/></label>
          </div>
        </section>
      </div>
      <aside className="billing-sidebar">
        <div className="billing-sidebar-head"><h2>Items on this Invoice</h2><span className="billing-count">{items.length}</span></div>
        <div className="billing-sidebar-items">
          {items.map((item) => <div className="billing-sidebar-item" key={item.id}>
            <div className="billing-sidebar-item-row"><strong>{item.commodity}</strong><button type="button" onClick={() => removeItem(item.id)} aria-label="Remove item"><X size={14}/></button></div>
            <span>{item.quantity} {item.unit} × {money(item.rate)}</span>
            <strong className="billing-sidebar-item-amount">{money(item.amount)}</strong>
          </div>)}
          {!items.length && <p className="billing-sidebar-empty">No products added yet.</p>}
        </div>
        <div className="billing-sidebar-totals">
          <div><span>Goods Value</span><strong>{money(totalAmount)}</strong></div>
          <div><span>CGST</span><strong>{money(cgst)}</strong></div>
          <div><span>SGST</span><strong>{money(sgst)}</strong></div>
          <div className="billing-sidebar-grand"><span>Total Payable</span><strong>{money(grandTotal)}</strong></div>
        </div>
        {errors.items && <p className="field-error" style={{ padding: '0 1.2rem' }}>{errors.items}</p>}
        {errors.rate && <p className="field-error" style={{ padding: '0 1.2rem' }}>{errors.rate}</p>}
        <div className="billing-sidebar-actions">
          <button className="button primary generate" type="button" onClick={generate} disabled={hasRateIssue || !items.length}><CheckCircle2 size={18}/> Generate Invoice</button>
          <button className="button secondary" type="button" onClick={saveDraft}>Save Draft</button>
          <div className="row-2">
            <button className="button secondary full-button" type="button" onClick={resetForm}>Reset</button>
            <button className="button secondary full-button" type="button" onClick={() => navigate('/trader/dashboard')}>Cancel</button>
          </div>
        </div>
      </aside>
    </div>
    {previewInvoice && <InvoiceModal invoice={previewInvoice} close={() => setPreviewInvoice(null)} justGenerated/>}
  </section>
}

export function InvoiceHistory() {
  const commodityTypes = useProductCommodityOptions()
  const invoices = useInvoices()
  const [filters, setFilters] = useState({ daterange: 'All Time', customRange: { from: '', to: '' }, market: 'All Markets', commodity: 'All Commodities', invoiceNo: '', buyer: '', status: 'All Statuses' })
  const [viewing, setViewing] = useState(null)
  const [editing, setEditing] = useState(null)
  const [cancelling, setCancelling] = useState(null)
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const changeCustom = (key, value) => setFilters((current) => ({ ...current, customRange: { ...current.customRange, [key]: value } }))
  const filtered = useMemo(() => invoices.filter((row) =>
    matchesDateRange(row.date, filters.daterange, filters.customRange) &&
    (filters.commodity === 'All Commodities' || invoiceItems(row).some((item) => item.commodity === filters.commodity)) &&
    row.id.toLowerCase().includes(filters.invoiceNo.toLowerCase()) &&
    row.buyerName.toLowerCase().includes(filters.buyer.toLowerCase()) &&
    (filters.status === 'All Statuses' || row.status === filters.status)
  ), [invoices, filters])
  const downloadRow = (row) => downloadInvoiceBillPdf(row)
  const clear = () => setFilters({ daterange: 'All Time', customRange: { from: '', to: '' }, market: 'All Markets', commodity: 'All Commodities', invoiceNo: '', buyer: '', status: 'All Statuses' })
  return <section>
    <Head title="Invoice History"><button className="button secondary"><Download size={16}/> Export</button><ButtonLink primary to="/trader/billing"><Plus size={16}/> Create Invoice</ButtonLink></Head>
    <article className="panel">
      <div className="filters extended-filters">
        <label>Market<select value={filters.market} onChange={(event) => change('market', event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label>Commodity<select value={filters.commodity} onChange={(event) => change('commodity', event.target.value)}><option>All Commodities</option>{commodityTypes.map((commodity) => <option key={commodity}>{commodity}</option>)}</select></label>
        <label>Invoice Number<input value={filters.invoiceNo} onChange={(event) => change('invoiceNo', event.target.value)} placeholder="INV-2026-4101"/></label>
        <label>Buyer Name<input value={filters.buyer} onChange={(event) => change('buyer', event.target.value)} placeholder="Buyer name"/></label>
        <label>Status<select value={filters.status} onChange={(event) => change('status', event.target.value)}><option>All Statuses</option>{invoiceStatuses.map((status) => <option key={status}>{status}</option>)}</select></label>
        <DateRangeField value={filters.daterange} onChange={(value) => change('daterange', value)} custom={filters.customRange} onCustomChange={changeCustom}/>
        <label className="filter-actions"><button className="button secondary" onClick={clear}>Clear filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Invoice No</th><th>Date</th><th>Buyer</th><th>Commodity</th><th>Quantity</th><th>Rate</th><th>Total Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.id}{row.edited && <small className="muted" style={{ display: 'block' }}>Edited</small>}</td><td>{row.date}</td><td>{row.buyerName || '—'}</td><td>{row.commodity}</td><td>{row.quantity} {row.unit}</td><td>{money(row.rate)}</td><td>{money(row.totalAmount)}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button className="link-button" onClick={() => setViewing(row)}>View</button>{row.status === 'Generated' && <button title="Edit Invoice" onClick={() => setEditing(row)}>Edit</button>}{row.status === 'Generated' && <button title="Cancel Invoice" onClick={() => setCancelling(row)}>Cancel</button>}<button title="Print" onClick={() => window.print()}><Printer size={15}/></button><button title="Download PDF" onClick={() => downloadRow(row)}><Download size={15}/></button></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filtered.length} of {invoices.length} invoices</span><div><button disabled>‹</button><button className="current">1</button><button disabled>›</button></div></div>
    </article>
    {viewing && <InvoiceModal invoice={viewing} close={() => setViewing(null)}/>}
    {editing && <EditInvoiceModal invoice={editing} close={() => setEditing(null)}/>}
    {cancelling && <CancelInvoiceModal invoice={cancelling} close={() => setCancelling(null)}/>}
  </section>
}

function EditInvoiceModal({ invoice, close }) {
  const [buyerName, setBuyerName] = useState(invoice.buyerName || '')
  const [buyerMobile, setBuyerMobile] = useState(invoice.buyerMobile || '')
  const [remarks, setRemarks] = useState(invoice.remarks || '')
  const [items, setItems] = useState(() => invoiceItems(invoice).map((item) => ({ ...item })))
  const [errors, setErrors] = useState({})
  const updateItem = (index, patch) => setItems((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item))
  const totalAmount = items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.rate || 0), 0)
  const save = () => {
    const next = {}
    if (!buyerName.trim()) next.buyerName = 'Enter buyer name.'
    if (items.some((item) => !item.quantity || Number(item.quantity) <= 0 || !item.rate || Number(item.rate) <= 0)) next.items = 'Enter a valid quantity and rate for every product.'
    setErrors(next); if (Object.keys(next).length) return
    const updatedItems = items.map((item) => ({ commodity: item.commodity, quantity: Number(item.quantity), unit: item.unit, rate: Number(item.rate), amount: Number(item.quantity) * Number(item.rate) }))
    updateInvoice(invoice.id, { buyerName: buyerName.trim(), buyerMobile: buyerMobile.trim(), remarks: remarks.trim(), items: updatedItems, commodity: updatedItems.map((item) => item.commodity).join(', '), quantity: updatedItems[0]?.quantity, unit: updatedItems[0]?.unit, rate: updatedItems[0]?.rate, totalAmount })
    pushAudit({ activity: 'Invoice Edited', reference: invoice.id, details: `Invoice ${invoice.id} updated · new total ${money(totalAmount)}` })
    close()
  }
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal" style={{ maxWidth: '640px' }}>
    <button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="modal-pass-head"><div><p>EDIT INVOICE</p><h2>{invoice.id}</h2><span>Editing keeps the same invoice number — the updated amount is what counts toward total sales.</span></div></div>
    <div style={{ padding: '1.4rem', display: 'grid', gap: '1rem' }}>
      <div className="form-grid">
        <Field label="Buyer Name *" value={buyerName} onChange={setBuyerName} error={errors.buyerName}/>
        <Field label="Buyer Mobile" value={buyerMobile} onChange={setBuyerMobile}/>
        <Field label="Remarks" value={remarks} onChange={setRemarks} full/>
      </div>
      <div>
        <strong style={{ fontSize: '.8rem', color: '#28484e', display: 'block', marginBottom: '.5rem' }}>Products</strong>
        {items.map((item, index) => <div className="form-grid" key={index} style={{ marginBottom: '.6rem' }}>
          <label className="field read-field" style={{ gridColumn: '1 / -1' }}><span>Commodity</span><output>{item.commodity} ({item.unit})</output></label>
          <Field label="Quantity *" type="number" value={item.quantity} onChange={(value) => updateItem(index, { quantity: value })}/>
          <Field label="Rate *" type="number" value={item.rate} onChange={(value) => updateItem(index, { rate: value })}/>
          <label className="field read-field"><span>Amount</span><output>{money(Number(item.quantity || 0) * Number(item.rate || 0))}</output></label>
        </div>)}
        {errors.items && <small className="field-error">{errors.items}</small>}
      </div>
      <div className="read-only"><span>New Total Amount</span><strong>{money(totalAmount)}</strong></div>
    </div>
    <div className="modal-actions"><button className="button secondary" onClick={close}>Cancel</button><button className="button primary" onClick={save}>Save Changes</button></div>
  </section></div>
}

function CancelInvoiceModal({ invoice, close }) {
  const [reason, setReason] = useState('')
  const confirmCancel = () => {
    cancelInvoice(invoice.id, reason.trim())
    pushAudit({ activity: 'Invoice Cancelled', reference: invoice.id, details: `Invoice ${invoice.id} cancelled${reason.trim() ? ` · ${reason.trim()}` : ''} · excluded from total sales` })
    close()
  }
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal" style={{ maxWidth: '460px' }}>
    <button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="modal-pass-head"><div><p>CANCEL INVOICE</p><h2>{invoice.id}</h2><span>Cancelling this invoice removes {money(invoice.totalAmount)} from total sales and fee calculations. This cannot be undone.</span></div></div>
    <div style={{ padding: '1.4rem' }}><Field label="Reason for cancellation (optional)" value={reason} onChange={setReason}/></div>
    <div className="modal-actions"><button className="button secondary" onClick={close}>Keep Invoice</button><button className="button primary" onClick={confirmCancel}>Confirm Cancellation</button></div>
  </section></div>
}

export function FeesSummary() {
  const invoices = useInvoices()
  const statements = useStatements()
  const localPurchases = useLocalPurchases()
  const months = useMemo(() => monthsFromInvoices(invoices), [invoices])
  const [selectedMonth, setSelectedMonth] = useState(months[0])
  const month = months.includes(selectedMonth) ? selectedMonth : months[0]
  const [showStatement, setShowStatement] = useState(false)
  const statement = computeStatement(month, invoices, statements, localPurchases)
  const monthLocalPurchases = localPurchases.filter((row) => row.trader === currentTrader.name && row.monthKey === month)
  const downloadStatement = () => downloadDocumentPdf({ filename: `${statement.statementNumber}.pdf`, eyebrow: 'APMC Digital Mandi · Fee Statement', title: statement.statementNumber, reference: month, rows: [['Gross Sales', money(statement.grossSales)], ['Less Local Purchase', money(statement.localPurchase)], ['Net Fee-Applicable Sales', money(statement.netSales)], [`APMC Market Fee (${statement.marketFeeRate}%)`, money(statement.marketFee)], [`Government Fee (${statement.governmentFeeRate}%)`, money(statement.governmentFee)], ['Total Amount Payable', money(statement.totalPayable)], ['Paid', money(statement.paidAmount)], ['Outstanding', money(statement.outstanding)], ['Status', statement.status]] })
  return <section>
    <Head title="Fees Summary"/>
    <div className="dashboard-filters">
      <label>Month<select value={month} onChange={(event) => setSelectedMonth(event.target.value)}>{months.map((option) => <option key={option}>{option}</option>)}</select></label>
      <label>Financial Year<input value={financialYearOf(month)} readOnly/></label>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
      <Kpi label="Gross Sales" value={money(statement.grossSales)} note="From generated invoices"/>
      <Kpi label="Less Local Purchase" value={money(statement.localPurchase)} note="Auto-calculated from Local Purchase entries"/>
      <Kpi label="Net Fee-Applicable Sales" value={money(statement.netSales)} note="Gross Sales - Local Purchase"/>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginTop: '.75rem' }}>
      <Kpi label={`APMC Market Fee (${statement.marketFeeRate}%)`} value={money(statement.marketFee)} note="Net Fee-Applicable Sales x Market Fee"/>
      <Kpi label={`Government Fee (${statement.governmentFeeRate}%)`} value={money(statement.governmentFee)} note="Net Fee-Applicable Sales x Government Fee"/>
      <Kpi label="Total Amount Payable" value={money(statement.totalPayable)} note={statement.status}/>
    </div>
    <article className="panel">
      <PanelTitle title="Local Purchase" note={`${monthLocalPurchases.length} entr${monthLocalPurchases.length === 1 ? 'y' : 'ies'} for ${month} · automatically deducted before fee calculation`}><ButtonLink to="/trader/local-purchase"><ShoppingBag size={16}/> Add Local Purchase Entry</ButtonLink></PanelTitle>
      {monthLocalPurchases.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Vendor</th><th>Bill Number</th><th>Date</th><th>Method</th><th>Amount</th></tr></thead><tbody>{monthLocalPurchases.map((row) => <tr key={row.id}><td>{row.vendor}</td><td>{row.billNumber}</td><td>{row.date}</td><td>{row.method}</td><td>{money(row.amount)}</td></tr>)}</tbody></table></div> : <p className="muted">No local purchase entries recorded for {month}.</p>}
    </article>
    <article className="panel">
      <PanelTitle title="Statement" note={`${statement.statementNumber} · Due ${statement.dueDate}`}/>
      <div className="ops-system" style={{ marginBottom: 0 }}><span><strong>Status</strong> <Status>{statement.status}</Status></span><span><strong>Paid</strong> {money(statement.paidAmount)}</span><span><strong>Outstanding</strong> {money(statement.outstanding)}</span></div>
      <div className="page-actions" style={{ marginTop: '.9rem' }}>
        <button className="button secondary" onClick={() => setShowStatement(true)}>View Statement</button>
        <button className="button secondary" onClick={downloadStatement}><Download size={16}/> Download Statement (PDF)</button>
        <ButtonLink primary to={`/trader/payments?month=${encodeURIComponent(month)}`}>Proceed to Payment</ButtonLink>
      </div>
    </article>
    {showStatement && <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal"><button className="modal-close" onClick={() => setShowStatement(false)}><X size={19}/></button>
      <div className="modal-pass-head"><div><p>APMC VASHI · FEE STATEMENT</p><h2>{statement.statementNumber}</h2><span>{month} · Due {statement.dueDate}</span></div></div>
      <div className="modal-pass-grid">
        <PassItem label="Gross Sales" value={money(statement.grossSales)}/><PassItem label="Less Local Purchase" value={money(statement.localPurchase)}/><PassItem label="Net Fee-Applicable Sales" value={money(statement.netSales)}/>
        <PassItem label={`APMC Market Fee (${statement.marketFeeRate}%)`} value={money(statement.marketFee)}/><PassItem label={`Government Fee (${statement.governmentFeeRate}%)`} value={money(statement.governmentFee)}/><PassItem label="Total Amount Payable" value={money(statement.totalPayable)}/>
        <PassItem label="Paid Amount" value={money(statement.paidAmount)}/><PassItem label="Outstanding Amount" value={money(statement.outstanding)}/><PassItem label="Status" value={statement.status}/>
      </div>
      <div className="modal-actions"><button className="button secondary" onClick={() => window.print()}><Printer size={16}/> Print</button><button className="button primary" onClick={() => setShowStatement(false)}>Close</button></div>
    </section></div>}
  </section>
}

const OTHER_VENDOR = 'Other / Non-Registered Vendor'
const emptyLocalPurchaseForm = () => ({ seller: '', otherVendor: '', billNumber: '', amount: '', date: new Date().toISOString().slice(0, 10), method: 'Cash' })

export function LocalPurchase() {
  const rows = useLocalPurchases().filter((row) => row.trader === currentTrader.name)
  const registeredTraders = useTraders().filter((row) => row.status === 'Active' && row.name !== currentTrader.name)
  const goodsMovement = useGoodsMovementSummary()
  const [form, setForm] = useState(emptyLocalPurchaseForm())
  const [document, setDocument] = useState(null)
  const [errors, setErrors] = useState({})
  const [toast, setToast] = useState('')
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const addDocument = (name) => setDocument({ name, size: '0.8 MB' })
  const validate = () => {
    const next = {}
    if (!form.seller) next.seller = 'Select the registered trader or vendor you purchased from.'
    if (form.seller === OTHER_VENDOR && !form.otherVendor.trim()) next.otherVendor = 'Enter the vendor name.'
    if (!form.billNumber.trim()) next.billNumber = 'Enter the bill or invoice number.'
    if (!form.amount || Number(form.amount) <= 0) next.amount = 'Enter a valid purchase amount.'
    if (!form.date) next.date = 'Select the purchase date.'
    return next
  }
  const save = () => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const vendorName = form.seller === OTHER_VENDOR ? form.otherVendor.trim() : form.seller
    const { verified, note } = validateLocalPurchaseSeller(vendorName, goodsMovement)
    const dateLabel = new Date(form.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    const monthKey = new Date(form.date).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    const entry = { id: nextLocalPurchaseId(), trader: currentTrader.name, vendor: vendorName, billNumber: form.billNumber.trim(), amount: Number(form.amount), date: dateLabel, monthKey, method: form.method, document: document?.name || null, verified, verificationNote: note }
    addLocalPurchase(entry)
    pushAudit({ activity: 'Local Purchase Recorded', reference: entry.billNumber, details: `Local purchase of ${money(entry.amount)} recorded from ${entry.vendor} for ${monthKey} · ${verified ? 'Verified' : 'Unverified'} against market records` })
    setToast(verified
      ? `Local purchase of ${money(entry.amount)} added and verified against ${vendorName}'s market activity — it will automatically reduce ${monthKey}'s fee-applicable sales.`
      : `Local purchase of ${money(entry.amount)} added but could not be verified — ${note} It will still reduce ${monthKey}'s fee-applicable sales, but is flagged for review in reconciliation.`)
    setForm(emptyLocalPurchaseForm()); setDocument(null); setErrors({})
  }
  return <section>
    <Head title="Local Purchase"><ButtonLink to="/trader/fees"><Percent size={16}/> View Fees Summary</ButtonLink></Head>
    {toast && <div className="success-banner"><CheckCircle2 size={19}/> {toast}</div>}
    <article className="panel">
      <PanelTitle title="Record Local Purchase" note="Goods purchased locally from a registered market trader — captured like a bill, validated against market records, and deducted automatically from that month's fee-applicable sales"/>
      <div className="form-grid">
        <label className="field"><span>Purchased From *</span><select value={form.seller} onChange={(event) => update({ seller: event.target.value, otherVendor: '' })}><option value="">Select registered trader</option>{registeredTraders.map((trader) => <option key={trader.id} value={trader.name}>{trader.name}</option>)}<option value={OTHER_VENDOR}>{OTHER_VENDOR}</option></select>{errors.seller && <small className="field-error">{errors.seller}</small>}</label>
        {form.seller === OTHER_VENDOR && <Field label="Vendor Name *" value={form.otherVendor} onChange={(value) => update({ otherVendor: value })} error={errors.otherVendor}/>}
        <Field label="Bill / Invoice Number *" value={form.billNumber} onChange={(value) => update({ billNumber: value })} error={errors.billNumber}/>
        <Field label="Purchase Amount *" type="number" value={form.amount} onChange={(value) => update({ amount: value })} error={errors.amount}/>
        <Field label="Purchase Date *" type="date" value={form.date} onChange={(value) => update({ date: value })} error={errors.date}/>
        <label className="field"><span>Payment Method</span><select value={form.method} onChange={(event) => update({ method: event.target.value })}><option>Cash</option><option>QR Code</option><option>Bank Transfer</option></select></label>
      </div>
      <div style={{ marginTop: '.9rem' }}>
        {document ? <div className="document-row document-active"><FileText size={22}/><span><strong>{document.name}</strong><small>Attached · {document.size}</small></span><button className="icon-text danger" type="button" onClick={() => setDocument(null)}><Trash2 size={15}/> Remove</button></div>
          : <div className="document-actions"><button className="button secondary" type="button" onClick={() => addDocument(`Local Purchase Bill ${form.billNumber || 'LP'}.pdf`)}><Upload size={16}/> Upload Bill</button><button className="button secondary" type="button" onClick={() => addDocument(`Camera Capture ${form.date}.jpg`)}><Camera size={16}/> Camera Capture</button><span>Optional — scan the local vendor's bill</span></div>}
      </div>
      <div className="page-actions form-submit-row"><button className="button primary" onClick={save}><ShoppingBag size={16}/> Save Local Purchase</button></div>
    </article>
    <article className="panel">
      <PanelTitle title="Local Purchase History" note={`${rows.length} entries recorded across all months`}/>
      {rows.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Bill Number</th><th>Purchased From</th><th>Date</th><th>Month</th><th>Method</th><th>Amount</th><th>Verification</th><th>Document</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.billNumber}</td><td>{row.vendor}</td><td>{row.date}</td><td>{row.monthKey}</td><td>{row.method}</td><td>{money(row.amount)}</td><td><Status>{row.verified === false ? 'Unverified' : row.verified === true ? 'Verified' : '—'}</Status>{row.verificationNote && <small className="field-hint" style={{ display: 'block' }}>{row.verificationNote}</small>}</td><td>{row.document || '—'}</td></tr>)}</tbody></table></div> : <p className="muted">No local purchase entries recorded yet.</p>}
    </article>
  </section>
}

export function Payments() {
  const [searchParams] = useSearchParams()
  const invoices = useInvoices()
  const statements = useStatements()
  const localPurchases = useLocalPurchases()
  const months = useMemo(() => monthsFromInvoices(invoices), [invoices])
  const monthFromQuery = searchParams.get('month')
  const fallbackMonth = months.find((option) => computeStatement(option, invoices, statements, localPurchases).outstanding > 0) || months[0]
  const [selectedMonth, setSelectedMonth] = useState(monthFromQuery && months.includes(monthFromQuery) ? monthFromQuery : fallbackMonth)
  const month = months.includes(selectedMonth) ? selectedMonth : fallbackMonth
  const statement = computeStatement(month, invoices, statements, localPurchases)
  const [method, setMethod] = useState(null)
  const [qr, setQr] = useState(null)
  const [gateway, setGateway] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const changeMonth = (value) => { setSelectedMonth(value); setMethod(null); setQr(null); setGateway(null); setReceipt(null) }
  const chooseMethod = (value) => { setMethod(value); setReceipt(null); if (value === 'QR Code') { setQr({ ref: nextTxnRef() }); setGateway(null) } else { setGateway({ ref: nextTxnRef() }); setQr(null) } }
  const simulatePayment = () => {
    const receiptNo = nextReceiptNo()
    const paidDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    const txnRef = (qr || gateway).ref
    updateStatement(month, { paidAmount: statement.paidAmount + statement.outstanding })
    pushAudit({ activity: 'Payment Completed', reference: statement.statementNumber, details: `${money(statement.outstanding)} paid via ${method} for ${month}` })
    addReceipt({ number: receiptNo, trader: currentTrader.name, statementNumber: statement.statementNumber, amount: statement.outstanding, method, paymentDate: paidDate, status: 'Generated' })
    setReceipt({ number: receiptNo, amount: statement.outstanding, date: paidDate, txnRef, method })
    setQr(null); setGateway(null)
  }
  const receiptData = receipt && { number: receipt.number, date: receipt.date, trader: { name: currentTrader.name, license: currentTrader.license }, statementNumber: statement.statementNumber, method: receipt.method, bankName: receipt.method === 'ICICI Payment Gateway' ? 'ICICI Bank' : undefined, reference: receipt.txnRef, referenceLabel: 'Transaction Reference', marketFee: statement.marketFee, governmentFee: statement.governmentFee, totalAmount: receipt.amount, status: 'Generated' }
  const downloadReceipt = () => { downloadFeeReceiptPdf({ filename: `${receipt.number}.pdf`, ...receiptData }); pushAudit({ activity: 'Receipt Downloaded', reference: receipt.number, status: 'Info', details: `Receipt downloaded for ${statement.statementNumber}` }) }

  const receiptHistory = useReceipts().filter((row) => row.trader === currentTrader.name)
  const [historyFilters, setHistoryFilters] = useState({ search: '', method: 'All Methods', daterange: 'All Time', customRange: { from: '', to: '' } })
  const [viewingReceipt, setViewingReceipt] = useState(null)
  const changeHistory = (key, value) => setHistoryFilters((current) => ({ ...current, [key]: value }))
  const changeHistoryCustom = (key, value) => setHistoryFilters((current) => ({ ...current, customRange: { ...current.customRange, [key]: value } }))
  const filteredReceipts = useMemo(() => receiptHistory.filter((row) =>
    `${row.number} ${row.statementNumber}`.toLowerCase().includes(historyFilters.search.toLowerCase()) &&
    (historyFilters.method === 'All Methods' || row.method === historyFilters.method) &&
    matchesDateRange(row.paymentDate, historyFilters.daterange, historyFilters.customRange)
  ), [receiptHistory, historyFilters])
  const receiptMethods = useMemo(() => [...new Set(receiptHistory.map((row) => row.method))], [receiptHistory])
  const feeSplitFor = (statementNumber) => {
    const ledgerRow = getLedger().find((row) => row.statementNumber === statementNumber)
    if (ledgerRow) return { marketFee: ledgerRow.marketFee, governmentFee: ledgerRow.governmentFee }
    const historyMonth = monthsFromInvoices(invoices).find((option) => statementNumberFor(option) === statementNumber)
    if (historyMonth) { const st = computeStatement(historyMonth, invoices, statements, localPurchases); return { marketFee: st.marketFee, governmentFee: st.governmentFee } }
    return null
  }
  const buildReceiptData = (row) => {
    const split = feeSplitFor(row.statementNumber)
    return { number: row.number, date: row.paymentDate, trader: { name: currentTrader.name, license: currentTrader.license }, statementNumber: row.statementNumber, method: row.method, referenceLabel: row.method === 'Cheque' ? 'Cheque No.' : 'Transaction Ref', marketFee: split?.marketFee ?? row.amount, governmentFee: split?.governmentFee ?? 0, totalAmount: row.amount, status: row.status }
  }
  const downloadReceiptRow = (row) => downloadFeeReceiptPdf({ filename: `${row.number}.pdf`, ...buildReceiptData(row) })
  const clearHistory = () => setHistoryFilters({ search: '', method: 'All Methods', daterange: 'All Time', customRange: { from: '', to: '' } })

  return <section>
    <Head title="Payments & Receipts"/>
    <div className="dashboard-filters"><label>Statement Month<select value={month} onChange={(event) => changeMonth(event.target.value)}>{months.map((option) => <option key={option}>{option}</option>)}</select></label></div>
    <article className="panel">
      <PanelTitle title="Fees Payment" note={`${statement.statementNumber} · Due ${statement.dueDate}`}/>
      <div className="ops-system" style={{ marginBottom: 0 }}>
        <span><strong>Statement Number</strong> {statement.statementNumber}</span>
        <span><strong>Total Amount Payable</strong> {money(statement.totalPayable)}</span>
        <span><strong>Outstanding Amount</strong> {money(statement.outstanding)}</span>
        <span><strong>Payment Due Date</strong> {statement.dueDate}</span>
      </div>
      {statement.outstanding <= 0 && !receipt && <div className="lookup-success" style={{ marginTop: '1rem' }}><CheckCircle2 size={18}/><span><strong>No outstanding fees</strong><small>This statement is fully paid.</small></span></div>}
      {statement.outstanding > 0 && !qr && !gateway && !receipt && <div className="fee-method-row" style={{ marginTop: '1rem' }}><span className="muted" style={{ marginRight: '.4rem' }}>Pay using</span><button className={`button ${method === 'QR Code' ? 'primary' : 'secondary'}`} onClick={() => chooseMethod('QR Code')}><QrCode size={16}/> QR Code</button><button className={`button ${method === 'ICICI Payment Gateway' ? 'primary' : 'secondary'}`} onClick={() => chooseMethod('ICICI Payment Gateway')}><CreditCard size={16}/> ICICI Payment Gateway</button></div>}
      {qr && <div style={{ display: 'flex', gap: '1.2rem', alignItems: 'center', marginTop: '1rem', padding: '1rem', background: '#f4f8f7', border: '1px solid #e0ebe8', borderRadius: '8px', flexWrap: 'wrap' }}>
        <QrCode size={130}/>
        <div style={{ display: 'grid', gap: '.35rem', fontSize: '.8rem', color: '#35575b' }}>
          <strong>Scan with any UPI application</strong>
          <span>Transaction Reference: {qr.ref}</span>
          <span>Amount: {money(statement.outstanding)}</span>
          <span>Status: Awaiting Payment</span>
          <div style={{ display: 'flex', gap: '.5rem', marginTop: '.4rem' }}><button className="button primary" onClick={simulatePayment}>Simulate Payment Success</button><button className="button secondary" onClick={() => { setQr(null); setMethod(null) }}>Change Method</button></div>
        </div>
      </div>}
      {gateway && <div style={{ marginTop: '1rem', padding: '1rem', background: '#f4f8f7', border: '1px solid #e0ebe8', borderRadius: '8px' }}>
        <div style={{ display: 'grid', gap: '.35rem', fontSize: '.8rem', color: '#35575b' }}>
          <strong>Redirecting to ICICI Payment Gateway</strong>
          <span>Bank: ICICI Bank</span>
          <span>Transaction Reference: {gateway.ref}</span>
          <span>Amount: {money(statement.outstanding)}</span>
          <span>Status: Awaiting authentication on ICICI's secure page</span>
          <div style={{ display: 'flex', gap: '.5rem', marginTop: '.4rem' }}><button className="button primary" onClick={simulatePayment}>Simulate Payment Success</button><button className="button secondary" onClick={() => { setGateway(null); setMethod(null) }}>Change Method</button></div>
        </div>
      </div>}
      {receipt && <div className="lookup-success" style={{ marginTop: '1rem' }}><CheckCircle2 size={18}/><span><strong>Payment Successful</strong><small>Receipt {receipt.number} · {money(receipt.amount)} on {receipt.date} · via {receipt.method}</small></span></div>}
    </article>
    {receiptData && <article className="panel">
      <FeeReceiptTemplate receipt={receiptData}/>
      <div className="page-actions" style={{ marginTop: '.9rem' }}>
        <button className="button secondary" onClick={() => window.print()}><Printer size={16}/> Print Receipt</button>
        <button className="button secondary" onClick={downloadReceipt}><Download size={16}/> Download Receipt (PDF)</button>
        <ButtonLink to="/trader/transactions">View Payment History</ButtonLink>
      </div>
    </article>}
    <article className="panel">
      <PanelTitle title="Receipt History" note="Every APMC payment receipt issued against your fee payments — self-service or recorded by Accounts."/>
      <div className="filters extended-filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search receipt or statement number" value={historyFilters.search} onChange={(event) => changeHistory('search', event.target.value)}/></label>
        <label>Method<select value={historyFilters.method} onChange={(event) => changeHistory('method', event.target.value)}><option>All Methods</option>{receiptMethods.map((mode) => <option key={mode}>{mode}</option>)}</select></label>
        <DateRangeField value={historyFilters.daterange} onChange={(value) => changeHistory('daterange', value)} custom={historyFilters.customRange} onCustomChange={changeHistoryCustom}/>
        <label className="filter-actions"><button className="button secondary" onClick={clearHistory}>Clear filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Receipt Number</th><th>Statement Number</th><th>Amount</th><th>Method</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filteredReceipts.map((row) => <tr key={row.number}><td>{row.number}</td><td>{row.statementNumber}</td><td>{money(row.amount)}</td><td>{row.method}</td><td>{row.paymentDate}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="View Receipt" onClick={() => setViewingReceipt(row)}><Eye size={15}/></button><button title="Download PDF" onClick={() => downloadReceiptRow(row)}><Download size={15}/></button></td></tr>)}</tbody></table></div>
      {!filteredReceipts.length && <p className="muted">No receipts found.</p>}
      <div className="pagination"><span>Showing {filteredReceipts.length} of {receiptHistory.length} receipts</span></div>
    </article>
    {viewingReceipt && <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal"><button className="modal-close" onClick={() => setViewingReceipt(null)}><X size={19}/></button>
      <FeeReceiptTemplate receipt={buildReceiptData(viewingReceipt)}/>
      <div className="modal-actions"><button className="button secondary" onClick={() => window.print()}><Printer size={16}/> Print</button><button className="button secondary" onClick={() => downloadReceiptRow(viewingReceipt)}><Download size={16}/> Download PDF</button><button className="button primary" onClick={() => setViewingReceipt(null)}>Close</button></div>
    </section></div>}
  </section>
}

export function TransactionHistory() {
  const rows = useAudit()
  const [filters, setFilters] = useState({ daterange: 'All Time', customRange: { from: '', to: '' }, activity: 'All Activities', status: 'All Statuses', search: '' })
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const changeCustom = (key, value) => setFilters((current) => ({ ...current, customRange: { ...current.customRange, [key]: value } }))
  const filtered = useMemo(() => rows.filter((row) =>
    matchesDateRange(row.date, filters.daterange, filters.customRange) &&
    (filters.activity === 'All Activities' || row.activity === filters.activity) &&
    (filters.status === 'All Statuses' || row.status === filters.status) &&
    `${row.reference} ${row.details}`.toLowerCase().includes(filters.search.toLowerCase())
  ), [rows, filters])
  const clear = () => setFilters({ daterange: 'All Time', customRange: { from: '', to: '' }, activity: 'All Activities', status: 'All Statuses', search: '' })
  return <section>
    <Head title="Transaction History"/>
    <article className="panel">
      <div className="filters extended-filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search reference or details" value={filters.search} onChange={(event) => change('search', event.target.value)}/></label>
        <label>Activity<select value={filters.activity} onChange={(event) => change('activity', event.target.value)}><option>All Activities</option>{activityTypes.map((activity) => <option key={activity}>{activity}</option>)}</select></label>
        <label>Status<select value={filters.status} onChange={(event) => change('status', event.target.value)}><option>All Statuses</option><option>Success</option><option>Failed</option><option>Info</option></select></label>
        <DateRangeField value={filters.daterange} onChange={(value) => change('daterange', value)} custom={filters.customRange} onCustomChange={changeCustom}/>
        <label className="filter-actions"><button className="button secondary" onClick={clear}>Clear filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Time</th><th>Activity</th><th>Reference</th><th>Details</th><th>Status</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.date}</td><td>{row.time}</td><td>{row.activity}</td><td>{row.reference}</td><td>{row.details}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filtered.length} of {rows.length} activities</span><div><button disabled>‹</button><button className="current">1</button><button disabled>›</button></div></div>
    </article>
  </section>
}

export function Notifications() {
  const invoices = useInvoices()
  const statements = useStatements()
  const localPurchases = useLocalPurchases()
  useEffect(() => { generateFeeReminders(invoices, statements, localPurchases) }, [invoices, statements, localPurchases])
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

const unitOptions = ['Kg', 'Bags', 'Boxes']
const emptyProductForm = () => ({ commodity: '', type: '', unit: unitOptions[0], price: '' })

function exportProductsCsv(rows, filename) {
  const fields = [['commodity', 'Commodity'], ['type', 'Type'], ['unit', 'Unit'], ['price', 'Price'], ['status', 'Status']]
  const header = fields.map(([, label]) => label).join(',')
  const body = rows.map((row) => fields.map(([key]) => `"${String(row[key] ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  const file = new Blob([`${header}\n${body}`], { type: 'text/csv' })
  const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = filename; link.click(); URL.revokeObjectURL(link.href)
}

export function ProductManagement() {
  const products = useProducts()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyProductForm())
  const [errors, setErrors] = useState({})
  const [toast, setToast] = useState('')
  const filtered = products.filter((row) => `${row.commodity} ${row.type}`.toLowerCase().includes(search.toLowerCase()) && (statusFilter === 'All Statuses' || row.status === statusFilter))
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const openNew = () => { setEditing({ isNew: true }); setForm(emptyProductForm()); setErrors({}) }
  const openEdit = (row) => { setEditing({ isNew: false, id: row.id }); setForm({ commodity: row.commodity, type: row.type, unit: row.unit, price: String(row.price) }); setErrors({}) }
  const closeModal = () => setEditing(null)
  const validate = () => {
    const next = {}
    if (!form.commodity.trim()) next.commodity = 'Enter a commodity name.'
    if (!form.type.trim()) next.type = 'Enter a type / grade.'
    else if (form.commodity.trim() && isDuplicateProduct(form.commodity, form.type, editing?.isNew ? undefined : editing?.id)) next.type = 'This commodity + type already exists.'
    if (!form.price || Number(form.price) <= 0) next.price = 'Enter a valid price.'
    return next
  }
  const save = () => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    if (editing.isNew) { addProduct(form); setToast('Product added successfully.') }
    else { updateProduct(editing.id, form); setToast('Product updated successfully.') }
    closeModal()
  }
  const toggleStatus = (row) => { const updated = toggleProductStatus(row.id); setToast(`${row.commodity} ${row.type} ${updated.status === 'Active' ? 'activated' : 'deactivated'}.`) }
  const exportData = () => { exportProductsCsv(filtered, 'product-management.csv'); setToast('Product list exported successfully.') }
  const triggerImport = () => {
    const input = document.createElement('input')
    input.type = 'file'; input.accept = '.csv'
    input.onchange = (event) => {
      const file = event.target.files[0]; if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        const lines = String(reader.result).split(/\r?\n/).filter(Boolean)
        const dataLines = lines[0]?.toLowerCase().includes('commodity') ? lines.slice(1) : lines
        const rows = dataLines.map((line) => {
          const [commodity, type, unit, price, status] = line.split(',').map((cell) => cell.replace(/(^"|"$)/g, '').trim())
          return { commodity, type, unit, price, status }
        }).filter((row) => row.commodity && row.type)
        if (rows.length) { importProducts(rows); setToast(`${rows.length} product(s) imported successfully.`) }
        else setToast('No valid rows found in the selected file — expected columns: Commodity, Type, Unit, Price, Status.')
      }
      reader.readAsText(file)
    }
    input.click()
  }
  return <section>
    <Head title="Product Management" description="Your own commodity/type/price catalog — every type carries its own price and feeds the search in Create Invoice.">
      <button className="button secondary" onClick={triggerImport}><Upload size={16}/> Import</button>
      <button className="button secondary" onClick={exportData}><Download size={16}/> Export</button>
      <button className="button primary" onClick={openNew}><Plus size={16}/> Add Product</button>
    </Head>
    {toast && <div className="success-banner"><CheckCircle2 size={19}/> {toast}</div>}
    <article className="panel">
      <div className="filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search commodity or type" value={search} onChange={(event) => setSearch(event.target.value)}/></label>
        <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All Statuses</option><option>Active</option><option>Inactive</option></select></label>
        <button className="button secondary" onClick={() => { setSearch(''); setStatusFilter('All Statuses') }}>Clear Filters</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Commodity</th><th>Type</th><th>Unit</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.commodity}</td><td>{row.type}</td><td>{row.unit}</td><td>{money(row.price)}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="Edit" onClick={() => openEdit(row)}>Edit</button><button title={row.status === 'Active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(row)}>{row.status === 'Active' ? <Lock size={15}/> : <Unlock size={15}/>}</button></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filtered.length} of {products.length} products</span></div>
    </article>
    {editing && <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal" style={{ maxWidth: '520px' }}>
      <button className="modal-close" onClick={closeModal}><X size={19}/></button>
      <div className="modal-pass-head"><div><p>APMC DIGITAL MANDI · PRODUCT MANAGEMENT</p><h2>{editing.isNew ? 'Add Product' : 'Edit Product'}</h2><span>Each commodity can carry multiple types, each with its own price.</span></div></div>
      <div className="form-grid" style={{ padding: '1.4rem' }}>
        <Field label="Commodity *" value={form.commodity} onChange={(value) => update({ commodity: value })} error={errors.commodity} placeholder="Cashew"/>
        <Field label="Type / Grade *" value={form.type} onChange={(value) => update({ type: value })} error={errors.type} placeholder="W320"/>
        <Select label="Unit *" value={form.unit} options={unitOptions} onChange={(value) => update({ unit: value })}/>
        <Field label="Price (per unit) *" type="number" value={form.price} onChange={(value) => update({ price: value })} error={errors.price} placeholder="820"/>
      </div>
      <div className="modal-actions"><button className="button secondary" onClick={closeModal}>Cancel</button><button className="button primary" onClick={save}>Save</button></div>
    </section></div>}
  </section>
}
