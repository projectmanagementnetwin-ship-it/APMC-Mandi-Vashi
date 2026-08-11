import { createBrowserRouter, Navigate, Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { Bell, CheckCircle2, ChevronDown, Globe2, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { roles } from './roles'
import { useApp } from './state'
import { translateLabel } from './i18n'
import { EntryLogs, entryOperationsNav, EntryNotifications, LogDetail, NewEntry, OperationsDashboard } from './entryGateOperations'
import { ExitDashboard, ExitLogDetail, ExitLogs, exitOperationsNav, ExitRegister } from './exitGateOperations'
import { Billing, FeesSummary, InvoiceHistory, LocalPurchase, Notifications, Payments, ProductManagement, TraderDashboard, traderOperationsNav, TransactionHistory as TraderTransactionHistory, TruckIntimation } from './traderOperations'
import { CommodityRates, FieldVisitsAndCases, InspectorDashboard, inspectorOperationsNav, InspectorReconciliationDashboard, InspectorTraderMaster } from './inspectorOperations'
import { AccountsDashboard, AccountsNotifications, accountsOperationsNav, FeeLedger, ManualPaymentEntry, MonthlyClosingReport, ReceiptManagement } from './accountsOperations'
import { BankReconciliation, CircularsAndAnnouncements, FinancialMonitoring, InspectionMonitoring, ManagementDashboard, ManagementNotifications, ManagementReports, managementOperationsNav, MarketOperations, TraderApproval, TraderMonitoring } from './managementOperations'
import { ApiIntegrations, AuditCenter, BackupRecovery, CommodityMaster, FeeConfiguration, GateMaster, LanguageManagement, MarketMaster, NotificationLogs, PaymentModeMaster, superAdminOperationsNav, SuperAdminDashboard, SystemAnnouncements, SystemSettings, TraderCategoryMaster, TraderManagementAdmin, UserRoleManagement, VehicleMaster, WorkflowConfiguration } from './superAdminOperations'

function RequireAuth() { const { session } = useApp(); const location = useLocation(); return session ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} /> }
function RequireRole({ roleId }) { const { session, role } = useApp(); return session?.roleId === roleId ? <Outlet /> : <Navigate to={role?.dashboard || '/login'} replace /> }

const rememberLoginKey = 'apmc-prototype-remember-by-role'
const lastRoleKey = 'apmc-prototype-last-role'
function loadSavedCredentials() { try { return JSON.parse(localStorage.getItem(rememberLoginKey)) || {} } catch { return {} } }

function Login() {
  const { session, login } = useApp(); const navigate = useNavigate(); const location = useLocation()
  const [savedByRole] = useState(loadSavedCredentials)
  const [roleId, setRoleId] = useState(() => { const last = localStorage.getItem(lastRoleKey); return roles.some((r) => r.id === last) ? last : roles[0].id })
  const [username, setUsername] = useState(savedByRole[roleId]?.username || '')
  const [password, setPassword] = useState(savedByRole[roleId]?.password || '')
  const [remember, setRemember] = useState(true)
  const [loggedOutMessage, setLoggedOutMessage] = useState(location.state?.loggedOut ? 'Logged out successfully.' : '')
  if (session) return <Navigate to={roles.find((r) => r.id === session.roleId).dashboard} replace />
  function changeRole(nextRoleId) {
    setRoleId(nextRoleId)
    const creds = savedByRole[nextRoleId]
    setUsername(creds?.username || '')
    setPassword(creds?.password || '')
  }
  function submit(event) {
    event.preventDefault(); if (!password.trim()) return
    const current = loadSavedCredentials()
    if (remember) current[roleId] = { username, password }
    else delete current[roleId]
    localStorage.setItem(rememberLoginKey, JSON.stringify(current))
    localStorage.setItem(lastRoleKey, roleId)
    const role = login(username, roleId); navigate(role.dashboard)
  }
  return <main className="login-page"><section className="login-brand"><div className="emblem">A</div><p className="eyebrow">APMC Vashi</p><h1>Digital Mandi</h1><p>Market Revenue Assurance & Operations System</p><div className="brand-note"><span>One market. One transaction trail.</span><span>Prototype environment</span></div></section><section className="login-panel">{loggedOutMessage && <div className="success-banner"><CheckCircle2 size={19}/><span style={{ flex: 1 }}>{loggedOutMessage}</span><button onClick={() => setLoggedOutMessage('')} aria-label="Dismiss" style={{ background: 'none', border: 0, cursor: 'pointer', color: 'inherit', padding: 0 }}><X size={16}/></button></div>}<form className="login-card" onSubmit={submit}><p className="eyebrow">Secure access</p><h2>Welcome back</h2><p className="muted">Select your operational role to enter the prototype.</p><label>Username<input required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter username" /></label><label>Password<input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" /></label><label>Role<select value={roleId} onChange={(e) => changeRole(e.target.value)}>{roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></label><label className="remember-row"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /><span>Remember my login details on this device</span></label><div className="login-actions"><button className="link-button" type="button">Forgot password?</button><button className="button primary" type="submit">Sign in</button></div><p className="form-note">Mock authentication for stakeholder demonstration only.</p></form></section></main>
}

function Shell() {
  const { role, language, setLanguage, logout } = useApp(); const [open, setOpen] = useState(false); const [confirmLogout, setConfirmLogout] = useState(false); const Icon = role.icon; const location = useLocation(); const navigate = useNavigate()
  const navigation = role.id === 'entry-gate' ? entryOperationsNav : role.id === 'exit-gate' ? exitOperationsNav : role.id === 'trader' ? traderOperationsNav : role.id === 'inspector' ? inspectorOperationsNav : role.id === 'accounts' ? accountsOperationsNav : role.id === 'management' ? managementOperationsNav : role.id === 'super-admin' ? superAdminOperationsNav : [{ label: 'Dashboard', path: role.dashboard, icon: Icon }]
  const confirmedLogout = () => { logout(); navigate('/login', { replace: true, state: { loggedOut: true } }) }
  return <div className="shell"><aside className={open ? 'sidebar open' : 'sidebar'}><div className="sidebar-brand"><div className="mini-emblem">A</div><div><strong>APMC Digital Mandi</strong><span>Vashi Market</span></div><button className="mobile-close" onClick={() => setOpen(false)}><X size={18}/></button></div><nav>{navigation.map((item) => { const ItemIcon = item.icon; return <Link key={item.path} className={`nav-link ${location.pathname === item.path ? 'active' : ''}`} to={item.path} onClick={() => setOpen(false)}><ItemIcon size={18}/><span>{translateLabel(item.label, language)}</span></Link> })}</nav><div className="sidebar-bottom"><span className="role-dot" style={{ background: role.color }}></span><span>{role.name}</span></div></aside><div className="app-main"><header><button className="icon-button menu-button" onClick={() => setOpen(true)}><Menu size={20}/></button><div className="header-actions"><button className="icon-button"><Bell size={19}/><i /></button><label className="language"><Globe2 size={18}/><select aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)}><option>English</option><option>Hindi</option><option>Marathi</option></select></label><div className="profile"><span>{role.name.split(' ').map((word) => word[0]).join('').slice(0,2)}</span><div><strong>APMC User</strong><small>{role.name}</small></div><ChevronDown size={16}/><button aria-label="Logout" onClick={() => setConfirmLogout(true)}><LogOut size={17}/></button></div></div></header><main className="content">{role.id !== 'exit-gate' && role.id !== 'entry-gate' && <div className="breadcrumb"><Link to={role.dashboard}>{translateLabel('Dashboard', language)}</Link><span>/</span><span>Overview</span></div>}<Outlet /></main><footer>APMC Digital Mandi Initiative <span>•</span> Prototype for requirement validation</footer></div>
    {confirmLogout && <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal" style={{ maxWidth: '420px' }}><button className="modal-close" onClick={() => setConfirmLogout(false)}><X size={19}/></button><div className="modal-pass-head"><div><p>APMC DIGITAL MANDI</p><h2>Logout</h2><span>Are you sure you want to logout from the APMC Digital Mandi Portal?</span></div></div><div className="modal-actions"><button className="button secondary" onClick={() => setConfirmLogout(false)}>Cancel</button><button className="button primary" onClick={confirmedLogout}><LogOut size={16}/> Logout</button></div></section></div>}
  </div>
}

function Dashboard({ role }) { const Icon = role.icon; return <section><div className="page-heading"><div><p className="eyebrow">{role.name}</p><h1>Good morning, APMC User</h1><p>Welcome to your operational workspace.</p></div><div className="date-chip">FY 2026–27 <span>Prototype</span></div></div><div className="welcome-card" style={{ '--accent': role.color }}><Icon size={28}/><div><h2>{role.focus}</h2><p>Your dashboard foundation is ready. Role-specific operational modules will be introduced in the next approved phase.</p></div></div><div className="kpi-grid">{['Today’s activity', 'Pending actions', 'System alerts', 'Recent updates'].map((title, index) => <article className="kpi" key={title}><p>{title}</p><strong>{index === 0 ? '—' : '0'}</strong><span>Mock data will be added with the relevant module.</span></article>)}</div><section className="foundation-note"><h2>Phase 1A foundation complete</h2><p>This role has an isolated dashboard route, protected access, responsive application layout, role-aware navigation, language selector, theme toggle, search shell, notifications, and logout.</p></section></section> }

function Utility({ type }) { return <main className="utility"><p className="eyebrow">{type === '404' ? 'Error 404' : 'Prototype utility'}</p><h1>{type === '404' ? 'That page is not in this mandi.' : 'Nothing to show yet.'}</h1><p>{type === '404' ? 'The address may be incorrect or unavailable in this prototype phase.' : 'This reusable empty state is ready for future business modules.'}</p><Link className="button primary" to="/login">Return to login</Link></main> }

const entryGateChildren = [
  { path: 'dashboard', element: <OperationsDashboard /> }, { path: 'new-entry', element: <NewEntry /> }, { path: 'logs', element: <EntryLogs /> }, { path: 'logs/:dmtId', element: <LogDetail /> }, { path: 'notifications', element: <EntryNotifications /> },
]
const exitGateChildren = [
  { path: 'dashboard', element: <ExitDashboard /> }, { path: 'exit-register', element: <ExitRegister /> }, { path: 'logs', element: <ExitLogs /> }, { path: 'logs/:entryId', element: <ExitLogDetail /> },
]
const traderChildren = [
  { path: 'dashboard', element: <TraderDashboard /> }, { path: 'truck-intimation', element: <TruckIntimation /> }, { path: 'billing', element: <Billing /> }, { path: 'invoices', element: <InvoiceHistory /> }, { path: 'local-purchase', element: <LocalPurchase /> }, { path: 'fees', element: <FeesSummary /> }, { path: 'products', element: <ProductManagement /> }, { path: 'payments', element: <Payments /> }, { path: 'receipts', element: <Navigate to="/trader/payments" replace /> }, { path: 'transactions', element: <TraderTransactionHistory /> }, { path: 'notifications', element: <Notifications /> },
]
const inspectorChildren = [
  { path: 'dashboard', element: <InspectorDashboard /> }, { path: 'field-visit', element: <FieldVisitsAndCases /> }, { path: 'daily-rates', element: <CommodityRates /> }, { path: 'reconciliation', element: <InspectorReconciliationDashboard /> }, { path: 'trader-master', element: <InspectorTraderMaster /> },
  { path: 'rate-history', element: <Navigate to="/inspector/daily-rates" replace /> }, { path: 'review-queue', element: <Navigate to="/inspector/field-visit?tab=cases" replace /> }, { path: 'history', element: <Navigate to="/inspector/field-visit?tab=history" replace /> },
]
const accountsChildren = [
  { path: 'dashboard', element: <AccountsDashboard /> }, { path: 'fee-ledger', element: <FeeLedger /> }, { path: 'manual-payment', element: <ManualPaymentEntry /> }, { path: 'receipts', element: <ReceiptManagement /> }, { path: 'monthly-closing', element: <MonthlyClosingReport /> }, { path: 'notifications', element: <AccountsNotifications /> },
  { path: 'reconciliation', element: <Navigate to="/accounts/fee-ledger" replace /> },
]
const managementChildren = [
  { path: 'dashboard', element: <ManagementDashboard /> }, { path: 'trader-approval', element: <TraderApproval /> }, { path: 'market-operations', element: <MarketOperations /> }, { path: 'trader-monitoring', element: <TraderMonitoring /> }, { path: 'inspection-monitoring', element: <InspectionMonitoring /> }, { path: 'financial-monitoring', element: <FinancialMonitoring /> }, { path: 'bank-reconciliation', element: <BankReconciliation /> }, { path: 'reports', element: <ManagementReports /> }, { path: 'circulars', element: <CircularsAndAnnouncements /> }, { path: 'notifications', element: <ManagementNotifications /> },
]
const superAdminChildren = [
  { path: 'dashboard', element: <SuperAdminDashboard /> }, { path: 'master/commodity', element: <CommodityMaster /> }, { path: 'master/market', element: <MarketMaster /> }, { path: 'master/gate', element: <GateMaster /> }, { path: 'master/vehicle', element: <VehicleMaster /> }, { path: 'master/trader-categories', element: <TraderCategoryMaster /> }, { path: 'master/payment-modes', element: <PaymentModeMaster /> }, { path: 'traders', element: <TraderManagementAdmin /> }, { path: 'fee-configuration', element: <FeeConfiguration /> }, { path: 'users', element: <UserRoleManagement /> }, { path: 'workflow-configuration', element: <WorkflowConfiguration /> }, { path: 'notification-logs', element: <NotificationLogs /> }, { path: 'languages', element: <LanguageManagement /> }, { path: 'audit-center', element: <AuditCenter /> }, { path: 'integrations', element: <ApiIntegrations /> }, { path: 'backup-recovery', element: <BackupRecovery /> }, { path: 'settings', element: <SystemSettings /> }, { path: 'announcements', element: <SystemAnnouncements /> },
]
const children = roles.map((role) => ({ path: role.id, element: <RequireRole roleId={role.id} />, children: role.id === 'entry-gate' ? entryGateChildren : role.id === 'exit-gate' ? exitGateChildren : role.id === 'trader' ? traderChildren : role.id === 'inspector' ? inspectorChildren : role.id === 'accounts' ? accountsChildren : role.id === 'management' ? managementChildren : role.id === 'super-admin' ? superAdminChildren : [{ path: 'dashboard', element: <Dashboard role={role} /> }] }))
export const router = createBrowserRouter([{ path: '/', element: <Navigate to="/login" replace /> }, { path: '/login', element: <Login /> }, { path: '/loading', element: <div className="utility"><p className="eyebrow">Loading</p><h1>Preparing your workspace</h1></div> }, { path: '/empty', element: <Utility type="empty" /> }, { element: <RequireAuth />, children: [{ element: <Shell />, children }] }, { path: '*', element: <Utility type="404" /> }])
