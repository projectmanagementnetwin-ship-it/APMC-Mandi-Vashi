import { useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Bell, Camera, CheckCircle2, Download, Eye, FileText, History, Info, IndianRupee, LayoutDashboard, Plus, Printer, QrCode, Search, Trash2, Truck, Upload, X } from 'lucide-react'
import { addEntryFee, generateQrCode, nextEntryFeeId, useEntryFees } from './entryFees'
import { feeForVehicleType, useActiveVehicleTypes } from './vehicleMaster'
import { findIntimationByVehicle, markIntimationArrived } from './entryIntimations'
import { downloadDocumentPdf } from './pdfExport'
import { DateRangeField, marketOptions, matchesDateRange } from './filters'
import { useApp } from './state'
import { translateLabel } from './i18n'

const pass = { dmt: 'DMT-2026-00481', number: 'GP-2026-0819', gate: 'GATE-02', operator: 'APMC User', timestamp: '05 Aug 2026, 09:42 AM' }
let entrySeq = 482
let entryRows = [{ ...pass, vehicle: 'MH 43 BK 7812', trader: 'Shree Ganesh Dry Fruits', commodities: 'Cashew W320, Black Pepper', weight: 1700, status: 'Pass Generated' }, { dmt: 'DMT-2026-00480', number: 'GP-2026-0818', vehicle: 'MH 04 AN 5521', trader: 'Vardhman Spices', commodities: 'Turmeric Fingers', weight: 960, timestamp: '05 Aug 2026, 09:28 AM', operator: 'APMC User', gate: 'GATE-01', status: 'Pass Generated' }, { dmt: 'DMT-2026-00479', number: 'GP-2026-0817', vehicle: 'MH 43 CR 8407', trader: 'Mahalaxmi Foods', commodities: 'Almonds Mamra', weight: 780, timestamp: '05 Aug 2026, 09:04 AM', operator: 'APMC User', gate: 'GATE-02', status: 'Pass Generated' }]
const entryListeners = new Set()
function entryNotify() { entryListeners.forEach((fn) => fn()) }
function entrySubscribe(fn) { entryListeners.add(fn); return () => entryListeners.delete(fn) }
function getEntryRows() { return entryRows }
function addEntryRow(row) { entryRows = [row, ...entryRows]; entryNotify() }
export function useEntryRows() { return useSyncExternalStore(entrySubscribe, getEntryRows) }
export { getEntryRows }
function nextEntryIds() { entrySeq += 1; return { dmt: `DMT-2026-${entrySeq.toString().padStart(5, '0')}`, number: `GP-2026-${(819 + entrySeq - 482).toString().padStart(4, '0')}` } }
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
const uid = () => Math.random().toString(36).slice(2, 10)
function formatVehicleNumber(raw) {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const match = clean.match(/^([A-Z]{0,2})(\d{0,2})([A-Z]{0,3})(\d{0,4})/)
  if (!match) return clean
  return match.slice(1).filter(Boolean).join(' ')
}

let draftSeq = 1
let draftRows = []
const draftListeners = new Set()
function draftNotify() { draftListeners.forEach((fn) => fn()) }
function draftSubscribe(fn) { draftListeners.add(fn); return () => draftListeners.delete(fn) }
function getDraftRows() { return draftRows }
function useDraftRows() { return useSyncExternalStore(draftSubscribe, getDraftRows) }
function saveDraftRow(draft) {
  if (draft.id) { draftRows = draftRows.map((row) => row.id === draft.id ? { ...row, ...draft } : row); draftNotify(); return draft.id }
  const id = `DRAFT-${draftSeq++}`
  draftRows = [{ ...draft, id }, ...draftRows]
  draftNotify()
  return id
}
function removeDraftRow(id) { draftRows = draftRows.filter((row) => row.id !== id); draftNotify() }

let notifSeq = 1
let notificationRows = [
  { id: 'ENT-N1', title: 'Goods Entry Fee Collected', message: 'Rs 150 entry fee collected via QR for vehicle MH 43 BK 7812.', date: '06 Aug 2026', time: '09:15 AM', read: false },
  { id: 'ENT-N2', title: 'Draft Entry Pending', message: 'One truck entry was saved as a draft and is awaiting completion.', date: '06 Aug 2026', time: '08:50 AM', read: false },
  { id: 'ENT-N3', title: 'New Commodity Added', message: 'Dry Ginger was added to the Commodity Master and is now available for entry.', date: '05 Aug 2026', time: '05:40 PM', read: true },
  { id: 'ENT-N4', title: 'Vehicle Fee Updated', message: 'Entry fee for Goods Carrier / Truck was revised by Super Admin.', date: '05 Aug 2026', time: '03:10 PM', read: true },
  { id: 'ENT-N5', title: 'Gate Pass Generated', message: 'Digital gate pass GP-2026-0819 generated for Shree Ganesh Dry Fruits.', date: '05 Aug 2026', time: '09:46 AM', read: true },
  { id: 'ENT-N6', title: 'Shift Reminder', message: 'Gate 02 shift handover checklist is due at end of shift.', date: '05 Aug 2026', time: '08:00 AM', read: true },
]
const notifListeners = new Set()
function notifNotify() { notifListeners.forEach((fn) => fn()) }
function notifSubscribe(fn) { notifListeners.add(fn); return () => notifListeners.delete(fn) }
function getNotifications() { return notificationRows }
function useNotifications() { return useSyncExternalStore(notifSubscribe, getNotifications) }
function markRead(id) { notificationRows = notificationRows.map((row) => row.id === id ? { ...row, read: true } : row); notifNotify() }
function markAllRead() { notificationRows = notificationRows.map((row) => ({ ...row, read: true })); notifNotify() }
function pushEntryNotification(title, message) { notifSeq += 1; const now = new Date(); notificationRows = [{ id: `ENT-N${notifSeq}`, title, message, date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }), read: false }, ...notificationRows]; notifNotify() }

export const entryOperationsNav = [{ label: 'Dashboard', path: '/entry-gate/dashboard', icon: LayoutDashboard }, { label: 'New Entry', path: '/entry-gate/new-entry', icon: Truck }, { label: 'Entry Logs', path: '/entry-gate/logs', icon: History }, { label: 'Notifications', path: '/entry-gate/notifications', icon: Bell }]
const Status = ({ children = 'Pass Generated' }) => { const { language } = useApp(); return <span className="status status-green">{translateLabel(children, language)}</span> }
const ButtonLink = ({ to, children, primary = false }) => <Link className={`button ${primary ? 'primary' : 'secondary'}`} to={to}>{children}</Link>
function PageHead({ title, children }) { const { language } = useApp(); return <div className="page-heading ops-head"><div><p className="eyebrow">Entry Gate Operations · Gate 02</p><h1>{translateLabel(title, language)}</h1></div>{children && <div className="page-actions">{children}</div>}</div> }

