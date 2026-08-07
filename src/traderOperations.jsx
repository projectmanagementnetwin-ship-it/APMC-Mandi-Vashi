import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Bell, Camera, CheckCircle2, ClipboardList, CreditCard, Download, Eye, FileText, History, LayoutDashboard, Percent, Plus, Printer, QrCode, Search, ShoppingBag, Trash2, Upload, X } from 'lucide-react'
import { getActiveRate, todayDateKey } from './commodityRates'
import { useActiveCommodityNames } from './masterCommodities'
import { addInvoice, cancelInvoice, nextInvoiceNo, updateInvoice, useInvoices } from './traderInvoices'
import { useEntryFees } from './entryFees'
import { useGoodsMovementSummary } from './goodsMovement'
import { DateRangeField, marketOptions, matchesDateRange } from './filters'
import { addLocalPurchase, nextLocalPurchaseId, totalLocalPurchaseForMonth, useLocalPurchases } from './localPurchases'
import { useApp } from './state'
import { translateLabel } from './i18n'
import { useTraders } from './traderApprovals'
import { validateLocalPurchaseSeller } from './reconciliationChain'

export const traderOperationsNav = [
  { label: 'Dashboard', path: '/trader/dashboard', icon: LayoutDashboard },
  { label: 'Billing', path: '/trader/billing', icon: FileText },
  { label: 'Invoice History', path: '/trader/invoices', icon: History },
  { label: 'Local Purchase', path: '/trader/local-purchase', icon: ShoppingBag },
  { label: 'Fees Summary', path: '/trader/fees', icon: Percent },
  { label: 'Payments', path: '/trader/payments', icon: QrCode },
  { label: 'Transaction History', path: '/trader/transactions', icon: ClipboardList },
  { label: 'Notifications', path: '/trader/notifications', icon: Bell },
]

const currentTrader = { name: 'Shree Ganesh Dry Fruits', shop: 'Shop A-124', license: 'APMC/DF/2018/214' }
const marketFeeRate = 0.75
const governmentFeeRate = 0.50
const commodityTypes = ['Cashew W320', 'Black Pepper', 'Cardamom', 'Turmeric Fingers', 'Almonds Mamra', 'Raisins Green', 'Pistachios Roasted', 'Dry Ginger']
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
let receiptSeq = 5501
function nextTxnRef() { return `ICICI-TXN-${txnSeq++}` }
function nextReceiptNo() { return `RCPT-2026-${receiptSeq++}` }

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
function Field({ label, value, type = 'text', onChange, error, placeholder, full = false }) { const { language } = useApp(); return <label className="field" style={full ? { gridColumn: '1 / -1' } : undefined}><span>{translateLabel(label, language)}</span><input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange?.(event.target.value)}/>{error && <small className="field-error">{error}</small>}</label> }
function Select({ label, value, options, onChange, full = false }) { return <label className="field" style={full ? { gridColumn: '1 / -1' } : undefined}><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select></label> }
function PassItem({ label, value }) { return <div><span>{label}</span><strong>{value}</strong></div> }
function Status({ children }) {
  const { language } = useApp()
  const tone = ['Generated', 'Paid', 'Success', 'Read', 'Verified'].includes(children) ? { background: '#e3f4ea', color: '#1f7a52' }
    : ['Cancelled', 'Failed'].includes(children) ? { background: '#fbe4e0', color: '#a4402c' }
    : ['Draft', 'Pending', 'Info', 'Unread', 'No Fees Due'].includes(children) ? { background: '#e3f0f4', color: '#29647a' }
    : { background: '#fff3d8', color: '#b45309' }
  return <span className="status" style={tone}>{translateLabel(children, language)}</span>
}

