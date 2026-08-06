import { useState } from 'react'
import { Activity, BarChart3, Bell, Boxes, Building2, CheckCircle2, CreditCard, Database, DoorOpen, Download, Eye, Globe2, KeyRound, Lock, Megaphone, MessageSquare, Package, Percent, Plug, Search, Settings, ShieldCheck, Tags, Truck, Unlock, UserCog, Users, Workflow, X } from 'lucide-react'

export const superAdminOperationsNav = [
  { label: 'Dashboard', path: '/super-admin/dashboard', icon: BarChart3 },
  { label: 'Commodity Master', path: '/super-admin/master/commodity', icon: Package },
  { label: 'Market Master', path: '/super-admin/master/market', icon: Building2 },
  { label: 'Gate Master', path: '/super-admin/master/gate', icon: DoorOpen },
  { label: 'Vehicle Master', path: '/super-admin/master/vehicle', icon: Truck },
  { label: 'Trader Categories', path: '/super-admin/master/trader-categories', icon: Tags },
  { label: 'Payment Modes', path: '/super-admin/master/payment-modes', icon: CreditCard },
  { label: 'Trader Management', path: '/super-admin/traders', icon: Users },
  { label: 'Fee & Commission Configuration', path: '/super-admin/fee-configuration', icon: Percent },
  { label: 'User & Role Management', path: '/super-admin/users', icon: UserCog },
  { label: 'Workflow Configuration', path: '/super-admin/workflow-configuration', icon: Workflow },
  { label: 'Notification & Template Management', path: '/super-admin/templates', icon: MessageSquare },
  { label: 'Language Management', path: '/super-admin/languages', icon: Globe2 },
  { label: 'Audit Center', path: '/super-admin/audit-center', icon: ShieldCheck },
  { label: 'System Reports', path: '/super-admin/reports', icon: BarChart3 },
  { label: 'API & Integrations', path: '/super-admin/integrations', icon: Plug },
  { label: 'Backup & Recovery', path: '/super-admin/backup-recovery', icon: Database },
  { label: 'System Settings', path: '/super-admin/settings', icon: Settings },
  { label: 'Announcements', path: '/super-admin/announcements', icon: Megaphone },
  { label: 'License Management', path: '/super-admin/license', icon: KeyRound },
]

const currentAdmin = { name: 'Rohan Kulkarni', title: 'Super Administrator' }
const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
const nowStamp = () => { const d = new Date(); return { date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) } }

/* ---------------------------------------------------------------------- */
/* Self-contained mock data, kept narratively consistent with entities    */
/* already established across Entry/Exit/Trader/Inspector/Accounts/       */
/* Management (same trader names, gates, commodities, roles). This is     */
/* NOT a live shared store — editing those already-approved files to      */
/* subscribe to it was not authorized this phase. See deliverable notes.  */
/* ---------------------------------------------------------------------- */

let auditSeq = 5001
let auditRows = [
  { id: 'AL-5000', timestamp: '06 Aug 2026, 08:05 AM', user: 'Rohan Kulkarni', role: 'Super Admin', module: 'Master Data', action: 'Commodity Activated', oldValue: 'Inactive', newValue: 'Active', market: 'APMC Vashi Main Market', status: 'Success', ip: '10.20.4.101', browser: 'Chrome 126 / Windows', remarks: 'Dry Ginger reactivated for August trading.' },
  { id: 'AL-4999', timestamp: '05 Aug 2026, 05:40 PM', user: 'Rohan Kulkarni', role: 'Super Admin', module: 'Fee Configuration', action: 'New Fee Version Published', oldValue: 'v1 · 0.70% / 0.45%', newValue: 'v2 · 0.75% / 0.50%', market: 'APMC Vashi Main Market', status: 'Success', ip: '10.20.4.101', browser: 'Chrome 126 / Windows', remarks: 'Effective 01 Apr 2026, approved by market committee.' },
  { id: 'AL-4998', timestamp: '05 Aug 2026, 11:12 AM', user: 'Rohan Kulkarni', role: 'Super Admin', module: 'User Management', action: 'Password Reset', oldValue: '—', newValue: '—', market: '—', status: 'Success', ip: '10.20.4.101', browser: 'Chrome 126 / Windows', remarks: 'Reset for Meera Joshi on request.' },
  { id: 'AL-4997', timestamp: '04 Aug 2026, 03:30 PM', user: 'Rohan Kulkarni', role: 'Super Admin', module: 'Trader Management', action: 'Trader Created', oldValue: '—', newValue: 'Pending Approval', market: 'APMC Vashi Main Market', status: 'Success', ip: '10.20.4.101', browser: 'Chrome 126 / Windows', remarks: 'Konkan Spice Junction submitted for Management review.' },
  { id: 'AL-4996', timestamp: '02 Aug 2026, 10:00 AM', user: 'Rohan Kulkarni', role: 'Super Admin', module: 'System Settings', action: 'Session Timeout Updated', oldValue: '30 min', newValue: '20 min', market: '—', status: 'Success', ip: '10.20.4.101', browser: 'Chrome 126 / Windows', remarks: 'Tightened per security review.' },
]
function pushAudit(entry) { const stamp = nowStamp(); auditRows = [{ id: `AL-${auditSeq++}`, timestamp: `${stamp.date}, ${stamp.time}`, user: currentAdmin.name, role: 'Super Admin', ip: '10.20.4.101', browser: 'Chrome 126 / Windows', status: 'Success', ...entry }, ...auditRows] }

function makeMasterRow(fields) { const stamp = nowStamp(); return { id: `MD-${Math.random().toString(36).slice(2, 8)}`, status: 'Active', usedInTransactions: false, createdBy: currentAdmin.name, createdDate: stamp.date, ...fields } }

const masterConfigs = {
  commodity: {
    title: 'Commodity Master', icon: Package, singular: 'Commodity',
    fields: [{ key: 'name', label: 'Commodity Name' }, { key: 'category', label: 'Category', options: ['Dry Fruits', 'Spices'] }, { key: 'unit', label: 'Default Unit', options: ['Kg', 'Bags', 'Boxes'] }],
    seed: [
      makeMasterRow({ name: 'Cashew W320', category: 'Dry Fruits', unit: 'Kg', usedInTransactions: true }),
      makeMasterRow({ name: 'Black Pepper', category: 'Spices', unit: 'Kg', usedInTransactions: true }),
      makeMasterRow({ name: 'Cardamom', category: 'Spices', unit: 'Kg', usedInTransactions: true }),
      makeMasterRow({ name: 'Turmeric Fingers', category: 'Spices', unit: 'Kg', usedInTransactions: true }),
      makeMasterRow({ name: 'Almonds Mamra', category: 'Dry Fruits', unit: 'Bags', usedInTransactions: true }),
      makeMasterRow({ name: 'Raisins Green', category: 'Dry Fruits', unit: 'Kg', usedInTransactions: true }),
      makeMasterRow({ name: 'Pistachios Roasted', category: 'Dry Fruits', unit: 'Kg', usedInTransactions: false }),
      makeMasterRow({ name: 'Dry Ginger', category: 'Spices', unit: 'Kg', usedInTransactions: true }),
    ],
  },
  market: {
    title: 'Market Master', icon: Building2, singular: 'Market',
    fields: [{ key: 'name', label: 'Market Name' }, { key: 'location', label: 'Location' }, { key: 'category', label: 'Category', options: ['Dry Fruits & Spices', 'Grains', 'Vegetables'] }],
    seed: [makeMasterRow({ name: 'APMC Vashi Main Market', location: 'Vashi, Navi Mumbai', category: 'Dry Fruits & Spices', usedInTransactions: true })],
  },
  gate: {
    title: 'Gate Master', icon: DoorOpen, singular: 'Gate',
    fields: [{ key: 'code', label: 'Gate Code' }, { key: 'type', label: 'Gate Type', options: ['Entry', 'Exit'] }, { key: 'market', label: 'Market', options: ['APMC Vashi Main Market'] }],
    seed: [
      makeMasterRow({ code: 'GATE-02', type: 'Entry', market: 'APMC Vashi Main Market', usedInTransactions: true }),
      makeMasterRow({ code: 'GATE-01', type: 'Exit', market: 'APMC Vashi Main Market', usedInTransactions: true }),
      makeMasterRow({ code: 'GATE-03', type: 'Exit', market: 'APMC Vashi Main Market', usedInTransactions: true }),
      makeMasterRow({ code: 'GATE-04', type: 'Exit', market: 'APMC Vashi Main Market', usedInTransactions: true }),
    ],
  },
  vehicle: {
    title: 'Vehicle Master', icon: Truck, singular: 'Vehicle',
    fields: [{ key: 'number', label: 'Vehicle Number' }, { key: 'type', label: 'Vehicle Type', options: ['Goods Carrier / Truck', 'Mini Truck', 'Tempo'] }],
    seed: [
      makeMasterRow({ number: 'MH 43 BK 7812', type: 'Goods Carrier / Truck', usedInTransactions: true }),
      makeMasterRow({ number: 'MH 04 AN 5521', type: 'Goods Carrier / Truck', usedInTransactions: true }),
      makeMasterRow({ number: 'MH 43 CR 8407', type: 'Goods Carrier / Truck', usedInTransactions: true }),
      makeMasterRow({ number: 'MH 46 CL 2038', type: 'Mini Truck', usedInTransactions: true }),
      makeMasterRow({ number: 'MH 43 DD 1934', type: 'Tempo', usedInTransactions: false }),
    ],
  },
  category: {
    title: 'Trader Categories', icon: Tags, singular: 'Category',
    fields: [{ key: 'name', label: 'Category Name' }, { key: 'description', label: 'Description' }],
    seed: [
      makeMasterRow({ name: 'Licensed Trader · Dry Fruits', description: 'Traders licensed to deal in dry fruit commodities', usedInTransactions: true }),
      makeMasterRow({ name: 'Licensed Trader · Spices', description: 'Traders licensed to deal in spice commodities', usedInTransactions: true }),
    ],
  },
  paymentMode: {
    title: 'Payment Modes', icon: CreditCard, singular: 'Payment Mode',
    fields: [{ key: 'name', label: 'Mode Name' }, { key: 'type', label: 'Type', options: ['Digital / Auto-Reconciled', 'Manual Entry'] }],
    seed: [
      makeMasterRow({ name: 'ICICI QR', type: 'Digital / Auto-Reconciled', usedInTransactions: true }),
      makeMasterRow({ name: 'NEFT', type: 'Manual Entry', usedInTransactions: true }),
      makeMasterRow({ name: 'RTGS', type: 'Manual Entry', usedInTransactions: false }),
      makeMasterRow({ name: 'IMPS', type: 'Manual Entry', usedInTransactions: false }),
      makeMasterRow({ name: 'Cheque', type: 'Manual Entry', usedInTransactions: true }),
      makeMasterRow({ name: 'Offline Bank Transfer', type: 'Manual Entry', usedInTransactions: false }),
    ],
  },
}

