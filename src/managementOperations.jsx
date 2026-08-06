import { useState } from 'react'
import { Activity, BarChart3, Bell, CheckCircle2, ClipboardCheck, Download, Eye, Landmark, LayoutDashboard, Megaphone, Search, Users, X } from 'lucide-react'

export const managementOperationsNav = [
  { label: 'Dashboard', path: '/management/dashboard', icon: LayoutDashboard },
  { label: 'Market Operations', path: '/management/market-operations', icon: Activity },
  { label: 'Trader Monitoring', path: '/management/trader-monitoring', icon: Users },
  { label: 'Inspection Monitoring', path: '/management/inspection-monitoring', icon: ClipboardCheck },
  { label: 'Financial Monitoring', path: '/management/financial-monitoring', icon: Landmark },
  { label: 'Reports & Analytics', path: '/management/reports', icon: BarChart3 },
  { label: 'Circulars & Announcements', path: '/management/circulars', icon: Megaphone },
  { label: 'Notifications', path: '/management/notifications', icon: Bell },
]

const currentManager = { name: 'Anjali Rane', title: 'Market Secretary' }
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
const palette = { teal: '#0f6d78', gold: '#d9b657', red: '#a4402c', blue: '#29647a' }

/* ---------------------------------------------------------------------- */
/* Self-contained mock aggregates, consistent with figures established in */
/* Trader / Inspector / Accounts phases for narrative continuity — not a  */
/* live read of those modules (not authorized to modify those files).    */
/* ---------------------------------------------------------------------- */

const traderBase = [
  { name: 'Shree Ganesh Dry Fruits', license: 'APMC/DF/2018/214', shop: 'Shop A-124', mobile: '98765 43210', gstin: '27AAECS1234F1Z5', category: 'Licensed Trader · Dry Fruits' },
  { name: 'Vardhman Spices', license: 'APMC/SP/2020/088', shop: 'Shop B-018', mobile: '98221 44567', gstin: '27AABCV5678G1Z2', category: 'Licensed Trader · Spices' },
  { name: 'Mahalaxmi Foods', license: 'APMC/DF/2015/097', shop: 'Shop C-032', mobile: '90210 33218', gstin: '27AACFM9012H1Z8', category: 'Licensed Trader · Dry Fruits' },
  { name: 'Konkan Cashew House', license: 'APMC/DF/2019/145', shop: 'Shop D-011', mobile: '99870 12456', gstin: '27AADCK3456J1Z4', category: 'Licensed Trader · Dry Fruits' },
  { name: 'Sindhu Spice Traders', license: 'APMC/SP/2021/063', shop: 'Shop A-206', mobile: '98111 22334', gstin: '27AAFCS7890K1Z1', category: 'Licensed Trader · Spices' },
]
const traderFinance = {
  'Shree Ganesh Dry Fruits': { statementNumber: 'CS-2026-9001', sales: 1576800, commission: 19710, outstanding: 19710, status: 'Pending' },
  'Vardhman Spices': { statementNumber: 'CS-2026-9002', sales: 850000, commission: 10375, outstanding: 0, status: 'Paid' },
  'Mahalaxmi Foods': { statementNumber: 'CS-2026-9003', sales: 620000, commission: 7750, outstanding: 4750, status: 'Partial' },
  'Konkan Cashew House': { statementNumber: 'CS-2026-9004', sales: 310000, commission: 3875, outstanding: 3875, status: 'Pending' },
  'Sindhu Spice Traders': { statementNumber: 'CS-2026-9005', sales: 176000, commission: 2200, outstanding: 0, status: 'Paid' },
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
  'Shree Ganesh Dry Fruits': [{ id: 'FV-2026-6103', date: '05 Aug 2026', commodity: 'Cashew W320', status: 'Submitted', notes: 'Stock tally matches recent purchase records.' }],
  'Vardhman Spices': [{ id: 'FV-2026-6102', date: '04 Aug 2026', commodity: 'Black Pepper', status: 'Submitted', notes: 'Minor variance flagged for review.' }],
  'Mahalaxmi Foods': [{ id: 'FV-2026-6101', date: '03 Aug 2026', commodity: 'Almonds Mamra', status: 'Submitted', notes: 'Physical verification completed against complaint.' }],
  'Konkan Cashew House': [{ id: 'FV-2026-6100', date: '02 Aug 2026', commodity: 'Raisins Green', status: 'Draft', notes: 'Draft started, pending completion.' }],
  'Sindhu Spice Traders': [{ id: 'FV-2026-6104', date: '06 Aug 2026', commodity: 'Black Pepper', status: 'Submitted', notes: 'Follow-up visit; stock and records verified.' }],
}
const traderCommoditySummary = {
  'Shree Ganesh Dry Fruits': [{ commodity: 'Cashew W320', quantity: '620 Kg', value: 508400 }, { commodity: 'Almonds Mamra', quantity: '210 Bags', value: 861000 }],
  'Vardhman Spices': [{ commodity: 'Black Pepper', quantity: '340 Kg', value: 207400 }],
  'Mahalaxmi Foods': [{ commodity: 'Turmeric Fingers', quantity: '480 Kg', value: 292800 }],
  'Konkan Cashew House': [{ commodity: 'Raisins Green', quantity: '600 Kg', value: 156000 }],
  'Sindhu Spice Traders': [{ commodity: 'Black Pepper', quantity: '410 Kg', value: 176000 }],
}
const traderFlags = {
  'Shree Ganesh Dry Fruits': ['Large outstanding balance', 'Frequent invoice cancellation case open'],
  'Mahalaxmi Foods': ['Partial payment overdue', 'Suspicious billing pattern flagged'],
  'Konkan Cashew House': ['Outstanding balance pending', 'Prior random inspection case'],
}