export function OperationsDashboard() {
  const entryFees = useEntryFees()
  const drafts = useDraftRows()
  const navigate = useNavigate()
  const [market, setMarket] = useState('All Markets'); const [gate, setGate] = useState('All Gates'); const [dateRange, setDateRange] = useState('All Time'); const [customRange, setCustomRange] = useState({ from: '', to: '' })
  const [showDrafts, setShowDrafts] = useState(false)
  const filteredFees = entryFees.filter((row) => (gate === 'All Gates' || row.gate === gate) && matchesDateRange(row.date, dateRange, customRange))
  const feeTotal = filteredFees.reduce((sum, row) => sum + row.amount, 0)
  const clearDashFilters = () => { setMarket('All Markets'); setGate('All Gates'); setDateRange('All Time'); setCustomRange({ from: '', to: '' }) }
  const resumeDraft = (id) => { setShowDrafts(false); navigate(`/entry-gate/new-entry?draft=${id}`) }
  const discardDraft = (id) => removeDraftRow(id)
  return <section><PageHead title="Entry Gate Dashboard" description="Operational overview · Gate 02 East Entry"><ButtonLink primary to="/entry-gate/new-entry"><Plus size={16}/> New Entry</ButtonLink></PageHead><div className="dashboard-filters"><label>Market<select value={market} onChange={(event) => setMarket(event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label><label>Entry Gate<select value={gate} onChange={(event) => setGate(event.target.value)}><option>All Gates</option><option>GATE-01</option><option>GATE-02</option><option>GATE-03</option><option>GATE-04</option></select></label><DateRangeField value={dateRange} onChange={setDateRange} custom={customRange} onCustomChange={(key, value) => setCustomRange((current) => ({ ...current, [key]: value }))}/><label className="filter-actions"><button className="button secondary" onClick={clearDashFilters}>Clear filters</button></label></div><div className="ops-kpis"><Kpi label="Today's Vehicle Entries" value="86" note="+12% from yesterday"/><Kpi label="Today's Total Weight" value="42.8 MT" note="13 commodities"/><Kpi label="Today's Digital Passes" value="77" note="89.5% entry completion"/><Kpi label="Draft Entries" value={String(drafts.length).padStart(2, '0')} note="Click to view & submit" tone="amber" onClick={() => setShowDrafts(true)}/><Kpi label="Goods Entry Fee Collection" value={money(feeTotal)} note={`${filteredFees.length} receipts · ₹50/₹100/₹150 by vehicle size`} tone="gold"/></div><div className="ops-grid"><article className="panel"><PanelTitle title="Recent entries" note="Latest processed trucks" link="/entry-gate/logs"/><LogsTable compact/></article><article className="panel"><PanelTitle title="Quick actions" note="Start or continue operations"/><div className="quick-actions"><ButtonLink primary to="/entry-gate/new-entry"><Truck size={17}/> Process new truck</ButtonLink><ButtonLink to="/entry-gate/logs"><History size={17}/> Search entry logs</ButtonLink></div></article></div><div className="ops-grid"><article className="panel"><PanelTitle title="Activity timeline" note="Live gate activity"/><div className="timeline"><div><i className="dot green"/><strong>{pass.number} generated for MH 43 BK 7812</strong><span>09:46 AM · Digital Pass issued</span></div><div><i className="dot blue"/><strong>Commodity details verified</strong><span>09:45 AM · DMT-2026-00481</span></div><div><i className="dot amber"/><strong>Vehicle arrived at Gate 02</strong><span>09:42 AM · Shree Ganesh Dry Fruits</span></div></div></article><article className="panel"><PanelTitle title="Operational alerts" note="Action required"/><div className="alert"><AlertTriangle size={19}/><span>3 vehicle entries are incomplete for more than 10 minutes.</span></div><div className="alert warning"><AlertTriangle size={19}/><span>One purchase bill needs review before pass generation.</span></div></article></div>
    {showDrafts && <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal"><button className="modal-close" onClick={() => setShowDrafts(false)}><X size={19}/></button>
      <div className="modal-pass-head"><div><p>ENTRY GATE · DRAFT ENTRIES</p><h2>Draft Entries</h2><span>Incomplete truck entries saved on this device</span></div></div>
      <div style={{ padding: '0 1.4rem 1.4rem' }}>
        {drafts.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Vehicle</th><th>Trader</th><th>Saved</th><th>Actions</th></tr></thead><tbody>{drafts.map((draft) => <tr key={draft.id}><td>{draft.vehicle || '—'}</td><td>{draft.selectedTrader?.name || '—'}</td><td>{draft.savedAt}</td><td className="table-actions"><button className="link-button" onClick={() => resumeDraft(draft.id)}>Resume</button><button title="Discard" onClick={() => discardDraft(draft.id)}><Trash2 size={15}/></button></td></tr>)}</tbody></table></div> : <p className="muted">No draft entries saved.</p>}
      </div>
      <div className="modal-actions"><button className="button primary" onClick={() => setShowDrafts(false)}>Close</button></div>
    </section></div>}
  </section>
}
function Kpi({ label, value, note, tone = 'teal', onClick }) { const { language } = useApp(); const Tag = onClick ? 'button' : 'article'; return <Tag type={onClick ? 'button' : undefined} className={`ops-kpi ${tone}${onClick ? ' ops-kpi-clickable' : ''}`} onClick={onClick}><span>{translateLabel(label, language)}</span><strong>{value}</strong><small>{note}</small></Tag> }
function PanelTitle({ title, note, link }) { const { language } = useApp(); return <div className="panel-title"><div><h2>{translateLabel(title, language)}</h2><p>{note}</p></div>{link && <ButtonLink to={link}>View logs</ButtonLink>}</div> }

const defaultLine = () => ({ id: uid(), commodity: 'Cashew W320', category: 'Dry Fruits', bags: 48, weight: 1200, unit: 'kg', rate: 820, remarks: 'Premium grade' })
function NewEntryLegacy() { const navigate = useNavigate(); const [lines, setLines] = useState([defaultLine()]); const [traderCode, setTraderCode] = useState('TRD-1024'); const [traderFound, setTraderFound] = useState(true); const [vehicle, setVehicle] = useState('MH 43 BK 7812'); const [errors, setErrors] = useState({}); const [showPass, setShowPass] = useState(false)
  const weight = lines.reduce((total, line) => total + Number(line.weight || 0), 0); const bags = lines.reduce((total, line) => total + Number(line.bags || 0), 0); const estimate = lines.reduce((total, line) => total + Number(line.weight || 0) * Number(line.rate || 0), 0); const fees = estimate * .0125
  function lookup(code) { setTraderCode(code); setTraderFound(code.toUpperCase() === 'TRD-1024') }
  function updateLine(id, field, value) { setLines((current) => current.map((line) => line.id === id ? { ...line, [field]: value } : line)) }
  function generate() { const next = {}; if (!/^MH\s?\d{2}\s?[A-Z]{1,3}\s?\d{4}$/i.test(vehicle.trim())) next.vehicle = 'Use format MH 43 BK 7812.'; if (!traderFound) next.trader = 'Enter a valid registered Trader Code.'; if (!lines.length || lines.some((line) => !line.commodity || !line.weight || !line.bags)) next.commodity = 'Add a complete commodity line.'; setErrors(next); if (!Object.keys(next).length) setShowPass(true) }
  return <section><PageHead title="New Entry" description="Complete the truck entry in one operational screen. System fields are assigned automatically."><ButtonLink to="/entry-gate/logs">Entry Logs</ButtonLink></PageHead><div className="ops-system"><span><strong>DMT:</strong> {pass.dmt}</span><span><strong>Pass:</strong> {pass.number}</span><span><strong>Gate:</strong> {pass.gate}</span><span><strong>Operator:</strong> {pass.operator}</span><span><strong>Timestamp:</strong> {pass.timestamp}</span><em>System assigned · Audit tagged</em></div><div className="new-entry-layout"><div className="entry-workspace"><section className="ops-section"><h2>1. Vehicle & Driver</h2><div className="ops-fields"><Field label="Vehicle Number *" value={vehicle} onChange={setVehicle} error={errors.vehicle}/><Field label="Vehicle Type *" select value="Goods Carrier / Truck"/><Field label="Driver Name *" value="Ramesh Patil"/><Field label="Driver Mobile *" value="98765 43210"/></div></section><section className="ops-section"><h2>2. Trader Information</h2><div className="trader-lookup"><label>Trader Code *<input value={traderCode} onChange={(event) => lookup(event.target.value)} onBlur={(event) => lookup(event.target.value)} placeholder="Enter trader code"/></label><button className="button secondary" type="button" onClick={() => lookup(traderCode)}>Fetch trader</button>{traderFound ? <div className="lookup-success"><CheckCircle2 size={18}/><span><strong>Shree Ganesh Dry Fruits</strong><small>Shop A-124 · License APMC/DF/2018/214</small></span></div> : <span className="field-error">{errors.trader || 'Trader not found'}</span>}</div></section><section className="ops-section compact-arrival"><h2>3. Arrival Information</h2><div className="ops-fields"><Field label="Arrival Date" type="date" value="2026-08-05"/><Field label="Arrival Time" type="time" value="09:42"/><Field label="Purchase Bill Reference *" value="PB/2026/4578"/></div></section><section className="ops-section commodities"><div className="section-head"><div><h2>4. Commodity Information</h2><p>Multiple commodities can be registered for this truck.</p></div><button className="button secondary" type="button" onClick={() => setLines((current) => [...current, defaultLine()])}><Plus size={16}/> Add line</button></div>{errors.commodity && <p className="field-error">{errors.commodity}</p>}<div className="commodity-lines">{lines.map((line, index) => <div className="commodity-line" key={line.id}><strong>Line {index + 1}</strong><Field label="Commodity *" select value={line.commodity} onChange={(value) => updateLine(line.id, 'commodity', value)}/><Field label="Category" select value={line.category} onChange={(value) => updateLine(line.id, 'category', value)}/><Field label="Bags *" type="number" value={line.bags} onChange={(value) => updateLine(line.id, 'bags', value)}/><Field label="Weight (kg) *" type="number" value={line.weight} onChange={(value) => updateLine(line.id, 'weight', value)}/><Field label="Reference Rate" type="number" value={line.rate} onChange={(value) => updateLine(line.id, 'rate', value)}/><div className="estimated"><span>Estimated value</span><strong>{money(Number(line.weight || 0) * Number(line.rate || 0))}</strong></div><button className="line-delete" type="button" disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((item) => item.id !== line.id))}><X size={16}/></button></div>)}</div></section><section className="ops-section upload-remarks"><div><h2>5. Supporting Document</h2><div className="document-row"><FileText size={22}/><span><strong>Purchase Bill PB/2026/4578.pdf</strong><small>Attached · 1.2 MB</small></span><button className="link-button" type="button">Replace</button></div></div><label className="field"><span>6. Remarks</span><textarea defaultValue="Stock received in good condition. Purchase bill verified at entry."/></label></section></div><aside className="entry-summary"><p className="eyebrow">Live system calculation</p><h2>Entry Summary</h2><div><span>Commodity lines</span><strong>{lines.length}</strong></div><div><span>Total bags</span><strong>{bags}</strong></div><div><span>Total weight</span><strong>{weight.toLocaleString('en-IN')} kg</strong></div><div><span>Estimated value</span><strong>{money(estimate)}</strong></div><div className="summary-fees"><span>Expected fees</span><strong>{money(fees)}</strong><small>Market Fee 0.75% + Supervision Fee 0.50%</small></div><button className="button secondary save-draft" type="button" onClick={() => setErrors({ draft: 'Draft saved locally for this prototype session.' })}>Save Draft</button><button className="button primary generate" type="button" onClick={generate}><QrCode size={18}/> Generate Digital Gate Pass</button><button className="button secondary full-button" type="button" onClick={() => navigate('/entry-gate/dashboard')}>Cancel</button>{errors.draft && <small className="draft-note">{errors.draft}</small>}</aside></div>{showPass && <PassModal close={() => setShowPass(false)} vehicle={vehicle} weight={weight} estimate={estimate}/>}</section> }