let traders = [
  { id: 'TR-1', license: 'APMC/DF/2018/214', name: 'Shree Ganesh Dry Fruits', business: 'Shree Ganesh Dry Fruits', gstin: '27AAECS1234F1Z5', pan: 'AAECS1234F', mobile: '98765 43210', email: 'ganesh.dryfruits@example.com', market: 'APMC Vashi Main Market', shop: 'Shop A-124', category: 'Licensed Trader · Dry Fruits', address: 'Gala 12, APMC Dry Fruit Market, Vashi', status: 'Active', documents: ['License.pdf', 'GST Certificate.pdf'], userLogin: 'ganesh.trader', lastLogin: '05 Aug 2026, 09:15 AM' },
  { id: 'TR-2', license: 'APMC/SP/2020/088', name: 'Vardhman Spices', business: 'Vardhman Spices', gstin: '27AABCV5678G1Z2', pan: 'AABCV5678G', mobile: '98221 44567', email: 'vardhman.spices@example.com', market: 'APMC Vashi Main Market', shop: 'Shop B-018', category: 'Licensed Trader · Spices', address: 'Gala 5, APMC Spices Market, Vashi', status: 'Active', documents: ['License.pdf', 'GST Certificate.pdf'], userLogin: 'vardhman.trader', lastLogin: '05 Aug 2026, 09:28 AM' },
  { id: 'TR-3', license: 'APMC/DF/2015/097', name: 'Mahalaxmi Foods', business: 'Mahalaxmi Foods', gstin: '27AACFM9012H1Z8', pan: 'AACFM9012H', mobile: '90210 33218', email: 'mahalaxmi.foods@example.com', market: 'APMC Vashi Main Market', shop: 'Shop C-032', category: 'Licensed Trader · Dry Fruits', address: 'Gala 8, APMC Dry Fruit Market, Vashi', status: 'Active', documents: ['License.pdf'], userLogin: 'mahalaxmi.trader', lastLogin: '05 Aug 2026, 09:04 AM' },
  { id: 'TR-4', license: 'APMC/DF/2019/145', name: 'Konkan Cashew House', business: 'Konkan Cashew House', gstin: '27AADCK3456J1Z4', pan: 'AADCK3456J', mobile: '99870 12456', email: 'konkan.cashew@example.com', market: 'APMC Vashi Main Market', shop: 'Shop D-011', category: 'Licensed Trader · Dry Fruits', address: 'Gala 21, APMC Dry Fruit Market, Vashi', status: 'Active', documents: ['License.pdf', 'GST Certificate.pdf'], userLogin: 'konkan.trader', lastLogin: '05 Aug 2026, 08:39 AM' },
  { id: 'TR-5', license: 'APMC/SP/2021/063', name: 'Sindhu Spice Traders', business: 'Sindhu Spice Traders', gstin: '27AAFCS7890K1Z1', pan: 'AAFCS7890K', mobile: '98111 22334', email: 'sindhu.spices@example.com', market: 'APMC Vashi Main Market', shop: 'Shop A-206', category: 'Licensed Trader · Spices', address: 'Gala 3, APMC Spices Market, Vashi', status: 'Active', documents: ['License.pdf'], userLogin: 'sindhu.trader', lastLogin: '06 Aug 2026, 08:50 AM' },
  { id: 'TR-6', license: 'APMC/SP/2026/210', name: 'Konkan Spice Junction', business: 'Konkan Spice Junction Pvt Ltd', gstin: '27AAGCK1122L1Z9', pan: 'AAGCK1122L', mobile: '90112 65534', email: 'konkan.spicejunction@example.com', market: 'APMC Vashi Main Market', shop: 'Shop B-045', category: 'Licensed Trader · Spices', address: 'Gala 17, APMC Spices Market, Vashi', status: 'Pending Approval', documents: ['License Application.pdf'], userLogin: '—', lastLogin: '—' },
  { id: 'TR-7', license: 'APMC/DF/2026/198', name: 'Ratnagiri Dry Fruits Co.', business: 'Ratnagiri Dry Fruits Co.', gstin: '27AAHCR3344M1Z6', pan: 'AAHCR3344M', mobile: '90332 78812', email: 'ratnagiri.dryfruits@example.com', market: 'APMC Vashi Main Market', shop: 'Shop C-051', category: 'Licensed Trader · Dry Fruits', address: 'Gala 30, APMC Dry Fruit Market, Vashi', status: 'Approved by Management', documents: ['License.pdf', 'GST Certificate.pdf', 'PAN Card.pdf'], userLogin: '—', lastLogin: '—' },
]
const traderCategoryOptions = masterConfigs.category.seed.map((row) => row.name)
const marketOptions = masterConfigs.market.seed.map((row) => row.name)

let feeVersions = [
  { id: 'FEE-2026-002', marketFee: 0.75, governmentFee: 0.50, entryPassFee: 50, effectiveFrom: '01 Apr 2026', effectiveTo: '', version: 'v2', status: 'Active', remarks: 'Approved by market committee for FY 2026-27.' },
  { id: 'FEE-2025-001', marketFee: 0.70, governmentFee: 0.45, entryPassFee: 40, effectiveFrom: '01 Apr 2025', effectiveTo: '31 Mar 2026', version: 'v1', status: 'Superseded', remarks: 'Initial statutory rate for FY 2025-26.' },
]

const roleOptions = ['Entry Gate Officer', 'Exit Gate Officer', 'Trader', 'Inspector', 'Accounts Officer', 'Management', 'Super Admin']
let users = [
  { id: 'U-1', name: 'APMC User', role: 'Entry Gate Officer', market: 'APMC Vashi Main Market', gate: 'GATE-02', department: '—', status: 'Active', lastLogin: '06 Aug 2026, 09:00 AM' },
  { id: 'U-2', name: 'APMC User', role: 'Exit Gate Officer', market: 'APMC Vashi Main Market', gate: 'GATE-04', department: '—', status: 'Active', lastLogin: '06 Aug 2026, 10:20 AM' },
  { id: 'U-3', name: 'Shree Ganesh Dry Fruits', role: 'Trader', market: 'APMC Vashi Main Market', gate: '—', department: '—', status: 'Active', lastLogin: '05 Aug 2026, 09:15 AM' },
  { id: 'U-4', name: 'Vardhman Spices', role: 'Trader', market: 'APMC Vashi Main Market', gate: '—', department: '—', status: 'Active', lastLogin: '05 Aug 2026, 09:28 AM' },
  { id: 'U-5', name: 'Mahalaxmi Foods', role: 'Trader', market: 'APMC Vashi Main Market', gate: '—', department: '—', status: 'Active', lastLogin: '05 Aug 2026, 09:04 AM' },
  { id: 'U-6', name: 'Konkan Cashew House', role: 'Trader', market: 'APMC Vashi Main Market', gate: '—', department: '—', status: 'Active', lastLogin: '05 Aug 2026, 08:39 AM' },
  { id: 'U-7', name: 'Sindhu Spice Traders', role: 'Trader', market: 'APMC Vashi Main Market', gate: '—', department: '—', status: 'Active', lastLogin: '06 Aug 2026, 08:50 AM' },
  { id: 'U-8', name: 'Suresh Kadam', role: 'Inspector', market: 'APMC Vashi Main Market', gate: '—', department: 'Inspection', status: 'Active', lastLogin: '06 Aug 2026, 08:00 AM' },
  { id: 'U-9', name: 'Meera Joshi', role: 'Inspector', market: 'APMC Vashi Main Market', gate: '—', department: 'Inspection', status: 'Active', lastLogin: '06 Aug 2026, 08:30 AM' },
  { id: 'U-10', name: 'Vikram Patil', role: 'Inspector', market: 'APMC Vashi Main Market', gate: '—', department: 'Inspection', status: 'Locked', lastLogin: '04 Aug 2026, 11:00 AM' },
  { id: 'U-11', name: 'Priya Deshmukh', role: 'Accounts Officer', market: 'APMC Vashi Main Market', gate: '—', department: 'Accounts', status: 'Active', lastLogin: '06 Aug 2026, 11:05 AM' },
  { id: 'U-12', name: 'Anjali Rane', role: 'Management', market: 'APMC Vashi Main Market', gate: '—', department: 'Market Secretary Office', status: 'Active', lastLogin: '06 Aug 2026, 09:45 AM' },
  { id: 'U-13', name: 'Rohan Kulkarni', role: 'Super Admin', market: 'APMC Vashi Main Market', gate: '—', department: 'System Administration', status: 'Active', lastLogin: '06 Aug 2026, 08:05 AM' },
]
const loginHistorySeed = { 'U-9': [{ date: '06 Aug 2026', time: '08:30 AM', ip: '10.20.4.55', device: 'Chrome / Windows', result: 'Success' }, { date: '05 Aug 2026', time: '08:15 AM', ip: '10.20.4.55', device: 'Chrome / Windows', result: 'Success' }] }