const monthlyTrend = [
  { month: 'Mar 2026', revenue: 2150000, commission: 26875, outstanding: 8200 },
  { month: 'Apr 2026', revenue: 2480000, commission: 31000, outstanding: 6500 },
  { month: 'May 2026', revenue: 2890000, commission: 36125, outstanding: 9800 },
  { month: 'Jun 2026', revenue: 3120000, commission: 39000, outstanding: 11200 },
  { month: 'Jul 2026', revenue: 3340000, commission: 41750, outstanding: 7400 },
  { month: 'Aug 2026', revenue: 3532800, commission: 43910, outstanding: 28335 },
]
const commodityData = [
  { label: 'Cashew', value: 986000 }, { label: 'Black Pepper', value: 742000 }, { label: 'Turmeric', value: 415000 }, { label: 'Cardamom', value: 268000 }, { label: 'Almonds', value: 861000 },
]
const gateData = [
  { label: 'Entry Gate 1', value: 132 }, { label: 'Entry Gate 2', value: 98 }, { label: 'Entry Gate 3', value: 76 }, { label: 'Exit Gate', value: 289 },
]
const inspectionStatusData = [
  { label: 'Completed', value: 14, color: palette.teal }, { label: 'Pending', value: 6, color: palette.blue }, { label: 'Escalated', value: 3, color: palette.red },
]
const revenueDistribution = [
  { label: 'APMC Market Fee Collection', value: 26346, color: palette.teal }, { label: 'Government Fee Collection', value: 17564, color: palette.gold }, { label: 'Outstanding Amount', value: 28335, color: palette.red },
]
const topTraders = Object.entries(traderFinance).map(([name, fin]) => ({ name, ...fin })).sort((a, b) => b.sales - a.sales)
const highAttentionTraders = Object.entries(traderFlags).map(([name, reasons]) => ({ name, reasons, outstanding: traderFinance[name].outstanding }))

let activitySeq = 12
const activityRows = [
  { id: 'MA-1', type: 'Trader invoice generated', detail: 'INV-2026-4102 · Sindhu Spice Traders · ₹1,76,000', date: '06 Aug 2026', time: '09:30 AM' },
  { id: 'MA-2', type: 'Commission paid', detail: 'CS-2026-9002 · Vardhman Spices · ₹10,400 via NEFT', date: '06 Aug 2026', time: '11:05 AM' },
  { id: 'MA-3', type: 'Rate band updated', detail: 'Cashew W320 · ₹780 – ₹860 per Kg', date: '06 Aug 2026', time: '08:05 AM' },
  { id: 'MA-4', type: 'Manual payment recorded', detail: 'CS-2026-9003 · Mahalaxmi Foods · ₹3,000 via Cheque', date: '05 Aug 2026', time: '03:20 PM' },
  { id: 'MA-5', type: 'Inspection completed', detail: 'FV-2026-6103 · Shree Ganesh Dry Fruits', date: '05 Aug 2026', time: '09:10 AM' },
  { id: 'MA-6', type: 'Report exported', detail: 'Monthly Closing Report · July 2026', date: '01 Aug 2026', time: '10:00 AM' },
]

const inspectorStats = [{ name: 'Suresh Kadam', visits: 5, pendingCases: 4, escalatedCases: 1, rateUpdates: 3 }]
const gateSummary = [
  { gate: 'GATE-02 (Entry)', entries: 306, exits: 0, note: 'Sole active entry gate' },
  { gate: 'GATE-01 (Exit)', entries: 0, exits: 61, note: 'Morning shift' },
  { gate: 'GATE-03 (Exit)', entries: 0, exits: 118, note: 'Afternoon shift' },
  { gate: 'GATE-04 (Exit)', entries: 0, exits: 127, note: 'Evening shift' },
]

