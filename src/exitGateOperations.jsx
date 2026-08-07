import { useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Camera, CheckCircle2, ClipboardList, Download, Eye, FileText, History, LayoutDashboard, Plus, Printer, Trash2, Upload, X } from 'lucide-react'
import { useActiveCommodityNames } from './masterCommodities'
import { DateRangeField, marketOptions, matchesDateRange } from './filters'
import { useApp } from './state'
import { translateLabel } from './i18n'

export const exitOperationsNav = [
  { label: 'Dashboard', path: '/exit-gate/dashboard', icon: LayoutDashboard },
  { label: 'Exit Register', path: '/exit-gate/exit-register', icon: ClipboardList },
  { label: 'Exit Logs', path: '/exit-gate/logs', icon: History },
]

const traderNames = ['Shree Ganesh Dry Fruits', 'Vardhman Spices', 'Mahalaxmi Foods', 'Konkan Cashew House', 'Sindhu Spice Traders']
const commodityTypes = ['Cashew W320', 'Black Pepper', 'Cardamom', 'Turmeric Fingers', 'Almonds Mamra', 'Raisins Green', 'Pistachios Roasted', 'Dry Ginger']
const gates = ['GATE-01', 'GATE-02', 'GATE-03', 'GATE-04']
const assignedGate = 'GATE-04'
const units = ['Boxes', 'Bags']

let seq = 1046
const seedRows = [
  { id: 'ER-2026-1045', date: '05 Aug 2026', time: '04:18 PM', exitGate: 'GATE-04', operator: 'APMC User', vehicle: 'MH 43 BK 7812', trader: 'Shree Ganesh Dry Fruits', purchaser: 'Anand Wholesale Traders', purchaserMobile: '98765 22110', billNumber: 'BILL/2026/1187', billCount: 3, document: { name: 'Purchase Bill.pdf', status: 'Uploaded' }, commodity: 'Cashew W320', quantity: 48, unit: 'Boxes', destination: 'Pune, Maharashtra', remarks: 'Goods verified against bill copy.' },
  { id: 'ER-2026-1044', date: '05 Aug 2026', time: '03:54 PM', exitGate: 'GATE-04', operator: 'APMC User', vehicle: 'MH 04 AN 5521', trader: 'Vardhman Spices', purchaser: 'Konkan Traders Pune', purchaserMobile: '98221 44567', billNumber: 'BILL/2026/1186', billCount: 2, document: { name: 'Bill Scan.jpg', status: 'Uploaded' }, commodity: 'Black Pepper', quantity: 34, unit: 'Bags', destination: 'Kolhapur, Maharashtra', remarks: '' },
  { id: 'ER-2026-1043', date: '05 Aug 2026', time: '02:38 PM', exitGate: 'GATE-03', operator: 'S. Kadam', vehicle: 'MH 43 CR 8407', trader: 'Mahalaxmi Foods', purchaser: 'Rajesh Dry Fruit Traders', purchaserMobile: '', billNumber: 'BILL/2026/1185', billCount: 1, document: null, commodity: 'Almonds Mamra', quantity: 22, unit: 'Bags', destination: 'Nashik, Maharashtra', remarks: 'Awaiting duplicate bill copy.' },
  { id: 'ER-2026-1042', date: '04 Aug 2026', time: '05:47 PM', exitGate: 'GATE-03', operator: 'S. Kadam', vehicle: 'MH 46 CL 2038', trader: 'Shree Ganesh Dry Fruits', purchaser: 'Global Spice Traders', purchaserMobile: '90210 33218', billNumber: 'BILL/2026/1180', billCount: 4, document: { name: 'Bill-1180.pdf', status: 'Uploaded' }, commodity: 'Turmeric Fingers', quantity: 61, unit: 'Bags', destination: 'Aurangabad, Maharashtra', remarks: '' },
]