const workflowRules = [
  { id: 'WF-1', title: 'Approval Rules', description: 'Trader onboarding requires Management approval before Super Admin activates login.', status: 'Enabled' },
  { id: 'WF-2', title: 'Reminder Rules', description: 'Send outstanding payment reminders every 3 days after due date.', status: 'Enabled' },
  { id: 'WF-3', title: 'Inspection Assignment Rules', description: 'Round-robin assignment across active inspectors by market.', status: 'Enabled' },
  { id: 'WF-4', title: 'Escalation Matrix', description: 'Cases pending review for more than 5 days auto-escalate to Management.', status: 'Enabled' },
  { id: 'WF-5', title: 'Payment Due Rules', description: 'Commission statements due within 10 days of month-end closing.', status: 'Enabled' },
  { id: 'WF-6', title: 'Notification Rules', description: 'Send SMS + Email for payment received, invoice generated and case escalated.', status: 'Enabled' },
  { id: 'WF-7', title: 'Auto Assignment', description: 'New random inspection cases auto-assign to the least-loaded inspector.', status: 'Disabled' },
]

const templates = [
  { id: 'TPL-1', name: 'Payment Received SMS', type: 'SMS', channel: 'Trader', status: 'Active', updated: '02 Aug 2026', body: 'Dear {{trader_name}}, payment of {{amount}} received against {{statement_number}}. - APMC Vashi' },
  { id: 'TPL-2', name: 'Invoice Generated Email', type: 'Email', channel: 'Trader', status: 'Active', updated: '28 Jul 2026', body: 'Dear {{trader_name}}, your invoice {{invoice_number}} for {{amount}} has been generated on {{date}}.' },
  { id: 'TPL-3', name: 'Case Escalated Push', type: 'Push Notification', channel: 'Management', status: 'Active', updated: '30 Jul 2026', body: 'Case {{case_id}} for {{trader_name}} has been escalated for review.' },
  { id: 'TPL-4', name: 'Digital Receipt', type: 'Receipt Template', channel: 'System', status: 'Active', updated: '15 Jul 2026', body: 'APMC Digital Mandi - Receipt {{receipt_number}} · {{trader_name}} · {{amount}} · {{payment_date}}' },
  { id: 'TPL-5', name: 'Tax Invoice', type: 'Invoice Template', channel: 'System', status: 'Active', updated: '15 Jul 2026', body: 'APMC Digital Mandi - Tax Invoice {{invoice_number}} · {{buyer_name}} · {{total_amount}}' },
  { id: 'TPL-6', name: 'Market Holiday Notice', type: 'Announcement Template', channel: 'All Roles', status: 'Active', updated: '20 Jul 2026', body: '{{market_name}} will remain closed on {{holiday_date}} for {{reason}}.' },
]

const languages = [
  { code: 'en', name: 'English', completion: 100, status: 'Active' },
  { code: 'hi', name: 'Hindi', completion: 92, status: 'Active' },
  { code: 'mr', name: 'Marathi', completion: 88, status: 'Active' },
]

const integrations = [
  { id: 'INT-1', name: 'ICICI Payment Gateway', category: 'Payment', health: 'Healthy', latency: '210 ms', lastSync: '06 Aug 2026, 11:05 AM', webhook: 'Active', apiKey: 'icic_live_••••••••4f2a' },
  { id: 'INT-2', name: 'SMS Gateway', category: 'Communication', health: 'Healthy', latency: '340 ms', lastSync: '06 Aug 2026, 11:05 AM', webhook: 'Active', apiKey: 'sms_live_••••••••90c1' },
  { id: 'INT-3', name: 'Email Service', category: 'Communication', health: 'Healthy', latency: '180 ms', lastSync: '06 Aug 2026, 10:40 AM', webhook: 'Active', apiKey: 'mail_live_••••••••77b3' },
  { id: 'INT-4', name: 'Government APIs (GST / e-Invoice)', category: 'Compliance', health: 'Degraded', latency: '1.2 s', lastSync: '05 Aug 2026, 06:00 PM', webhook: 'Inactive', apiKey: 'govt_live_••••••••e921' },
]

let backups = [
  { id: 'BK-1042', date: '06 Aug 2026, 02:00 AM', type: 'Scheduled', size: '2.4 GB', status: 'Success' },
  { id: 'BK-1041', date: '05 Aug 2026, 02:00 AM', type: 'Scheduled', size: '2.3 GB', status: 'Success' },
  { id: 'BK-1040', date: '04 Aug 2026, 02:00 AM', type: 'Scheduled', size: '2.3 GB', status: 'Success' },
  { id: 'BK-1039', date: '03 Aug 2026, 09:15 AM', type: 'Manual', size: '2.2 GB', status: 'Success' },
]

let announcements = [
  { id: 'SA-2026-014', title: 'Scheduled Maintenance Window', type: 'Maintenance Window', description: 'Portal will be unavailable for scheduled maintenance from 12:00 AM to 02:00 AM.', publishDate: '10 Aug 2026', expiryDate: '10 Aug 2026', status: 'Scheduled' },
  { id: 'SA-2026-013', title: 'Ganesh Chaturthi Market Holiday', type: 'Market Holiday', description: 'APMC Vashi market will remain closed on account of Ganesh Chaturthi.', publishDate: '04 Aug 2026', expiryDate: '27 Aug 2026', status: 'Published' },
]
const announcementTypes = ['Market Holiday', 'Maintenance Window', 'Emergency Notice', 'General Announcement']

let notifications = [
  { id: 'SN-1', title: 'Trader Approved by Management', message: 'Ratnagiri Dry Fruits Co. has been approved by Management. Activate login to complete onboarding.', date: '05 Aug 2026', time: '04:10 PM', read: false },
  { id: 'SN-2', title: 'Backup Completed', message: 'Scheduled backup BK-1042 completed successfully (2.4 GB).', date: '06 Aug 2026', time: '02:05 AM', read: false },
  { id: 'SN-3', title: 'API Latency Alert', message: 'Government APIs integration latency exceeded 1 second.', date: '05 Aug 2026', time: '06:05 PM', read: true },
  { id: 'SN-4', title: 'Fee Version Published', message: 'Fee version v2 (0.75% / 0.50%) is now active from 01 Apr 2026.', date: '05 Aug 2026', time: '05:40 PM', read: true },
]

const license = { version: 'v3.2.0', key: 'APMC-VASHI-2026-••••-••••-7841', expiry: '31 Mar 2027', storageUsed: '8.6 GB of 50 GB', totalUsers: users.length, modules: ['Entry Gate', 'Exit Gate', 'Trader Portal', 'Inspector', 'Accounts Officer', 'APMC Management', 'Super Admin Console'] }

/* ---------------------------------------------------------------------- */
/* Shared small helpers (per-file convention used throughout this portal) */
/* ---------------------------------------------------------------------- */