let circularSeq = 102
let circulars = [
  { id: 'CIR-2026-101', title: 'Ganesh Chaturthi Market Holiday', type: 'Holiday Notice', description: 'APMC Vashi market will remain closed on account of Ganesh Chaturthi.', effectiveDate: '27 Aug 2026', expiryDate: '27 Aug 2026', audience: 'All Roles', status: 'Published', publishedBy: currentManager.name, publishedDate: '04 Aug 2026' },
  { id: 'CIR-2026-100', title: 'Revised Gate Timings', type: 'Market Timing Update', description: 'Entry and Exit gate operating hours revised to 6:00 AM - 8:00 PM effective immediately.', effectiveDate: '10 Aug 2026', expiryDate: '', audience: 'Entry Gate Operator, Exit Gate Operator', status: 'Published', publishedBy: currentManager.name, publishedDate: '02 Aug 2026' },
  { id: 'CIR-2026-099', title: 'Fee Payment Reminder', type: 'General Announcement', description: 'Traders are reminded to clear outstanding commission dues before month-end closing.', effectiveDate: '05 Aug 2026', expiryDate: '31 Aug 2026', audience: 'Trader / Shopkeeper', status: 'Published', publishedBy: currentManager.name, publishedDate: '05 Aug 2026' },
]
const circularTypes = ['Holiday Notice', 'Market Timing Update', 'General Announcement', 'Emergency Notice']
const audiences = ['All Roles', 'Trader / Shopkeeper', 'Entry Gate Operator', 'Exit Gate Operator', 'Inspector', 'Accounts Officer']

let notifications = [
  { id: 'MN-1', title: 'Large Outstanding Collection', message: 'Shree Ganesh Dry Fruits has an outstanding commission of ₹19,710 for August 2026.', date: '06 Aug 2026', time: '09:00 AM', read: false, category: 'Finance' },
  { id: 'MN-2', title: 'Inspection Escalated', message: 'Case RC-2026-5499 (Mahalaxmi Foods) has been escalated for management review.', date: '03 Aug 2026', time: '03:45 PM', read: true, category: 'Inspection' },
  { id: 'MN-3', title: 'Monthly Closing Pending', message: 'August 2026 monthly closing is due by 05 Sep 2026.', date: '06 Aug 2026', time: '08:00 AM', read: false, category: 'Finance' },
  { id: 'MN-4', title: 'High Revenue Day', message: 'Today’s gate revenue exceeded the daily average by 18%.', date: '05 Aug 2026', time: '06:00 PM', read: true, category: 'Operations' },
  { id: 'MN-5', title: 'Commodity Rate Updated', message: 'Cashew W320 rate band updated to ₹780 – ₹860 per Kg.', date: '06 Aug 2026', time: '08:05 AM', read: false, category: 'Inspection' },
  { id: 'MN-6', title: 'Manual Payment Recorded', message: 'NEFT payment of ₹10,400 recorded for Vardhman Spices.', date: '06 Aug 2026', time: '11:05 AM', read: true, category: 'Finance' },
  { id: 'MN-7', title: 'Report Generated', message: 'Monthly Closing Report for July 2026 was exported.', date: '01 Aug 2026', time: '10:00 AM', read: true, category: 'Reports' },
]
const notificationCategories = ['Finance', 'Inspection', 'Operations', 'Reports', 'Announcements']

/* ---------------------------------------------------------------------- */
/* Shared small helpers (per-file convention used throughout this portal) */
/* ---------------------------------------------------------------------- */

function Head({ title, description, children }) { return <div className="page-heading ops-head"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{children && <div className="page-actions">{children}</div>}</div> }
function PanelTitle({ title, note }) { return <div className="panel-title"><div><h2>{title}</h2><p>{note}</p></div></div> }
function Kpi({ label, value, note, tone = 'teal' }) { return <article className={`ops-kpi ${tone}`}><span>{label}</span><strong style={{ fontFamily: "'DM Sans', sans-serif" }}>{value}</strong><small>{note}</small></article> }
function Status({ children }) {
  const tone = ['Paid', 'Matched', 'Generated', 'Published', 'Completed', 'Submitted', 'Read'].includes(children) ? { background: '#e3f4ea', color: '#1f7a52' }
    : ['Escalated', 'Short Payment'].includes(children) ? { background: '#fbe4e0', color: '#a4402c' }
    : ['Pending', 'Draft', 'Unread', 'Info'].includes(children) ? { background: '#e3f0f4', color: '#29647a' }
    : { background: '#fff3d8', color: '#8a5d10' }
  return <span className="status" style={tone}>{children}</span>
}

function LineChart({ series, height = 210 }) {
  const width = 640
  const padding = 32
  const w = width - padding * 2
  const h = height - padding * 2
  const labels = series[0].points.map((p) => p.label)
  return <div>
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto' }}>
      {series.map((s) => {
        const max = Math.max(...s.points.map((p) => p.value)) || 1
        const stepX = s.points.length > 1 ? w / (s.points.length - 1) : 0
        const coords = s.points.map((p, i) => ({ x: padding + i * stepX, y: padding + h - (p.value / max) * h, value: p.value, label: p.label }))
        const path = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ')
        return <g key={s.name}>
          <path d={path} fill="none" stroke={s.color} strokeWidth="2.5"/>
          {coords.map((c) => <circle key={c.label} cx={c.x} cy={c.y} r="3.5" fill={s.color}><title>{s.name} · {c.label}: {money(c.value)}</title></circle>)}
        </g>
      })}
      {labels.map((label, i) => <text key={label} x={padding + i * (labels.length > 1 ? w / (labels.length - 1) : 0)} y={height - 6} fontSize="10" textAnchor="middle" fill="#7b8b8b">{label}</text>)}
    </svg>
    <div style={{ display: 'flex', gap: '1.2rem', flexWrap: 'wrap', marginTop: '.5rem' }}>{series.map((s) => <span key={s.name} style={{ display: 'flex', alignItems: 'center', gap: '.4rem', fontSize: '.74rem', color: '#506b6f' }}><i style={{ width: 10, height: 10, borderRadius: 2, background: s.color, display: 'inline-block' }}/>{s.name}</span>)}</div>
    <small style={{ display: 'block', marginTop: '.3rem', color: '#8a9999', fontSize: '.66rem' }}>Each line is scaled to its own monthly maximum to compare trend shape · hover a point for the exact value.</small>
  </div>
}