function InvoiceTemplate({ invoice, copyLabel }) {
  return <article className="gate-pass">
    <div className="pass-top">
      <div><p>AGRICULTURAL PRODUCE MARKET COMMITTEE, VASHI</p><h2>Tax Invoice</h2><span>{invoice.id} · Generated through APMC Digital Mandi</span>{copyLabel && <span className="status status-blue" style={{ display: 'inline-block', marginTop: '.5rem' }}>{copyLabel}</span>}</div>
      <div className="qr"><QrCode size={78}/><small>Scan to verify invoice</small></div>
    </div>
    <div className="pass-grid">
      <PassItem label="Invoice Number" value={invoice.id}/>
      <PassItem label="Invoice Date & Time" value={`${invoice.date}, ${invoice.time}`}/>
      <PassItem label="Trader & License" value={`${currentTrader.name} · ${currentTrader.license}`}/>
      <PassItem label="Buyer Name" value={invoice.buyerName || '—'}/>
      <PassItem label="Buyer Mobile" value={invoice.buyerMobile || '—'}/>
      <PassItem label="Commodity" value={invoice.commodity}/>
      <PassItem label="Quantity" value={`${invoice.quantity} ${invoice.unit}`}/>
      <PassItem label="Unit Rate" value={money(invoice.rate)}/>
      <PassItem label="Total Amount" value={money(invoice.totalAmount)}/>
    </div>
    <div className="pass-footer"><span>Generated through APMC Digital Mandi</span><Status>{invoice.status}</Status></div>
  </article>
}

function InvoiceModal({ invoice, close, justGenerated = false }) {
  const [copy, setCopy] = useState('Buyer Copy')
  const downloadPdf = () => { const blob = new Blob([`APMC Digital Mandi - Tax Invoice\n${invoice.id}\n${invoice.date}, ${invoice.time}\nTrader: ${currentTrader.name} (${currentTrader.license})\nBuyer: ${invoice.buyerName || '-'}\nCommodity: ${invoice.commodity}\nQuantity: ${invoice.quantity} ${invoice.unit}\nRate: ${money(invoice.rate)}\nTotal Amount: ${money(invoice.totalAmount)}\nGenerated through APMC Digital Mandi`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `${invoice.id}.pdf`; link.click(); URL.revokeObjectURL(link.href) }
  const printCopy = (label) => { setCopy(label); setTimeout(() => window.print(), 60) }
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal"><button className="modal-close" onClick={close}><X size={19}/></button>
    <InvoiceTemplate invoice={invoice} copyLabel={copy}/>
    <p className="muted" style={{ padding: '0 1.4rem', margin: '-.5rem 0 .5rem', fontSize: '.76rem' }}>Print two copies of this bill — one for the Exit Gate operator and one for the buyer's own reference.</p>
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
  const commodityTypes = useActiveCommodityNames()
  const invoices = useInvoices()
  const statements = useStatements()
  const localPurchases = useLocalPurchases()
  useEffect(() => { generateFeeReminders(invoices, statements, localPurchases) }, [invoices, statements, localPurchases])
  const [filters, setFilters] = useState({ date: '2026-08-05', commodity: 'All Commodities' })
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const filtered = useMemo(() => invoices.filter((row) => filters.commodity === 'All Commodities' || row.commodity === filters.commodity), [invoices, filters])
  const selectedDateLabel = filters.date ? new Date(filters.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''
  const selectedMonthLabel = filters.date ? new Date(filters.date).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : ''
  const todayInvoices = filtered.filter((row) => row.status === 'Generated' && row.date === selectedDateLabel)
  const todaySales = todayInvoices.reduce((sum, row) => sum + row.totalAmount, 0)
  const monthlySales = filtered.filter((row) => row.status === 'Generated' && row.monthKey === selectedMonthLabel).reduce((sum, row) => sum + row.totalAmount, 0)
  const months = monthsFromInvoices(invoices)
  const totalFeesDue = months.reduce((sum, month) => sum + computeStatement(month, invoices, statements, localPurchases).outstanding, 0)
  const entryFees = useEntryFees()
  const traderEntryFees = entryFees.filter((row) => row.trader === currentTrader.name)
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
      <PanelTitle title="Goods Entry Fee Charges" note="Rs 150 gate entry fee collected against vehicles bringing goods for this trader"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Receipt No.</th><th>Vehicle</th><th>Amount</th><th>Method</th><th>Date</th><th>Time</th></tr></thead><tbody>{traderEntryFees.slice(0, 6).map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.vehicle}</td><td>{money(row.amount)}</td><td>{row.method}</td><td>{row.date}</td><td>{row.time}</td></tr>)}{!traderEntryFees.length && <tr><td colSpan="6" className="muted">No entry fee receipts recorded yet.</td></tr>}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="Goods Movement Reconciliation" note="Goods brought into the market (Entry Gate) vs goods sold and exited (Exit Gate)"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Entries</th><th>Entry Weight</th><th>Exits</th><th>Exit Quantity</th><th>Status</th></tr></thead><tbody>{goodsMovement.map((row) => <tr key={row.trader}><td>{row.entryCount}</td><td>{row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount}</td><td>{row.exitQuantity.toLocaleString('en-IN')}</td><td><Status>{row.status}</Status></td></tr>)}{!goodsMovement.length && <tr><td colSpan="5" className="muted">No entry or exit records yet.</td></tr>}</tbody></table></div>
    </article>
  </section>
}

const emptyInvoiceForm = () => ({ commodity: commodityTypes[0], quantity: '', unit: 'Kg', rate: '', buyerName: '', buyerMobile: '', remarks: '' })
const makeInvoiceMeta = () => { const now = new Date(); return { id: nextInvoiceNo(), date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }), monthKey: now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) } }