let rows = seedRows
const listeners = new Set()
function notify() { listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getRows() { return rows }
function addRow(row) { rows = [row, ...rows]; notify() }
export function useExitRows() { return useSyncExternalStore(subscribe, getRows) }
export { getRows as getExitRows }
function nextRegNo() { return `ER-2026-${seq++}` }
function shiftOf(time) { const [hourPart] = time.split(':'); const hour = Number(hourPart); const hour24 = time.includes('PM') && hour !== 12 ? hour + 12 : hour; return hour24 < 14 ? 'Morning' : 'Evening' }

const ButtonLink = ({ to, children, primary = false }) => <Link className={`button ${primary ? 'primary' : 'secondary'}`} to={to}>{children}</Link>
function Head({ title, children }) { const { language } = useApp(); return <div className="page-heading ops-head"><div><h1>{translateLabel(title, language)}</h1></div>{children && <div className="page-actions">{children}</div>}</div> }
function PanelTitle({ title, note, link }) { const { language } = useApp(); return <div className="panel-title"><div><h2>{translateLabel(title, language)}</h2><p>{note}</p></div>{link && <ButtonLink to={link}>View logs</ButtonLink>}</div> }
function Kpi({ label, value, note, tone = 'teal' }) { const { language } = useApp(); return <article className={`ops-kpi ${tone}`}><span>{translateLabel(label, language)}</span><strong>{value}</strong><small>{note}</small></article> }
function Field({ label, value, type = 'text', onChange, onKeyDown, error, hint, placeholder }) { const { language } = useApp(); return <label className="field"><span>{translateLabel(label, language)}</span><input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange?.(event.target.value)} onKeyDown={onKeyDown}/>{hint && <small className="field-hint">{hint}</small>}{error && <small className="field-error">{error}</small>}</label> }
function Select({ label, value, options, onChange }) { return <label className="field"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select></label> }
function Detail({ title, items }) { return <article className="panel"><PanelTitle title={title}/><dl className="detail-list">{items.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl></article> }
function PassItem({ label, value }) { return <div><span>{label}</span><strong>{value}</strong></div> }

function ExitTable({ rows: list }) { return <div className="table-wrap"><table className="data-table"><thead><tr><th>Sr No</th><th>Vehicle Number</th><th>Trader / Shopkeeper</th><th>Purchaser</th><th>Commodity</th><th>Quantity</th><th>Destination</th><th>Exit Gate</th><th>Exit Time</th></tr></thead><tbody>{list.map((row, index) => <tr key={row.id}><td>{index + 1}</td><td>{row.vehicle}</td><td>{row.trader}</td><td>{row.purchaser}</td><td>{row.commodity}</td><td>{row.quantity} {row.unit}</td><td>{row.destination}</td><td>{row.exitGate}</td><td>{row.time}</td></tr>)}</tbody></table></div> }

export function ExitDashboard() {
  const rows = useExitRows()
  const [filters, setFilters] = useState({ market: 'All Markets', dateRange: 'All Time', customRange: { from: '', to: '' }, gate: 'All Gates', shift: 'All Shifts' })
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const updateCustom = (key, value) => setFilters((current) => ({ ...current, customRange: { ...current.customRange, [key]: value } }))
  const filtered = useMemo(() => rows.filter((row) => (filters.gate === 'All Gates' || row.exitGate === filters.gate) && (filters.shift === 'All Shifts' || shiftOf(row.time) === filters.shift) && matchesDateRange(row.date, filters.dateRange, filters.customRange)), [rows, filters])
  const totalQuantity = filtered.reduce((sum, row) => sum + Number(row.quantity || 0), 0)
  const clear = () => setFilters({ market: 'All Markets', dateRange: 'All Time', customRange: { from: '', to: '' }, gate: 'All Gates', shift: 'All Shifts' })
  return <section>
    <Head title="Exit Gate Dashboard"><ButtonLink primary to="/exit-gate/exit-register"><Plus size={16}/> New Exit Register Entry</ButtonLink></Head>
    <div className="dashboard-filters">
      <label>Market<select value={filters.market} onChange={(event) => update('market', event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
      <label>Exit Gate<select value={filters.gate} onChange={(event) => update('gate', event.target.value)}><option>All Gates</option>{gates.map((gate) => <option key={gate}>{gate}</option>)}</select></label>
      <label>Shift<select value={filters.shift} onChange={(event) => update('shift', event.target.value)}><option>All Shifts</option><option>Morning</option><option>Evening</option></select></label>
      <DateRangeField value={filters.dateRange} onChange={(value) => update('dateRange', value)} custom={filters.customRange} onCustomChange={updateCustom}/>
      <label className="filter-actions"><button className="button secondary" onClick={clear}>Clear filters</button></label>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
      <Kpi label="Today's Exit Register Entries" value={String(filtered.length).padStart(2, '0')} note="Exit register entries created today"/>
      <Kpi label="Today's Quantity Moved" value={`${totalQuantity.toLocaleString('en-IN')} Bags/Boxes`} note="Total quantity moved today"/>
    </div>
    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Recent exit register entries" note="Latest digital register entries" link="/exit-gate/logs"/><ExitTable rows={filtered.slice(0, 6)}/></article>
      <article className="panel"><PanelTitle title="Quick action" note="Fast register entry"/><div className="quick-actions"><ButtonLink primary to="/exit-gate/exit-register"><ClipboardList size={17}/> New exit register entry</ButtonLink><ButtonLink to="/exit-gate/logs"><History size={17}/> View exit logs</ButtonLink></div></article>
    </div>
  </section>
}

const emptyForm = () => ({ vehicle: '', exitGate: assignedGate, trader: '', purchaser: '', purchaserMobile: '', billNumber: '', billCount: '', commodity: commodityTypes[0], quantity: '', unit: 'Boxes', destination: '', remarks: '' })
const makeMeta = () => { const now = new Date(); return { id: nextRegNo(), date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }), operator: 'APMC User' } }

function TraderDropdown({ value, onChange, error }) {
  const [query, setQuery] = useState(value || '')
  const [open, setOpen] = useState(false)
  const options = traderNames.filter((name) => name.toLowerCase().includes(query.toLowerCase()))
  const choose = (name) => { onChange(name); setQuery(name); setOpen(false) }
  return <div className="autocomplete">
    <label className="field"><span>Trader / Shopkeeper Name *</span>
      <input value={query} autoComplete="off" placeholder="Search trader / shopkeeper" onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); onChange(''); setOpen(true) }} onKeyDown={(event) => { if (event.key === 'Enter' && options[0]) { event.preventDefault(); choose(options[0]) } }}/>
      {error && <small className="field-error">{error}</small>}
    </label>
    {open && <div className="suggestions">{options.map((name) => <button type="button" key={name} onMouseDown={() => choose(name)}><strong>{name}</strong></button>)}{!options.length && <span>No registered trader found</span>}</div>}
  </div>
}