function BarChart({ data, maxHeight = 170 }) {
  const max = Math.max(...data.map((d) => d.value)) || 1
  return <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', height: maxHeight + 34, padding: '0 .5rem' }}>
    {data.map((d) => <div key={d.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '.4rem', flex: 1 }}>
      <div title={`${d.label}: ${money(d.value)}`} style={{ width: '100%', maxWidth: 52, height: `${Math.max(4, (d.value / max) * maxHeight)}px`, background: palette.teal, borderRadius: '4px 4px 0 0' }}/>
      <small style={{ fontSize: '.68rem', color: '#7b8b8b', textAlign: 'center' }}>{d.label}</small>
    </div>)}
  </div>
}

function HorizontalBarChart({ data }) {
  const max = Math.max(...data.map((d) => d.value)) || 1
  return <div style={{ display: 'grid', gap: '.65rem' }}>
    {data.map((d) => <div key={d.label} style={{ display: 'grid', gridTemplateColumns: '110px 1fr auto', alignItems: 'center', gap: '.6rem' }}>
      <span style={{ fontSize: '.75rem', color: '#506b6f' }}>{d.label}</span>
      <div style={{ background: '#eef4f2', borderRadius: 4, overflow: 'hidden', height: 16 }}><div title={`${d.label}: ${d.value}`} style={{ width: `${(d.value / max) * 100}%`, height: '100%', background: palette.teal }}/></div>
      <strong style={{ fontSize: '.75rem', color: '#294b52' }}>{d.value}</strong>
    </div>)}
  </div>
}

function conicStops(data, total) { let cursor = 0; return data.map((d) => { const start = (cursor / total) * 360; cursor += d.value; const end = (cursor / total) * 360; return `${d.color} ${start}deg ${end}deg` }).join(', ') }
function PieChart({ data, size = 150, donut = false, centerLabel }) {
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1
  return <div style={{ display: 'flex', gap: '1.2rem', alignItems: 'center', flexWrap: 'wrap' }}>
    <div style={{ position: 'relative', width: size, height: size }}>
      <div title={data.map((d) => `${d.label}: ${money(d.value)}`).join(' · ')} style={{ width: size, height: size, borderRadius: '50%', background: `conic-gradient(${conicStops(data, total)})` }}/>
      {donut && <div style={{ position: 'absolute', inset: size * 0.22, borderRadius: '50%', background: 'var(--surface, #fff)', display: 'grid', placeItems: 'center', textAlign: 'center' }}><div><strong style={{ display: 'block', fontSize: '1.1rem', color: '#234a52' }}>{centerLabel ?? total}</strong><small style={{ fontSize: '.6rem', color: '#8a9999' }}>Total</small></div></div>}
    </div>
    <div style={{ display: 'grid', gap: '.45rem' }}>{data.map((d) => <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: '.5rem', fontSize: '.78rem' }}><i style={{ width: 10, height: 10, borderRadius: 2, background: d.color, display: 'inline-block' }}/><span>{d.label}</span><strong style={{ marginLeft: 'auto' }}>{typeof d.value === 'number' && d.value > 100 ? money(d.value) : d.value}</strong></div>)}</div>
  </div>
}

function ScrollModal({ title, eyebrow, subtitle, close, children, actions, maxWidth = '900px' }) {
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal" style={{ maxWidth }}><button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="modal-pass-head"><div><p>{eyebrow}</p><h2>{title}</h2><span>{subtitle}</span></div></div>
    <div style={{ padding: '0 1.4rem 1.4rem', display: 'grid', gap: '1rem' }}>{children}</div>
    <div className="modal-actions">{actions || <button className="button primary" onClick={close}>Close</button>}</div>
  </section></div>
}

/* ---------------------------------------------------------------------- */
/* 1. Dashboard                                                           */
/* ---------------------------------------------------------------------- */