export function Billing() {
  const commodityTypes = useActiveCommodityNames()
  const navigate = useNavigate()
  const [meta, setMeta] = useState(makeInvoiceMeta)
  const [form, setForm] = useState(emptyInvoiceForm())
  const [errors, setErrors] = useState({})
  const [previewInvoice, setPreviewInvoice] = useState(null)
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const totalAmount = Number(form.quantity || 0) * Number(form.rate || 0)
  const approvedRate = getActiveRate(form.commodity, todayDateKey())
  const rateIssue = approvedRate && form.rate !== '' && Number(form.rate) < approvedRate.minRate ? `⚠ Entered rate is below today's approved minimum market rate (${money(approvedRate.minRate)}/${approvedRate.unit}).`
    : approvedRate && form.rate !== '' && Number(form.rate) > approvedRate.maxRate ? `⚠ Entered rate is above today's approved maximum market rate (${money(approvedRate.maxRate)}/${approvedRate.unit}).`
    : null
  const validate = () => {
    const next = {}
    if (!form.quantity || Number(form.quantity) <= 0) next.quantity = 'Enter quantity.'
    if (!form.rate || Number(form.rate) <= 0) next.rate = 'Enter unit rate.'
    else if (rateIssue) next.rate = rateIssue
    if (!form.buyerName.trim()) next.buyerName = 'Enter buyer name.'
    return next
  }
  const buildEntry = (status) => ({ ...meta, commodity: form.commodity, quantity: Number(form.quantity), unit: form.unit, rate: Number(form.rate), totalAmount, buyerName: form.buyerName.trim(), buyerMobile: form.buyerMobile.trim(), remarks: form.remarks.trim(), status })
  const saveDraft = () => { addInvoice(buildEntry('Draft')); setForm(emptyInvoiceForm()); setErrors({}); setMeta(makeInvoiceMeta()) }
  const generate = () => {
    if (rateIssue) { setErrors({ rate: rateIssue }); return }
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const entry = buildEntry('Generated')
    addInvoice(entry)
    pushAudit({ activity: 'Invoice Created', reference: entry.id, details: `Invoice generated for ${entry.commodity} · ${money(entry.totalAmount)}` })
    setPreviewInvoice(entry)
    setForm(emptyInvoiceForm()); setErrors({}); setMeta(makeInvoiceMeta())
  }
  const reset = () => { setForm(emptyInvoiceForm()); setErrors({}) }
  return <section>
    <Head title="Create Invoice"/>
    <div className="ops-system"><span><strong>Invoice Number:</strong> {meta.id}</span><span><strong>Invoice Date:</strong> {meta.date}</span><span><strong>Trader Name:</strong> {currentTrader.name}</span><span><strong>Shop Name:</strong> {currentTrader.shop}</span><span><strong>License Number:</strong> {currentTrader.license}</span><em>Auto-assigned</em></div>
    <section className="ops-section">
      <div className="form-grid">
        <Select label="Commodity *" value={form.commodity} options={commodityTypes} onChange={(value) => update({ commodity: value })} full/>
        <Field label="Quantity *" type="number" value={form.quantity} onChange={(value) => update({ quantity: value })} error={errors.quantity} placeholder="620"/>
        <Select label="Unit *" value={form.unit} options={units} onChange={(value) => update({ unit: value })}/>
        <div style={{ gridColumn: '1 / -1' }}>
          {approvedRate ? <div className="lookup-success"><CheckCircle2 size={18}/><span><strong>Today's Approved Market Rate</strong><small>{money(approvedRate.minRate)} – {money(approvedRate.maxRate)} per {approvedRate.unit}</small></span></div>
          : <div className="alert warning"><span>No approved market rate has been published for {form.commodity} today. Rate entry will not be validated.</span></div>}
        </div>
        <Field label="Unit Rate *" type="number" value={form.rate} onChange={(value) => update({ rate: value })} error={rateIssue || errors.rate} placeholder="820" full/>
        <label className="field read-field" style={{ gridColumn: '1 / -1' }}><span>Total Sale Amount (Auto Calculated)</span><output>{money(totalAmount)}</output></label>
        <Field label="Buyer Name *" value={form.buyerName} onChange={(value) => update({ buyerName: value })} error={errors.buyerName} placeholder="Buyer / purchaser name"/>
        <Field label="Buyer Mobile (optional)" value={form.buyerMobile} onChange={(value) => update({ buyerMobile: value })} placeholder="98765 43210"/>
        <label className="field" style={{ gridColumn: '1 / -1' }}><span>Remarks (optional)</span><textarea value={form.remarks} onChange={(event) => update({ remarks: event.target.value })} placeholder="Add any observation"/></label>
      </div>
    </section>
    <div className="page-actions form-submit-row" style={{ justifyContent: 'flex-end' }}>
      <button className="button secondary" type="button" onClick={saveDraft}>Save Draft</button>
      <button className="button primary" type="button" onClick={generate} disabled={Boolean(rateIssue)} style={rateIssue ? { opacity: .45, cursor: 'not-allowed' } : undefined}><CheckCircle2 size={18}/> Generate Invoice</button>
      <button className="button secondary" type="button" onClick={reset}>Reset</button>
      <button className="button secondary" type="button" onClick={() => navigate('/trader/dashboard')}>Cancel</button>
    </div>
    {previewInvoice && <InvoiceModal invoice={previewInvoice} close={() => setPreviewInvoice(null)} justGenerated/>}
  </section>
}

