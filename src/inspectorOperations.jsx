import { useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Camera, CheckCircle2, ClipboardCheck, Download, Eye, Flag, GitCompare, History, LayoutDashboard, Plus, Search, Trash2, TrendingUp, Upload, Users, X } from 'lucide-react'
import { formatDisplayDate, getActiveRate, nextRateId, todayDateKey, upsertRate, useCommodityRates } from './commodityRates'
import { useActiveCommodityNames } from './masterCommodities'
import { useGoodsMovementSummary } from './goodsMovement'
import { resolveFollowUp, useFollowUps } from './followUps'
import { DateRangeField, marketOptions, matchesDateRange } from './filters'
import { useApp } from './state'
import { translateLabel } from './i18n'
import { useLedger, traderMaster } from './accountsOperations'
import { useLocalPurchases } from './localPurchases'
import { useReconciliationChain, useCommodityReconciliationChain } from './reconciliationChain'
import { downloadDocumentPdf } from './pdfExport'

export const inspectorOperationsNav = [
  { label: 'Dashboard', path: '/inspector/dashboard', icon: LayoutDashboard },
  { label: 'Field Visits & Cases', path: '/inspector/field-visit', icon: ClipboardCheck },
  { label: 'Commodity Rates', path: '/inspector/daily-rates', icon: TrendingUp },
  { label: 'Reconciliation Dashboard', path: '/inspector/reconciliation', icon: GitCompare },
  { label: 'Trader Master', path: '/inspector/trader-master', icon: Users },
]

const currentInspector = { name: 'Suresh Kadam', market: 'APMC Vashi Main Market' }
const commodityTypes = ['Cashew W320', 'Black Pepper', 'Cardamom', 'Turmeric Fingers', 'Almonds Mamra', 'Raisins Green', 'Pistachios Roasted', 'Dry Ginger']
const units = ['Kg', 'Bags', 'Boxes']
const traderDirectory = [
  { name: 'Shree Ganesh Dry Fruits', shop: 'Shop A-124' },
  { name: 'Vardhman Spices', shop: 'Shop B-018' },
  { name: 'Mahalaxmi Foods', shop: 'Shop C-032' },
  { name: 'Konkan Cashew House', shop: 'Shop D-011' },
  { name: 'Sindhu Spice Traders', shop: 'Shop A-206' },
]
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)

let visitSeq = 6105
let visitRows = [
  { id: 'FV-2026-6104', date: '06 Aug 2026', time: '08:50 AM', market: currentInspector.market, inspector: currentInspector.name, traderName: 'Sindhu Spice Traders', shop: 'Shop A-206', commodity: 'Black Pepper', godown: 'Godown 4, Vashi', stockObserved: '410 Kg observed', notes: 'Follow-up visit after prior escalation. Stock and records verified as accurate.', photo: { name: 'Visit-6104-Photo.jpg', status: 'Uploaded' }, remarks: '', status: 'Submitted' },
  { id: 'FV-2026-6103', date: '05 Aug 2026', time: '09:10 AM', market: currentInspector.market, inspector: currentInspector.name, traderName: 'Shree Ganesh Dry Fruits', shop: 'Shop A-124', commodity: 'Cashew W320', godown: 'Godown 3, Vashi', stockObserved: '640 Kg observed', notes: 'Stock tally matches recent purchase records. No discrepancy found.', photo: { name: 'Visit-6103-Photo.jpg', status: 'Uploaded' }, remarks: '', status: 'Submitted' },
  { id: 'FV-2026-6102', date: '04 Aug 2026', time: '02:40 PM', market: currentInspector.market, inspector: currentInspector.name, traderName: 'Vardhman Spices', shop: 'Shop B-018', commodity: 'Black Pepper', godown: 'Godown 1, Vashi', stockObserved: '320 Kg observed', notes: 'Minor variance between declared and observed stock; flagged for review.', photo: null, remarks: 'Recommend inspection review case.', status: 'Submitted' },
  { id: 'FV-2026-6101', date: '03 Aug 2026', time: '11:05 AM', market: currentInspector.market, inspector: currentInspector.name, traderName: 'Mahalaxmi Foods', shop: 'Shop C-032', commodity: 'Almonds Mamra', godown: 'Godown 2, Vashi', stockObserved: '205 Bags observed', notes: 'Physical verification completed against management complaint.', photo: { name: 'Visit-6101-Photo.jpg', status: 'Uploaded' }, remarks: '', status: 'Submitted' },
  { id: 'FV-2026-6100', date: '02 Aug 2026', time: '10:00 AM', market: currentInspector.market, inspector: currentInspector.name, traderName: 'Konkan Cashew House', shop: 'Shop D-011', commodity: 'Raisins Green', godown: '', stockObserved: '', notes: 'Draft started, pending completion of stock verification.', photo: null, remarks: '', status: 'Draft' },
]
const visitListeners = new Set()
function visitNotify() { visitListeners.forEach((fn) => fn()) }
function visitSubscribe(fn) { visitListeners.add(fn); return () => visitListeners.delete(fn) }
function getVisits() { return visitRows }
function addVisit(row) { visitRows = [row, ...visitRows]; visitNotify() }
function useVisits() { return useSyncExternalStore(visitSubscribe, getVisits) }
function nextVisitNo() { return `FV-2026-${visitSeq++}` }