export function ManagementDashboard() {
  const [filters, setFilters] = useState({ date: '2026-08-06', financialYear: 'FY 2026-27' })
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const revenueSeries = [
    { name: 'Revenue', color: palette.teal, points: monthlyTrend.map((row) => ({ label: row.month.split(' ')[0], value: row.revenue })) },
    { name: 'Commission Collected', color: palette.gold, points: monthlyTrend.map((row) => ({ label: row.month.split(' ')[0], value: row.commission })) },
    { name: 'Outstanding Collection', color: palette.red, points: monthlyTrend.map((row) => ({ label: row.month.split(' ')[0], value: row.outstanding })) },
  ]
  return <section>
    <Head title="Management Dashboard" description={`Executive overview · ${filters.financialYear}`}/>
    <div className="dashboard-filters">
      <label>Date<input type="date" value={filters.date} onChange={(event) => update('date', event.target.value)}/></label>
      <label>Financial Year<select value={filters.financialYear} onChange={(event) => update('financialYear', event.target.value)}><option>FY 2026-27</option><option>FY 2025-26</option></select></label>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Today's Transactions" value="14" note="Invoices generated today"/>
      <Kpi label="Today's Revenue" value={money(715800)} note="Generated invoices today"/>
      <Kpi label="Today's Commission Collection" value={money(12600)} note="Payments received today"/>
      <Kpi label="Outstanding Collection" value={money(28335)} note="Across all traders this month"/>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginTop: '.75rem' }}>
      <Kpi label="Active Licensed Traders" value="05" note="Currently active in the market"/>
      <Kpi label="Today's Gate Entries" value="03" note="Vehicles entered today"/>
      <Kpi label="Today's Gate Exits" value="02" note="Vehicles exited today"/>
      <Kpi label="Pending Inspection Cases" value="04" note="Awaiting inspector review"/>
    </div>

    <article className="panel" style={{ marginTop: '1rem' }}><PanelTitle title="Revenue Trend" note="Monthly revenue, commission collected and outstanding collection"/><LineChart series={revenueSeries}/></article>

    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Commodity-wise Transactions" note="Sales value by commodity, current month"/><BarChart data={commodityData}/></article>
      <article className="panel"><PanelTitle title="Revenue Distribution" note="Market fee, government fee and outstanding"/><PieChart data={revenueDistribution}/></article>
    </div>

    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Gate-wise Transactions" note="Vehicle movement by gate, current month"/><HorizontalBarChart data={gateData}/></article>
      <article className="panel"><PanelTitle title="Inspection Status" note="Case outcomes across the market"/><PieChart data={inspectionStatusData} donut centerLabel={inspectionStatusData.reduce((s, d) => s + d.value, 0)}/></article>
    </div>

    <article className="panel">
      <PanelTitle title="Top Traders" note="Ranked by sales value, current month"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Sales</th><th>Commission</th><th>Outstanding</th><th>Status</th></tr></thead><tbody>{topTraders.map((row) => <tr key={row.name}><td>{row.name}</td><td>{money(row.sales)}</td><td>{money(row.commission)}</td><td>{money(row.outstanding)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>

    <article className="panel">
      <PanelTitle title="High Attention Traders" note="Flagged by outstanding payments, inspections or escalations"/>
      <div style={{ display: 'grid', gap: '.6rem' }}>{highAttentionTraders.map((row) => <div key={row.name} className="read-only" style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}><span><strong style={{ color: '#294b52' }}>{row.name}</strong><br/><small style={{ color: '#7b8b8b' }}>{row.reasons.join(' · ')}</small></span><strong style={{ color: '#a4402c' }}>{money(row.outstanding)}</strong></div>)}</div>
    </article>

    <article className="panel">
      <PanelTitle title="Recent Activities" note="Latest activity across the entire portal"/>
      <div className="timeline">{activityRows.map((row) => <div key={row.id}><i className="dot blue"/><strong>{row.type} · {row.detail}</strong><span>{row.date} · {row.time}</span></div>)}</div>
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 2. Market Operations                                                   */
/* ---------------------------------------------------------------------- */

export function MarketOperations() {
  return <section>
    <Head title="Market Operations" description="Read-only monitoring of gate-wise vehicle movement and operational throughput."/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Today's Entry Count" value="03" note="Vehicles entered today"/>
      <Kpi label="Today's Exit Count" value="02" note="Vehicles exited today"/>
      <Kpi label="Pending Exit Gate Records" value="01" note="Vehicles inside market, not yet exited"/>
      <Kpi label="Average Processing Time" value="4 min 20 sec" note="Per vehicle, entry to exit"/>
    </div>
    <article className="panel"><PanelTitle title="Gate-wise Transaction Volume" note="Vehicle movement by gate, current month"/><HorizontalBarChart data={gateData}/></article>
    <article className="panel">
      <PanelTitle title="Gate-wise Vehicle Movement" note="Today's operational summary by gate"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Gate</th><th>Entries</th><th>Exits</th><th>Note</th></tr></thead><tbody>{gateSummary.map((row) => <tr key={row.gate}><td>{row.gate}</td><td>{row.entries}</td><td>{row.exits}</td><td>{row.note}</td></tr>)}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="Market Operational Summary" note="Peak trading hours and throughput"/>
      <div className="read-only"><span>Peak Trading Hours</span><strong>09:00 AM – 11:00 AM</strong></div>
      <div className="read-only"><span>Busiest Gate</span><strong>Exit Gate (GATE-04)</strong></div>
      <div className="read-only"><span>Total Vehicles This Month</span><strong>{gateData.reduce((sum, row) => sum + row.value, 0)}</strong></div>
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 3. Trader Monitoring                                                   */
/* ---------------------------------------------------------------------- */

export function TraderMonitoring() {
  const [search, setSearch] = useState('')
  const [profile, setProfile] = useState(null)
  const filtered = traderBase.filter((row) => `${row.name} ${row.license}`.toLowerCase().includes(search.toLowerCase()))
  return <section>
    <Head title="Trader Monitoring" description="Search any trader for a complete, read-only 360-degree profile."/>
    <article className="panel">
      <div className="filters"><label className="filter-search"><Search size={17}/><input placeholder="Search trader or license number" value={search} onChange={(event) => setSearch(event.target.value)}/></label></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>License Number</th><th>Category</th><th>Outstanding</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.license}</td><td>{row.category}</td><td>{money(traderFinance[row.name].outstanding)}</td><td><Status>{traderFinance[row.name].status}</Status></td><td className="table-actions"><button title="View Profile" onClick={() => setProfile(row.name)}><Eye size={15}/></button></td></tr>)}</tbody></table></div>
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
      <section className="verify-group"><h3>Commission Statements &amp; Outstanding</h3><div className="read-only"><span>Statement Number</span><strong>{fin.statementNumber}</strong></div><div className="read-only"><span>Sales</span><strong>{money(fin.sales)}</strong></div><div className="read-only"><span>Commission</span><strong>{money(fin.commission)}</strong></div><div className="read-only"><span>Outstanding Balance</span><strong>{money(fin.outstanding)}</strong></div><div className="read-only"><span>Status</span><strong><Status>{fin.status}</Status></strong></div></section>
    </div>
    <article className="panel"><PanelTitle title="Entry Gate History" note="Read-only"/><div className="table-wrap"><table className="data-table"><thead><tr><th>DMT</th><th>Vehicle</th><th>Commodity</th><th>Gate</th><th>Date</th></tr></thead><tbody>{traderGateHistory[name].map((row) => <tr key={row.dmt}><td>{row.dmt}</td><td>{row.vehicle}</td><td>{row.commodity}</td><td>{row.gate}</td><td>{row.date}</td></tr>)}</tbody></table></div></article>
    <article className="panel"><PanelTitle title="Exit Gate History" note="Read-only"/><div className="table-wrap"><table className="data-table"><thead><tr><th>Register No.</th><th>Vehicle</th><th>Purchaser</th><th>Gate</th><th>Date</th></tr></thead><tbody>{traderExitHistory[name].map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.vehicle}</td><td>{row.purchaser}</td><td>{row.gate}</td><td>{row.date}</td></tr>)}</tbody></table></div></article>
    <article className="panel"><PanelTitle title="Invoices Generated" note="Read-only"/><div className="table-wrap"><table className="data-table"><thead><tr><th>Invoice No</th><th>Date</th><th>Commodity</th><th>Amount</th><th>Status</th></tr></thead><tbody>{traderInvoices[name].map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.date}</td><td>{row.commodity}</td><td>{money(row.amount)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div></article>
    <article className="panel"><PanelTitle title="Inspection History" note="Read-only"/><div className="table-wrap"><table className="data-table"><thead><tr><th>Visit No.</th><th>Date</th><th>Commodity</th><th>Status</th><th>Notes</th></tr></thead><tbody>{traderInspectionHistory[name].map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.date}</td><td>{row.commodity}</td><td><Status>{row.status}</Status></td><td>{row.notes}</td></tr>)}</tbody></table></div></article>
    <article className="panel"><PanelTitle title="Commodity-wise Sales Summary" note="Read-only"/><div className="table-wrap"><table className="data-table"><thead><tr><th>Commodity</th><th>Quantity</th><th>Value</th></tr></thead><tbody>{traderCommoditySummary[name].map((row) => <tr key={row.commodity}><td>{row.commodity}</td><td>{row.quantity}</td><td>{money(row.value)}</td></tr>)}</tbody></table></div></article>
    <article className="panel"><PanelTitle title="Recent Activity Timeline" note="Read-only"/><div className="timeline">
      <div><i className="dot blue"/><strong>Invoice {traderInvoices[name][0].id} generated</strong><span>{traderInvoices[name][0].date}</span></div>
      <div><i className="dot green"/><strong>Field visit {traderInspectionHistory[name][0].id} · {traderInspectionHistory[name][0].status}</strong><span>{traderInspectionHistory[name][0].date}</span></div>
      <div><i className="dot amber"/><strong>Commission statement {fin.statementNumber} · {fin.status}</strong><span>Current month</span></div>
    </div></article>
  </ScrollModal>
}

