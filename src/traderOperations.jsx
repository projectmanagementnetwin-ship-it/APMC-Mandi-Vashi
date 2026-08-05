import { useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Camera, CheckCircle2, Download, Eye, FileText, History, LayoutDashboard, Plus, Printer, Search, Trash2, Upload, X } from 'lucide-react'

export const traderOperationsNav = [
  { label: 'Dashboard', path: '/trader/dashboard', icon: LayoutDashboard },
  { label: 'Sales Declaration', path: '/trader/sales-declaration', icon: FileText },
  { label: 'Transaction History', path: '/trader/transactions', icon: History },
]

const currentTrader = { name: 'Shree Ganesh Dry Fruits', shop: 'Shop A-124', license: 'APMC/DF/2018/214' }
const commodityTypes = ['Cashew W320', 'Black Pepper', 'Cardamom', 'Turmeric Fingers', 'Almonds Mamra', 'Raisins Green', 'Pistachios Roasted', 'Dry Ginger']
const units = ['Kg', 'Bags', 'Boxes']
const statuses = ['Draft', 'Submitted']
const feeRate = 0.0125
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)

let seq = 2213
const seedRows = [
  { id: 'SD-2026-2212', date: '05 Aug 2026', time: '10:12 AM', commodity: 'Cashew W320', quantity: 620, unit: 'Kg', saleAmount: 508400, buyerName: 'Anand Wholesale Traders', buyerMobile: '98765 22110', billNumber: 'INV/2026/3301', document: { name: 'Invoice-3301.pdf', status: 'Uploaded' }, remarks: '', status: 'Submitted', paymentStatus: 'Pending' },
  { id: 'SD-2026-2211', date: '05 Aug 2026', time: '09:40 AM', commodity: 'Black Pepper', quantity: 340, unit: 'Kg', saleAmount: 207400, buyerName: 'Konkan Traders Pune', buyerMobile: '98221 44567', billNumber: 'INV/2026/3298', document: null, remarks: '', status: 'Submitted', paymentStatus: 'Paid' },
  { id: 'SD-2026-2210', date: '04 Aug 2026', time: '04:55 PM', commodity: 'Almonds Mamra', quantity: 210, unit: 'Bags', saleAmount: 861000, buyerName: 'Rajesh Dry Fruit Traders', buyerMobile: '', billNumber: 'INV/2026/3287', document: { name: 'Invoice-3287.pdf', status: 'Uploaded' }, remarks: 'Bulk order for festival season.', status: 'Submitted', paymentStatus: 'Paid' },
  { id: 'SD-2026-2209', date: '04 Aug 2026', time: '11:20 AM', commodity: 'Turmeric Fingers', quantity: 480, unit: 'Kg', saleAmount: 292800, buyerName: '', buyerMobile: '', billNumber: '', document: null, remarks: 'Awaiting buyer confirmation.', status: 'Draft', paymentStatus: 'Pending' },
]

let rows = seedRows
const listeners = new Set()
function notify() { listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getRows() { return rows }
function addRow(row) { rows = [row, ...rows]; notify() }
function useDeclarations() { return useSyncExternalStore(subscribe, getRows) }
function nextDeclarationNo() { return `SD-2026-${seq++}` }

const ButtonLink = ({ to, children, primary = false }) => <Link className={`button ${primary ? 'primary' : 'secondary'}`} to={to}>{children}</Link>
function Head({ title, description, children }) { return <div className="page-heading ops-head"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{children && <div className="page-actions">{children}</div>}</div> }
function PanelTitle({ title, note, link }) { return <div className="panel-title"><div><h2>{title}</h2><p>{note}</p></div>{link && <ButtonLink to={link}>View history</ButtonLink>}</div> }
function Kpi({ label, value, note, tone = 'teal' }) { return <article className={`ops-kpi ${tone}`}><span>{label}</span><strong style={{ fontFamily: "'DM Sans', sans-serif" }}>{value}</strong><small>{note}</small></article> }
function Field({ label, value, type = 'text', onChange, error, placeholder, full = false }) { return <label className="field" style={full ? { gridColumn: '1 / -1' } : undefined}><span>{label}</span><input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange?.(event.target.value)}/>{error && <small className="field-error">{error}</small>}</label> }
function Select({ label, value, options, onChange, full = false }) { return <label className="field" style={full ? { gridColumn: '1 / -1' } : undefined}><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select></label> }
function PassItem({ label, value }) { return <div><span>{label}</span><strong>{value}</strong></div> }
function Status({ children }) { return <span className={`status ${children === 'Submitted' || children === 'Paid' ? 'status-green' : 'status-blue'}`}>{children}</span> }