const traders = [
  { code: 'TRD-1145', name: 'Konkan Cashew House', shop: 'Shop D-011', shopCode: 'SHP-D011', license: 'APMC/DF/2019/145', category: 'Licensed Trader · Dry Fruits', market: 'APMC Vashi Main Market', status: 'Active' },
  { code: 'TRD-1097', name: 'Mahalaxmi Foods', shop: 'Shop C-032', shopCode: 'SHP-C032', license: 'APMC/DF/2015/097', category: 'Licensed Trader · Dry Fruits', market: 'APMC Vashi Main Market', status: 'Active' },
  { code: 'TRD-1024', name: 'Shree Ganesh Dry Fruits', shop: 'Shop A-124', shopCode: 'SHP-A124', license: 'APMC/DF/2018/214', category: 'Licensed Trader · Dry Fruits', market: 'APMC Vashi Main Market', status: 'Active' },
  { code: 'TRD-1063', name: 'Sindhu Spice Traders', shop: 'Shop A-206', shopCode: 'SHP-A206', license: 'APMC/SP/2021/063', category: 'Licensed Trader · Spices', market: 'APMC Vashi Main Market', status: 'Active' },
  { code: 'TRD-1088', name: 'Vardhman Spices', shop: 'Shop B-018', shopCode: 'SHP-B018', license: 'APMC/SP/2020/088', category: 'Licensed Trader · Spices', market: 'APMC Vashi Main Market', status: 'Active' },
]
const commodities = [
  { code: 'DF-ALM-001', name: 'Almonds Mamra', category: 'Dry Fruits', rate: 4100 },
  { code: 'SP-BLP-001', name: 'Black Pepper', category: 'Spices', rate: 610 },
  { code: 'SP-CAR-001', name: 'Cardamom', category: 'Spices', rate: 1800 },
  { code: 'DF-CAS-W320', name: 'Cashew W320', category: 'Dry Fruits', rate: 820 },
  { code: 'DF-RAI-001', name: 'Raisins Green', category: 'Dry Fruits', rate: 260 },
  { code: 'SP-TUR-001', name: 'Turmeric Fingers', category: 'Spices', rate: 605 },
]
const fallbackVehicleTypeOptions = ['Container', 'Goods Carrier / Truck', 'Mini Truck', 'Pickup', 'Tempo', 'Tractor', 'Other']