/* ---------------------------------------------------------------------- */
/* 4. Inspection Monitoring                                               */
/* ---------------------------------------------------------------------- */

export function InspectionMonitoring() {
  return <section>
    <Head title="Inspection Monitoring" description="Read-only monitoring of inspector activity and case outcomes."/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Total Visits" value="05" note="Field visits recorded"/>
      <Kpi label="Pending Cases" value="04" note="Inspection cases open"/>
      <Kpi label="Escalated Cases" value="01" note="Visible to management"/>
      <Kpi label="Commodity Rate Updates" value="07" note="Rate bands published this month"/>
    </div>
    <article className="panel"><PanelTitle title="Inspection Status" note="Case outcomes across the market"/><PieChart data={inspectionStatusData} donut centerLabel={inspectionStatusData.reduce((s, d) => s + d.value, 0)}/></article>
    <article className="panel">
      <PanelTitle title="Inspector-wise Statistics" note="Performance summary, read-only"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Inspector</th><th>Total Visits</th><th>Pending Cases</th><th>Escalated Cases</th><th>Rate Updates</th></tr></thead><tbody>{inspectorStats.map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.visits}</td><td>{row.pendingCases}</td><td>{row.escalatedCases}</td><td>{row.rateUpdates}</td></tr>)}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="Field Visit Summary" note="Most recent visits, read-only"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Visit No.</th><th>Trader</th><th>Commodity</th><th>Date</th><th>Status</th></tr></thead><tbody>{Object.entries(traderInspectionHistory).map(([trader, rows]) => rows.map((row) => <tr key={row.id}><td>{row.id}</td><td>{trader}</td><td>{row.commodity}</td><td>{row.date}</td><td><Status>{row.status}</Status></td></tr>))}</tbody></table></div>
    </article>
    <article className="panel">
      <PanelTitle title="Top Flagged Traders" note="Traders requiring inspection attention"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Reasons</th></tr></thead><tbody>{highAttentionTraders.map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.reasons.join(' · ')}</td></tr>)}</tbody></table></div>
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 5. Financial Monitoring                                                */
/* ---------------------------------------------------------------------- */