let caseRows = [
  { id: 'RC-2026-5502', trader: 'Sindhu Spice Traders', shop: 'Shop A-206', reason: 'Follow-up Inspection', assignedBy: 'System', priority: 'Medium', createdDate: '06 Aug 2026', status: 'Open', decision: '', inspectorRemarks: '', visibleToManagement: false, note: 'Repeat trader — previously escalated on 03 Aug 2026 (RC-2026-5499 category). Recommended for follow-up verification.', billingSummary: [{ id: 'INV-2026-4102', date: '06 Aug 2026', commodity: 'Black Pepper', amount: 176000, status: 'Generated' }], documents: [] },
  { id: 'RC-2026-5501', trader: 'Shree Ganesh Dry Fruits', shop: 'Shop A-124', reason: 'Frequent Invoice Cancellation', assignedBy: 'System', priority: 'High', createdDate: '05 Aug 2026', status: 'Open', decision: '', inspectorRemarks: '', visibleToManagement: false, note: '', billingSummary: [{ id: 'INV-2026-4090', date: '02 Aug 2026', commodity: 'Cashew W320', amount: 412000, status: 'Cancelled' }, { id: 'INV-2026-4085', date: '30 Jul 2026', commodity: 'Cashew W320', amount: 398000, status: 'Cancelled' }, { id: 'INV-2026-4101', date: '05 Aug 2026', commodity: 'Cashew W320', amount: 508400, status: 'Generated' }], documents: ['Cancellation log — Aug 2026.pdf'] },
  { id: 'RC-2026-5500', trader: 'Vardhman Spices', shop: 'Shop B-018', reason: 'Extremely High Local Purchase Deduction', assignedBy: 'System', priority: 'Medium', createdDate: '04 Aug 2026', status: 'Open', decision: '', inspectorRemarks: '', visibleToManagement: false, note: '', billingSummary: [{ id: 'INV-2026-4100', date: '05 Aug 2026', commodity: 'Black Pepper', amount: 207400, status: 'Generated' }, { id: 'INV-2026-4082', date: '28 Jul 2026', commodity: 'Black Pepper', amount: 184000, status: 'Generated' }], documents: ['Local purchase declaration — Jul 2026.pdf'] },
  { id: 'RC-2026-5499', trader: 'Mahalaxmi Foods', shop: 'Shop C-032', reason: 'Complaint Received', assignedBy: 'Management', priority: 'High', createdDate: '03 Aug 2026', status: 'Escalated', decision: 'Escalated', inspectorRemarks: 'Buyer complaint of short weight delivery. Escalated for Management review with field visit evidence.', visibleToManagement: true, note: '', billingSummary: [{ id: 'INV-2026-4079', date: '25 Jul 2026', commodity: 'Almonds Mamra', amount: 861000, status: 'Generated' }], documents: ['Buyer complaint form.pdf', 'Weighbridge slip.pdf'] },
  { id: 'RC-2026-5498', trader: 'Konkan Cashew House', shop: 'Shop D-011', reason: 'Random Inspection', assignedBy: 'Management', priority: 'Low', createdDate: '02 Aug 2026', status: 'Cleared', decision: 'Cleared', inspectorRemarks: 'Random check completed. Records and stock found in order.', visibleToManagement: false, note: '', billingSummary: [{ id: 'INV-2026-4070', date: '20 Jul 2026', commodity: 'Raisins Green', amount: 96000, status: 'Generated' }], documents: [] },
  { id: 'RC-2026-5497', trader: 'Mahalaxmi Foods', shop: 'Shop C-032', reason: 'Suspicious Billing Pattern', assignedBy: 'System', priority: 'High', createdDate: '06 Aug 2026', status: 'Open', decision: '', inspectorRemarks: '', visibleToManagement: false, note: '', billingSummary: [{ id: 'INV-2026-4098', date: '05 Aug 2026', commodity: 'Almonds Mamra', amount: 779000, status: 'Generated' }], documents: [] },
]
const caseListeners = new Set()
function caseNotify() { caseListeners.forEach((fn) => fn()) }
function caseSubscribe(fn) { caseListeners.add(fn); return () => caseListeners.delete(fn) }
function getCases() { return caseRows }
function useCases() { return useSyncExternalStore(caseSubscribe, getCases) }
function updateCase(id, patch) { caseRows = caseRows.map((row) => row.id === id ? { ...row, ...patch } : row); caseNotify() }

let activitySeq = 9006
let activityRows = [
  { id: 'AC-9005', type: 'Case Reviewed', detail: 'RC-2026-5498 · Konkan Cashew House', date: '02 Aug 2026', time: '01:20 PM' },
  { id: 'AC-9004', type: 'Inspection Completed', detail: 'RC-2026-5498 · Konkan Cashew House', date: '02 Aug 2026', time: '01:22 PM' },
  { id: 'AC-9003', type: 'Case Escalated', detail: 'RC-2026-5499 · Mahalaxmi Foods', date: '03 Aug 2026', time: '03:45 PM' },
  { id: 'AC-9002', type: 'Field Visit Submitted', detail: 'FV-2026-6103 · Shree Ganesh Dry Fruits', date: '05 Aug 2026', time: '09:10 AM' },
  { id: 'AC-9001', type: 'Commodity Rate Updated', detail: 'Cashew W320 · ₹780 – ₹860 per Kg', date: '05 Aug 2026', time: '08:15 AM' },
  { id: 'AC-9000', type: 'Field Visit Submitted', detail: 'FV-2026-6104 · Sindhu Spice Traders', date: '06 Aug 2026', time: '08:50 AM' },
]
const activityListeners = new Set()
function activityNotify() { activityListeners.forEach((fn) => fn()) }
function activitySubscribe(fn) { activityListeners.add(fn); return () => activityListeners.delete(fn) }
function getActivity() { return activityRows }
function useActivity() { return useSyncExternalStore(activitySubscribe, getActivity) }
function pushActivity(type, detail) { const now = new Date(); activityRows = [{ id: `AC-${activitySeq++}`, type, detail, date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) }, ...activityRows]; activityNotify() }

const ButtonLink = ({ to, children, primary = false }) => <Link className={`button ${primary ? 'primary' : 'secondary'}`} to={to}>{children}</Link>
function Head({ title, children }) { const { language } = useApp(); return <div className="page-heading ops-head"><div><h1>{translateLabel(title, language)}</h1></div>{children && <div className="page-actions">{children}</div>}</div> }
function PanelTitle({ title, note, link }) { const { language } = useApp(); return <div className="panel-title"><div><h2>{translateLabel(title, language)}</h2><p>{note}</p></div>{link && <ButtonLink to={link}>View all</ButtonLink>}</div> }
function Kpi({ label, value, note, tone = 'teal' }) { const { language } = useApp(); return <article className={`ops-kpi ${tone}`}><span>{translateLabel(label, language)}</span><strong style={{ fontFamily: "'Montserrat', sans-serif" }}>{value}</strong><small>{note}</small></article> }
function Field({ label, value, type = 'text', onChange, error, placeholder, full = false }) { const { language } = useApp(); return <label className="field" style={full ? { gridColumn: '1 / -1' } : undefined}><span>{translateLabel(label, language)}</span><input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange?.(event.target.value)}/>{error && <small className="field-error">{error}</small>}</label> }
function Select({ label, value, options, onChange, full = false }) { const { language } = useApp(); return <label className="field" style={full ? { gridColumn: '1 / -1' } : undefined}><span>{translateLabel(label, language)}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select></label> }
function PassItem({ label, value }) { const { language } = useApp(); return <div><span>{translateLabel(label, language)}</span><strong>{value}</strong></div> }
function Status({ children }) {
  const { language } = useApp()
  const tone = ['Submitted', 'Cleared', 'Reviewed', 'Success'].includes(children) ? { background: '#e3f4ea', color: '#1f7a52' }
    : ['Escalated', 'Failed'].includes(children) ? { background: '#fbe4e0', color: '#a4402c' }
    : ['Draft', 'Open', 'Info'].includes(children) ? { background: '#e3f0f4', color: '#29647a' }
    : { background: '#fff3d8', color: '#b45309' }
  return <span className="status" style={tone}>{translateLabel(children, language)}</span>
}