function Head({ title, description, children }) { return <div className="page-heading ops-head"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{children && <div className="page-actions">{children}</div>}</div> }
function PanelTitle({ title, note }) { return <div className="panel-title"><div><h2>{title}</h2><p>{note}</p></div></div> }
function Kpi({ label, value, note, tone = 'teal' }) { return <article className={`ops-kpi ${tone}`}><span>{label}</span><strong style={{ fontFamily: "'DM Sans', sans-serif" }}>{value}</strong><small>{note}</small></article> }
function Status({ children }) {
  const tone = ['Active', 'Success', 'Healthy', 'Enabled', 'Published', 'Approved by Management'].includes(children) ? { background: '#e3f4ea', color: '#1f7a52' }
    : ['Locked', 'Degraded', 'Inactive', 'Rejected'].includes(children) ? { background: '#fbe4e0', color: '#a4402c' }
    : ['Pending Approval', 'Scheduled', 'Info'].includes(children) ? { background: '#e3f0f4', color: '#29647a' }
    : { background: '#fff3d8', color: '#8a5d10' }
  return <span className="status" style={tone}>{children}</span>
}
function Field({ label, value, onChange, type = 'text', options, full = false, readOnly = false }) { return <label className="field" style={full ? { gridColumn: '1 / -1' } : undefined}><span>{label}</span>{options ? <select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select> : <input type={type} value={value} readOnly={readOnly} onChange={(event) => onChange?.(event.target.value)}/>}</label> }
function ConfigCard({ icon: Icon, title, note, status, onEdit }) { return <article className="panel" style={{ display: 'grid', gap: '.6rem' }}><div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '.6rem' }}><div style={{ display: 'flex', gap: '.6rem', alignItems: 'flex-start' }}><Icon size={19} style={{ color: '#15716e', marginTop: '.15rem' }}/><div><strong style={{ display: 'block', color: '#28484e', fontSize: '.88rem' }}>{title}</strong><span style={{ fontSize: '.76rem', color: '#718384' }}>{note}</span></div></div><Status>{status}</Status></div><button className="button secondary" style={{ justifySelf: 'start' }} onClick={onEdit}>Configure</button></article> }
function ScrollModal({ title, eyebrow, subtitle, close, children, actions, maxWidth = '760px' }) {
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><section className="pass-modal" style={{ maxWidth }}><button className="modal-close" onClick={close}><X size={19}/></button>
    <div className="modal-pass-head"><div><p>{eyebrow}</p><h2>{title}</h2><span>{subtitle}</span></div></div>
    <div style={{ padding: '0 1.4rem 1.4rem', display: 'grid', gap: '1rem' }}>{children}</div>
    <div className="modal-actions">{actions || <button className="button primary" onClick={close}>Close</button>}</div>
  </section></div>
}

/* ---------------------------------------------------------------------- */
/* 1. Dashboard                                                           */
/* ---------------------------------------------------------------------- */

export function SuperAdminDashboard() {
  const activeTraders = traders.filter((row) => row.status === 'Active').length
  const pendingApprovals = traders.filter((row) => row.status === 'Pending Approval' || row.status === 'Approved by Management').length
  const activeGates = masterConfigs.gate.seed.filter((row) => row.status === 'Active').length
  const activeCommodities = masterConfigs.commodity.seed.filter((row) => row.status === 'Active').length
  const recentAdminActivity = auditRows.slice(0, 5)
  const recentLogins = [...users].sort((a, b) => b.lastLogin.localeCompare(a.lastLogin)).slice(0, 5)
  return <section>
    <Head title="Super Admin Dashboard" description="System administration overview — configuration, users, and platform health."/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Total Users" value={String(users.length).padStart(2, '0')} note="Across all roles"/>
      <Kpi label="Active Traders" value={String(activeTraders).padStart(2, '0')} note="Onboarded and active"/>
      <Kpi label="Active Markets" value={String(masterConfigs.market.seed.filter((r) => r.status === 'Active').length).padStart(2, '0')} note="Configured markets"/>
      <Kpi label="Total Commodities" value={String(masterConfigs.commodity.seed.length).padStart(2, '0')} note={`${activeCommodities} active`}/>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginTop: '.75rem' }}>
      <Kpi label="Active Gates" value={String(activeGates).padStart(2, '0')} note="Entry + Exit gates"/>
      <Kpi label="Pending Trader Approvals" value={String(pendingApprovals).padStart(2, '0')} note="Awaiting Management or activation"/>
      <Kpi label="Active Sessions" value="09" note="Currently signed in"/>
      <Kpi label="Today's Transactions" value="14" note="Invoices generated today"/>
    </div>

    <div className="ops-grid">
      <article className="panel">
        <PanelTitle title="System Health" note="Live platform status"/>
        <div className="read-only"><span>Server Status</span><strong><Status>Healthy</Status></strong></div>
        <div className="read-only"><span>Database Status</span><strong><Status>Healthy</Status></strong></div>
        <div className="read-only"><span>API Status</span><strong><Status>Degraded</Status></strong></div>
      </article>
      <article className="panel">
        <PanelTitle title="System Alerts" note="Requires attention"/>
        <div className="alert warning"><span>Government APIs integration latency exceeded 1 second.</span></div>
        <div className="alert warning"><span>2 traders awaiting approval or login activation.</span></div>
      </article>
    </div>

    <div className="ops-grid">
      <article className="panel">
        <PanelTitle title="Recent Administrative Activities" note="Latest configuration and master data changes"/>
        <div className="timeline">{recentAdminActivity.map((row) => <div key={row.id}><i className="dot blue"/><strong>{row.action}</strong><span>{row.module} · {row.timestamp}</span></div>)}</div>
      </article>
      <article className="panel">
        <PanelTitle title="Recent Login Activities" note="Most recent sign-ins across roles"/>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>User</th><th>Role</th><th>Last Login</th></tr></thead><tbody>{recentLogins.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.role}</td><td>{row.lastLogin}</td></tr>)}</tbody></table></div>
      </article>
    </div>

    <article className="panel">
      <PanelTitle title="Pending Approval Requests" note="Trader onboarding awaiting Management review or login activation"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>License</th><th>Category</th><th>Status</th></tr></thead><tbody>{traders.filter((row) => row.status === 'Pending Approval' || row.status === 'Approved by Management').map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.license}</td><td>{row.category}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 2. Master Data Management (generic, reused across all six masters)     */
/* ---------------------------------------------------------------------- */