function SalesTable({ rows: list, compact = false }) { return <div className="table-wrap"><table className="data-table"><thead><tr><th>Declaration No.</th><th>Date</th><th>Commodity</th><th>Quantity</th><th>Sale Amount</th><th>Fee</th><th>Status</th></tr></thead><tbody>{list.map((row) => <tr key={row.id}><td>{compact ? row.id : <Link className="table-link" to="/trader/transactions">{row.id}</Link>}</td><td>{row.date}</td><td>{row.commodity}</td><td>{row.quantity} {row.unit}</td><td>{money(row.saleAmount)}</td><td>{money(row.saleAmount * feeRate)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div> }

export function TraderDashboard() {
  const rows = useDeclarations()
  const [filters, setFilters] = useState({ date: '2026-08-05', commodity: 'All Commodities', status: 'All Statuses' })
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const filtered = useMemo(() => rows.filter((row) => (filters.commodity === 'All Commodities' || row.commodity === filters.commodity) && (filters.status === 'All Statuses' || row.status === filters.status)), [rows, filters])
  const today = filtered.filter((row) => row.date === '05 Aug 2026')
  const todaySalesValue = today.reduce((sum, row) => sum + Number(row.saleAmount || 0), 0)
  const todayQuantity = today.reduce((sum, row) => sum + Number(row.quantity || 0), 0)
  const pendingDeclarations = filtered.filter((row) => row.status === 'Draft').length
  const pendingFee = filtered.filter((row) => row.paymentStatus === 'Pending').reduce((sum, row) => sum + row.saleAmount * feeRate, 0)
  return <section>
    <Head title="Trader Dashboard"><ButtonLink primary to="/trader/sales-declaration"><Plus size={16}/> New Sales Declaration</ButtonLink></Head>
    <div className="dashboard-filters">
      <label>Date<input type="date" value={filters.date} onChange={(event) => update('date', event.target.value)}/></label>
      <label>Commodity<select value={filters.commodity} onChange={(event) => update('commodity', event.target.value)}><option>All Commodities</option>{commodityTypes.map((commodity) => <option key={commodity}>{commodity}</option>)}</select></label>
      <label>Status<select value={filters.status} onChange={(event) => update('status', event.target.value)}><option>All Statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Today's Sales Value" value={money(todaySalesValue)} note="Declared sales for today"/>
      <Kpi label="Today's Quantity Sold" value={`${todayQuantity.toLocaleString('en-IN')} units`} note="Across today's declarations"/>
      <Kpi label="Pending Sales Declaration" value={String(pendingDeclarations).padStart(2, '0')} note="Draft declarations to submit"/>
      <Kpi label="Pending Market Fee" value={money(pendingFee)} note="Awaiting fee payment"/>
    </div>
    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Recent sales" note="Latest declarations submitted" link="/trader/transactions"/><SalesTable rows={filtered.slice(0, 6)} compact/></article>
      <article className="panel"><PanelTitle title="Quick actions" note="Start or continue trading tasks"/><div className="quick-actions"><ButtonLink primary to="/trader/sales-declaration"><FileText size={17}/> New Sales Declaration</ButtonLink><ButtonLink to="/trader/transactions"><History size={17}/> View Transaction History</ButtonLink></div></article>
    </div>
  </section>
}

const emptyForm = () => ({ commodity: commodityTypes[0], quantity: '', unit: 'Kg', rate: '', buyerName: '', buyerMobile: '', billNumber: '', remarks: '' })
const makeMeta = () => { const now = new Date(); return { id: nextDeclarationNo(), date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) } }

function InvoiceDocument({ document, setDocument }) {
  const add = (name) => setDocument({ name, status: 'Uploaded' })
  const preview = () => { const blob = new Blob([`Preview of ${document.name}`], { type: 'text/plain' }); window.open(URL.createObjectURL(blob), '_blank') }
  return <div><h2>Invoice</h2>
    {document ? <div className="document-row document-active"><FileText size={22}/><span><strong>{document.name}</strong><small>{document.status} · JPG / PNG / PDF</small></span><button className="icon-text" type="button" onClick={preview}><Eye size={15}/> Preview</button><button className="icon-text danger" type="button" onClick={() => setDocument(null)}><Trash2 size={15}/> Delete</button></div>
    : <div className="document-actions"><button className="button secondary" type="button" onClick={() => add('Sales Invoice.pdf')}><Upload size={16}/> Upload Invoice</button><button className="button secondary" type="button" onClick={() => add('Invoice Camera Capture.jpg')}><Camera size={16}/> Camera Capture</button><span>Accepted formats: JPG, PNG, PDF</span></div>}
  </div>
}

export function SalesDeclaration() {
  const navigate = useNavigate()
  const [meta, setMeta] = useState(makeMeta)
  const [form, setForm] = useState(emptyForm())
  const [document, setDocument] = useState(null)
  const [errors, setErrors] = useState({})
  const [savedEntry, setSavedEntry] = useState(null)
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const saleAmount = Number(form.quantity || 0) * Number(form.rate || 0)
  const estimatedFee = saleAmount * feeRate
  const validate = () => {
    const next = {}
    if (!form.quantity || Number(form.quantity) <= 0) next.quantity = 'Enter quantity.'
    if (!form.rate || Number(form.rate) <= 0) next.rate = 'Enter rate per unit.'
    return next
  }
  const persist = (status) => {
    const entry = { ...meta, commodity: form.commodity, quantity: Number(form.quantity), unit: form.unit, rate: Number(form.rate), saleAmount, buyerName: form.buyerName.trim(), buyerMobile: form.buyerMobile.trim(), billNumber: form.billNumber.trim(), document, remarks: form.remarks.trim(), status, paymentStatus: 'Pending' }
    addRow(entry)
    setSavedEntry(entry)
    setForm(emptyForm()); setDocument(null); setErrors({}); setMeta(makeMeta())
  }
  const saveDraft = () => persist('Draft')
  const submit = () => { const next = validate(); setErrors(next); if (Object.keys(next).length) return; persist('Submitted') }
  const reset = () => { setForm(emptyForm()); setDocument(null); setErrors({}) }
  return <section>
    <Head title="Sales Declaration"/>
    <div className="ops-system"><span><strong>Declaration No:</strong> {meta.id}</span><span><strong>Date:</strong> {meta.date}</span><span><strong>Time:</strong> {meta.time}</span><span><strong>Trader:</strong> {currentTrader.name}</span><span><strong>Shop:</strong> {currentTrader.shop}</span><span><strong>License:</strong> {currentTrader.license}</span><em>Auto-assigned</em></div>
    <section className="ops-section">
      <div className="form-grid">
        <Select label="Commodity *" value={form.commodity} options={commodityTypes} onChange={(value) => update({ commodity: value })} full/>
        <Field label="Quantity *" type="number" value={form.quantity} onChange={(value) => update({ quantity: value })} error={errors.quantity} placeholder="620"/>
        <Select label="Unit *" value={form.unit} options={units} onChange={(value) => update({ unit: value })}/>
        <Field label="Rate per Unit *" type="number" value={form.rate} onChange={(value) => update({ rate: value })} error={errors.rate} placeholder="820" full/>
        <label className="field read-field" style={{ gridColumn: '1 / -1' }}><span>Sale Amount (Auto Calculated)</span><output>{money(saleAmount)}</output></label>
        <Field label="Buyer Name (optional)" value={form.buyerName} onChange={(value) => update({ buyerName: value })} placeholder="Buyer / purchaser name"/>
        <Field label="Buyer Mobile (optional)" value={form.buyerMobile} onChange={(value) => update({ buyerMobile: value })} placeholder="98765 43210"/>
        <Field label="Invoice / Bill Number" value={form.billNumber} onChange={(value) => update({ billNumber: value })} placeholder="INV/2026/3301"/>
        <label className="field"><span>Remarks (optional)</span><textarea value={form.remarks} onChange={(event) => update({ remarks: event.target.value })} placeholder="Add any observation"/></label>
      </div>
    </section>
    <section className="ops-section"><InvoiceDocument document={document} setDocument={setDocument}/></section>
    <section className="ops-section">
      <p className="eyebrow">System summary</p>
      <div className="ops-system" style={{ marginBottom: 0 }}>
        <span><strong>Commodity</strong> {form.commodity}</span>
        <span><strong>Quantity</strong> {form.quantity ? `${form.quantity} ${form.unit}` : '—'}</span>
        <span><strong>Sale Amount</strong> {money(saleAmount)}</span>
        <span><strong>Estimated Market Fee</strong> {money(estimatedFee)}</span>
      </div>
    </section>
    <div className="page-actions" style={{ justifyContent: 'flex-end' }}>
      <button className="button secondary" type="button" onClick={saveDraft}>Save Draft</button>
      <button className="button primary" type="button" onClick={submit}><CheckCircle2 size={18}/> Submit Declaration</button>
      <button className="button secondary" type="button" onClick={reset}>Reset</button>
      <button className="button secondary" type="button" onClick={() => navigate('/trader/dashboard')}>Cancel</button>
    </div>
    {savedEntry && <DeclarationSuccess entry={savedEntry} close={() => setSavedEntry(null)}/>}
  </section>
}

function DeclarationSuccess({ entry, close }) {
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal exit-success"><button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="success-head"><CheckCircle2 size={42}/><div><p>{entry.status === 'Submitted' ? 'DECLARATION SUBMITTED' : 'DRAFT SAVED'}</p><h2>{entry.status === 'Submitted' ? 'Sales Declaration Submitted' : 'Draft Saved Successfully'}</h2><span>Status: {entry.status} · Dashboard and Transaction History have been updated.</span></div></div>
    <div className="modal-pass-grid"><PassItem label="Declaration No." value={entry.id}/><PassItem label="Commodity" value={entry.commodity}/><PassItem label="Quantity" value={`${entry.quantity} ${entry.unit}`}/><PassItem label="Sale Amount" value={money(entry.saleAmount)}/><PassItem label="Estimated Fee" value={money(entry.saleAmount * feeRate)}/><PassItem label="Date & Time" value={`${entry.date}, ${entry.time}`}/></div>
    <div className="modal-actions"><button className="button secondary" onClick={() => window.print()}><Printer size={16}/> Print</button><ButtonLink to="/trader/transactions">View Transaction History</ButtonLink><button className="button primary" onClick={close}>New Declaration</button></div>
  </section></div>
}

function DeclarationDetail({ entry, close }) {
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal"><button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="modal-pass-head"><div><p>APMC VASHI · SALES DECLARATION</p><h2>{entry.id}</h2><span>{entry.date}, {entry.time} · <Status>{entry.status}</Status></span></div></div>
    <div className="modal-pass-grid">
      <PassItem label="Commodity" value={entry.commodity}/><PassItem label="Quantity" value={`${entry.quantity} ${entry.unit}`}/><PassItem label="Sale Amount" value={money(entry.saleAmount)}/>
      <PassItem label="Estimated Fee" value={money(entry.saleAmount * feeRate)}/><PassItem label="Payment Status" value={entry.paymentStatus}/><PassItem label="Buyer" value={entry.buyerName || '—'}/>
      <PassItem label="Buyer Mobile" value={entry.buyerMobile || '—'}/><PassItem label="Invoice / Bill Number" value={entry.billNumber || '—'}/><PassItem label="Remarks" value={entry.remarks || '—'}/>
    </div>
    <div className="modal-actions"><button className="button secondary" onClick={() => window.print()}><Printer size={16}/> Print</button><button className="button primary" onClick={close}>Close</button></div>
  </section></div>
}

export function TransactionHistory() {
  const rows = useDeclarations()
  const [filters, setFilters] = useState({ date: '', commodity: 'All Commodities', status: 'All Statuses', search: '' })
  const [viewing, setViewing] = useState(null)
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const filtered = useMemo(() => rows.filter((row) =>
    (!filters.date || row.date === filters.date) &&
    (filters.commodity === 'All Commodities' || row.commodity === filters.commodity) &&
    (filters.status === 'All Statuses' || row.status === filters.status) &&
    `${row.id} ${row.commodity} ${row.buyerName}`.toLowerCase().includes(filters.search.toLowerCase())
  ), [rows, filters])
  const download = (row) => { const file = new Blob([`${row.id}\n${row.commodity} ${row.quantity} ${row.unit}\n${money(row.saleAmount)}\nFee: ${money(row.saleAmount * feeRate)}\nStatus: ${row.status}`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${row.id}.txt`; link.click(); URL.revokeObjectURL(link.href) }
  const clear = () => setFilters({ date: '', commodity: 'All Commodities', status: 'All Statuses', search: '' })
  return <section>
    <Head title="Transaction History"><button className="button secondary"><Download size={16}/> Export</button><ButtonLink primary to="/trader/sales-declaration"><Plus size={16}/> New Sales Declaration</ButtonLink></Head>
    <article className="panel">
      <div className="filters extended-filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search declaration, commodity or buyer" value={filters.search} onChange={(event) => change('search', event.target.value)}/></label>
        <label>Date<input type="date" onChange={(event) => change('date', event.target.value ? new Date(event.target.value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '')}/></label>
        <label>Commodity<select value={filters.commodity} onChange={(event) => change('commodity', event.target.value)}><option>All Commodities</option>{commodityTypes.map((commodity) => <option key={commodity}>{commodity}</option>)}</select></label>
        <label>Status<select value={filters.status} onChange={(event) => change('status', event.target.value)}><option>All Statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
        <button className="button secondary" onClick={clear}>Clear filters</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Declaration No.</th><th>Date</th><th>Commodity</th><th>Quantity</th><th>Sale Amount</th><th>Estimated Fee</th><th>Payment Status</th><th>Declaration Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.date}</td><td>{row.commodity}</td><td>{row.quantity} {row.unit}</td><td>{money(row.saleAmount)}</td><td>{money(row.saleAmount * feeRate)}</td><td><Status>{row.paymentStatus}</Status></td><td><Status>{row.status}</Status></td><td className="table-actions"><button className="link-button" onClick={() => setViewing(row)}>View</button><button title="Download" onClick={() => download(row)}><Download size={15}/></button><button title="Print" onClick={() => window.print()}><Printer size={15}/></button></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filtered.length} of {rows.length} declarations</span><div><button disabled>‹</button><button className="current">1</button><button disabled>›</button></div></div>
    </article>
    {viewing && <DeclarationDetail entry={viewing} close={() => setViewing(null)}/>}
  </section>
}