function TraderDropdown({ value, onChange, error }) {
  const [query, setQuery] = useState(value || '')
  const [open, setOpen] = useState(false)
  const options = traderDirectory.filter((trader) => trader.name.toLowerCase().includes(query.toLowerCase()))
  const choose = (trader) => { onChange(trader); setQuery(trader.name); setOpen(false) }
  return <div className="autocomplete">
    <label className="field"><span>Trader Name *</span>
      <input value={query} autoComplete="off" placeholder="Search trader / shopkeeper" onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); onChange(null); setOpen(true) }} onKeyDown={(event) => { if (event.key === 'Enter' && options[0]) { event.preventDefault(); choose(options[0]) } }}/>
      {error && <small className="field-error">{error}</small>}
    </label>
    {open && <div className="suggestions">{options.map((trader) => <button type="button" key={trader.name} onMouseDown={() => choose(trader)}><strong>{trader.name}</strong><span>{trader.shop}</span></button>)}{!options.length && <span>No registered trader found</span>}</div>}
  </div>
}

function PhotoUpload({ photo, setPhoto }) {
  const add = (name) => setPhoto({ name, status: 'Uploaded' })
  const preview = () => { const blob = new Blob([`Preview of ${photo.name}`], { type: 'text/plain' }); window.open(URL.createObjectURL(blob), '_blank') }
  return <div><h2>Photo Evidence</h2>
    {photo ? <div className="document-row document-active"><Camera size={22}/><span><strong>{photo.name}</strong><small>{photo.status} · JPG / PNG</small></span><button className="icon-text" type="button" onClick={preview}><Eye size={15}/> Preview</button><button className="icon-text danger" type="button" onClick={() => setPhoto(null)}><Trash2 size={15}/> Delete</button></div>
    : <div className="document-actions"><button className="button secondary" type="button" onClick={() => add('Field-Visit-Photo.jpg')}><Upload size={16}/> Photo Upload</button><button className="button secondary" type="button" onClick={() => add('Field-Visit-Capture.jpg')}><Camera size={16}/> Camera Capture</button><span>Accepted formats: JPG, PNG</span></div>}
  </div>
}

function activityTone(type) { return type === 'Case Escalated' ? 'amber' : type === 'Case Reviewed' || type === 'Inspection Completed' ? 'green' : 'blue' }