function MasterDataPanel({ configKey }) {
  const config = masterConfigs[configKey]
  const [rows, setRows] = useState(config.seed)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [editing, setEditing] = useState(null)
  const [historyRow, setHistoryRow] = useState(null)
  const filtered = rows.filter((row) => config.fields.some((f) => String(row[f.key] || '').toLowerCase().includes(search.toLowerCase())) && (statusFilter === 'All Statuses' || row.status === statusFilter))
  const toggleStatus = (row) => { setRows((current) => current.map((r) => r.id === row.id ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active' } : r)); pushAudit({ module: config.title, action: `${config.singular} ${row.status === 'Active' ? 'Deactivated' : 'Activated'}`, oldValue: row.status, newValue: row.status === 'Active' ? 'Inactive' : 'Active', market: 'APMC Vashi Main Market', remarks: row[config.fields[0].key] }) }
  const openNew = () => setEditing({ isNew: true, values: Object.fromEntries(config.fields.map((f) => [f.key, f.options ? f.options[0] : ''])) })
  const openEdit = (row) => setEditing({ isNew: false, id: row.id, values: Object.fromEntries(config.fields.map((f) => [f.key, row[f.key]])) })
  const save = () => {
    if (editing.isNew) { const row = makeMasterRow(editing.values); setRows((current) => [row, ...current]); pushAudit({ module: config.title, action: `${config.singular} Created`, oldValue: '—', newValue: editing.values[config.fields[0].key], market: 'APMC Vashi Main Market', remarks: `New ${config.singular.toLowerCase()} added.` }) }
    else { setRows((current) => current.map((r) => r.id === editing.id ? { ...r, ...editing.values } : r)); pushAudit({ module: config.title, action: `${config.singular} Updated`, oldValue: editing.id, newValue: editing.values[config.fields[0].key], market: 'APMC Vashi Main Market', remarks: `Details updated.` }) }
    setEditing(null)
  }
  return <section>
    <Head title={config.title} description={`Master reference data used across Entry Gate, Exit Gate, Trader, Inspector, Accounts Officer and Management. Deactivating hides it from new entries without affecting past transactions.`}><button className="button primary" onClick={openNew}><config.icon size={16}/> Add {config.singular}</button></Head>
    <article className="panel">
      <div className="filters">
        <label className="filter-search"><Search size={17}/><input placeholder={`Search ${config.title.toLowerCase()}`} value={search} onChange={(event) => setSearch(event.target.value)}/></label>
        <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All Statuses</option><option>Active</option><option>Inactive</option></select></label>
        <button className="button secondary" onClick={() => { setSearch(''); setStatusFilter('All Statuses') }}>Clear Filters</button>
        <button className="button secondary"><Download size={16}/> Export</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr>{config.fields.map((f) => <th key={f.key}>{f.label}</th>)}<th>Used In Transactions</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}>{config.fields.map((f) => <td key={f.key}>{row[f.key]}</td>)}<td>{row.usedInTransactions ? 'Yes' : 'No'}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="Edit" onClick={() => openEdit(row)}>Edit</button><button title={row.status === 'Active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(row)}>{row.status === 'Active' ? <Lock size={15}/> : <Unlock size={15}/>}</button><button title="Audit History" onClick={() => setHistoryRow(row)}><Eye size={15}/></button></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filtered.length} of {rows.length} records</span></div>
    </article>
    {editing && <ScrollModal eyebrow={`APMC SUPER ADMIN · ${config.title.toUpperCase()}`} title={editing.isNew ? `Add ${config.singular}` : `Edit ${config.singular}`} subtitle="Master data changes are audited and take effect immediately." close={() => setEditing(null)} actions={<><button className="button secondary" onClick={() => setEditing(null)}>Cancel</button><button className="button primary" onClick={save}>Save</button></>}>
      <div className="form-grid">{config.fields.map((f) => <Field key={f.key} label={f.label} value={editing.values[f.key]} options={f.options} onChange={(value) => setEditing((current) => ({ ...current, values: { ...current.values, [f.key]: value } }))}/>)}</div>
    </ScrollModal>}
    {historyRow && <ScrollModal eyebrow="AUDIT HISTORY" title={historyRow[config.fields[0].key]} subtitle={`Created by ${historyRow.createdBy} on ${historyRow.createdDate}`} close={() => setHistoryRow(null)}>
      <div className="timeline">{auditRows.filter((row) => row.remarks?.includes(historyRow[config.fields[0].key]) || row.newValue === historyRow[config.fields[0].key]).map((row) => <div key={row.id}><i className="dot blue"/><strong>{row.action}</strong><span>{row.user} · {row.timestamp}</span></div>)}{!auditRows.some((row) => row.remarks?.includes(historyRow[config.fields[0].key]) || row.newValue === historyRow[config.fields[0].key]) && <div><i className="dot blue"/><strong>Record created</strong><span>{historyRow.createdBy} · {historyRow.createdDate}</span></div>}</div>
    </ScrollModal>}
  </section>
}

export function CommodityMaster() { return <MasterDataPanel configKey="commodity"/> }
export function MarketMaster() { return <MasterDataPanel configKey="market"/> }
export function GateMaster() { return <MasterDataPanel configKey="gate"/> }
export function VehicleMaster() { return <MasterDataPanel configKey="vehicle"/> }
export function TraderCategoryMaster() { return <MasterDataPanel configKey="category"/> }
export function PaymentModeMaster() { return <MasterDataPanel configKey="paymentMode"/> }

/* ---------------------------------------------------------------------- */
/* 3. Trader Management                                                   */
/* ---------------------------------------------------------------------- */

const emptyTraderForm = () => ({ name: '', gstin: '', pan: '', mobile: '', email: '', market: marketOptions[0], shop: '', category: traderCategoryOptions[0], address: '' })

export function TraderManagementAdmin() {
  const [rows, setRows] = useState(traders)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(emptyTraderForm())
  const [errors, setErrors] = useState({})
  const [profile, setProfile] = useState(null)
  const [message, setMessage] = useState('')
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const filtered = rows.filter((row) => `${row.name} ${row.license} ${row.gstin}`.toLowerCase().includes(search.toLowerCase()) && (statusFilter === 'All Statuses' || row.status === statusFilter))
  const validate = () => { const next = {}; if (!form.name.trim()) next.name = 'Enter trader / business name.'; if (!form.gstin.trim()) next.gstin = 'Enter GSTIN.'; if (!form.mobile.trim()) next.mobile = 'Enter mobile number.'; return next }
  const createTrader = () => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const stamp = nowStamp()
    const row = { id: `TR-${rows.length + 1}`, license: `APMC/PENDING/${rows.length + 1}`, name: form.name.trim(), business: form.name.trim(), gstin: form.gstin.trim(), pan: form.pan.trim(), mobile: form.mobile.trim(), email: form.email.trim(), market: form.market, shop: form.shop.trim(), category: form.category, address: form.address.trim(), status: 'Pending Approval', documents: [], userLogin: '—', lastLogin: '—' }
    setRows((current) => [row, ...current]); traders = [row, ...traders]
    pushAudit({ module: 'Trader Management', action: 'Trader Created', oldValue: '—', newValue: 'Pending Approval', market: form.market, remarks: `${row.name} submitted for Management review.` })
    setMessage(`${row.name} created and sent for Management approval.`)
    setForm(emptyTraderForm()); setErrors({}); setCreating(false)
  }
  const setStatus = (row, status, remark) => { setRows((current) => current.map((r) => r.id === row.id ? { ...r, status } : r)); traders = traders.map((r) => r.id === row.id ? { ...r, status } : r); pushAudit({ module: 'Trader Management', action: remark, oldValue: row.status, newValue: status, market: row.market, remarks: row.name }) }
  const activateLogin = (row) => { const userLogin = `${row.name.split(' ')[0].toLowerCase()}.trader`; setRows((current) => current.map((r) => r.id === row.id ? { ...r, status: 'Active', userLogin } : r)); traders = traders.map((r) => r.id === row.id ? { ...r, status: 'Active', userLogin } : r); pushAudit({ module: 'Trader Management', action: 'Login Activated', oldValue: 'Approved by Management', newValue: 'Active', market: row.market, remarks: `${row.name} credentials issued.` }); setMessage(`Login activated for ${row.name}. Trader will receive portal credentials.`) }
  return <section>
    <Head title="Trader Management" description="Super Admin owns all trader master records. Management may only Approve, Reject, or Request Changes."><button className="button primary" onClick={() => setCreating(true)}><Users size={16}/> Add Trader</button></Head>
    {message && <div className="success-banner"><CheckCircle2 size={19}/> {message}</div>}
    <article className="panel">
      <div className="filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search trader, license or GSTIN" value={search} onChange={(event) => setSearch(event.target.value)}/></label>
        <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All Statuses</option><option>Active</option><option>Inactive</option><option>Pending Approval</option><option>Approved by Management</option></select></label>
        <button className="button secondary" onClick={() => { setSearch(''); setStatusFilter('All Statuses') }}>Clear Filters</button>
        <button className="button secondary"><Download size={16}/> Export</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>License</th><th>Market</th><th>Category</th><th>Status</th><th>User Login</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.license}</td><td>{row.market}</td><td>{row.category}</td><td><Status>{row.status}</Status></td><td>{row.userLogin}</td><td className="table-actions">
        <button title="View Profile" onClick={() => setProfile(row)}><Eye size={15}/></button>
        {row.status === 'Approved by Management' && <button className="link-button" onClick={() => activateLogin(row)}>Activate Login</button>}
        {row.status === 'Active' && <button title="Deactivate" onClick={() => setStatus(row, 'Inactive', 'Trader Deactivated')}><Lock size={15}/></button>}
        {row.status === 'Inactive' && <button title="Activate" onClick={() => setStatus(row, 'Active', 'Trader Activated')}><Unlock size={15}/></button>}
      </td></tr>)}</tbody></table></div>
    </article>
    {creating && <ScrollModal eyebrow="APMC SUPER ADMIN · ADD TRADER" title="Create New Trader" subtitle="New trader records are created as Pending Approval and routed to Management for review." close={() => setCreating(false)} actions={<><button className="button secondary" onClick={() => setCreating(false)}>Cancel</button><button className="button primary" onClick={createTrader}>Save &amp; Send for Approval</button></>}>
      <div className="form-grid">
        <Field label="Trader / Business Name *" value={form.name} onChange={(value) => update({ name: value })}/>
        {errors.name && <small className="field-error" style={{ gridColumn: '1 / -1', marginTop: '-.6rem' }}>{errors.name}</small>}
        <Field label="GSTIN *" value={form.gstin} onChange={(value) => update({ gstin: value })}/>
        <Field label="PAN" value={form.pan} onChange={(value) => update({ pan: value })}/>
        <Field label="Mobile *" value={form.mobile} onChange={(value) => update({ mobile: value })}/>
        <Field label="Email" value={form.email} onChange={(value) => update({ email: value })}/>
        <Field label="Market" value={form.market} options={marketOptions} onChange={(value) => update({ market: value })}/>
        <Field label="Shop Number" value={form.shop} onChange={(value) => update({ shop: value })}/>
        <Field label="Category" value={form.category} options={traderCategoryOptions} onChange={(value) => update({ category: value })}/>
        <Field label="Address" value={form.address} onChange={(value) => update({ address: value })} full/>
      </div>
    </ScrollModal>}
    {profile && <ScrollModal eyebrow="APMC SUPER ADMIN · TRADER PROFILE" title={profile.name} subtitle={`${profile.license} · ${profile.category}`} close={() => setProfile(null)}>
      <div className="verification-groups">
        <section className="verify-group"><h3>Business Information</h3><div className="read-only"><span>Business Name</span><strong>{profile.business}</strong></div><div className="read-only"><span>GSTIN</span><strong>{profile.gstin}</strong></div><div className="read-only"><span>PAN</span><strong>{profile.pan}</strong></div><div className="read-only"><span>Address</span><strong>{profile.address}</strong></div></section>
        <section className="verify-group"><h3>Contact &amp; Access</h3><div className="read-only"><span>Mobile</span><strong>{profile.mobile}</strong></div><div className="read-only"><span>Email</span><strong>{profile.email || '—'}</strong></div><div className="read-only"><span>User Login</span><strong>{profile.userLogin}</strong></div><div className="read-only"><span>Last Login</span><strong>{profile.lastLogin}</strong></div></section>
      </div>
      <article className="panel"><PanelTitle title="Market Assignment" note="Read-only"/><div className="read-only"><span>Market</span><strong>{profile.market}</strong></div><div className="read-only"><span>Shop Number</span><strong>{profile.shop}</strong></div><div className="read-only"><span>Category</span><strong>{profile.category}</strong></div></article>
      <article className="panel"><PanelTitle title="Documents" note="Uploaded during onboarding"/>{profile.documents.length ? profile.documents.map((doc) => <div className="document-row" key={doc}><span><strong>{doc}</strong></span></div>) : <p className="muted">No documents uploaded yet.</p>}</article>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 4. Fee & Commission Configuration                                      */
/* ---------------------------------------------------------------------- */

export function FeeConfiguration() {
  const [versions, setVersions] = useState(feeVersions)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ marketFee: '0.75', governmentFee: '0.50', entryPassFee: '50', effectiveFrom: '', remarks: '' })
  const [message, setMessage] = useState('')
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const publish = () => {
    const nextVersionNo = versions.length + 1
    const updated = versions.map((row) => row.status === 'Active' ? { ...row, status: 'Superseded', effectiveTo: form.effectiveFrom ? new Date(form.effectiveFrom).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : row.effectiveTo } : row)
    const entry = { id: `FEE-2026-${String(nextVersionNo).padStart(3, '0')}`, marketFee: Number(form.marketFee), governmentFee: Number(form.governmentFee), entryPassFee: Number(form.entryPassFee), effectiveFrom: form.effectiveFrom ? new Date(form.effectiveFrom).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : nowStamp().date, effectiveTo: '', version: `v${nextVersionNo}`, status: 'Active', remarks: form.remarks.trim() }
    feeVersions = [entry, ...updated]; setVersions(feeVersions)
    pushAudit({ module: 'Fee Configuration', action: 'New Fee Version Published', oldValue: versions.find((row) => row.status === 'Active')?.version || '—', newValue: `${entry.version} · ${entry.marketFee}% / ${entry.governmentFee}%`, market: 'APMC Vashi Main Market', remarks: entry.remarks })
    setMessage('New fee version published. Past invoices are unaffected and continue to reflect the rate active at the time they were generated.')
    setCreating(false)
  }
  const active = versions.find((row) => row.status === 'Active')
  return <section>
    <Head title="Fee & Commission Configuration" description="Statutory market fee, government fee and entry pass fee, versioned by effective date."><button className="button primary" onClick={() => setCreating(true)}><Percent size={16}/> New Fee Version</button></Head>
    {message && <div className="success-banner"><CheckCircle2 size={19}/> {message}</div>}
    {active && <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Active Market Fee" value={`${active.marketFee}%`} note={`Since ${active.effectiveFrom}`}/>
      <Kpi label="Active Government Fee" value={`${active.governmentFee}%`} note={`Since ${active.effectiveFrom}`}/>
      <Kpi label="Entry Pass Fee" value={money(active.entryPassFee)} note="Per vehicle"/>
      <Kpi label="Current Version" value={active.version} note="Active configuration"/>
    </div>}
    <article className="panel">
      <PanelTitle title="Fee Version History" note="Complete history — past invoices never change after a fee update"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Version</th><th>Market Fee %</th><th>Government Fee %</th><th>Entry Pass Fee</th><th>Effective From</th><th>Effective To</th><th>Remarks</th><th>Status</th></tr></thead><tbody>{versions.map((row) => <tr key={row.id}><td>{row.version}</td><td>{row.marketFee}%</td><td>{row.governmentFee}%</td><td>{money(row.entryPassFee)}</td><td>{row.effectiveFrom}</td><td>{row.effectiveTo || '—'}</td><td>{row.remarks}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>
    {creating && <ScrollModal eyebrow="APMC SUPER ADMIN · FEE CONFIGURATION" title="Publish New Fee Version" subtitle="Takes effect from the selected date. The current active version is automatically superseded." close={() => setCreating(false)} actions={<><button className="button secondary" onClick={() => setCreating(false)}>Cancel</button><button className="button primary" onClick={publish}>Publish</button></>}>
      <div className="form-grid">
        <Field label="Market Fee %" type="number" value={form.marketFee} onChange={(value) => update({ marketFee: value })}/>
        <Field label="Government Fee %" type="number" value={form.governmentFee} onChange={(value) => update({ governmentFee: value })}/>
        <Field label="Entry Pass Fee" type="number" value={form.entryPassFee} onChange={(value) => update({ entryPassFee: value })}/>
        <Field label="Effective From" type="date" value={form.effectiveFrom} onChange={(value) => update({ effectiveFrom: value })}/>
        <label className="field" style={{ gridColumn: '1 / -1' }}><span>Remarks</span><textarea value={form.remarks} onChange={(event) => update({ remarks: event.target.value })} placeholder="Reason for the fee update"/></label>
      </div>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 5. User & Role Management                                              */
/* ---------------------------------------------------------------------- */

export function UserRoleManagement() {
  const [rows, setRows] = useState(users)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('All Roles')
  const [message, setMessage] = useState('')
  const [historyUser, setHistoryUser] = useState(null)
  const filtered = rows.filter((row) => row.name.toLowerCase().includes(search.toLowerCase()) && (role === 'All Roles' || row.role === role))
  const setUserStatus = (row, status, action) => { setRows((current) => current.map((r) => r.id === row.id ? { ...r, status } : r)); users = users.map((r) => r.id === row.id ? { ...r, status } : r); pushAudit({ module: 'User Management', action, oldValue: row.status, newValue: status, market: row.market, remarks: row.name }) }
  const resetPassword = (row) => { pushAudit({ module: 'User Management', action: 'Password Reset', oldValue: '—', newValue: '—', market: row.market, remarks: `Reset for ${row.name}.` }); setMessage(`Password reset link sent to ${row.name}.`) }
  return <section>
    <Head title="User & Role Management" description="Manage all portal users across every role."/>
    {message && <div className="success-banner"><CheckCircle2 size={19}/> {message}</div>}
    <article className="panel">
      <div className="filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search user" value={search} onChange={(event) => setSearch(event.target.value)}/></label>
        <label>Role<select value={role} onChange={(event) => setRole(event.target.value)}><option>All Roles</option>{roleOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
        <button className="button secondary" onClick={() => { setSearch(''); setRole('All Roles') }}>Clear Filters</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>User</th><th>Role</th><th>Market</th><th>Gate</th><th>Department</th><th>Status</th><th>Last Login</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.role}</td><td>{row.market}</td><td>{row.gate}</td><td>{row.department}</td><td><Status>{row.status}</Status></td><td>{row.lastLogin}</td><td className="table-actions">
        <button title="Reset Password" onClick={() => resetPassword(row)}>Reset</button>
        {row.status === 'Locked' ? <button title="Unlock User" onClick={() => setUserStatus(row, 'Active', 'User Unlocked')}><Unlock size={15}/></button> : <button title="Lock User" onClick={() => setUserStatus(row, 'Locked', 'User Locked')}><Lock size={15}/></button>}
        {row.status !== 'Inactive' ? <button title="Deactivate" onClick={() => setUserStatus(row, 'Inactive', 'User Deactivated')}>Deactivate</button> : <button title="Activate" onClick={() => setUserStatus(row, 'Active', 'User Activated')}>Activate</button>}
        <button title="Login History" onClick={() => setHistoryUser(row)}><Eye size={15}/></button>
      </td></tr>)}</tbody></table></div>
    </article>
    {historyUser && <ScrollModal eyebrow="LOGIN HISTORY" title={historyUser.name} subtitle={`${historyUser.role} · ${historyUser.department !== '—' ? historyUser.department : historyUser.market}`} close={() => setHistoryUser(null)}>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Time</th><th>IP Address</th><th>Device</th><th>Result</th></tr></thead><tbody>{(loginHistorySeed[historyUser.id] || [{ date: historyUser.lastLogin.split(', ')[0], time: historyUser.lastLogin.split(', ')[1], ip: '10.20.4.55', device: 'Chrome / Windows', result: 'Success' }]).map((row, index) => <tr key={index}><td>{row.date}</td><td>{row.time}</td><td>{row.ip}</td><td>{row.device}</td><td><Status>{row.result}</Status></td></tr>)}</tbody></table></div>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 6. Workflow Configuration                                              */
/* ---------------------------------------------------------------------- */

export function WorkflowConfiguration() {
  const [rows, setRows] = useState(workflowRules)
  const [editing, setEditing] = useState(null)
  const toggle = (row) => { setRows((current) => current.map((r) => r.id === row.id ? { ...r, status: r.status === 'Enabled' ? 'Disabled' : 'Enabled' } : r)); pushAudit({ module: 'Workflow Configuration', action: `${row.title} ${row.status === 'Enabled' ? 'Disabled' : 'Enabled'}`, oldValue: row.status, newValue: row.status === 'Enabled' ? 'Disabled' : 'Enabled', market: 'APMC Vashi Main Market', remarks: row.title }); setEditing(null) }
  return <section>
    <Head title="Workflow Configuration" description="Configure approval, escalation, reminder and assignment rules — no coding required."/>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '.9rem' }}>{rows.map((row) => <ConfigCard key={row.id} icon={Workflow} title={row.title} note={row.description} status={row.status} onEdit={() => setEditing(row)}/>)}</div>
    {editing && <ScrollModal eyebrow="WORKFLOW CONFIGURATION" title={editing.title} subtitle={editing.description} close={() => setEditing(null)} actions={<><button className="button secondary" onClick={() => setEditing(null)}>Cancel</button><button className="button primary" onClick={() => toggle(editing)}>{editing.status === 'Enabled' ? 'Disable Rule' : 'Enable Rule'}</button></>}>
      <div className="read-only"><span>Current Status</span><strong><Status>{editing.status}</Status></strong></div>
      <p className="muted">Detailed rule parameters (thresholds, recipients, escalation levels) are configured here in the full system. This prototype demonstrates the enable/disable toggle and audit trail.</p>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 7. Notification & Template Management                                  */
/* ---------------------------------------------------------------------- */

export function TemplateManagement() {
  const [preview, setPreview] = useState(null)
  return <section>
    <Head title="Notification & Template Management" description="Manage SMS, Email, Push, Receipt, Invoice and Announcement templates."/>
    <article className="panel">
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Template Name</th><th>Type</th><th>Channel</th><th>Status</th><th>Last Updated</th><th>Actions</th></tr></thead><tbody>{templates.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.type}</td><td>{row.channel}</td><td><Status>{row.status}</Status></td><td>{row.updated}</td><td className="table-actions"><button title="Preview" onClick={() => setPreview(row)}><Eye size={15}/></button><button title="Edit">Edit</button><button title="Version History">History</button></td></tr>)}</tbody></table></div>
    </article>
    {preview && <ScrollModal eyebrow="TEMPLATE PREVIEW" title={preview.name} subtitle={`${preview.type} · ${preview.channel}`} close={() => setPreview(null)}>
      <div className="read-only" style={{ whiteSpace: 'pre-wrap' }}><span>Template Body</span><strong>{preview.body}</strong></div>
      <p className="muted">Variables such as {'{{trader_name}}'} are replaced automatically when the notification is sent.</p>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 8. Language Management                                                 */
/* ---------------------------------------------------------------------- */

export function LanguageManagement() {
  return <section>
    <Head title="Language Management" description="Manage portal translations for English, Hindi and Marathi."/>
    <article className="panel">
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Language</th><th>Code</th><th>Translation Completion</th><th>Status</th><th>Actions</th></tr></thead><tbody>{languages.map((row) => <tr key={row.code}><td>{row.name}</td><td>{row.code.toUpperCase()}</td><td>{row.completion}%</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="Edit Labels">Edit Labels</button><button title="Import">Import</button><button title="Export"><Download size={15}/></button><button title="Preview"><Eye size={15}/></button></td></tr>)}</tbody></table></div>
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 9. Audit Center                                                        */
/* ---------------------------------------------------------------------- */

const auditModules = [...new Set(auditRows.map((row) => row.module))]

export function AuditCenter() {
  const [filters, setFilters] = useState({ date: '', user: 'All Users', module: 'All Modules', status: 'All Statuses', search: '' })
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const filtered = auditRows.filter((row) => (!filters.date || row.timestamp.startsWith(filters.date)) && (filters.user === 'All Users' || row.user === filters.user) && (filters.module === 'All Modules' || row.module === filters.module) && (filters.status === 'All Statuses' || row.status === filters.status) && `${row.action} ${row.remarks}`.toLowerCase().includes(filters.search.toLowerCase()))
  const clear = () => setFilters({ date: '', user: 'All Users', module: 'All Modules', status: 'All Statuses', search: '' })
  const uniqueUsers = [...new Set(auditRows.map((row) => row.user))]
  return <section>
    <Head title="Audit Center" description="One complete, immutable audit log across the entire portal."><button className="button secondary"><Download size={16}/> Export</button></Head>
    <article className="panel">
      <div className="filters extended-filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search action or remarks" value={filters.search} onChange={(event) => change('search', event.target.value)}/></label>
        <label>Date<input type="date" onChange={(event) => change('date', event.target.value ? new Date(event.target.value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '')}/></label>
        <label>User<select value={filters.user} onChange={(event) => change('user', event.target.value)}><option>All Users</option>{uniqueUsers.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label>Module<select value={filters.module} onChange={(event) => change('module', event.target.value)}><option>All Modules</option>{auditModules.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label>Status<select value={filters.status} onChange={(event) => change('status', event.target.value)}><option>All Statuses</option><option>Success</option><option>Failed</option></select></label>
        <button className="button secondary" onClick={clear}>Clear Filters</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Timestamp</th><th>User</th><th>Role</th><th>Module</th><th>Action</th><th>Old Value</th><th>New Value</th><th>IP Address</th><th>Browser</th><th>Status</th><th>Remarks</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.timestamp}</td><td>{row.user}</td><td>{row.role}</td><td>{row.module}</td><td>{row.action}</td><td>{row.oldValue}</td><td>{row.newValue}</td><td>{row.ip}</td><td>{row.browser}</td><td><Status>{row.status}</Status></td><td>{row.remarks}</td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filtered.length} of {auditRows.length} audit records</span></div>
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 10. System Reports                                                     */
/* ---------------------------------------------------------------------- */

const systemReportTypes = [['user', 'User Report'], ['role', 'Role Report'], ['config', 'Configuration Report'], ['audit', 'Audit Report'], ['usage', 'System Usage Report'], ['login', 'Login Report'], ['master', 'Master Data Report']]

export function SystemReports() {
  const [report, setReport] = useState('user')
  const exportFile = (format) => { const file = new Blob([`APMC Digital Mandi - ${systemReportTypes.find(([key]) => key === report)[1]}\nGenerated ${new Date().toISOString()}`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${report}-report.${format}`; link.click(); URL.revokeObjectURL(link.href) }
  return <section>
    <Head title="System Reports" description="Administrative reports only — no business/financial dashboards."><button className="button secondary" onClick={() => exportFile('pdf')}><Download size={16}/> PDF</button><button className="button secondary" onClick={() => exportFile('xlsx')}><Download size={16}/> Excel</button><button className="button secondary" onClick={() => exportFile('csv')}><Download size={16}/> CSV</button></Head>
    <article className="panel">
      <div className="filters">{systemReportTypes.map(([key, label]) => <button key={key} className={`button ${report === key ? 'primary' : 'secondary'}`} onClick={() => setReport(key)}>{label}</button>)}</div>
      {report === 'user' && <div className="table-wrap"><table className="data-table"><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Last Login</th></tr></thead><tbody>{users.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.role}</td><td><Status>{row.status}</Status></td><td>{row.lastLogin}</td></tr>)}</tbody></table></div>}
      {report === 'role' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Role</th><th>User Count</th></tr></thead><tbody>{roleOptions.map((role) => <tr key={role}><td>{role}</td><td>{users.filter((row) => row.role === role).length}</td></tr>)}</tbody></table></div>}
      {report === 'config' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Configuration Item</th><th>Current Value</th></tr></thead><tbody><tr><td>Active Fee Version</td><td>{feeVersions.find((row) => row.status === 'Active')?.version}</td></tr><tr><td>Enabled Workflow Rules</td><td>{workflowRules.filter((row) => row.status === 'Enabled').length} of {workflowRules.length}</td></tr><tr><td>Active Languages</td><td>{languages.filter((row) => row.status === 'Active').length}</td></tr></tbody></table></div>}
      {report === 'audit' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Timestamp</th><th>Module</th><th>Action</th><th>User</th></tr></thead><tbody>{auditRows.slice(0, 10).map((row) => <tr key={row.id}><td>{row.timestamp}</td><td>{row.module}</td><td>{row.action}</td><td>{row.user}</td></tr>)}</tbody></table></div>}
      {report === 'usage' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Metric</th><th>Value</th></tr></thead><tbody><tr><td>Total Users</td><td>{users.length}</td></tr><tr><td>Active Sessions</td><td>09</td></tr><tr><td>Today's Transactions</td><td>14</td></tr><tr><td>Storage Used</td><td>{license.storageUsed}</td></tr></tbody></table></div>}
      {report === 'login' && <div className="table-wrap"><table className="data-table"><thead><tr><th>User</th><th>Role</th><th>Last Login</th><th>Status</th></tr></thead><tbody>{users.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.role}</td><td>{row.lastLogin}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>}
      {report === 'master' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Master</th><th>Total Records</th><th>Active</th></tr></thead><tbody>{Object.entries(masterConfigs).map(([key, config]) => <tr key={key}><td>{config.title}</td><td>{config.seed.length}</td><td>{config.seed.filter((row) => row.status === 'Active').length}</td></tr>)}</tbody></table></div>}
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 11. API & Integrations                                                 */
/* ---------------------------------------------------------------------- */

export function ApiIntegrations() {
  const [reveal, setReveal] = useState(null)
  return <section>
    <Head title="API & Integrations" description="External service connections and their live health."/>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '.9rem' }}>{integrations.map((row) => <article className="panel" key={row.id} style={{ display: 'grid', gap: '.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}><div><strong style={{ display: 'block', color: '#28484e', fontSize: '.9rem' }}>{row.name}</strong><small style={{ color: '#718384' }}>{row.category}</small></div><Status>{row.health}</Status></div>
      <div className="read-only"><span>Latency</span><strong>{row.latency}</strong></div>
      <div className="read-only"><span>Last Sync</span><strong>{row.lastSync}</strong></div>
      <div className="read-only"><span>Webhook Status</span><strong>{row.webhook}</strong></div>
      <button className="button secondary" style={{ justifySelf: 'start' }} onClick={() => setReveal(row)}><KeyRound size={14}/> View API Key</button>
    </article>)}</div>
    {reveal && <ScrollModal eyebrow="API KEY" title={reveal.name} subtitle="Masked for security — regenerate from the live production console." close={() => setReveal(null)}>
      <div className="read-only"><span>API Key</span><strong>{reveal.apiKey}</strong></div>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 12. Backup & Recovery                                                  */
/* ---------------------------------------------------------------------- */

export function BackupRecovery() {
  const [rows, setRows] = useState(backups)
  const [message, setMessage] = useState('')
  const runBackup = () => { const stamp = nowStamp(); const entry = { id: `BK-${1043 + rows.length - backups.length}`, date: `${stamp.date}, ${stamp.time}`, type: 'Manual', size: '2.4 GB', status: 'Success' }; backups = [entry, ...backups]; setRows(backups); pushAudit({ module: 'Backup & Recovery', action: 'Manual Backup Triggered', oldValue: '—', newValue: entry.id, market: '—', remarks: 'Manual backup completed successfully.' }); setMessage(`Manual backup ${entry.id} completed successfully.`) }
  return <section>
    <Head title="Backup & Recovery" description="Scheduled and manual backups, retention and restore."><button className="button primary" onClick={runBackup}><Database size={16}/> Run Manual Backup</button></Head>
    {message && <div className="success-banner"><CheckCircle2 size={19}/> {message}</div>}
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
      <Kpi label="Last Backup Status" value="Success" note={rows[0]?.date}/>
      <Kpi label="Retention Policy" value="30 Days" note="Rolling daily backups"/>
      <Kpi label="Storage Used" value={license.storageUsed} note="Of allocated quota"/>
    </div>
    <article className="panel">
      <PanelTitle title="Backup History" note="Most recent first"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Backup ID</th><th>Date</th><th>Type</th><th>Size</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.date}</td><td>{row.type}</td><td>{row.size}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="Restore">Restore</button></td></tr>)}</tbody></table></div>
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 13. System Settings                                                    */
/* ---------------------------------------------------------------------- */

export function SystemSettings() {
  const [form, setForm] = useState({ portalName: 'APMC Digital Mandi', timezone: 'Asia/Kolkata (IST)', currency: 'INR (₹)', financialYear: 'April – March', sessionTimeout: '20', minPasswordLength: '8', mfa: 'Enabled' })
  const [message, setMessage] = useState('')
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const save = () => { pushAudit({ module: 'System Settings', action: 'Settings Updated', oldValue: '—', newValue: '—', market: '—', remarks: 'Portal configuration saved.' }); setMessage('System settings saved successfully.') }
  return <section>
    <Head title="System Settings" description="Portal branding, localization and security configuration."/>
    {message && <div className="success-banner"><CheckCircle2 size={19}/> {message}</div>}
    <section className="ops-section">
      <div className="form-grid">
        <Field label="Portal Name" value={form.portalName} onChange={(value) => update({ portalName: value })}/>
        <Field label="Timezone" value={form.timezone} readOnly/>
        <Field label="Currency" value={form.currency} readOnly/>
        <Field label="Financial Year" value={form.financialYear} readOnly/>
        <Field label="Session Timeout (minutes)" type="number" value={form.sessionTimeout} onChange={(value) => update({ sessionTimeout: value })}/>
        <Field label="Minimum Password Length" type="number" value={form.minPasswordLength} onChange={(value) => update({ minPasswordLength: value })}/>
        <Field label="Multi-factor Authentication" value={form.mfa} options={['Enabled', 'Disabled']} onChange={(value) => update({ mfa: value })}/>
        <label className="field"><span>Logo &amp; Branding</span><div className="document-actions"><button className="button secondary" type="button">Upload Logo</button><span>PNG or SVG, max 2 MB</span></div></label>
      </div>
    </section>
    <div className="page-actions" style={{ justifyContent: 'flex-end' }}><button className="button primary" onClick={save}>Save Settings</button></div>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 14. Announcements                                                      */
/* ---------------------------------------------------------------------- */

const emptyAnnouncement = () => ({ title: '', type: announcementTypes[0], description: '', publishDate: '', expiryDate: '' })

export function SystemAnnouncements() {
  const [rows, setRows] = useState(announcements)
  const [form, setForm] = useState(emptyAnnouncement())
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const validate = () => { const next = {}; if (!form.title.trim()) next.title = 'Enter a title.'; if (!form.description.trim()) next.description = 'Enter a description.'; if (!form.publishDate) next.publishDate = 'Select a publish date.'; return next }
  const publish = (status) => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const entry = { id: `SA-2026-${String(rows.length + 15).padStart(3, '0')}`, ...form, publishDate: new Date(form.publishDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), expiryDate: form.expiryDate ? new Date(form.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '', status }
    announcements = [entry, ...announcements]; setRows(announcements)
    pushAudit({ module: 'Announcements', action: `Announcement ${status}`, oldValue: '—', newValue: entry.title, market: '—', remarks: entry.type })
    setMessage(`Announcement ${status.toLowerCase()}.`)
    setForm(emptyAnnouncement()); setErrors({})
  }
  return <section>
    <Head title="Announcements" description="System-wide notices — market holidays, maintenance windows and emergency alerts."/>
    {message && <div className="success-banner"><CheckCircle2 size={19}/> {message}</div>}
    <section className="ops-section">
      <div className="form-grid">
        <label className="field" style={{ gridColumn: '1 / -1' }}><span>Title *</span><input value={form.title} onChange={(event) => update({ title: event.target.value })} placeholder="Scheduled Maintenance Window"/>{errors.title && <small className="field-error">{errors.title}</small>}</label>
        <Field label="Type" value={form.type} options={announcementTypes} onChange={(value) => update({ type: value })}/>
        <Field label="Publish Date *" type="date" value={form.publishDate} onChange={(value) => update({ publishDate: value })}/>
        <Field label="Expiry Date (optional)" type="date" value={form.expiryDate} onChange={(value) => update({ expiryDate: value })}/>
        <label className="field" style={{ gridColumn: '1 / -1' }}><span>Description *</span><textarea value={form.description} onChange={(event) => update({ description: event.target.value })}/>{errors.description && <small className="field-error">{errors.description}</small>}</label>
      </div>
    </section>
    <div className="page-actions" style={{ justifyContent: 'flex-end' }}>
      <button className="button secondary" onClick={() => publish('Scheduled')}>Schedule</button>
      <button className="button primary" onClick={() => publish('Published')}><Megaphone size={18}/> Publish</button>
    </div>
    <article className="panel" style={{ marginTop: '1rem' }}>
      <PanelTitle title="Announcements" note="Most recent first"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Announcement No.</th><th>Title</th><th>Type</th><th>Publish Date</th><th>Expiry Date</th><th>Status</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.title}</td><td>{row.type}</td><td>{row.publishDate}</td><td>{row.expiryDate || '—'}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* 15. License Management                                                 */
/* ---------------------------------------------------------------------- */

export function LicenseManagement() {
  return <section>
    <Head title="License Management" description="Current license, usage and enabled modules."/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Current Version" value={license.version} note="Deployed build"/>
      <Kpi label="License Expiry" value={license.expiry} note="Renewal required before this date"/>
      <Kpi label="Storage Used" value={license.storageUsed} note="Of allocated quota"/>
      <Kpi label="Total Users" value={String(license.totalUsers).padStart(2, '0')} note="Licensed seats in use"/>
    </div>
    <article className="panel">
      <PanelTitle title="License Key" note="Masked for security"/>
      <div className="read-only"><span>License Key</span><strong>{license.key}</strong></div>
    </article>
    <article className="panel">
      <PanelTitle title="Modules Enabled" note="Included in the current license"/>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '.6rem' }}>{license.modules.map((moduleName) => <div className="read-only" key={moduleName} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{moduleName}</span><Status>Active</Status></div>)}</div>
    </article>
  </section>
}

/* ---------------------------------------------------------------------- */
/* Notifications (referenced from the nav's Bell icon — folded into       */
/* Dashboard's alert widgets per the "less business analytics, more       */
/* administration" guidance; kept minimal per spec, no dedicated route).  */
/* ---------------------------------------------------------------------- */
export { notifications as superAdminNotifications }