export function NewEntry() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const draftId = searchParams.get('draft')
  const draft = useMemo(() => draftId ? getDraftRows().find((row) => row.id === draftId) : null, [draftId])
  const now = useMemo(() => new Date(), [])
  const arrivalDate = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  const arrivalTime = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
  const [vehicle, setVehicle] = useState(draft?.vehicle || '')
  const activeVehicleTypes = useActiveVehicleTypes()
  const vehicleTypeOptions = activeVehicleTypes.length ? activeVehicleTypes.map((row) => row.type) : fallbackVehicleTypeOptions
  const [vehicleType, setVehicleType] = useState(draft?.vehicleType || vehicleTypeOptions[1] || vehicleTypeOptions[0])
  const entryFee = feeForVehicleType(vehicleType)
  const [driverName, setDriverName] = useState(draft?.driverName || '')
  const [driverMobile, setDriverMobile] = useState(draft?.driverMobile || '')
  const [fromPlace, setFromPlace] = useState(draft?.fromPlace || '')
  const [transportMemo, setTransportMemo] = useState(draft?.transportMemo || '')
  const [selectedTrader, setSelectedTrader] = useState(draft?.selectedTrader || null)
  const [lines, setLines] = useState(draft?.lines?.length ? draft.lines : [{ id: uid(), query: '', commodity: null, bags: '', weightPerBag: '', rate: '' }])
  const [document, setDocument] = useState(draft?.document || null)
  const [remarks, setRemarks] = useState(draft?.remarks || '')
  const [vehicleMatchStatus, setVehicleMatchStatus] = useState(null)
  const recentEntries = useEntryRows()
  const recentTraders = useMemo(() => {
    const seen = new Set(); const list = []
    for (const row of recentEntries) { if (row.trader && row.trader !== '—' && !seen.has(row.trader)) { seen.add(row.trader); list.push(row.trader) } if (list.length >= 4) break }
    return list.map((name) => traders.find((t) => t.name === name)).filter(Boolean)
  }, [recentEntries])
  const applyExpectedArrival = (match) => {
    setVehicleType(match.vehicleType); setDriverName(match.driverName); setDriverMobile(match.driverMobile); setFromPlace(match.fromPlace); setTransportMemo(match.memo)
    setSelectedTrader(traders.find((t) => t.name === match.trader) || null)
    setLines(match.items.map((line) => { const commodity = commodities.find((c) => c.name === line.commodity); return { id: uid(), query: commodity ? `${commodity.code} · ${commodity.name}` : line.commodity, commodity: commodity || null, bags: line.bags, weightPerBag: line.weightPerBag, rate: commodity?.rate || '' } }))
    markIntimationArrived(match.memo)
    setFeePaid(false); setEntryFeeRecord(null); setVehicleMatchStatus('matched'); setErrors({})
  }
  const attemptVehicleLookup = () => {
    if (!vehicle.trim()) { setVehicleMatchStatus(null); return }
    const match = findIntimationByVehicle(vehicle)
    if (match) applyExpectedArrival(match)
    else setVehicleMatchStatus('not-found')
  }
  const [errors, setErrors] = useState({})
  const [showPass, setShowPass] = useState(false)
  const [draftSavedId, setDraftSavedId] = useState(draft?.id || null)
  const [draftMessage, setDraftMessage] = useState('')
  const totalWeight = lines.reduce((sum, line) => sum + Number(line.bags || 0) * Number(line.weightPerBag || 0), 0)
  const totalAmount = lines.reduce((sum, line) => sum + Number(line.bags || 0) * Number(line.weightPerBag || 0) * Number(line.rate || 0), 0)
  const estimatedValue = lines.reduce((sum, line) => sum + Number(line.bags || 0) * Number(line.weightPerBag || 0) * Number(line.commodity?.rate || 0), 0)
  const marketFee = totalAmount * .0075; const governmentFee = totalAmount * .005; const expectedFees = marketFee + governmentFee
  const [feeMethod, setFeeMethod] = useState('Cash')
  const [feePaid, setFeePaid] = useState(false)
  const [qrCode, setQrCode] = useState(generateQrCode)
  const [entryFeeRecord, setEntryFeeRecord] = useState(null)
  const chooseFeeMethod = (method) => { setFeeMethod(method); setFeePaid(false); setQrCode(generateQrCode()) }
  const confirmFeePayment = () => {
    setFeePaid(true)
    setEntryFeeRecord({ id: nextEntryFeeId(), vehicle: vehicle.toUpperCase(), trader: selectedTrader?.name || '—', amount: entryFee, method: feeMethod, qrCode, date: arrivalDate, time: arrivalTime, gate: pass.gate, operator: pass.operator })
  }
  const updateLine = (id, patch) => setLines((current) => current.map((line) => line.id === id ? { ...line, ...patch } : line))
  const addLine = () => setLines((current) => [...current, { id: uid(), query: '', commodity: null, bags: '', weightPerBag: '', rate: '' }])
  const [newIds, setNewIds] = useState(null)
  const saveDraft = () => {
    const id = saveDraftRow({ id: draftSavedId, vehicle, vehicleType, driverName, driverMobile, fromPlace, transportMemo, selectedTrader, lines, document, remarks, savedAt: `${arrivalDate}, ${arrivalTime}` })
    setDraftSavedId(id)
    setDraftMessage('Draft saved. Resume it anytime from the Dashboard’s Draft Entries.')
    pushEntryNotification('Draft Entry Saved', `Draft for vehicle ${vehicle || 'unspecified'} saved and awaiting completion.`)
  }
  const generate = () => {
    const next = {}
    if (!/^MH\s?\d{2}\s?[A-Z]{1,3}\s?\d{4}$/.test(vehicle)) next.vehicle = 'Use format MH 43 BK 7812.'
    if (!selectedTrader) next.trader = 'Select a registered trader.'
    if (lines.some((line) => !line.commodity || !line.bags || !line.weightPerBag || !line.rate)) next.commodity = 'Complete commodity, bags, weight per bag and rate.'
    if (!feePaid) next.fee = `Collect the ₹${entryFee} entry fee (Cash or QR) before generating the receipt.`
    setErrors(next)
    if (Object.keys(next).length) return
    const ids = nextEntryIds()
    const commoditySummary = lines.map((line) => line.commodity?.name).filter(Boolean).join(', ')
    const commodityLines = lines.filter((line) => line.commodity).map((line) => ({ commodity: line.commodity.name, weight: Number(line.bags || 0) * Number(line.weightPerBag || 0) }))
    addEntryRow({ dmt: ids.dmt, number: ids.number, gate: pass.gate, operator: pass.operator, vehicle: vehicle.toUpperCase(), vehicleType, driver: `${driverName} · ${driverMobile}`, fromPlace, transportMemo, trader: selectedTrader?.name || '—', shop: selectedTrader?.shop || '—', license: selectedTrader?.license || '—', commodities: commoditySummary, commodityLines, weight: totalWeight, estimatedValue: totalAmount, expectedFees, document: document?.name || '—', timestamp: `${arrivalDate}, ${arrivalTime}`, status: 'Pass Generated' })
    addEntryFee(entryFeeRecord)
    if (draftSavedId) removeDraftRow(draftSavedId)
    pushEntryNotification('Gate Pass Generated', `Digital gate pass ${ids.number} generated for ${selectedTrader?.name || 'trader'}.`)
    setNewIds(ids)
    setShowPass(true)
  }
  return <section><PageHead title="New Entry" description="Enter the vehicle number and press Enter — if the trader filed an advance intimation, the rest of the form fills in automatically."><ButtonLink to="/entry-gate/logs">Entry Logs</ButtonLink></PageHead>{draft && <div className="success-banner"><CheckCircle2 size={19}/> Resuming draft saved {draft.savedAt}.</div>}
    <div className="ops-system"><span><strong>Arrival:</strong> {arrivalDate}, {arrivalTime}</span><span><strong>Gate:</strong> {pass.gate}</span><span><strong>Operator:</strong> {pass.operator}</span><em>Auto-assigned</em></div>
    <div className="entry-compact-grid">
      <section className="ops-section compact-section"><h2>1. Vehicle & Driver</h2><div className="ops-fields compact-fields"><Field label="Vehicle Number *" value={vehicle} onChange={(value) => { setVehicle(formatVehicleNumber(value)); setVehicleMatchStatus(null) }} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); attemptVehicleLookup() } }} onBlur={attemptVehicleLookup} placeholder="MH 12 AB 1234" error={errors.vehicle} autoFocus/><Field label="Vehicle Type *" select value={vehicleType} options={vehicleTypeOptions} onChange={(value) => { setVehicleType(value); setFeePaid(false); setEntryFeeRecord(null) }}/><Field label="Driver Name *" value={driverName} onChange={setDriverName} placeholder="Driver's full name"/><Field label="Driver Mobile *" value={driverMobile} onChange={setDriverMobile} placeholder="98765 43210"/><Field label="From Place *" value={fromPlace} onChange={setFromPlace} placeholder="City, State"/></div>{vehicleMatchStatus === 'matched' && <div className="lookup-success compact-lookup"><CheckCircle2 size={16}/><span><strong>Advance intimation matched</strong> — details filled in below.</span></div>}{vehicleMatchStatus === 'not-found' && <small className="field-hint">No advance intimation for this vehicle — enter manually.</small>}</section>
      <section className="ops-section compact-section"><h2>2. Trader Information</h2>{recentTraders.length > 0 && <div className="quick-chips"><span>Recent:</span>{recentTraders.map((trader) => <button key={trader.code} type="button" className="quick-chip" onClick={() => setSelectedTrader(trader)}>{trader.name}</button>)}</div>}<TraderAutocomplete key={selectedTrader?.code || 'empty'} selected={selectedTrader} onSelect={setSelectedTrader} error={errors.trader}/>{selectedTrader && <div className="trader-fields compact-trader-fields"><ReadField label="Shop Name" value={selectedTrader.shop}/><ReadField label="License Number" value={selectedTrader.license}/><ReadField label="Status" value={selectedTrader.status}/></div>}</section>
      <section className="ops-section commodities compact-section entry-grid-full"><div className="section-head"><div><h2>3. Commodity Information</h2></div><button className="button secondary" type="button" onClick={addLine}><Plus size={16}/> Add line</button></div>{errors.commodity && <p className="field-error">{errors.commodity}</p>}<div className="fast-commodity-lines">{lines.map((line, index) => <div className="fast-commodity-line" key={line.id}><strong className="line-index">{index + 1}</strong><CommodityAutocomplete value={line.query} onPick={(commodity) => updateLine(line.id, { commodity, query: `${commodity.code} · ${commodity.name}`, rate: commodity.rate || line.rate })}/><Field label="Bags *" type="number" value={line.bags} onChange={(value) => updateLine(line.id, { bags: value })}/><Field label="Wt / Bag (kg) *" type="number" value={line.weightPerBag} onChange={(value) => updateLine(line.id, { weightPerBag: value })}/><Field label="Rate (₹) *" type="number" value={line.rate} onChange={(value) => updateLine(line.id, { rate: value })}/><ReadField label="Total Weight" value={`${(Number(line.bags || 0) * Number(line.weightPerBag || 0)).toLocaleString('en-IN')} kg`}/><ReadField label="Amount" value={money(Number(line.bags || 0) * Number(line.weightPerBag || 0) * Number(line.rate || 0))}/><ReadField label="Estimated Value" value={money(Number(line.bags || 0) * Number(line.weightPerBag || 0) * Number(line.commodity?.rate || 0))}/><button className="line-delete" type="button" disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((item) => item.id !== line.id))}><X size={16}/></button></div>)}</div></section>
      <section className="ops-section upload-remarks compact-section"><DocumentControl document={document} setDocument={setDocument}/><label className="field"><span>4. Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)}/></label></section>
      <section className="ops-section fee-gate-section compact-section">
        <div className="scan-gate-head">
          <h2><IndianRupee size={18}/> 5. Goods Entry Fee</h2>
          <p>Collect ₹{entryFee} before the receipt can be generated.</p>
        </div>
        <div className="fee-method-row">
          <button type="button" className={`button ${feeMethod === 'Cash' ? 'primary' : 'secondary'}`} onClick={() => chooseFeeMethod('Cash')}>Cash</button>
          <button type="button" className={`button ${feeMethod === 'QR' ? 'primary' : 'secondary'}`} onClick={() => chooseFeeMethod('QR')}>QR Code</button>
          <strong className="fee-amount">₹{entryFee}</strong>
        </div>
        {feeMethod === 'QR' && !feePaid && <div className="fee-qr-box"><QrCode size={56}/><span>{qrCode}</span><small>A new QR code is generated for every entry</small></div>}
        {!feePaid ? <button type="button" className="button primary" onClick={confirmFeePayment}><CheckCircle2 size={16}/> {feeMethod === 'QR' ? 'Confirm QR Payment Received' : 'Confirm Cash Received'}</button>
          : <div className="gate-barrier valid compact-barrier"><CheckCircle2 size={22}/><div><strong>₹{entryFeeRecord?.amount ?? entryFee} Entry Fee Received</strong><span>{entryFeeRecord?.id} · Paid via {feeMethod}{feeMethod === 'QR' ? ` · ${qrCode}` : ''}</span></div></div>}
        {errors.fee && <small className="field-error">{errors.fee}</small>}
      </section>
      <div className="entry-actionbar-inline entry-grid-full">
        <div className="entry-actionbar-stats">
          <div><span>Total Weight</span><strong>{totalWeight.toLocaleString('en-IN')} kg</strong></div>
          <div><span>Amount</span><strong>{money(totalAmount)}</strong></div>
          <div><span>Estimated Value</span><strong>{money(estimatedValue)}</strong></div>
          <div><span className="info-label">Expected Fees <Info size={13} title={`APMC Market Fee (0.75%): ${money(marketFee)}\nGovernment Fee (0.50%): ${money(governmentFee)}`}/></span><strong>{money(expectedFees)}</strong></div>
        </div>
        <div className="entry-actionbar-actions">
          <button className="button secondary" type="button" onClick={saveDraft}>Save Draft</button>
          <button className="button primary" type="button" onClick={generate}><QrCode size={18}/> Generate Goods Entry Receipt</button>
          <button className="button secondary" type="button" onClick={() => navigate('/entry-gate/dashboard')}>Cancel</button>
        </div>
        {draftMessage && <small className="entry-actionbar-note">{draftMessage}</small>}
      </div>
    </div>
    {showPass && <PassModal close={() => setShowPass(false)} vehicle={vehicle} trader={selectedTrader} weight={totalWeight} estimate={totalAmount} timestamp={`${arrivalDate}, ${arrivalTime}`} feeRecord={entryFeeRecord} ids={newIds}/>}</section> }