export function InspectorDashboard() {
  const goodsMovement = useGoodsMovementSummary()
  const followUps = useFollowUps()
  const pendingFollowUps = followUps.filter((row) => row.status === 'Pending')
  const commodityTypes = useActiveCommodityNames()
  const visits = useVisits()
  const cases = useCases()
  const rates = useCommodityRates()
  const activity = useActivity()
  const [filters, setFilters] = useState({ date: todayDateKey(), commodity: 'All Commodities', status: 'All Statuses' })
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const selectedDateLabel = filters.date ? new Date(filters.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''
  const todayVisits = visits.filter((row) => row.date === selectedDateLabel && (filters.commodity === 'All Commodities' || row.commodity === filters.commodity) && (filters.status === 'All Statuses' || row.status === filters.status))
  const pendingCases = cases.filter((row) => row.status === 'Open').length
  const escalated = cases.filter((row) => row.status === 'Escalated').length
  const todayRates = rates.filter((row) => row.dateKey === filters.date)
  return <section>
    <Head title="Inspector Dashboard"><ButtonLink primary to="/inspector/field-visit"><Plus size={16}/> Start Field Visit</ButtonLink></Head>
    <div className="dashboard-filters">
      <label>Market<select value={filters.market || 'All Markets'} onChange={(event) => update('market', event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
      <label>Date<input type="date" value={filters.date} onChange={(event) => update('date', event.target.value)}/></label>
      <label>Commodity<select value={filters.commodity} onChange={(event) => update('commodity', event.target.value)}><option>All Commodities</option>{commodityTypes.map((commodity) => <option key={commodity}>{commodity}</option>)}</select></label>
      <label>Status<select value={filters.status} onChange={(event) => update('status', event.target.value)}><option>All Statuses</option><option>Draft</option><option>Submitted</option></select></label>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Field Visit" value={String(todayVisits.length).padStart(2, '0')} note="Recorded for selected date"/>
      <Kpi label="Pending Inspection Cases" value={String(pendingCases).padStart(2, '0')} note="Awaiting inspector review"/>
      <Kpi label="Escalated Cases" value={String(escalated).padStart(2, '0')} note="Visible to APMC Management"/>
      <Kpi label="Commodity Rates Entered" value={String(todayRates.length).padStart(2, '0')} note="Rate bands published"/>
    </div>
    <div className="ops-grid">
      <article className="panel">
        <PanelTitle title="Recent Activity" note="Latest inspection activity"/>
        <div className="timeline">
          {activity.slice(0, 6).map((row) => <div key={row.id}><i className={`dot ${activityTone(row.type)}`}/><strong>{row.type} · {row.detail}</strong><span>{row.date} · {row.time}</span></div>)}
        </div>
      </article>
      <article className="panel"><PanelTitle title="Quick actions" note="Start or continue inspection tasks"/><div className="quick-actions">
        <ButtonLink primary to="/inspector/field-visit?tab=new"><ClipboardCheck size={17}/> Start Field Visit</ButtonLink>
        <ButtonLink to="/inspector/daily-rates"><TrendingUp size={17}/> Add Commodity Rate</ButtonLink>
        <ButtonLink to="/inspector/field-visit?tab=cases"><Flag size={17}/> Open Inspection Cases</ButtonLink>
      </div></article>
    </div>
    <article className="panel">
      <PanelTitle title="Fee Collection Follow-ups" note="Pending fee follow-up requests received from APMC Management"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Outstanding</th><th>Requested By</th><th>Date</th><th>Actions</th></tr></thead><tbody>{pendingFollowUps.map((row) => <tr key={row.id}><td>{row.trader}</td><td>{money(row.outstanding)}</td><td>{row.requestedBy}</td><td>{row.date}</td><td className="table-actions"><button className="button secondary" onClick={() => resolveFollowUp(row.id, 'Followed Up')}>Mark Followed Up</button></td></tr>)}{!pendingFollowUps.length && <tr><td colSpan="5" className="muted">No pending fee follow-up requests.</td></tr>}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="Goods Movement Reconciliation" note="Goods entering the market (Entry Gate) vs goods sold and exited (Exit Gate), by trader"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Entries</th><th>Entry Weight</th><th>Exits</th><th>Exit Quantity</th><th>Status</th></tr></thead><tbody>{goodsMovement.map((row) => <tr key={row.trader}><td>{row.trader}</td><td>{row.entryCount}</td><td>{row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount}</td><td>{row.exitQuantity.toLocaleString('en-IN')}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>
  </section>
}

const emptyVisitForm = () => ({ trader: null, shop: '', commodity: commodityTypes[0], godown: '', stockObserved: '', notes: '', remarks: '' })
const makeVisitMeta = () => { const now = new Date(); return { id: nextVisitNo(), date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) } }

export function FieldVisitsAndCases() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const cases = useCases()
  const initialTab = ['new', 'cases', 'history'].includes(searchParams.get('tab')) ? searchParams.get('tab') : 'new'
  const [tab, setTab] = useState(initialTab)
  const [prefillTrader, setPrefillTrader] = useState(() => { const name = searchParams.get('trader'); return name ? traderDirectory.find((trader) => trader.name === name) || null : null })
  const openCases = cases.filter((row) => row.status === 'Open').length
  const goToNewVisit = (trader) => { setPrefillTrader(trader || null); setTab('new') }
  return <section>
    <Head title="Field Visits & Cases" description="Start a field visit, work assigned inspection cases, and look up past visits — all in one place."/>
    <div className="filters">
      <button type="button" className={`button ${tab === 'new' ? 'primary' : 'secondary'}`} onClick={() => setTab('new')}><ClipboardCheck size={16}/> New Visit</button>
      <button type="button" className={`button ${tab === 'cases' ? 'primary' : 'secondary'}`} onClick={() => setTab('cases')}><Flag size={16}/> Assigned Cases{openCases ? ` (${openCases})` : ''}</button>
      <button type="button" className={`button ${tab === 'history' ? 'primary' : 'secondary'}`} onClick={() => setTab('history')}><History size={16}/> Visit History</button>
    </div>
    {tab === 'new' && <FieldVisitForm prefillTrader={prefillTrader} onCancel={() => navigate('/inspector/dashboard')}/>}
    {tab === 'cases' && <InspectionCasesPanel onStartInspection={goToNewVisit}/>}
    {tab === 'history' && <InspectionHistoryPanel onStartVisit={() => goToNewVisit(null)}/>}
  </section>
}

function FieldVisitForm({ prefillTrader, onCancel }) {
  const commodityTypes = useActiveCommodityNames()
  const [meta, setMeta] = useState(makeVisitMeta)
  const [form, setForm] = useState(() => prefillTrader ? { ...emptyVisitForm(), trader: prefillTrader, shop: prefillTrader.shop } : emptyVisitForm())
  const [photo, setPhoto] = useState(null)
  const [errors, setErrors] = useState({})
  const [saved, setSaved] = useState(null)
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const validate = () => {
    const next = {}
    if (!form.trader) next.trader = 'Select a trader.'
    if (!form.shop.trim()) next.shop = 'Enter shop.'
    if (!form.notes.trim()) next.notes = 'Enter inspection notes.'
    return next
  }
  const buildEntry = (status) => ({ ...meta, market: currentInspector.market, inspector: currentInspector.name, traderName: form.trader?.name || '', shop: form.shop.trim(), commodity: form.commodity, godown: form.godown.trim(), stockObserved: form.stockObserved.trim(), notes: form.notes.trim(), photo, remarks: form.remarks.trim(), status })
  const saveDraft = () => { addVisit(buildEntry('Draft')); setSaved('draft'); setForm(emptyVisitForm()); setPhoto(null); setErrors({}); setMeta(makeVisitMeta()) }
  const submit = () => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const entry = buildEntry('Submitted')
    addVisit(entry)
    pushActivity('Field Visit Submitted', `${entry.id} · ${entry.traderName}`)
    setSaved('submitted'); setForm(emptyVisitForm()); setPhoto(null); setErrors({}); setMeta(makeVisitMeta())
  }
  const reset = () => { setForm(emptyVisitForm()); setPhoto(null); setErrors({}) }
  return <>
    <div className="ops-system"><span><strong>Visit Number:</strong> {meta.id}</span><span><strong>Date:</strong> {meta.date}</span><span><strong>Time:</strong> {meta.time}</span><span><strong>Inspector:</strong> {currentInspector.name}</span><span><strong>Market:</strong> {currentInspector.market}</span><em>Auto-assigned</em></div>
    {saved && <div className="success-banner"><CheckCircle2 size={19}/> {saved === 'submitted' ? 'Visit submitted and saved to Visit History.' : 'Draft saved for this session.'}</div>}
    <section className="ops-section">
      <div className="form-grid">
        <TraderDropdown value={form.trader?.name} onChange={(trader) => update({ trader, shop: trader?.shop || form.shop })} error={errors.trader}/>
        <Field label="Shop *" value={form.shop} onChange={(value) => update({ shop: value })} error={errors.shop} placeholder="Shop A-124"/>
        <Select label="Commodity *" value={form.commodity} options={commodityTypes} onChange={(value) => update({ commodity: value })}/>
        <Field label="Godown / Location" value={form.godown} onChange={(value) => update({ godown: value })} placeholder="Godown 3, Vashi"/>
        <Field label="Physical Stock Observed" value={form.stockObserved} onChange={(value) => update({ stockObserved: value })} placeholder="640 Kg observed" full/>
        <label className="field" style={{ gridColumn: '1 / -1' }}><span>Inspection Notes *</span><textarea value={form.notes} onChange={(event) => update({ notes: event.target.value })} placeholder="Record inspection findings"/>{errors.notes && <small className="field-error">{errors.notes}</small>}</label>
        <label className="field" style={{ gridColumn: '1 / -1' }}><span>Remarks (optional)</span><textarea value={form.remarks} onChange={(event) => update({ remarks: event.target.value })} placeholder="Add any additional observation"/></label>
      </div>
    </section>
    <section className="ops-section"><PhotoUpload photo={photo} setPhoto={setPhoto}/></section>
    <div className="page-actions form-submit-row" style={{ justifyContent: 'flex-end' }}>
      <button className="button secondary" type="button" onClick={saveDraft}>Save Draft</button>
      <button className="button primary" type="button" onClick={submit}><CheckCircle2 size={18}/> Submit Visit</button>
      <button className="button secondary" type="button" onClick={reset}>Reset</button>
      <button className="button secondary" type="button" onClick={onCancel}>Cancel</button>
    </div>
  </>
}

export function CommodityRates() {
  const commodityTypes = useActiveCommodityNames()
  const rates = useCommodityRates()
  const [form, setForm] = useState({ commodity: commodityTypes[0], dateKey: todayDateKey(), minRate: '', maxRate: '', unit: 'Kg', remarks: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [savedKey, setSavedKey] = useState(null)
  const update = (patch) => { setForm((current) => ({ ...current, ...patch })); setMessage('') }
  const existing = getActiveRate(form.commodity, form.dateKey)
  const currentKey = `${form.commodity}|${form.dateKey}`
  const showDuplicateWarning = existing && savedKey !== currentKey
  const loadExisting = () => { if (existing) { setForm({ commodity: existing.commodity, dateKey: existing.dateKey, minRate: String(existing.minRate), maxRate: String(existing.maxRate), unit: existing.unit, remarks: existing.remarks }); setMessage('') } }
  const validate = () => {
    const next = {}
    if (!form.minRate || Number(form.minRate) <= 0) next.minRate = 'Enter minimum rate.'
    if (!form.maxRate || Number(form.maxRate) <= 0) next.maxRate = 'Enter maximum rate.'
    if (form.minRate && form.maxRate && Number(form.minRate) > Number(form.maxRate)) next.minRate = 'Minimum rate cannot exceed maximum rate.'
    return next
  }
  const submit = () => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const now = new Date()
    const result = upsertRate({ id: nextRateId(), commodity: form.commodity, dateKey: form.dateKey, minRate: Number(form.minRate), maxRate: Number(form.maxRate), unit: form.unit, remarks: form.remarks.trim(), enteredBy: currentInspector.name, updatedAt: `${now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}` })
    pushActivity('Commodity Rate Updated', `${form.commodity} · ${money(Number(form.minRate))} – ${money(Number(form.maxRate))} per ${form.unit}`)
    setSavedKey(currentKey)
    setMessage(result === 'updated' ? '✅ Commodity rate updated successfully.' : '✅ Commodity rate saved successfully.')
  }
  const reset = () => { setForm({ commodity: commodityTypes[0], dateKey: todayDateKey(), minRate: '', maxRate: '', unit: 'Kg', remarks: '' }); setErrors({}); setMessage(''); setSavedKey(null) }

  const [filters, setFilters] = useState({ date: '', market: 'All Markets', commodity: 'All Commodities' })
  const [viewing, setViewing] = useState(null)
  const changeFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const filteredRates = useMemo(() => rates.filter((row) => (!filters.date || row.dateKey === filters.date) && (filters.commodity === 'All Commodities' || row.commodity === filters.commodity)), [rates, filters])
  const clearFilters = () => setFilters({ date: '', market: 'All Markets', commodity: 'All Commodities' })
  const selectedCommodityHistory = useMemo(() => rates.filter((row) => row.commodity === form.commodity).sort((a, b) => b.dateKey.localeCompare(a.dateKey)), [rates, form.commodity])

  return <section>
    <Head title="Commodity Rates" description="Add today's rate band for a commodity, and look up past entries below."/>
    {message && <div className="success-banner"><CheckCircle2 size={19}/> {message}</div>}
    <section className="ops-section">
      <h2>Add / Update Rate</h2>
      <div className="form-grid">
        <Select label="Commodity *" value={form.commodity} options={commodityTypes} onChange={(value) => update({ commodity: value })}/>
        <Field label="Market Date *" type="date" value={form.dateKey} onChange={(value) => update({ dateKey: value })}/>
        <Field label="Minimum Rate *" type="number" value={form.minRate} onChange={(value) => update({ minRate: value })} error={errors.minRate} placeholder="780"/>
        <Field label="Maximum Rate *" type="number" value={form.maxRate} onChange={(value) => update({ maxRate: value })} error={errors.maxRate} placeholder="860"/>
        <Select label="Unit *" value={form.unit} options={units} onChange={(value) => update({ unit: value })}/>
        <label className="field"><span>Remarks (optional)</span><textarea value={form.remarks} onChange={(event) => update({ remarks: event.target.value })} placeholder="Add any market observation"/></label>
      </div>
    </section>
    {showDuplicateWarning && <div className="alert warning"><AlertTriangle size={19}/><span>An active rate band already exists for {form.commodity} on {formatDisplayDate(form.dateKey)}: {money(existing.minRate)} – {money(existing.maxRate)} per {existing.unit}. Saving will update it. <button className="link-button" type="button" onClick={loadExisting}>Load existing values</button></span></div>}
    <div className="page-actions form-submit-row" style={{ justifyContent: 'flex-end' }}>
      <button className="button primary" type="button" onClick={submit}>Save</button>
      <button className="button secondary" type="button" onClick={submit}>Update</button>
      <button className="button secondary" type="button" onClick={reset}>Reset</button>
    </div>
    <article className="panel">
      <PanelTitle title={`Historic Rates — ${form.commodity}`} note="Past rate bands entered for the commodity currently selected above, most recent first"/>
      {selectedCommodityHistory.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Minimum Rate</th><th>Maximum Rate</th><th>Average Rate</th><th>Entered By</th></tr></thead><tbody>{selectedCommodityHistory.slice(0, 8).map((row) => <tr key={row.id}><td>{formatDisplayDate(row.dateKey)}</td><td>{money(row.minRate)}</td><td>{money(row.maxRate)}</td><td>{money((row.minRate + row.maxRate) / 2)}</td><td>{row.enteredBy}</td></tr>)}</tbody></table></div>
      : <p className="muted">No previous rate entries recorded for {form.commodity}.</p>}
    </article>
    <article className="panel">
      <PanelTitle title="Rate History" note="Every commodity rate band entered so far"/>
      <div className="filters">
        <label>Market<select value={filters.market} onChange={(event) => changeFilter('market', event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label>Date<input type="date" value={filters.date} onChange={(event) => changeFilter('date', event.target.value)}/></label>
        <label>Commodity<select value={filters.commodity} onChange={(event) => changeFilter('commodity', event.target.value)}><option>All Commodities</option>{commodityTypes.map((commodity) => <option key={commodity}>{commodity}</option>)}</select></label>
        <label className="filter-actions"><button className="button secondary" onClick={clearFilters}>Clear filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Commodity</th><th>Date</th><th>Minimum Rate</th><th>Maximum Rate</th><th>Average Rate</th><th>Entered By</th><th>Last Updated</th><th>Actions</th></tr></thead><tbody>{filteredRates.map((row) => <tr key={row.id}><td>{row.commodity}</td><td>{formatDisplayDate(row.dateKey)}</td><td>{money(row.minRate)}</td><td>{money(row.maxRate)}</td><td>{money((row.minRate + row.maxRate) / 2)}</td><td>{row.enteredBy}</td><td>{row.updatedAt}</td><td className="table-actions"><button className="link-button" onClick={() => setViewing(row)}>View</button></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filteredRates.length} of {rates.length} rate entries</span><div><button disabled>‹</button><button className="current">1</button><button disabled>›</button></div></div>
    </article>
    {viewing && <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal"><button className="modal-close" onClick={() => setViewing(null)}><X size={19}/></button>
      <div className="modal-pass-head"><div><p>APMC VASHI · DAILY COMMODITY RATE</p><h2>{viewing.commodity}</h2><span>{formatDisplayDate(viewing.dateKey)}</span></div></div>
      <div className="modal-pass-grid"><PassItem label="Minimum Rate" value={money(viewing.minRate)}/><PassItem label="Maximum Rate" value={money(viewing.maxRate)}/><PassItem label="Average Rate" value={money((viewing.minRate + viewing.maxRate) / 2)}/><PassItem label="Unit" value={viewing.unit}/><PassItem label="Entered By" value={viewing.enteredBy}/><PassItem label="Last Updated" value={viewing.updatedAt}/><PassItem label="Remarks" value={viewing.remarks || '—'}/></div>
      <div className="modal-actions"><button className="button primary" onClick={() => setViewing(null)}>Close</button></div>
    </section></div>}
  </section>
}

function recommendedAction(item) {
  if (item.status === 'Escalated') return 'Escalated to APMC Management — awaiting management review.'
  if (item.status === 'Cleared') return 'No further action required. Case closed as cleared.'
  if (item.priority === 'High') return 'Recommend an immediate field visit; escalate if findings confirm the reason for this case.'
  if (item.priority === 'Medium') return 'Recommend a field visit to verify records against physical stock and billing.'
  return 'Recommend a routine documentation review at the next scheduled visit.'
}

function InspectionCasesPanel({ onStartInspection }) {
  const cases = useCases()
  const [opened, setOpened] = useState(null)
  const [market, setMarket] = useState('All Markets')
  return <>
    <article className="panel">
      <PanelTitle title="Assigned Inspection Cases" note="Cases assigned by the system or by APMC Management"/>
      <div className="filters">
        <label>Market<select value={market} onChange={(event) => setMarket(event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label className="filter-actions"><button className="button secondary" onClick={() => setMarket('All Markets')}>Clear Filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Case ID</th><th>Trader</th><th>Shop</th><th>Reason</th><th>Assigned By</th><th>Priority</th><th>Created Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>{cases.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.trader}</td><td>{row.shop}</td><td>{row.reason}</td><td>{row.assignedBy}</td><td>{row.priority}</td><td>{row.createdDate}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button className="link-button" onClick={() => setOpened(row.id)}>View</button></td></tr>)}</tbody></table></div>
    </article>
    {opened && <CaseDetail caseId={opened} close={() => setOpened(null)} onStartInspection={onStartInspection}/>}
  </>
}

function CaseDetail({ caseId, close, onStartInspection }) {
  const cases = useCases()
  const visits = useVisits()
  const item = cases.find((row) => row.id === caseId)
  const [remarks, setRemarks] = useState(item.inspectorRemarks || '')
  const traderVisits = visits.filter((row) => row.traderName === item.trader)
  const previousRemarks = cases.filter((row) => row.trader === item.trader && row.id !== item.id && row.inspectorRemarks)
  const startInspection = () => { const trader = traderDirectory.find((row) => row.name === item.trader) || { name: item.trader, shop: item.shop }; onStartInspection(trader); close() }
  const markReviewed = () => { updateCase(item.id, { decision: 'Reviewed', inspectorRemarks: remarks, status: 'Reviewed' }); pushActivity('Case Reviewed', `${item.id} · ${item.trader}`); close() }
  const escalate = () => { updateCase(item.id, { decision: 'Escalated', inspectorRemarks: remarks, status: 'Escalated', visibleToManagement: true }); pushActivity('Case Escalated', `${item.id} · ${item.trader}`); close() }
  const clearCase = () => { updateCase(item.id, { decision: 'Cleared', inspectorRemarks: remarks, status: 'Cleared' }); pushActivity('Inspection Completed', `${item.id} · ${item.trader}`); close() }
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal" style={{ maxWidth: '900px' }}><button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="modal-pass-head"><div><p>APMC VASHI · INSPECTION CASE</p><h2>{item.id}</h2><span>{item.reason} · Assigned by {item.assignedBy}</span></div></div>
    <div style={{ padding: '0 1.4rem 1.4rem', display: 'grid', gap: '1rem' }}>
      <div className="verification-groups">
        <section className="verify-group"><h3>Trader Information</h3><div className="read-only"><span>Trader</span><strong>{item.trader}</strong></div><div className="read-only"><span>Shop</span><strong>{item.shop}</strong></div><div className="read-only"><span>Reason</span><strong>{item.reason}</strong></div><div className="read-only"><span>Assigned By</span><strong>{item.assignedBy}</strong></div><div className="read-only"><span>Priority</span><strong>{item.priority}</strong></div>{item.note && <div className="read-only"><span>Note</span><strong>{item.note}</strong></div>}</section>
        <section className="verify-group"><h3>Recent Billing Summary</h3>{item.billingSummary.map((bill) => <div className="read-only" key={bill.id}><span>{bill.id} · {bill.date}</span><strong>{bill.commodity} · {money(bill.amount)} · {bill.status}</strong></div>)}</section>
      </div>
      <div className="verification-groups">
        <section className="verify-group"><h3>Previous Inspection History</h3>{traderVisits.length ? traderVisits.map((visit) => <div className="read-only" key={visit.id}><span>{visit.id} · {visit.date}</span><strong>{visit.commodity} · {visit.status}</strong></div>) : <div className="read-only"><span>No prior visits recorded for this trader.</span></div>}</section>
        <section className="verify-group"><h3>Previous Remarks</h3>{previousRemarks.length ? previousRemarks.map((row) => <div className="read-only" key={row.id}><span>{row.id} · {row.createdDate}</span><strong>{row.inspectorRemarks}</strong></div>) : <div className="read-only"><span>No previous remarks on record for this trader.</span></div>}</section>
      </div>
      <article className="panel">
        <PanelTitle title="Recommended Action" note="System-suggested next step based on priority and status"/>
        <div className="read-only"><span>Recommendation</span><strong>{recommendedAction(item)}</strong></div>
        <label className="field" style={{ marginTop: '.7rem' }}><span>Inspector Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} placeholder="Record findings for this case"/></label>
      </article>
    </div>
    <div className="modal-actions">
      <button className="button secondary" onClick={startInspection}><ClipboardCheck size={16}/> Start Inspection</button>
      <button className="button secondary" onClick={markReviewed}>Mark Reviewed</button>
      <button className="button secondary" onClick={escalate}><Flag size={16}/> Escalate</button>
      <button className="button primary" onClick={clearCase}>Clear</button>
    </div>
  </section></div>
}

function InspectionHistoryPanel({ onStartVisit }) {
  const commodityTypes = useActiveCommodityNames()
  const visits = useVisits()
  const submitted = useMemo(() => visits.filter((row) => row.status === 'Submitted'), [visits])
  const [filters, setFilters] = useState({ daterange: 'All Time', customRange: { from: '', to: '' }, market: 'All Markets', trader: '', commodity: 'All Commodities', inspector: '', status: 'All Statuses', search: '' })
  const [viewing, setViewing] = useState(null)
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const changeCustom = (key, value) => setFilters((current) => ({ ...current, customRange: { ...current.customRange, [key]: value } }))
  const filtered = useMemo(() => submitted.filter((row) =>
    matchesDateRange(row.date, filters.daterange, filters.customRange) &&
    row.traderName.toLowerCase().includes(filters.trader.toLowerCase()) &&
    (filters.commodity === 'All Commodities' || row.commodity === filters.commodity) &&
    row.inspector.toLowerCase().includes(filters.inspector.toLowerCase()) &&
    (filters.status === 'All Statuses' || row.status === filters.status) &&
    `${row.id} ${row.traderName} ${row.notes}`.toLowerCase().includes(filters.search.toLowerCase())
  ), [submitted, filters])
  const download = (row) => downloadDocumentPdf({ filename: `${row.id}.pdf`, eyebrow: 'APMC Vashi · Inspection Record', title: row.id, reference: `${row.date}, ${row.time}`, rows: [['Trader', row.traderName], ['Commodity', row.commodity], ['Status', row.status], ['Notes', row.notes || '—']] })
  const clear = () => setFilters({ daterange: 'All Time', customRange: { from: '', to: '' }, market: 'All Markets', trader: '', commodity: 'All Commodities', inspector: '', status: 'All Statuses', search: '' })
  return <>
    <article className="panel">
      <div className="panel-title"><div><h2>Visit History</h2><p>All submitted field visits</p></div><button className="button primary" type="button" onClick={onStartVisit}><Plus size={16}/> Start Field Visit</button></div>
      <div className="filters extended-filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search visit, trader or notes" value={filters.search} onChange={(event) => change('search', event.target.value)}/></label>
        <label>Market<select value={filters.market} onChange={(event) => change('market', event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label>Trader<input value={filters.trader} onChange={(event) => change('trader', event.target.value)} placeholder="Trader name"/></label>
        <label>Commodity<select value={filters.commodity} onChange={(event) => change('commodity', event.target.value)}><option>All Commodities</option>{commodityTypes.map((commodity) => <option key={commodity}>{commodity}</option>)}</select></label>
        <label>Inspector<input value={filters.inspector} onChange={(event) => change('inspector', event.target.value)} placeholder="Inspector name"/></label>
        <label>Status<select value={filters.status} onChange={(event) => change('status', event.target.value)}><option>All Statuses</option><option>Submitted</option></select></label>
        <DateRangeField value={filters.daterange} onChange={(value) => change('daterange', value)} custom={filters.customRange} onCustomChange={changeCustom}/>
        <label className="filter-actions"><button className="button secondary" onClick={clear}>Clear filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Visit Number</th><th>Trader</th><th>Commodity</th><th>Visit Date</th><th>Inspection Status</th><th>Outcome</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.traderName}</td><td>{row.commodity}</td><td>{row.date}</td><td><Status>{row.status}</Status></td><td>{row.remarks ? 'Flagged for review' : 'Recorded'}</td><td className="table-actions"><button className="link-button" onClick={() => setViewing(row)}>View</button><button title="Download PDF" onClick={() => download(row)}><Download size={15}/></button></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filtered.length} of {submitted.length} inspection records</span><div><button disabled>‹</button><button className="current">1</button><button disabled>›</button></div></div>
    </article>
    {viewing && <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal"><button className="modal-close" onClick={() => setViewing(null)}><X size={19}/></button>
      <div className="modal-pass-head"><div><p>APMC VASHI · INSPECTION DETAILS</p><h2>{viewing.id}</h2><span>{viewing.date}, {viewing.time} · <Status>{viewing.status}</Status></span></div></div>
      <div className="modal-pass-grid">
        <PassItem label="Visit Number" value={viewing.id}/><PassItem label="Visit Date" value={viewing.date}/><PassItem label="Inspector Name" value={viewing.inspector}/>
        <PassItem label="Trader Name" value={viewing.traderName}/><PassItem label="Shop" value={viewing.shop}/><PassItem label="Commodity" value={viewing.commodity}/>
        <PassItem label="Physical Stock Observed" value={viewing.stockObserved || '—'}/><PassItem label="Status" value={viewing.status}/><PassItem label="Submitted Date & Time" value={`${viewing.date}, ${viewing.time}`}/>
      </div>
      <div style={{ padding: '0 1.4rem 1.4rem', display: 'grid', gap: '.7rem' }}>
        <div className="read-only"><span>Inspection Notes</span><strong>{viewing.notes || '—'}</strong></div>
        <div className="read-only"><span>Remarks</span><strong>{viewing.remarks || '—'}</strong></div>
        <div className="read-only"><span>Uploaded Photos</span><strong>{viewing.photo ? `${viewing.photo.name} · ${viewing.photo.status}` : 'No photo uploaded'}</strong></div>
      </div>
      <div className="modal-actions"><button className="button primary" onClick={() => setViewing(null)}>Close</button></div>
    </section></div>}
  </>
}

export function InspectorReconciliationDashboard() {
  const ledger = useLedger()
  const goodsMovement = useGoodsMovementSummary()
  const localPurchases = useLocalPurchases()
  const chain = useReconciliationChain(ledger)
  const commodityChain = useCommodityReconciliationChain()
  const [traderFilter, setTraderFilter] = useState('')
  const [commodityFilter, setCommodityFilter] = useState('')
  const [market, setMarket] = useState('All Markets')
  return <section>
    <Head title="Reconciliation Dashboard" description="Entry of Goods vs Billing (Sale of Goods), reconciled per trader and per commodity — moved here from Accounts Officer so field verification and the paper trail sit with the same login."/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Traders Fully Reconciled" value={String(chain.filter((row) => row.status === 'Fully Reconciled').length).padStart(2, '0')} note={`of ${chain.length} traders`}/>
      <Kpi label="Traders With Gaps" value={String(chain.filter((row) => row.gaps.length).length).padStart(2, '0')} note="Entry vs billing mismatch"/>
      <Kpi label="Total Local Purchase Declared" value={money(ledger.reduce((sum, row) => sum + row.localPurchase, 0))} note="Across all traders this month"/>
      <Kpi label="Commodities With Gaps" value={String(commodityChain.filter((row) => row.gaps.length).length).padStart(2, '0')} note={`of ${commodityChain.length} commodities`}/>
    </div>
    <article className="panel">
      <PanelTitle title="Entry of Goods vs Billing — 5-Point Market Reconciliation" note="Entry of Goods → Sale of Goods → Fees Calculation → Total Sale → Payment Received, joined per trader with any gaps highlighted"/>
      <div className="filters">
        <label>Market<select value={market} onChange={(event) => setMarket(event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label className="filter-search"><Search size={17}/><input placeholder="Search trader" value={traderFilter} onChange={(event) => setTraderFilter(event.target.value)}/></label>
        <label className="filter-actions"><button className="button secondary" onClick={() => { setMarket('All Markets'); setTraderFilter('') }}>Clear Filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>1. Entry of Goods</th><th>2. Sale of Goods</th><th>3. Total Sale</th><th>4. Fees Calculated</th><th>5. Payment Received</th><th>Status</th></tr></thead><tbody>{chain.filter((row) => row.trader.toLowerCase().includes(traderFilter.toLowerCase())).map((row) => <tr key={row.trader} style={row.gaps.length ? { background: '#fff5df' } : undefined}><td>{row.trader}</td><td>{row.entryCount} entries · {row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount} exits · {row.exitQuantity.toLocaleString('en-IN')} units</td><td>{money(row.totalSale)}</td><td>{money(row.totalFees)}</td><td>{money(row.totalPaid)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
      {chain.some((row) => row.gaps.length > 0) && <div style={{ marginTop: '.9rem', display: 'grid', gap: '.5rem' }}>{chain.filter((row) => row.gaps.length).map((row) => <div className="alert warning" key={row.trader}><AlertTriangle size={18}/><span><strong>{row.trader}:</strong> {row.gaps.join(' · ')}</span></div>)}</div>}
    </article>
    <article className="panel">
      <PanelTitle title="Goods Movement Reconciliation" note="Goods entering the market (Entry Gate) vs goods sold and exited (Exit Gate), by trader"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Entries</th><th>Entry Weight</th><th>Exits</th><th>Exit Quantity</th><th>Status</th></tr></thead><tbody>{goodsMovement.map((row) => <tr key={row.trader}><td>{row.trader}</td><td>{row.entryCount}</td><td>{row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount}</td><td>{row.exitQuantity.toLocaleString('en-IN')}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="Reconciliation by Commodity" note="The same chain broken down by commodity across the whole market, so a gap can be traced to what was actually traded"/>
      <div className="filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search commodity" value={commodityFilter} onChange={(event) => setCommodityFilter(event.target.value)}/></label>
        <label className="filter-actions"><button className="button secondary" onClick={() => setCommodityFilter('')}>Clear Filters</button></label>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Commodity</th><th>Entry of Goods</th><th>Exit of Goods</th><th>Invoices</th><th>Total Sale</th><th>Fees Calculated (1.25%)</th><th>Status</th></tr></thead><tbody>{commodityChain.filter((row) => row.commodity.toLowerCase().includes(commodityFilter.toLowerCase())).map((row) => <tr key={row.commodity} style={row.gaps.length ? { background: '#fff5df' } : undefined}><td>{row.commodity}</td><td>{row.entryCount} lines · {row.entryWeight.toLocaleString('en-IN')} kg</td><td>{row.exitCount} exits · {row.exitQuantity.toLocaleString('en-IN')} units</td><td>{row.saleCount}</td><td>{money(row.totalSale)}</td><td>{money(row.totalFees)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
      {!commodityChain.length && <p className="muted">No commodity movement or sales recorded yet.</p>}
      {commodityChain.some((row) => row.gaps.length > 0) && <div style={{ marginTop: '.9rem', display: 'grid', gap: '.5rem' }}>{commodityChain.filter((row) => row.gaps.length).map((row) => <div className="alert warning" key={row.commodity}><AlertTriangle size={18}/><span><strong>{row.commodity}:</strong> {row.gaps.join(' · ')}</span></div>)}</div>}
    </article>
    <article className="panel">
      <PanelTitle title="Local Purchase Reconciliation" note="Local purchase entries recorded by traders, cross-checked against the selected seller trader's own market activity"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Bill Number</th><th>Trader</th><th>Purchased From</th><th>Amount</th><th>Month</th><th>Verification</th></tr></thead><tbody>{localPurchases.filter((row) => row.trader.toLowerCase().includes(traderFilter.toLowerCase())).map((row) => <tr key={row.id}><td>{row.billNumber}</td><td>{row.trader}</td><td>{row.vendor}</td><td>{money(row.amount)}</td><td>{row.monthKey}</td><td><Status>{row.verified === false ? 'Unverified' : row.verified === true ? 'Verified' : '—'}</Status></td></tr>)}</tbody></table></div>
      {!localPurchases.length && <p className="muted">No local purchase entries recorded yet.</p>}
    </article>
  </section>
}

export function InspectorTraderMaster() {
  const [search, setSearch] = useState('')
  const filtered = traderMaster.filter((row) => `${row.name} ${row.license} ${row.gstin}`.toLowerCase().includes(search.toLowerCase()))
  return <section>
    <Head title="Trader Master" description="Read-only trader reference used for verification during reconciliation and field visits."/>
    <article className="panel">
      <div className="filters"><label className="filter-search"><Search size={17}/><input placeholder="Search trader, license or GSTIN" value={search} onChange={(event) => setSearch(event.target.value)}/></label></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader Name</th><th>License Number</th><th>Shop Number</th><th>GSTIN</th><th>Mobile</th><th>Shop Address</th><th>Trader Category</th><th>Status</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.license}</td><td>{row.shopNumber}</td><td>{row.gstin}</td><td>{row.mobile}</td><td>{row.address}</td><td>{row.category}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>
  </section>
}