export function FinancialMonitoring() {
  const aug = monthlyTrend[monthlyTrend.length - 1]
  const grossSales = topTraders.reduce((sum, row) => sum + row.sales, 0)
  const recovered = topTraders.reduce((sum, row) => sum + (row.commission - row.outstanding), 0)
  const outstandingTrendSeries = [{ name: 'Outstanding Collection', color: palette.red, points: monthlyTrend.map((row) => ({ label: row.month.split(' ')[0], value: row.outstanding })) }]
  const collectionTrendSeries = [{ name: 'Commission Collected', color: palette.teal, points: monthlyTrend.map((row) => ({ label: row.month.split(' ')[0], value: row.commission })) }]
  return <section>
    <Head title="Financial Monitoring" description="Executive financial overview, read-only."/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Gross Sales" value={money(grossSales)} note="Current month, all traders"/>
      <Kpi label="Net Commissionable Sales" value={money(grossSales - 68800)} note="After local purchase deductions"/>
      <Kpi label="APMC Market Fee Collection" value={money(revenueDistribution[0].value)} note="0.75% portion"/>
      <Kpi label="Government Fee Collection" value={money(revenueDistribution[1].value)} note="0.50% portion"/>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginTop: '.75rem' }}>
      <Kpi label="Outstanding Collection" value={money(aug.outstanding)} note="Across all traders this month"/>
      <Kpi label="Recovered Collection" value={money(recovered)} note="Commission already received"/>
      <Kpi label="Monthly Commission Generated" value={money(aug.commission)} note="Market + government fee billed"/>
    </div>
    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Collection Trend" note="Commission collected, last 6 months"/><LineChart series={collectionTrendSeries}/></article>
      <article className="panel"><PanelTitle title="Outstanding Trend" note="Outstanding collection, last 6 months"/><LineChart series={outstandingTrendSeries}/></article>
    </div>
    <div className="ops-grid">
      <article className="panel"><PanelTitle title="Top Paying Traders" note="Highest commission received"/><div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Commission</th><th>Status</th></tr></thead><tbody>{topTraders.filter((row) => row.outstanding === 0).map((row) => <tr key={row.name}><td>{row.name}</td><td>{money(row.commission)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div></article>
      <article className="panel"><PanelTitle title="Highest Outstanding Traders" note="Traders with pending commission"/><div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Outstanding</th><th>Status</th></tr></thead><tbody>{[...topTraders].filter((row) => row.outstanding > 0).sort((a, b) => b.outstanding - a.outstanding).map((row) => <tr key={row.name}><td>{row.name}</td><td>{money(row.outstanding)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div></article>
    </div>
    <article className="panel">
      <PanelTitle title="Monthly Financial Summary" note="Read-only, last 6 months"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Month</th><th>Revenue</th><th>Commission</th><th>Outstanding</th></tr></thead><tbody>{monthlyTrend.map((row) => <tr key={row.month}><td>{row.month}</td><td>{money(row.revenue)}</td><td>{money(row.commission)}</td><td>{money(row.outstanding)}</td></tr>)}</tbody></table></div>
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 6. Reports & Analytics                                                 */
/* ---------------------------------------------------------------------- */

const reportTypes = [
  ['trader', 'Trader Report'], ['commodity', 'Commodity Report'], ['gate', 'Gate Activity Report'], ['revenue', 'Revenue Report'], ['commission', 'Commission Report'],
  ['collection', 'Collection Report'], ['outstanding', 'Outstanding Report'], ['inspection', 'Inspection Report'], ['variance', 'Variance Report'], ['officer', 'Officer Performance Report'],
]

export function ManagementReports() {
  const [report, setReport] = useState('trader')
  const [filters, setFilters] = useState({ date: '', commodity: 'All Commodities', trader: 'All Traders' })
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const exportFile = (format) => { const file = new Blob([`APMC Digital Mandi - ${reportTypes.find(([key]) => key === report)[1]}\nGenerated ${new Date().toISOString()}`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${report}-report.${format}`; link.click(); URL.revokeObjectURL(link.href) }
  return <section>
    <Head title="Reports & Analytics"><button className="button secondary" onClick={() => exportFile('pdf')}><Download size={16}/> PDF Export</button><button className="button secondary" onClick={() => exportFile('xlsx')}><Download size={16}/> Excel Export</button></Head>
    <div className="dashboard-filters">
      <label>Date<input type="date" value={filters.date} onChange={(event) => change('date', event.target.value)}/></label>
      <label>Commodity<select value={filters.commodity} onChange={(event) => change('commodity', event.target.value)}><option>All Commodities</option>{commodityData.map((row) => <option key={row.label}>{row.label}</option>)}</select></label>
      <label>Trader<select value={filters.trader} onChange={(event) => change('trader', event.target.value)}><option>All Traders</option>{traderBase.map((row) => <option key={row.name}>{row.name}</option>)}</select></label>
    </div>
    <article className="panel">
      <div className="filters">{reportTypes.map(([key, label]) => <button key={key} className={`button ${report === key ? 'primary' : 'secondary'}`} onClick={() => setReport(key)}>{label}</button>)}</div>
      {report === 'trader' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Sales</th><th>Commission</th><th>Outstanding</th><th>Status</th></tr></thead><tbody>{topTraders.map((row) => <tr key={row.name}><td>{row.name}</td><td>{money(row.sales)}</td><td>{money(row.commission)}</td><td>{money(row.outstanding)}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>}
      {report === 'commodity' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Commodity</th><th>Sales Value</th></tr></thead><tbody>{commodityData.map((row) => <tr key={row.label}><td>{row.label}</td><td>{money(row.value)}</td></tr>)}</tbody></table></div>}
      {report === 'gate' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Gate</th><th>Vehicle Count</th></tr></thead><tbody>{gateData.map((row) => <tr key={row.label}><td>{row.label}</td><td>{row.value}</td></tr>)}</tbody></table></div>}
      {report === 'revenue' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Month</th><th>Revenue</th></tr></thead><tbody>{monthlyTrend.map((row) => <tr key={row.month}><td>{row.month}</td><td>{money(row.revenue)}</td></tr>)}</tbody></table></div>}
      {report === 'commission' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Month</th><th>Commission</th></tr></thead><tbody>{monthlyTrend.map((row) => <tr key={row.month}><td>{row.month}</td><td>{money(row.commission)}</td></tr>)}</tbody></table></div>}
      {report === 'collection' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Amount Collected</th></tr></thead><tbody>{topTraders.filter((row) => row.commission - row.outstanding > 0).map((row) => <tr key={row.name}><td>{row.name}</td><td>{money(row.commission - row.outstanding)}</td></tr>)}</tbody></table></div>}
      {report === 'outstanding' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Outstanding</th></tr></thead><tbody>{topTraders.filter((row) => row.outstanding > 0).map((row) => <tr key={row.name}><td>{row.name}</td><td>{money(row.outstanding)}</td></tr>)}</tbody></table></div>}
      {report === 'inspection' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Visit No.</th><th>Trader</th><th>Status</th></tr></thead><tbody>{Object.entries(traderInspectionHistory).map(([trader, rows]) => rows.map((row) => <tr key={row.id}><td>{row.id}</td><td>{trader}</td><td><Status>{row.status}</Status></td></tr>))}</tbody></table></div>}
      {report === 'variance' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>Commission Generated</th><th>Commission Received</th><th>Variance</th></tr></thead><tbody>{topTraders.map((row) => <tr key={row.name}><td>{row.name}</td><td>{money(row.commission)}</td><td>{money(row.commission - row.outstanding)}</td><td>{money(row.outstanding)}</td></tr>)}</tbody></table></div>}
      {report === 'officer' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Inspector</th><th>Total Visits</th><th>Pending Cases</th><th>Escalated Cases</th></tr></thead><tbody>{inspectorStats.map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.visits}</td><td>{row.pendingCases}</td><td>{row.escalatedCases}</td></tr>)}</tbody></table></div>}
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
    {message && <div className="success-banner"><CheckCircle2 size={19}/> {message}</div>}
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
    <div className="page-actions" style={{ justifyContent: 'flex-end' }}>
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