function BillDocument({ document, setDocument }) {
  const add = (name) => setDocument({ name, status: 'Uploaded' })
  const preview = () => { const blob = new Blob([`Preview of ${document.name}`], { type: 'text/plain' }); window.open(URL.createObjectURL(blob), '_blank') }
  return <div><h2>Supporting Documents</h2>
    {document ? <div className="document-row document-active"><FileText size={22}/><span><strong>{document.name}</strong><small>{document.status} · JPG / PNG / PDF</small></span><button className="icon-text" type="button" onClick={preview}><Eye size={15}/> Preview</button><button className="icon-text danger" type="button" onClick={() => setDocument(null)}><Trash2 size={15}/> Delete</button></div>
    : <div className="document-actions"><button className="button secondary" type="button" onClick={() => add('Exit Bill.pdf')}><Upload size={16}/> Upload Bill</button><button className="button secondary" type="button" onClick={() => add('Bill Camera Capture.jpg')}><Camera size={16}/> Capture Bill Using Camera</button><span>Accepted formats: JPG, PNG, PDF</span></div>}
  </div>
}

export function ExitRegister() {
  const commodityTypes = useActiveCommodityNames()
  const navigate = useNavigate()
  const [regMeta, setRegMeta] = useState(makeMeta)
  const [form, setForm] = useState(emptyForm())
  const [document, setDocument] = useState(null)
  const [errors, setErrors] = useState({})
  const [savedEntry, setSavedEntry] = useState(null)
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const validate = () => {
    const next = {}
    if (!/^[A-Z]{2}\s?\d{2}\s?[A-Z]{1,3}\s?\d{4}$/i.test(form.vehicle.trim())) next.vehicle = 'Enter a valid vehicle number, e.g. MH 43 BK 7812.'
    if (!form.trader) next.trader = 'Select a trader / shopkeeper.'
    if (!form.purchaser.trim()) next.purchaser = 'Enter purchaser name.'
    if (!form.billNumber.trim()) next.billNumber = 'Enter the bill number captured from the purchaser.'
    if (!form.billCount || Number(form.billCount) < 1) next.billCount = 'Enter bill count.'
    if (!form.quantity || Number(form.quantity) <= 0) next.quantity = 'Enter quantity.'
    if (!form.destination.trim()) next.destination = 'Enter destination.'
    return next
  }
  const save = () => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const entry = { ...regMeta, exitGate: form.exitGate, vehicle: form.vehicle.toUpperCase(), trader: form.trader, purchaser: form.purchaser.trim(), purchaserMobile: form.purchaserMobile.trim(), billNumber: form.billNumber.trim(), billCount: Number(form.billCount), document, commodity: form.commodity, quantity: Number(form.quantity), unit: form.unit, destination: form.destination.trim(), remarks: form.remarks.trim() }
    addRow(entry)
    setSavedEntry(entry)
    setForm(emptyForm()); setDocument(null); setErrors({}); setRegMeta(makeMeta())
  }
  const reset = () => { setForm(emptyForm()); setDocument(null); setErrors({}) }
  return <section>
    <Head title="Exit Register"/>
    <div className="ops-system"><span><strong>Register No:</strong> {regMeta.id}</span><span><strong>Date:</strong> {regMeta.date}</span><span><strong>Time:</strong> {regMeta.time}</span><span><strong>Operator:</strong> {regMeta.operator}</span><em>Auto-assigned</em></div>
    <section className="ops-section">
      <div className="form-grid">
        <Field label="Vehicle Number *" value={form.vehicle} onChange={(value) => update({ vehicle: value.toUpperCase() })} error={errors.vehicle} placeholder="MH 43 BK 7812"/>
        <Select label="Exit Gate *" value={form.exitGate} options={gates} onChange={(value) => update({ exitGate: value })}/>
        <TraderDropdown value={form.trader} onChange={(value) => update({ trader: value })} error={errors.trader}/>
        <Field label="Purchaser Name *" value={form.purchaser} onChange={(value) => update({ purchaser: value })} error={errors.purchaser} placeholder="Purchaser / buyer name"/>
        <Field label="Purchaser Mobile Number (optional)" value={form.purchaserMobile} onChange={(value) => update({ purchaserMobile: value })} placeholder="98765 43210"/>
        <Field label="Bill Number *" value={form.billNumber} onChange={(value) => update({ billNumber: value })} error={errors.billNumber} placeholder="INV-2026-4101"/>
        <Field label="Bill Count *" type="number" value={form.billCount} onChange={(value) => update({ billCount: value })} error={errors.billCount} placeholder="1"/>
        <Select label="Commodity Type *" value={form.commodity} options={commodityTypes} onChange={(value) => update({ commodity: value })}/>
        <Field label="Quantity *" type="number" value={form.quantity} onChange={(value) => update({ quantity: value })} error={errors.quantity} placeholder="48"/>
        <Select label="Unit *" value={form.unit} options={units} onChange={(value) => update({ unit: value })}/>
        <Field label="Destination / Location *" value={form.destination} onChange={(value) => update({ destination: value })} error={errors.destination} placeholder="Pune, Maharashtra"/>
        <label className="field"><span>Remarks (optional)</span><textarea value={form.remarks} onChange={(event) => update({ remarks: event.target.value })} placeholder="Add any observation"/></label>
      </div>
    </section>
    <section className="ops-section"><BillDocument document={document} setDocument={setDocument}/></section>
    <div className="page-actions form-submit-row" style={{ justifyContent: 'flex-end' }}>
      <button className="button primary" type="button" onClick={save}><CheckCircle2 size={18}/> Save Exit Register</button>
      <button className="button secondary" type="button" onClick={reset}>Reset</button>
      <button className="button secondary" type="button" onClick={() => navigate('/exit-gate/dashboard')}>Cancel</button>
    </div>
    {savedEntry && <ExitRegisterSuccess entry={savedEntry} close={() => setSavedEntry(null)}/>}
  </section>
}