export function InvoiceHistory() {
  const commodityTypes = useActiveCommodityNames()
  const invoices = useInvoices()
  const [filters, setFilters] = useState({ daterange: 'All Time', customRange: { from: '', to: '' }, market: 'All Markets', commodity: 'All Commodities', invoiceNo: '', buyer: '', status: 'All Statuses' })
  const [viewing, setViewing] = useState(null)
  const [editing, setEditing] = useState(null)
  const [cancelling, setCancelling] = useState(null)
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const changeCustom = (key, value) => setFilters((current) => ({ ...current, customRange: { ...current.customRange, [key]: value } }))
  const filtered = useMemo(() => invoices.filter((row) =>
    matchesDateRange(row.date, filters.daterange, filters.customRange) &&
    (filters.commodity === 'All Commodities' || row.commodity === filters.commodity) &&
    row.id.toLowerCase().includes(filters.invoiceNo.toLowerCase()) &&
    row.buyerName.toLowerCase().includes(filters.buyer.toLowerCase()) &&
    (filters.status === 'All Statuses' || row.status === filters.status)
  ), [invoices, filters])
  const downloadRow = (row) => { const file = new Blob([`${row.id}\n${row.date}, ${row.time}\nBuyer: ${row.buyerName || '-'}\n${row.commodity} · ${row.quantity} ${row.unit} @ ${money(row.rate)}\nTotal: ${money(row.totalAmount)}\nStatus: ${row.status}`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${row.id}.pdf`; link.click(); URL.revokeObjectURL(link.href) }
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
  const [form, setForm] = useState({ buyerName: invoice.buyerName || '', buyerMobile: invoice.buyerMobile || '', quantity: invoice.quantity, rate: invoice.rate, remarks: invoice.remarks || '' })
  const [errors, setErrors] = useState({})
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const totalAmount = Number(form.quantity || 0) * Number(form.rate || 0)
  const save = () => {
    const next = {}
    if (!form.buyerName.trim()) next.buyerName = 'Enter buyer name.'
    if (!form.quantity || Number(form.quantity) <= 0) next.quantity = 'Enter quantity.'
    if (!form.rate || Number(form.rate) <= 0) next.rate = 'Enter unit rate.'
    setErrors(next); if (Object.keys(next).length) return
    updateInvoice(invoice.id, { buyerName: form.buyerName.trim(), buyerMobile: form.buyerMobile.trim(), quantity: Number(form.quantity), rate: Number(form.rate), totalAmount, remarks: form.remarks.trim() })
    pushAudit({ activity: 'Invoice Edited', reference: invoice.id, details: `Invoice ${invoice.id} updated · new total ${money(totalAmount)}` })
    close()
  }
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal" style={{ maxWidth: '560px' }}>
    <button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="modal-pass-head"><div><p>EDIT INVOICE</p><h2>{invoice.id}</h2><span>Editing keeps the same invoice number — the updated amount is what counts toward total sales.</span></div></div>
    <div className="form-grid" style={{ padding: '1.4rem' }}>
      <Field label="Buyer Name *" value={form.buyerName} onChange={(value) => update({ buyerName: value })} error={errors.buyerName}/>
      <Field label="Buyer Mobile" value={form.buyerMobile} onChange={(value) => update({ buyerMobile: value })}/>
      <Field label="Quantity *" type="number" value={form.quantity} onChange={(value) => update({ quantity: value })} error={errors.quantity}/>
      <Field label="Rate *" type="number" value={form.rate} onChange={(value) => update({ rate: value })} error={errors.rate}/>
      <Field label="Remarks" value={form.remarks} onChange={(value) => update({ remarks: value })} full/>
      <div className="read-only" style={{ gridColumn: '1 / -1' }}><span>New Total Amount</span><strong>{money(totalAmount)}</strong></div>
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
  const downloadStatement = () => { const file = new Blob([`APMC Digital Mandi - Fee Statement\n${statement.statementNumber} · ${month}\nGross Sales: ${money(statement.grossSales)}\nLess Local Purchase: ${money(statement.localPurchase)}\nNet Fee-Applicable Sales: ${money(statement.netSales)}\nAPMC Market Fee (${statement.marketFeeRate}%): ${money(statement.marketFee)}\nGovernment Fee (${statement.governmentFeeRate}%): ${money(statement.governmentFee)}\n--------------------------------\nTotal Amount Payable: ${money(statement.totalPayable)}\nPaid: ${money(statement.paidAmount)}\nOutstanding: ${money(statement.outstanding)}\nStatus: ${statement.status}`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${statement.statementNumber}.pdf`; link.click(); URL.revokeObjectURL(link.href) }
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
    setReceipt({ number: receiptNo, amount: statement.outstanding, date: paidDate, txnRef, method })
    setQr(null); setGateway(null)
  }
  const downloadReceipt = () => { const file = new Blob([`APMC Digital Mandi - Payment Receipt\n${receipt.number}\nStatement: ${statement.statementNumber}\nTransaction Reference: ${receipt.txnRef}\nPayment Method: ${receipt.method}\nAmount Paid: ${money(receipt.amount)}\nPayment Date: ${receipt.date}\nStatus: Successful`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${receipt.number}.pdf`; link.click(); URL.revokeObjectURL(link.href); pushAudit({ activity: 'Receipt Downloaded', reference: receipt.number, status: 'Info', details: `Receipt downloaded for ${statement.statementNumber}` }) }
  return <section>
    <Head title="Payments"/>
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
    {receipt && <article className="panel">
      <PanelTitle title="APMC Payment Receipt" note="Official payment confirmation issued by APMC"/>
      <div className="pass-grid">
        <PassItem label="Receipt Number" value={receipt.number}/>
        <PassItem label="Statement Number" value={statement.statementNumber}/>
        <PassItem label="Transaction Reference" value={receipt.txnRef}/>
        <PassItem label="Payment Method" value={receipt.method}/>
        <PassItem label="Payment Status" value="Successful"/>
        <PassItem label="Payment Date" value={receipt.date}/>
        <PassItem label="Amount Paid" value={money(receipt.amount)}/>
        <PassItem label="Trader" value={`${currentTrader.name} · ${currentTrader.license}`}/>
      </div>
      <div className="page-actions" style={{ marginTop: '.5rem' }}>
        <button className="button secondary" onClick={() => window.print()}><Printer size={16}/> Print Receipt</button>
        <button className="button secondary" onClick={downloadReceipt}><Download size={16}/> Download Receipt</button>
        <ButtonLink to="/trader/transactions">View Payment History</ButtonLink>
      </div>
    </article>}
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