// Selected values are displayed as "CODE · Name" — normalize that back to "CODE Name" before
// matching against the search index, otherwise re-focusing an already-selected field (e.g. after
// an advance-intimation auto-fill) shows "not found" purely because of the middle-dot separator.
const normalizeQuery = (value) => value.toLowerCase().replace(/\s*·\s*/g, ' ').trim()

function TraderAutocomplete({ selected, onSelect, error }) { const [query, setQuery] = useState(selected ? `${selected.code} · ${selected.name}` : ''); const [open, setOpen] = useState(false); const options = traders.filter((trader) => `${trader.code} ${trader.name}`.toLowerCase().includes(normalizeQuery(query))); const choose = (trader) => { onSelect(trader); setQuery(`${trader.code} · ${trader.name}`); setOpen(false) }; return <div className="autocomplete"><label className="field"><span>Trader Code / Trader Name *</span><input value={query} onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); if (!event.target.value) onSelect(null) }} onKeyDown={(event) => { if (event.key === 'Enter' && options[0]) { event.preventDefault(); choose(options[0]) } }} placeholder="Search trader code or name" autoComplete="off"/>{error && <small className="field-error">{error}</small>}</label>{open && <div className="suggestions">{options.map((trader) => <button type="button" key={trader.code} onMouseDown={() => choose(trader)}><strong>{trader.code} · {trader.name}</strong><span>{trader.shop} · {trader.license}</span></button>)}{!options.length && <span>No registered trader found</span>}</div>}</div> }
function CommodityAutocomplete({ value, onPick }) {
  const [query, setQuery] = useState(value)
  const [open, setOpen] = useState(false)
  const options = commodities.filter((item) => `${item.code} ${item.name}`.toLowerCase().includes(normalizeQuery(query)))
  const exactMatch = options.some((item) => `${item.code} ${item.name}`.toLowerCase() === normalizeQuery(query))
  const choose = (item) => { setQuery(`${item.code} · ${item.name}`); onPick(item); setOpen(false) }
  const useTyped = () => { const name = query.trim(); if (!name) return; onPick({ code: 'CUSTOM', name, category: 'Other', rate: 0 }); setOpen(false) }
  return <div className="autocomplete commodity-search">
    <label className="field"><span>Commodity Code / Name *</span><input value={query} onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true) }} onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); options[0] ? choose(options[0]) : useTyped() } }} placeholder="Search or type a commodity name" autoComplete="off"/></label>
    {open && <div className="suggestions">
      {options.map((item) => <button type="button" key={item.code} onMouseDown={() => choose(item)}><strong>{item.code} · {item.name}</strong><span>{item.category} · Reference {money(item.rate)}</span></button>)}
      {query.trim() && !exactMatch && <button type="button" className="suggestion-custom" onMouseDown={useTyped}><strong>Use "{query.trim()}"</strong><span>Enter as a new commodity, not in the master list</span></button>}
      {!options.length && !query.trim() && <span>Start typing to search, or enter a commodity name manually</span>}
    </div>}
  </div>
}
function ReadField({ label, value }) { return <label className="field read-field"><span>{label}</span><output>{value}</output></label> }
function DocumentControl({ document, setDocument }) { const add = (name) => setDocument({ name, size: '1.2 MB' }); return <div><h2>Supporting Documents</h2>{document ? <div className="document-row document-active"><FileText size={22}/><span><strong>{document.name}</strong><small>Attached · {document.size}</small></span><button className="icon-text" type="button"><Eye size={15}/> Preview</button><button className="icon-text" type="button" onClick={() => add('Purchase Bill Replacement.pdf')}><Upload size={15}/> Replace</button><button className="icon-text danger" type="button" onClick={() => setDocument(null)}><Trash2 size={15}/> Delete</button></div> : <div className="document-actions"><button className="button secondary" type="button" onClick={() => add('Purchase Bill PB-2026-4578.pdf')}><Upload size={16}/> Upload</button><button className="button secondary" type="button" onClick={() => add('Camera Capture 05-08-2026.jpg')}><Camera size={16}/> Camera Capture</button><span>Optional</span></div>}</div> }
function Field({ label, value, type = 'text', select, options, placeholder, hint, onChange, onKeyDown, onBlur, error, autoFocus }) { const { language } = useApp(); return <label className="field"><span>{translateLabel(label, language)}</span>{select ? <select value={value} onChange={(event) => onChange?.(event.target.value)}>{(options || []).map((option) => <option key={option}>{option}</option>)}</select> : <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange?.(event.target.value)} onKeyDown={onKeyDown} onBlur={onBlur} autoFocus={autoFocus}/>}{hint && <small className="field-hint">{hint}</small>}{error && <small className="field-error">{error}</small>}</label> }
function PassModal({ close, vehicle, trader, weight, estimate, timestamp, feeRecord, ids }) {
  const number = ids?.number || pass.number
  const dmt = ids?.dmt || pass.dmt
  const rows = [['Vehicle Number', vehicle], ['Trader', trader ? `${trader.name} · ${trader.shop}` : '—'], ['Commodity Summary', `${weight.toLocaleString('en-IN')} kg · ${money(estimate)}`], ['Entry Gate', pass.gate], ['Entry Date & Time', timestamp || pass.timestamp], ['Entry Fee Paid', feeRecord ? `₹${feeRecord.amount} · ${feeRecord.method}` : '—'], ['Fee Receipt No.', feeRecord?.id || '—'], ['Status', 'Active · Entry authorised']]
  const download = () => downloadDocumentPdf({ filename: `${number}.pdf`, eyebrow: 'APMC Vashi · Goods Entry Receipt', title: number, reference: dmt, rows })
  const copyLabels = ['Office Copy', 'Driver Copy', 'Trader Copy']
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal">
    <button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="pass-preview">
      <div className="modal-pass-head"><div><p>APMC VASHI · GOODS ENTRY RECEIPT</p><h2>Goods Entry Receipt Generated</h2><span>{number} · {dmt}</span></div><div className="qr"><QrCode size={82}/><small>{feeRecord?.qrCode || 'Scan to verify'}</small></div></div>
      <div className="modal-pass-grid">{rows.map(([label, value]) => <PassItem key={label} label={label} value={value}/>)}</div>
    </div>
    <div className="modal-actions"><button className="button secondary" onClick={() => window.print()}><Printer size={16}/> Print (3 Copies)</button><button className="button secondary" onClick={download}><Download size={16}/> Download PDF</button><button className="button primary" onClick={close}>Close</button></div>
    <div className="print-triplicate">{copyLabels.map((label) => <article className="print-copy" key={label}>
      <div className="modal-pass-head"><div><p>APMC VASHI · GOODS ENTRY RECEIPT</p><h2>Goods Entry Receipt</h2><span>{number} · {dmt}</span></div><span className="status status-blue">{label}</span></div>
      <div className="modal-pass-grid">{rows.map(([label2, value]) => <PassItem key={label2} label={label2} value={value}/>)}</div>
    </article>)}</div>
  </section></div>
}
function PassItem({ label, value }) { return <div><span>{label}</span><strong>{value}</strong></div> }