function ExitRegisterSuccess({ entry, close }) {
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal exit-success"><button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="success-head"><CheckCircle2 size={42}/><div><p>EXIT REGISTER SAVED</p><h2>Entry Recorded Successfully</h2><span>The exit register, dashboard and exit logs have been updated.</span></div></div>
    <div className="modal-pass-grid"><PassItem label="Register No." value={entry.id}/><PassItem label="Vehicle Number" value={entry.vehicle}/><PassItem label="Trader" value={entry.trader}/><PassItem label="Bill Number" value={entry.billNumber}/><PassItem label="Commodity" value={entry.commodity}/><PassItem label="Quantity" value={`${entry.quantity} ${entry.unit}`}/><PassItem label="Exit Gate" value={entry.exitGate}/><PassItem label="Date & Time" value={`${entry.date}, ${entry.time}`}/><PassItem label="Destination" value={entry.destination}/></div>
    <div className="modal-actions"><button className="button secondary" onClick={() => window.print()}><Printer size={16}/> Print</button><ButtonLink to="/exit-gate/logs">View Exit Logs</ButtonLink><button className="button primary" onClick={close}>New Register Entry</button></div>
  </section></div>
}

export function ExitLogs() {
  const commodityTypes = useActiveCommodityNames()
  const rows = useExitRows()
  const [filters, setFilters] = useState({ dateRange: 'All Time', customRange: { from: '', to: '' }, market: 'All Markets', gate: 'All Gates', commodity: 'All Commodities', trader: '', vehicle: '' })
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const changeCustom = (key, value) => setFilters((current) => ({ ...current, customRange: { ...current.customRange, [key]: value } }))
  const filtered = useMemo(() => rows.filter((row) =>
    matchesDateRange(row.date, filters.dateRange, filters.customRange) &&
    (filters.gate === 'All Gates' || row.exitGate === filters.gate) &&
    (filters.commodity === 'All Commodities' || row.commodity === filters.commodity) &&
    row.trader.toLowerCase().includes(filters.trader.toLowerCase()) &&
    row.vehicle.includes(filters.vehicle)
  ), [rows, filters])
  const exportRow = (row) => { const file = new Blob([`${row.id}\n${row.vehicle}\n${row.trader}\n${row.commodity} ${row.quantity} ${row.unit}\n${row.destination}`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${row.id}-exit-register.txt`; link.click(); URL.revokeObjectURL(link.href) }
  const clear = () => setFilters({ dateRange: 'All Time', customRange: { from: '', to: '' }, market: 'All Markets', gate: 'All Gates', commodity: 'All Commodities', trader: '', vehicle: '' })
  return <section>
    <Head title="Exit Logs"><button className="button secondary"><Download size={16}/> Export</button><ButtonLink primary to="/exit-gate/exit-register"><Plus size={16}/> New Exit Register Entry</ButtonLink></Head>
    <article className="panel">
      <div className="filters extended-filters">
        <label>Market<select value={filters.market} onChange={(event) => change('market', event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label>Exit Gate<select value={filters.gate} onChange={(event) => change('gate', event.target.value)}><option>All Gates</option>{gates.map((gate) => <option key={gate}>{gate}</option>)}</select></label>
        <label>Commodity<select value={filters.commodity} onChange={(event) => change('commodity', event.target.value)}><option>All Commodities</option>{commodityTypes.map((commodity) => <option key={commodity}>{commodity}</option>)}</select></label>
        <label>Trader<input value={filters.trader} onChange={(event) => change('trader', event.target.value)} placeholder="Trader / shopkeeper"/></label>
        <label>Vehicle Number<input value={filters.vehicle} onChange={(event) => change('vehicle', event.target.value.toUpperCase())} placeholder="Vehicle number"/></label>
        <DateRangeField value={filters.dateRange} onChange={(value) => change('dateRange', value)} custom={filters.customRange} onCustomChange={changeCustom}/>
        <label className="filter-actions"><button className="button secondary" onClick={clear}>Clear filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Sr No</th><th>Date</th><th>Time</th><th>Vehicle Number</th><th>Trader / Shopkeeper</th><th>Purchaser</th><th>Bill Number</th><th>Bill Count</th><th>Commodity</th><th>Quantity</th><th>Destination</th><th>Exit Gate</th><th>Operator</th><th>Actions</th></tr></thead><tbody>{filtered.map((row, index) => <tr key={row.id}><td>{index + 1}</td><td>{row.date}</td><td>{row.time}</td><td>{row.vehicle}</td><td>{row.trader}</td><td>{row.purchaser}</td><td>{row.billNumber}</td><td>{row.billCount}</td><td>{row.commodity}</td><td>{row.quantity} {row.unit}</td><td>{row.destination}</td><td>{row.exitGate}</td><td>{row.operator}</td><td className="table-actions"><Link to={`/exit-gate/logs/${row.id}`}>View</Link><button title="Print" onClick={() => window.print()}><Printer size={15}/></button><button title="Export" onClick={() => exportRow(row)}><Download size={15}/></button></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filtered.length} of {rows.length} exit register entries</span><div><button disabled>‹</button><button className="current">1</button><button disabled>›</button></div></div>
    </article>
  </section>
}

export function ExitLogDetail() {
  const { entryId } = useParams()
  const rows = useExitRows()
  const entry = rows.find((row) => row.id === entryId) || rows[0]
  return <section>
    <Head title="Exit Register Entry" description="Read-only record from the digital exit register."><ButtonLink to="/exit-gate/logs">Back to Exit Logs</ButtonLink></Head>
    <article className="transaction-hero"><div><p>Exit Register Entry</p><h2>{entry.id}</h2><span>{entry.exitGate} · {entry.date}, {entry.time}</span></div></article>
    <div className="details-grid">
      <Detail title="Vehicle & Trader" items={[["Vehicle Number", entry.vehicle], ["Trader / Shopkeeper", entry.trader], ["Exit Gate", entry.exitGate], ["Operator", entry.operator]]}/>
      <Detail title="Purchaser & Bill" items={[["Purchaser", entry.purchaser], ["Purchaser Mobile", entry.purchaserMobile || '—'], ["Bill Number", entry.billNumber], ["Bill Count", entry.billCount]]}/>
      <Detail title="Commodity & Destination" items={[["Commodity", entry.commodity], ["Quantity", `${entry.quantity} ${entry.unit}`], ["Destination", entry.destination], ["Remarks", entry.remarks || '—']]}/>
      <article className="panel"><PanelTitle title="Supporting Document" note="Attached bill copy"/>{entry.document ? <div className="document-row"><FileText size={22}/><span><strong>{entry.document.name}</strong><small>{entry.document.status}</small></span></div> : <p className="muted">No supporting document attached.</p>}</article>
    </div>
  </section>
}