function LogsTable({ rows }) { const allRows = useEntryRows(); const list = rows || allRows; const download = (row) => downloadDocumentPdf({ filename: `${row.number}.pdf`, eyebrow: 'APMC Vashi · Gate Pass', title: row.number, reference: row.dmt, rows: [['Vehicle', row.vehicle], ['Trader', row.trader], ['Commodity', row.commodities], ['Entry Time', row.timestamp], ['Operator', row.operator], ['Status', row.status]] }); return <div className="table-wrap"><table className="data-table"><thead><tr><th>DMT</th><th>Gate Pass</th><th>Vehicle</th><th>Trader</th><th>Commodity</th><th>Entry Time</th><th>Operator</th><th>Status</th><th>Actions</th></tr></thead><tbody>{list.map((row) => <tr key={row.dmt}><td><Link className="table-link" to={`/entry-gate/logs/${row.dmt}`}>{row.dmt}</Link></td><td>{row.number}</td><td>{row.vehicle}</td><td>{row.trader}</td><td>{row.commodities}</td><td>{row.timestamp}</td><td>{row.operator}</td><td><Status>{row.status}</Status></td><td className="table-actions"><Link to={`/entry-gate/logs/${row.dmt}`}>View</Link><button title="Print Pass" onClick={() => window.print()}><Printer size={15}/></button><button title="Download PDF" onClick={() => download(row)}><Download size={15}/></button></td></tr>)}</tbody></table></div> }
export function EntryLogs() { const allRows = useEntryRows(); const [search, setSearch] = useState(''); const [status, setStatus] = useState('All'); const [market, setMarket] = useState('All Markets'); const [trader, setTrader] = useState('All Traders'); const [gate, setGate] = useState('All Gates'); const [dateRange, setDateRange] = useState('All Time'); const [customRange, setCustomRange] = useState({ from: '', to: '' }); const traderOptions = ['All Traders', ...new Set(allRows.map((row) => row.trader))]; const gateOptions = ['All Gates', ...new Set(allRows.map((row) => row.gate))]; const filtered = useMemo(() => allRows.filter((row) => `${row.dmt} ${row.vehicle} ${row.trader}`.toLowerCase().includes(search.toLowerCase()) && (status === 'All' || row.status === status) && (trader === 'All Traders' || row.trader === trader) && (gate === 'All Gates' || row.gate === gate) && matchesDateRange(row.timestamp, dateRange, customRange)), [allRows, search, status, trader, gate, dateRange, customRange]); const clear = () => { setSearch(''); setStatus('All'); setMarket('All Markets'); setTrader('All Traders'); setGate('All Gates'); setDateRange('All Time'); setCustomRange({ from: '', to: '' }) }; return <section><PageHead title="Entry Logs" description="All processed truck entries from Gate Operations."><button className="button secondary"><Download size={16}/> Export</button><ButtonLink primary to="/entry-gate/new-entry"><Plus size={16}/> New Entry</ButtonLink></PageHead><article className="panel"><div className="filters extended-filters"><label className="filter-search"><Search size={17}/><input placeholder="Search DMT, vehicle or trader" value={search} onChange={(event) => setSearch(event.target.value)}/></label><label>Market<select value={market} onChange={(event) => setMarket(event.target.value)}>{marketOptions.map((option) => <option key={option}>{option}</option>)}</select></label><label>Entry Gate<select value={gate} onChange={(event) => setGate(event.target.value)}>{gateOptions.map((option) => <option key={option}>{option}</option>)}</select></label><label>Trader<select value={trader} onChange={(event) => setTrader(event.target.value)}>{traderOptions.map((option) => <option key={option}>{option}</option>)}</select></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option>All</option><option>Pass Generated</option></select></label><DateRangeField value={dateRange} onChange={setDateRange} custom={customRange} onCustomChange={(key, value) => setCustomRange((current) => ({ ...current, [key]: value }))}/><label className="filter-actions"><button className="button secondary" onClick={clear}>Clear filters</button></label></div><LogsTable rows={filtered}/><div className="pagination"><span>Showing {filtered.length} of {allRows.length} entries</span><div><button disabled>‹</button><button className="current">1</button><button disabled>›</button></div></div></article></section> }
export function LogDetail() {
  const { dmtId } = useParams()
  const rows = useEntryRows()
  const row = rows.find((item) => item.dmt === dmtId)
  if (!row) return <section><PageHead title="Entry Log Details" description="Read-only audit view of a processed truck entry."><ButtonLink to="/entry-gate/logs">Back to Entry Logs</ButtonLink></PageHead><article className="panel"><p className="muted">No entry found for {dmtId}. It may have been generated in a previous session.</p></article></section>
  return <section><PageHead title="Entry Log Details" description="Read-only audit view of a processed truck entry."><ButtonLink to="/entry-gate/logs">Back to Entry Logs</ButtonLink></PageHead><article className="transaction-hero"><div><p>Digital Market Transaction</p><h2>{row.dmt}</h2><span>Gate Pass {row.number} · Audit tagged at entry</span></div><span className="status status-hero"><CheckCircle2 size={15}/> {row.status}</span></article><div className="details-grid"><Detail title="Vehicle & Driver" items={[["Vehicle", row.vehicle], ["Vehicle Type", row.vehicleType || '—'], ["Driver", row.driver || '—'], ["Arrival", row.timestamp], ["Gate", row.gate]]}/><Detail title="Trader & Commodity" items={[["Trader", row.trader], ["Shop", row.shop || '—'], ["Commodity lines", row.commodities || '—'], ["Total Weight", `${row.weight.toLocaleString('en-IN')} kg`], ["Estimated Value", row.estimatedValue != null ? money(row.estimatedValue) : '—']]}/><Detail title="System Processing" items={[["DMT Number", row.dmt], ["Gate Pass Number", row.number], ["Assigned Operator", row.operator], ["Audit Timestamp", row.timestamp], ["Expected Fees", row.expectedFees != null ? money(row.expectedFees) : '—']]}/><article className="panel"><PanelTitle title="Uploaded Document" note="Linked with the DMT"/><div className="document-row"><FileText size={22}/><span><strong>{row.document && row.document !== '—' ? row.document : 'No document uploaded'}</strong><small>{row.document && row.document !== '—' ? 'Uploaded and tagged at vehicle entry' : 'Optional supporting bill was not attached'}</small></span></div></article></div></section>
}
function Detail({ title, items }) { return <article className="panel"><PanelTitle title={title}/><dl className="detail-list">{items.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl></article> }

export function EntryNotifications() {
  const list = useNotifications()
  const unreadCount = list.filter((row) => !row.read).length
  return <section>
    <PageHead title="Notifications">{unreadCount > 0 && <button className="button secondary" onClick={markAllRead}>Mark all as read</button>}</PageHead>
    <article className="panel">
      <div style={{ display: 'grid', gap: '.6rem' }}>
        {list.map((row) => <div key={row.id} onClick={() => markRead(row.id)} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start', padding: '.85rem 1rem', background: row.read ? 'transparent' : '#f4f8f7', border: '1px solid #e0ebe8', borderRadius: '7px' }}>
          <div><strong style={{ display: 'block', fontSize: '.85rem', color: '#28484e' }}>{row.title}</strong><span style={{ fontSize: '.78rem', color: '#647d7f' }}>{row.message}</span><small style={{ display: 'block', marginTop: '.3rem', fontSize: '.68rem', color: '#8a9999' }}>{row.date} · {row.time}</small></div>
          <span className="status" style={row.read ? { background: '#e3f0f4', color: '#29647a' } : { background: '#fff3d8', color: '#b45309' }}>{row.read ? 'Read' : 'Unread'}</span>
        </div>)}
      </div>
    </article>
  </section>
}
