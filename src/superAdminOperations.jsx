import { useEffect, useState } from 'react'
import { Activity, AlertTriangle, BarChart3, Bell, Boxes, Building2, CheckCircle2, CreditCard, Database, DoorOpen, Download, Eye, FileText, Globe2, HardDrive, KeyRound, Lock, Megaphone, MessageSquare, Package, Percent, Plug, RefreshCcw, Search, Settings, ShieldCheck, Tags, Truck, Unlock, UserCog, Users, Workflow, X } from 'lucide-react'
import { addCommodity, isDuplicateCommodityName, toggleCommodityStatus, updateCommodity, useMasterCommodities } from './masterCommodities'
import { addTrader, nextTraderId, pushApprovalEvent, setTraderStatus, useApprovalEvents, useTraders } from './traderApprovals'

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
  { label: 'Notification Logs', path: '/super-admin/notification-logs', icon: MessageSquare },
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

const commodityCategoryOptions = ['Dry Fruits', 'Spices']
const commodityUnitOptions = ['Kg', 'Bags', 'Boxes']

const masterConfigs = {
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
    title: 'Vehicle Master', icon: Truck, singular: 'Vehicle Type',
    fields: [{ key: 'type', label: 'Vehicle Type' }, { key: 'description', label: 'Description (Optional)' }],
    seed: [
      makeMasterRow({ type: 'Goods Carrier', description: 'Standard multi-axle goods carrier / truck', usedInTransactions: true }),
      makeMasterRow({ type: 'Mini Truck', description: 'Light commercial vehicle for smaller loads', usedInTransactions: true }),
      makeMasterRow({ type: 'Tempo', description: 'Three-wheeler / small goods tempo', usedInTransactions: true }),
      makeMasterRow({ type: 'Pickup', description: 'Open-body pickup vehicle', usedInTransactions: false }),
      makeMasterRow({ type: 'Tractor', description: 'Tractor-trolley for bulk produce', usedInTransactions: false }),
      makeMasterRow({ type: 'Container', description: 'Closed container truck', usedInTransactions: false }),
      makeMasterRow({ type: 'Other', description: 'Any vehicle type not listed above', usedInTransactions: false }),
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
  { id: 'WF-1', title: 'Trader Approval Workflow', description: 'New trader records created by Super Admin must be reviewed and approved by APMC Management before login activation.', status: 'Enabled', lastUpdated: '05 Aug 2026', updatedBy: 'Rohan Kulkarni' },
  { id: 'WF-2', title: 'Payment Reminder Rules', description: 'Send outstanding commission payment reminders to traders every 3 days after the due date until settled.', status: 'Enabled', lastUpdated: '20 Jul 2026', updatedBy: 'Rohan Kulkarni' },
  { id: 'WF-3', title: 'Inspection Assignment Rules', description: 'New field inspection cases are round-robin assigned across active inspectors within the same market.', status: 'Enabled', lastUpdated: '15 Jul 2026', updatedBy: 'Rohan Kulkarni' },
  { id: 'WF-4', title: 'Escalation Rules', description: 'Inspection cases pending review for more than 5 days automatically escalate to APMC Management for attention.', status: 'Enabled', lastUpdated: '10 Jul 2026', updatedBy: 'Rohan Kulkarni' },
]

const notificationLogs = [
  { id: 'NL-8001', timestamp: '06 Aug 2026, 11:06 AM', type: 'SMS', recipient: 'Sindhu Spice Traders', trigger: 'Payment Received', channel: 'SMS Gateway', status: 'Delivered', body: 'Dear Sindhu Spice Traders, payment of ₹18,420 received against CS-2026-9005. - APMC Vashi' },
  { id: 'NL-8000', timestamp: '06 Aug 2026, 08:05 AM', type: 'Email', recipient: 'Rohan Kulkarni', trigger: 'Commodity Activated', channel: 'Email Service', status: 'Delivered', body: 'Dry Ginger has been reactivated in Commodity Master for August trading.' },
  { id: 'NL-7999', timestamp: '05 Aug 2026, 05:40 PM', type: 'Email', recipient: 'All Trader Users', trigger: 'Fee Version Published', channel: 'Email Service', status: 'Delivered', body: 'A new fee version (v2 · 0.75% / 0.50%) is now active from 01 Apr 2026.' },
  { id: 'NL-7998', timestamp: '05 Aug 2026, 04:10 PM', type: 'Push Notification', recipient: 'Rohan Kulkarni', trigger: 'Trader Approved by Management', channel: 'Push Service', status: 'Delivered', body: 'Ratnagiri Dry Fruits Co. has been approved by Management. Activate login to complete onboarding.' },
  { id: 'NL-7997', timestamp: '05 Aug 2026, 06:05 PM', type: 'Email', recipient: 'Rohan Kulkarni', trigger: 'API Latency Alert', channel: 'Email Service', status: 'Failed', body: 'Government APIs integration latency exceeded 1 second — retry scheduled.' },
  { id: 'NL-7996', timestamp: '04 Aug 2026, 03:30 PM', type: 'Email', recipient: 'Anjali Rane', trigger: 'Trader Created', channel: 'Email Service', status: 'Delivered', body: 'Konkan Spice Junction has been submitted for your review under Trader Approval.' },
  { id: 'NL-7995', timestamp: '02 Aug 2026, 06:00 PM', type: 'SMS', recipient: 'Vardhman Spices', trigger: 'Payment Reminder', channel: 'SMS Gateway', status: 'Delivered', body: 'Dear Vardhman Spices, your commission statement CS-2026-9002 is due in 3 days.' },
  { id: 'NL-7994', timestamp: '02 Aug 2026, 10:00 AM', type: 'Email', recipient: 'Rohan Kulkarni', trigger: 'Session Timeout Updated', channel: 'Email Service', status: 'Delivered', body: 'System settings updated: session timeout changed from 30 min to 20 min.' },
]
const notificationTypes = [...new Set(notificationLogs.map((row) => row.type))]

let languages = [
  { code: 'en', name: 'English', displayName: 'English', direction: 'Left to Right', completion: 100, status: 'Active' },
  { code: 'hi', name: 'Hindi', displayName: 'हिन्दी', direction: 'Left to Right', completion: 100, status: 'Active' },
  { code: 'mr', name: 'Marathi', displayName: 'मराठी', direction: 'Left to Right', completion: 100, status: 'Active' },
]
const translationEntries = [
  // Navigation
  { key: 'nav.dashboard', module: 'Navigation', en: 'Dashboard', hi: 'डैशबोर्ड', mr: 'डॅशबोर्ड' },
  { key: 'nav.entryGate', module: 'Navigation', en: 'Entry Gate', hi: 'प्रवेश द्वार', mr: 'प्रवेश द्वार' },
  { key: 'nav.exitGate', module: 'Navigation', en: 'Exit Gate', hi: 'निकास द्वार', mr: 'निर्गम द्वार' },
  { key: 'nav.trader', module: 'Navigation', en: 'Trader', hi: 'व्यापारी', mr: 'व्यापारी' },
  { key: 'nav.inspector', module: 'Navigation', en: 'Inspector', hi: 'निरीक्षक', mr: 'निरीक्षक' },
  { key: 'nav.accountsOfficer', module: 'Navigation', en: 'Accounts Officer', hi: 'लेखा अधिकारी', mr: 'लेखा अधिकारी' },
  { key: 'nav.management', module: 'Navigation', en: 'APMC Management', hi: 'एपीएमसी प्रबंधन', mr: 'एपीएमसी व्यवस्थापन' },
  { key: 'nav.superAdmin', module: 'Navigation', en: 'Super Administrator', hi: 'सुपर एडमिन', mr: 'सुपर अ‍ॅडमिन' },
  { key: 'nav.marketOperations', module: 'Navigation', en: 'Market Operations', hi: 'बाजार संचालन', mr: 'बाजार कामकाज' },
  { key: 'nav.inspection', module: 'Navigation', en: 'Inspection', hi: 'निरीक्षण', mr: 'निरीक्षण' },
  { key: 'nav.reports', module: 'Navigation', en: 'Reports', hi: 'रिपोर्ट', mr: 'अहवाल' },
  { key: 'nav.notifications', module: 'Navigation', en: 'Notifications', hi: 'सूचनाएं', mr: 'सूचना' },
  { key: 'nav.settings', module: 'Navigation', en: 'Settings', hi: 'सेटिंग्स', mr: 'सेटिंग्ज' },
  { key: 'nav.auditCenter', module: 'Navigation', en: 'Audit Center', hi: 'ऑडिट केंद्र', mr: 'लेखापरीक्षण केंद्र' },
  { key: 'nav.masterData', module: 'Navigation', en: 'Master Data', hi: 'मास्टर डेटा', mr: 'मास्टर डेटा' },
  // Common / Actions
  { key: 'action.save', module: 'Common Actions', en: 'Save', hi: 'सहेजें', mr: 'जतन करा' },
  { key: 'action.cancel', module: 'Common Actions', en: 'Cancel', hi: 'रद्द करें', mr: 'रद्द करा' },
  { key: 'action.edit', module: 'Common Actions', en: 'Edit', hi: 'संपादित करें', mr: 'संपादित करा' },
  { key: 'action.delete', module: 'Common Actions', en: 'Delete', hi: 'हटाएं', mr: 'हटवा' },
  { key: 'action.activate', module: 'Common Actions', en: 'Activate', hi: 'सक्रिय करें', mr: 'सक्रिय करा' },
  { key: 'action.deactivate', module: 'Common Actions', en: 'Deactivate', hi: 'निष्क्रिय करें', mr: 'निष्क्रिय करा' },
  { key: 'action.approve', module: 'Common Actions', en: 'Approve', hi: 'स्वीकृत करें', mr: 'मंजूर करा' },
  { key: 'action.reject', module: 'Common Actions', en: 'Reject', hi: 'अस्वीकार करें', mr: 'नाकारा' },
  { key: 'action.submit', module: 'Common Actions', en: 'Submit', hi: 'जमा करें', mr: 'सादर करा' },
  { key: 'action.generate', module: 'Common Actions', en: 'Generate', hi: 'उत्पन्न करें', mr: 'तयार करा' },
  { key: 'action.export', module: 'Common Actions', en: 'Export', hi: 'निर्यात करें', mr: 'निर्यात करा' },
  { key: 'action.import', module: 'Common Actions', en: 'Import', hi: 'आयात करें', mr: 'आयात करा' },
  { key: 'action.print', module: 'Common Actions', en: 'Print', hi: 'प्रिंट करें', mr: 'छापा' },
  { key: 'action.search', module: 'Common Actions', en: 'Search', hi: 'खोजें', mr: 'शोधा' },
  { key: 'action.filter', module: 'Common Actions', en: 'Filter', hi: 'फ़िल्टर', mr: 'गाळणी' },
  { key: 'action.clearFilters', module: 'Common Actions', en: 'Clear Filters', hi: 'फ़िल्टर साफ़ करें', mr: 'गाळणी साफ करा' },
  { key: 'action.logout', module: 'Common Actions', en: 'Logout', hi: 'लॉग आउट', mr: 'बाहेर पडा' },
  { key: 'action.viewDetails', module: 'Common Actions', en: 'View Details', hi: 'विवरण देखें', mr: 'तपशील पहा' },
  { key: 'action.resubmit', module: 'Common Actions', en: 'Resubmit', hi: 'पुनः सबमिट करें', mr: 'पुन्हा सादर करा' },
  { key: 'action.requestChanges', module: 'Common Actions', en: 'Request Changes', hi: 'परिवर्तन का अनुरोध करें', mr: 'बदल विनंती करा' },
  { key: 'common.status', module: 'Common Fields', en: 'Status', hi: 'स्थिति', mr: 'स्थिती' },
  { key: 'common.active', module: 'Common Fields', en: 'Active', hi: 'सक्रिय', mr: 'सक्रिय' },
  { key: 'common.inactive', module: 'Common Fields', en: 'Inactive', hi: 'निष्क्रिय', mr: 'निष्क्रिय' },
  { key: 'common.pending', module: 'Common Fields', en: 'Pending', hi: 'लंबित', mr: 'प्रलंबित' },
  { key: 'common.date', module: 'Common Fields', en: 'Date', hi: 'तारीख', mr: 'तारीख' },
  { key: 'common.time', module: 'Common Fields', en: 'Time', hi: 'समय', mr: 'वेळ' },
  { key: 'common.amount', module: 'Common Fields', en: 'Amount', hi: 'राशि', mr: 'रक्कम' },
  { key: 'common.total', module: 'Common Fields', en: 'Total', hi: 'कुल', mr: 'एकूण' },
  { key: 'common.remarks', module: 'Common Fields', en: 'Remarks', hi: 'टिप्पणी', mr: 'शेरा' },
  { key: 'common.welcome', module: 'Common Fields', en: 'Welcome', hi: 'स्वागत है', mr: 'स्वागत आहे' },
  { key: 'common.market', module: 'Common Fields', en: 'Market', hi: 'बाजार', mr: 'बाजार' },
  { key: 'common.allStatuses', module: 'Common Fields', en: 'All Statuses', hi: 'सभी स्थितियां', mr: 'सर्व स्थिती' },
  // Entry Gate
  { key: 'entryGate.vehicleNumber', module: 'Entry Gate', en: 'Vehicle Number', hi: 'वाहन क्रमांक', mr: 'वाहन क्रमांक' },
  { key: 'entryGate.driverName', module: 'Entry Gate', en: 'Driver Name', hi: 'चालक का नाम', mr: 'चालकाचे नाव' },
  { key: 'entryGate.traderCode', module: 'Entry Gate', en: 'Trader Code', hi: 'व्यापारी कोड', mr: 'व्यापारी कोड' },
  { key: 'entryGate.newEntry', module: 'Entry Gate', en: 'New Entry', hi: 'नई प्रविष्टि', mr: 'नवीन नोंद' },
  { key: 'entryGate.entryLogs', module: 'Entry Gate', en: 'Entry Logs', hi: 'प्रवेश लॉग', mr: 'प्रवेश नोंदी' },
  { key: 'entryGate.gatePass', module: 'Entry Gate', en: 'Digital Gate Pass', hi: 'डिजिटल गेट पास', mr: 'डिजिटल गेट पास' },
  { key: 'entryGate.bags', module: 'Entry Gate', en: 'Bags', hi: 'बोरी', mr: 'गोणी' },
  { key: 'entryGate.weight', module: 'Entry Gate', en: 'Weight', hi: 'वजन', mr: 'वजन' },
  { key: 'entryGate.rate', module: 'Entry Gate', en: 'Rate', hi: 'दर', mr: 'दर' },
  // Exit Gate
  { key: 'exitGate.exitRegister', module: 'Exit Gate', en: 'Exit Register', hi: 'निकास रजिस्टर', mr: 'निर्गम नोंदवही' },
  { key: 'exitGate.exitLogs', module: 'Exit Gate', en: 'Exit Logs', hi: 'निकास लॉग', mr: 'निर्गम नोंदी' },
  { key: 'exitGate.purchaser', module: 'Exit Gate', en: 'Purchaser', hi: 'खरीदार', mr: 'खरेदीदार' },
  { key: 'exitGate.billNumber', module: 'Exit Gate', en: 'Bill Number', hi: 'बिल क्रमांक', mr: 'बिल क्रमांक' },
  { key: 'exitGate.destination', module: 'Exit Gate', en: 'Destination', hi: 'गंतव्य', mr: 'गंतव्य' },
  // Trader
  { key: 'trader.billing', module: 'Trader', en: 'Billing', hi: 'बिलिंग', mr: 'बिलिंग' },
  { key: 'trader.invoice', module: 'Trader', en: 'Invoice', hi: 'चालान', mr: 'चलन' },
  { key: 'trader.invoiceHistory', module: 'Trader', en: 'Invoice History', hi: 'चालान इतिहास', mr: 'चलन इतिहास' },
  { key: 'trader.generateInvoice', module: 'Trader', en: 'Generate Invoice', hi: 'चालान उत्पन्न करें', mr: 'चलन तयार करा' },
  { key: 'trader.buyerName', module: 'Trader', en: 'Buyer Name', hi: 'खरीदार का नाम', mr: 'खरेदीदाराचे नाव' },
  { key: 'trader.quantity', module: 'Trader', en: 'Quantity', hi: 'मात्रा', mr: 'प्रमाण' },
  { key: 'trader.saleAmount', module: 'Trader', en: 'Sale Amount', hi: 'बिक्री राशि', mr: 'विक्री रक्कम' },
  { key: 'trader.payments', module: 'Trader', en: 'Payments', hi: 'भुगतान', mr: 'देयके' },
  { key: 'trader.transactionHistory', module: 'Trader', en: 'Transaction History', hi: 'लेनदेन इतिहास', mr: 'व्यवहार इतिहास' },
  // Inspector
  { key: 'inspector.fieldVisit', module: 'Inspector', en: 'Field Visit Log', hi: 'क्षेत्र भेंट लॉग', mr: 'क्षेत्र भेट नोंद' },
  { key: 'inspector.dailyRates', module: 'Inspector', en: 'Daily Commodity Rates', hi: 'दैनिक वस्तु दरें', mr: 'दैनिक मालाचे दर' },
  { key: 'inspector.rateHistory', module: 'Inspector', en: 'Commodity Rate History', hi: 'वस्तु दर इतिहास', mr: 'मालाचा दर इतिहास' },
  { key: 'inspector.inspectionCases', module: 'Inspector', en: 'Inspection Cases', hi: 'निरीक्षण मामले', mr: 'निरीक्षण प्रकरणे' },
  { key: 'inspector.inspectionHistory', module: 'Inspector', en: 'Inspection History', hi: 'निरीक्षण इतिहास', mr: 'निरीक्षण इतिहास' },
  { key: 'inspector.stockObserved', module: 'Inspector', en: 'Stock Observed', hi: 'निरीक्षित स्टॉक', mr: 'निरीक्षित साठा' },
  { key: 'inspector.escalate', module: 'Inspector', en: 'Escalate', hi: 'आगे बढ़ाएं', mr: 'पुढे पाठवा' },
  { key: 'inspector.markReviewed', module: 'Inspector', en: 'Mark Reviewed', hi: 'समीक्षित चिह्नित करें', mr: 'पुनरावलोकन झाले चिन्हांकित करा' },
  // Accounts
  { key: 'accounts.feeLedger', module: 'Accounts Officer', en: 'Fee Ledger', hi: 'शुल्क खाता', mr: 'शुल्क खाते' },
  { key: 'accounts.recordExternalPayment', module: 'Accounts Officer', en: 'Record External Payment', hi: 'बाहरी भुगतान दर्ज करें', mr: 'बाह्य देयक नोंदवा' },
  { key: 'accounts.reconciliation', module: 'Accounts Officer', en: 'Reconciliation', hi: 'सुलह', mr: 'ताळमेळ' },
  { key: 'accounts.receiptManagement', module: 'Accounts Officer', en: 'Receipt Management', hi: 'रसीद प्रबंधन', mr: 'पावती व्यवस्थापन' },
  { key: 'accounts.traderMaster', module: 'Accounts Officer', en: 'Trader Master', hi: 'व्यापारी मास्टर', mr: 'व्यापारी मास्टर' },
  { key: 'accounts.monthlyClosing', module: 'Accounts Officer', en: 'Monthly Closing Report', hi: 'मासिक समापन रिपोर्ट', mr: 'मासिक समारोप अहवाल' },
  { key: 'accounts.paymentReceived', module: 'Accounts Officer', en: 'Payment Received', hi: 'भुगतान प्राप्त हुआ', mr: 'देयक मिळाले' },
  { key: 'accounts.outstandingAmount', module: 'Accounts Officer', en: 'Outstanding Amount', hi: 'बकाया राशि', mr: 'थकबाकी रक्कम' },
  { key: 'accounts.marketFee', module: 'Accounts Officer', en: 'Market Fee', hi: 'बाजार शुल्क', mr: 'बाजार शुल्क' },
  { key: 'accounts.governmentFee', module: 'Accounts Officer', en: 'Government Fee', hi: 'सरकारी शुल्क', mr: 'शासकीय शुल्क' },
  { key: 'accounts.statementNumber', module: 'Accounts Officer', en: 'Commission Statement Number', hi: 'कमीशन विवरण क्रमांक', mr: 'कमिशन विवरण क्रमांक' },
  { key: 'accounts.commission', module: 'Accounts Officer', en: 'Commission', hi: 'कमीशन', mr: 'कमिशन' },
  { key: 'accounts.receipt', module: 'Accounts Officer', en: 'Receipt', hi: 'रसीद', mr: 'पावती' },
  // Management
  { key: 'management.traderApproval', module: 'Management', en: 'Trader Approval', hi: 'व्यापारी स्वीकृति', mr: 'व्यापारी मंजुरी' },
  { key: 'management.traderMonitoring', module: 'Management', en: 'Trader Monitoring', hi: 'व्यापारी निगरानी', mr: 'व्यापारी देखरेख' },
  { key: 'management.inspectionMonitoring', module: 'Management', en: 'Inspection Monitoring', hi: 'निरीक्षण निगरानी', mr: 'निरीक्षण देखरेख' },
  { key: 'management.financialMonitoring', module: 'Management', en: 'Financial Monitoring', hi: 'वित्तीय निगरानी', mr: 'आर्थिक देखरेख' },
  { key: 'management.circulars', module: 'Management', en: 'Circulars & Announcements', hi: 'परिपत्र और घोषणाएं', mr: 'परिपत्रके व घोषणा' },
  // Super Admin
  { key: 'superAdmin.commodityMaster', module: 'Super Admin', en: 'Commodity Master', hi: 'वस्तु मास्टर', mr: 'माल मास्टर' },
  { key: 'superAdmin.vehicleType', module: 'Super Admin', en: 'Vehicle Type', hi: 'वाहन प्रकार', mr: 'वाहन प्रकार' },
  { key: 'superAdmin.traderCategories', module: 'Super Admin', en: 'Trader Categories', hi: 'व्यापारी श्रेणियां', mr: 'व्यापारी श्रेणी' },
  { key: 'superAdmin.paymentModes', module: 'Super Admin', en: 'Payment Modes', hi: 'भुगतान मोड', mr: 'देयक पद्धती' },
  { key: 'superAdmin.userManagement', module: 'Super Admin', en: 'User & Role Management', hi: 'उपयोगकर्ता एवं भूमिका प्रबंधन', mr: 'वापरकर्ता व भूमिका व्यवस्थापन' },
  { key: 'superAdmin.workflowConfiguration', module: 'Super Admin', en: 'Workflow Configuration', hi: 'कार्यप्रवाह विन्यास', mr: 'कार्यप्रवाह संरचना' },
  { key: 'superAdmin.notificationLogs', module: 'Super Admin', en: 'Notification Logs', hi: 'सूचना लॉग', mr: 'सूचना नोंदी' },
  { key: 'superAdmin.backup', module: 'Super Admin', en: 'Backup', hi: 'बैकअप', mr: 'बॅकअप' },
  { key: 'superAdmin.restore', module: 'Super Admin', en: 'Restore', hi: 'पुनर्स्थापित करें', mr: 'पुनर्स्थापित करा' },
  { key: 'superAdmin.license', module: 'Super Admin', en: 'License Management', hi: 'लाइसेंस प्रबंधन', mr: 'परवाना व्यवस्थापन' },
]
const labelSeed = translationEntries.reduce((acc, row) => { acc.en[row.key] = row.en; acc.hi[row.key] = row.hi; acc.mr[row.key] = row.mr; return acc }, { en: {}, hi: {}, mr: {} })
const translationModules = [...new Set(translationEntries.map((row) => row.module))]
const LABELS_PER_PAGE = 20

const integrations = [
  { id: 'INT-1', name: 'ICICI Payment Gateway', category: 'Payment', health: 'Healthy', latency: '210 ms', lastSync: '06 Aug 2026, 11:05 AM', webhook: 'Active', apiKey: 'icic_live_••••••••4f2a' },
  { id: 'INT-2', name: 'SMS Gateway', category: 'Communication', health: 'Healthy', latency: '340 ms', lastSync: '06 Aug 2026, 11:05 AM', webhook: 'Active', apiKey: 'sms_live_••••••••90c1' },
  { id: 'INT-3', name: 'Email Service', category: 'Communication', health: 'Healthy', latency: '180 ms', lastSync: '06 Aug 2026, 10:40 AM', webhook: 'Active', apiKey: 'mail_live_••••••••77b3' },
  { id: 'INT-4', name: 'Government APIs (GST / e-Invoice)', category: 'Compliance', health: 'Degraded', latency: '1.2 s', lastSync: '05 Aug 2026, 06:00 PM', webhook: 'Inactive', apiKey: 'govt_live_••••••••e921' },
]

let backupSeq = 1043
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

const license = { version: 'v3.2.0', build: 'Build 2026.08.06-114', key: 'APMC-VASHI-2026-••••-••••-7841', expiry: '31 Mar 2027', dbVersion: 'PostgreSQL 16.3 (simulated)', storageUsed: '8.6 GB of 50 GB', totalUsers: users.length, lastBackup: '06 Aug 2026, 02:00 AM', lastUpdate: '01 Aug 2026', modules: ['Entry Gate', 'Exit Gate', 'Trader Portal', 'Inspector', 'Accounts Officer', 'APMC Management', 'Super Admin Console'] }
const systemHealth = { database: 'Healthy', server: 'Healthy', api: 'Degraded' }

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
function Toast({ message, onClose }) {
  useEffect(() => { const timer = setTimeout(onClose, 4000); return () => clearTimeout(timer) }, [message])
  return <div className="success-banner"><CheckCircle2 size={19}/><span style={{ flex: 1 }}>{message}</span><button onClick={onClose} aria-label="Dismiss" style={{ background: 'none', border: 0, cursor: 'pointer', color: 'inherit', padding: 0 }}><X size={16}/></button></div>
}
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
  const commodities = useMasterCommodities()
  const traders = useTraders()
  const approvalEvents = useApprovalEvents()
  const activeTraders = traders.filter((row) => row.status === 'Active').length
  const pendingApprovals = traders.filter((row) => row.status === 'Pending Approval' || row.status === 'Approved by Management').length
  const activeGates = masterConfigs.gate.seed.filter((row) => row.status === 'Active').length
  const activeCommodities = commodities.filter((row) => row.status === 'Active').length
  const recentAdminActivity = auditRows.slice(0, 5)
  const recentLogins = [...users].sort((a, b) => b.lastLogin.localeCompare(a.lastLogin)).slice(0, 5)
  return <section>
    <Head title="Super Admin Dashboard" description="System administration overview — configuration, users, and platform health."/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Total Users" value={String(users.length).padStart(2, '0')} note="Across all roles"/>
      <Kpi label="Active Traders" value={String(activeTraders).padStart(2, '0')} note="Onboarded and active"/>
      <Kpi label="Active Markets" value={String(masterConfigs.market.seed.filter((r) => r.status === 'Active').length).padStart(2, '0')} note="Configured markets"/>
      <Kpi label="Total Commodities" value={String(commodities.length).padStart(2, '0')} note={`${activeCommodities} active`}/>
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
        <div className="read-only"><span>Server Status</span><strong><Status>{systemHealth.server}</Status></strong></div>
        <div className="read-only"><span>Database Status</span><strong><Status>{systemHealth.database}</Status></strong></div>
        <div className="read-only"><span>API Status</span><strong><Status>{systemHealth.api}</Status></strong></div>
      </article>
      <article className="panel">
        <PanelTitle title="System Alerts" note="Requires attention"/>
        <div className="alert warning"><AlertTriangle size={17}/><span>Government APIs integration latency exceeded 1 second.</span></div>
        {pendingApprovals > 0 && <div className="alert warning"><AlertTriangle size={17}/><span>{pendingApprovals} trader{pendingApprovals > 1 ? 's' : ''} awaiting approval or login activation.</span></div>}
        {approvalEvents.slice(0, 2).map((event) => <div className="alert" key={event.id}><CheckCircle2 size={17}/><span>{event.message}</span></div>)}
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

function exportRowsAsCsv(rows, fields, filename) {
  const header = fields.map((f) => f.label).join(',')
  const body = rows.map((row) => fields.map((f) => `"${String(row[f.key] ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  const file = new Blob([`${header}\n${body}`], { type: 'text/csv' })
  const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = filename; link.click(); URL.revokeObjectURL(link.href)
}

function MasterDataPanel({ configKey }) {
  const config = masterConfigs[configKey]
  const [rows, setRows] = useState(config.seed)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [editing, setEditing] = useState(null)
  const [historyRow, setHistoryRow] = useState(null)
  const [toast, setToast] = useState('')
  const filtered = rows.filter((row) => config.fields.some((f) => String(row[f.key] || '').toLowerCase().includes(search.toLowerCase())) && (statusFilter === 'All Statuses' || row.status === statusFilter))
  const toggleStatus = (row) => {
    const nextStatus = row.status === 'Active' ? 'Inactive' : 'Active'
    setRows((current) => current.map((r) => r.id === row.id ? { ...r, status: nextStatus } : r))
    pushAudit({ module: config.title, action: `${config.singular} ${nextStatus === 'Active' ? 'Activated' : 'Deactivated'}`, oldValue: row.status, newValue: nextStatus, market: 'APMC Vashi Main Market', remarks: row[config.fields[0].key] })
    setToast(`${row[config.fields[0].key]} ${nextStatus === 'Active' ? 'activated' : 'deactivated'} successfully.`)
  }
  const openNew = () => setEditing({ isNew: true, values: Object.fromEntries(config.fields.map((f) => [f.key, f.options ? f.options[0] : ''])) })
  const openEdit = (row) => setEditing({ isNew: false, id: row.id, values: Object.fromEntries(config.fields.map((f) => [f.key, row[f.key]])) })
  const save = () => {
    if (editing.isNew) { const row = makeMasterRow(editing.values); setRows((current) => [row, ...current]); pushAudit({ module: config.title, action: `${config.singular} Created`, oldValue: '—', newValue: editing.values[config.fields[0].key], market: 'APMC Vashi Main Market', remarks: `New ${config.singular.toLowerCase()} added.` }); setToast(`${config.singular} added successfully.`) }
    else { setRows((current) => current.map((r) => r.id === editing.id ? { ...r, ...editing.values } : r)); pushAudit({ module: config.title, action: `${config.singular} Updated`, oldValue: editing.id, newValue: editing.values[config.fields[0].key], market: 'APMC Vashi Main Market', remarks: `Details updated.` }); setToast(`${config.singular} updated successfully.`) }
    setEditing(null)
  }
  const exportData = () => { exportRowsAsCsv(filtered, config.fields, `${configKey}-master.csv`); setToast(`${config.title} exported successfully.`) }
  return <section>
    <Head title={config.title} description={`Master reference data used across Entry Gate, Exit Gate, Trader, Inspector, Accounts Officer and Management. Deactivating hides it from new entries without affecting past transactions.`}><button className="button primary" onClick={openNew}><config.icon size={16}/> Add {config.singular}</button></Head>
    {toast && <Toast message={toast} onClose={() => setToast('')}/>}
    <article className="panel">
      <div className="filters">
        <label className="filter-search"><Search size={17}/><input placeholder={`Search ${config.title.toLowerCase()}`} value={search} onChange={(event) => setSearch(event.target.value)}/></label>
        <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All Statuses</option><option>Active</option><option>Inactive</option></select></label>
        <button className="button secondary" onClick={() => { setSearch(''); setStatusFilter('All Statuses') }}>Clear Filters</button>
        <button className="button secondary" onClick={exportData}><Download size={16}/> Export</button>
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

const emptyCommodityForm = () => ({ name: '', category: commodityCategoryOptions[0], unit: commodityUnitOptions[0] })

export function CommodityMaster() {
  const commodities = useMasterCommodities()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyCommodityForm())
  const [errors, setErrors] = useState({})
  const [historyRow, setHistoryRow] = useState(null)
  const [toast, setToast] = useState('')
  const filtered = commodities.filter((row) => row.name.toLowerCase().includes(search.toLowerCase()) && (statusFilter === 'All Statuses' || row.status === statusFilter))
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const openNew = () => { setEditing({ isNew: true }); setForm(emptyCommodityForm()); setErrors({}) }
  const openEdit = (row) => { setEditing({ isNew: false, id: row.id }); setForm({ name: row.name, category: row.category, unit: row.unit }); setErrors({}) }
  const closeModal = () => setEditing(null)
  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Enter a commodity name.'
    else if (isDuplicateCommodityName(form.name, editing?.isNew ? undefined : editing?.id)) next.name = 'A commodity with this name already exists.'
    return next
  }
  const save = () => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    if (editing.isNew) {
      const row = addCommodity(form)
      pushAudit({ module: 'Commodity Master', action: 'Commodity Created', oldValue: '—', newValue: row.name, market: 'APMC Vashi Main Market', remarks: `New commodity added — instantly available in Entry Gate, Exit Gate, Inspector, Trader and Reports.` })
      setToast('Commodity added successfully.')
    } else {
      updateCommodity(editing.id, form)
      pushAudit({ module: 'Commodity Master', action: 'Commodity Updated', oldValue: editing.id, newValue: form.name, market: 'APMC Vashi Main Market', remarks: 'Details updated.' })
      setToast('Commodity updated successfully.')
    }
    closeModal()
  }
  const toggleStatus = (row) => {
    const updated = toggleCommodityStatus(row.id)
    pushAudit({ module: 'Commodity Master', action: `Commodity ${updated.status === 'Active' ? 'Activated' : 'Deactivated'}`, oldValue: row.status, newValue: updated.status, market: 'APMC Vashi Main Market', remarks: row.name })
    setToast(`${row.name} ${updated.status === 'Active' ? 'activated' : 'deactivated'}.`)
  }
  const exportCommodities = () => { exportRowsAsCsv(filtered, [{ key: 'name', label: 'Commodity Name' }, { key: 'category', label: 'Category' }, { key: 'unit', label: 'Default Unit' }, { key: 'status', label: 'Status' }], 'commodity-master.csv'); setToast('Commodity Master exported successfully.') }
  return <section>
    <Head title="Commodity Master" description="Master reference data used across Entry Gate, Exit Gate, Inspector, Trader and Reports. New commodities are instantly available for selection portal-wide."><button className="button primary" onClick={openNew}><Package size={16}/> Add Commodity</button></Head>
    {toast && <Toast message={toast} onClose={() => setToast('')}/>}
    <article className="panel">
      <div className="filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search commodity" value={search} onChange={(event) => setSearch(event.target.value)}/></label>
        <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All Statuses</option><option>Active</option><option>Inactive</option></select></label>
        <button className="button secondary" onClick={() => { setSearch(''); setStatusFilter('All Statuses') }}>Clear Filters</button>
        <button className="button secondary" onClick={exportCommodities}><Download size={16}/> Export</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Commodity Name</th><th>Category</th><th>Default Unit</th><th>Used In Transactions</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.category}</td><td>{row.unit}</td><td>{row.usedInTransactions ? 'Yes' : 'No'}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="Edit" onClick={() => openEdit(row)}>Edit</button><button title={row.status === 'Active' ? 'Deactivate' : 'Activate'} onClick={() => toggleStatus(row)}>{row.status === 'Active' ? <Lock size={15}/> : <Unlock size={15}/>}</button><button title="Audit History" onClick={() => setHistoryRow(row)}><Eye size={15}/></button></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filtered.length} of {commodities.length} records</span></div>
    </article>
    {editing && <ScrollModal eyebrow="APMC SUPER ADMIN · COMMODITY MASTER" title={editing.isNew ? 'Add Commodity' : 'Edit Commodity'} subtitle="Master data changes are audited and take effect immediately across the portal." close={closeModal} actions={<><button className="button secondary" onClick={closeModal}>Cancel</button><button className="button primary" onClick={save}>Save</button></>}>
      <div className="form-grid">
        <Field label="Commodity Name *" value={form.name} onChange={(value) => update({ name: value })}/>
        {errors.name && <small className="field-error" style={{ gridColumn: '1 / -1', marginTop: '-.6rem' }}>{errors.name}</small>}
        <Field label="Category" value={form.category} options={commodityCategoryOptions} onChange={(value) => update({ category: value })}/>
        <Field label="Default Unit" value={form.unit} options={commodityUnitOptions} onChange={(value) => update({ unit: value })}/>
      </div>
    </ScrollModal>}
    {historyRow && <ScrollModal eyebrow="AUDIT HISTORY" title={historyRow.name} subtitle={`Created by ${historyRow.createdBy} on ${historyRow.createdDate}`} close={() => setHistoryRow(null)}>
      <div className="timeline">{auditRows.filter((row) => row.remarks?.includes(historyRow.name) || row.newValue === historyRow.name).map((row) => <div key={row.id}><i className="dot blue"/><strong>{row.action}</strong><span>{row.user} · {row.timestamp}</span></div>)}{!auditRows.some((row) => row.remarks?.includes(historyRow.name) || row.newValue === historyRow.name) && <div><i className="dot blue"/><strong>Record created</strong><span>{historyRow.createdBy} · {historyRow.createdDate}</span></div>}</div>
    </ScrollModal>}
  </section>
}

export function MarketMaster() { return <MasterDataPanel configKey="market"/> }
export function GateMaster() { return <MasterDataPanel configKey="gate"/> }
export function VehicleMaster() { return <MasterDataPanel configKey="vehicle"/> }
export function TraderCategoryMaster() { return <MasterDataPanel configKey="category"/> }
export function PaymentModeMaster() { return <MasterDataPanel configKey="paymentMode"/> }

/* ---------------------------------------------------------------------- */
/* 3. Trader Management                                                   */
/* ---------------------------------------------------------------------- */

const emptyTraderForm = () => ({ name: '', gstin: '', pan: '', mobile: '', email: '', market: marketOptions[0], shop: '', category: traderCategoryOptions[0], address: '', businessType: 'Sole Proprietorship', commodities: '' })

export function TraderManagementAdmin() {
  const rows = useTraders()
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
    const id = nextTraderId()
    const row = { id, license: `APMC/PENDING/${id}`, name: form.name.trim(), business: form.name.trim(), businessType: form.businessType, gstin: form.gstin.trim(), pan: form.pan.trim(), mobile: form.mobile.trim(), email: form.email.trim(), market: form.market, shop: form.shop.trim(), category: form.category, commodities: form.commodities.trim() || '—', address: form.address.trim(), status: 'Pending Approval', applicationDate: stamp.date, assignedOfficer: 'Anjali Rane', documents: ['License Application.pdf'], userLogin: '—', lastLogin: '—', remarks: '' }
    addTrader(row)
    pushAudit({ module: 'Trader Management', action: 'Trader Created', oldValue: '—', newValue: 'Pending Approval', market: form.market, remarks: `${row.name} submitted for Management review.` })
    setMessage(`${row.name} created and sent for Management approval.`)
    setForm(emptyTraderForm()); setErrors({}); setCreating(false)
  }
  const setStatus = (row, status, remark) => { setTraderStatus(row.id, status); pushAudit({ module: 'Trader Management', action: remark, oldValue: row.status, newValue: status, market: row.market, remarks: row.name }) }
  const resubmit = (row) => { setTraderStatus(row.id, 'Pending Approval', { remarks: '' }); pushAudit({ module: 'Trader Management', action: 'Application Resubmitted', oldValue: 'Changes Requested', newValue: 'Pending Approval', market: row.market, remarks: `${row.name} resubmitted for Management review.` }); setMessage(`${row.name} resubmitted for Management approval.`) }
  const activateLogin = (row) => { const userLogin = `${row.name.split(' ')[0].toLowerCase()}.trader`; setTraderStatus(row.id, 'Active', { userLogin }); pushAudit({ module: 'Trader Management', action: 'Login Activated', oldValue: 'Approved by Management', newValue: 'Active', market: row.market, remarks: `${row.name} credentials issued.` }); setMessage(`Login activated for ${row.name}. Trader will receive portal credentials.`) }
  const exportTraders = () => { exportRowsAsCsv(filtered, [{ key: 'name', label: 'Trader' }, { key: 'license', label: 'License' }, { key: 'market', label: 'Market' }, { key: 'category', label: 'Category' }, { key: 'status', label: 'Status' }], 'trader-management.csv'); setMessage('Trader Management exported successfully.') }
  return <section>
    <Head title="Trader Management" description="Super Admin owns all trader master records. Management may only Approve, Reject, or Request Changes."><button className="button primary" onClick={() => setCreating(true)}><Users size={16}/> Add Trader</button></Head>
    {message && <Toast message={message} onClose={() => setMessage('')}/>}
    <article className="panel">
      <div className="filters">
        <label className="filter-search"><Search size={17}/><input placeholder="Search trader, license or GSTIN" value={search} onChange={(event) => setSearch(event.target.value)}/></label>
        <label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All Statuses</option><option>Active</option><option>Inactive</option><option>Pending Approval</option><option>Approved by Management</option><option>Changes Requested</option><option>Rejected</option></select></label>
        <button className="button secondary" onClick={() => { setSearch(''); setStatusFilter('All Statuses') }}>Clear Filters</button>
        <button className="button secondary" onClick={exportTraders}><Download size={16}/> Export</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Trader</th><th>License</th><th>Market</th><th>Category</th><th>Status</th><th>User Login</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.license}</td><td>{row.market}</td><td>{row.category}</td><td><Status>{row.status}</Status></td><td>{row.userLogin}</td><td className="table-actions">
        <button title="View Profile" onClick={() => setProfile(row)}><Eye size={15}/></button>
        {row.status === 'Approved by Management' && <button className="link-button" onClick={() => activateLogin(row)}>Activate Login</button>}
        {row.status === 'Changes Requested' && <button className="link-button" onClick={() => resubmit(row)}>Resubmit</button>}
        {row.status === 'Active' && <button title="Deactivate" onClick={() => setStatus(row, 'Inactive', 'Trader Deactivated')}><Lock size={15}/></button>}
        {row.status === 'Inactive' && <button title="Activate" onClick={() => setStatus(row, 'Active', 'Trader Activated')}><Unlock size={15}/></button>}
      </td></tr>)}</tbody></table></div>
    </article>
    {creating && <ScrollModal eyebrow="APMC SUPER ADMIN · ADD TRADER" title="Create New Trader" subtitle="New trader records are created as Pending Approval and routed to Management for review." close={() => setCreating(false)} actions={<><button className="button secondary" onClick={() => setCreating(false)}>Cancel</button><button className="button primary" onClick={createTrader}>Save &amp; Send for Approval</button></>}>
      <div className="form-grid">
        <Field label="Trader / Business Name *" value={form.name} onChange={(value) => update({ name: value })}/>
        {errors.name && <small className="field-error" style={{ gridColumn: '1 / -1', marginTop: '-.6rem' }}>{errors.name}</small>}
        <Field label="Business Type" value={form.businessType} options={['Sole Proprietorship', 'Partnership', 'Private Limited']} onChange={(value) => update({ businessType: value })}/>
        <Field label="GSTIN *" value={form.gstin} onChange={(value) => update({ gstin: value })}/>
        <Field label="PAN" value={form.pan} onChange={(value) => update({ pan: value })}/>
        <Field label="Mobile *" value={form.mobile} onChange={(value) => update({ mobile: value })}/>
        <Field label="Email" value={form.email} onChange={(value) => update({ email: value })}/>
        <Field label="Market" value={form.market} options={marketOptions} onChange={(value) => update({ market: value })}/>
        <Field label="Shop Number" value={form.shop} onChange={(value) => update({ shop: value })}/>
        <Field label="Category" value={form.category} options={traderCategoryOptions} onChange={(value) => update({ category: value })}/>
        <Field label="Commodities Dealt In" value={form.commodities} onChange={(value) => update({ commodities: value })} full/>
        <Field label="Address" value={form.address} onChange={(value) => update({ address: value })} full/>
      </div>
    </ScrollModal>}
    {profile && <ScrollModal eyebrow="APMC SUPER ADMIN · TRADER PROFILE" title={profile.name} subtitle={`${profile.license} · ${profile.category}`} close={() => setProfile(null)}>
      {profile.status === 'Changes Requested' && profile.remarks && <div className="alert warning"><AlertTriangle size={17}/><span>Management requested changes: {profile.remarks}</span></div>}
      <div className="verification-groups">
        <section className="verify-group"><h3>Business Information</h3><div className="read-only"><span>Business Name</span><strong>{profile.business}</strong></div><div className="read-only"><span>Business Type</span><strong>{profile.businessType}</strong></div><div className="read-only"><span>GSTIN</span><strong>{profile.gstin}</strong></div><div className="read-only"><span>PAN</span><strong>{profile.pan}</strong></div><div className="read-only"><span>Address</span><strong>{profile.address}</strong></div></section>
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
    {message && <Toast message={message} onClose={() => setMessage('')}/>}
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

const gateAssignedRoles = ['Entry Gate Officer', 'Exit Gate Officer']
const emptyUserForm = () => ({ name: '', username: '', email: '', mobile: '', role: roleOptions[0], department: '', market: marketOptions[0], gate: '', password: '', confirmPassword: '' })
const gateOptions = masterConfigs.gate.seed.map((row) => row.code)

export function UserRoleManagement() {
  const [rows, setRows] = useState(users)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('All Roles')
  const [message, setMessage] = useState('')
  const [historyUser, setHistoryUser] = useState(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(emptyUserForm())
  const [errors, setErrors] = useState({})
  const filtered = rows.filter((row) => row.name.toLowerCase().includes(search.toLowerCase()) && (role === 'All Roles' || row.role === role))
  const setUserStatus = (row, status, action) => { setRows((current) => current.map((r) => r.id === row.id ? { ...r, status } : r)); users = users.map((r) => r.id === row.id ? { ...r, status } : r); pushAudit({ module: 'User Management', action, oldValue: row.status, newValue: status, market: row.market, remarks: row.name }) }
  const resetPassword = (row) => { pushAudit({ module: 'User Management', action: 'Password Reset', oldValue: '—', newValue: '—', market: row.market, remarks: `Reset for ${row.name}.` }); setMessage(`Password reset link sent to ${row.name}.`) }
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const openNew = () => { setForm(emptyUserForm()); setErrors({}); setCreating(true) }
  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Enter full name.'
    if (!form.username.trim()) next.username = 'Enter a username.'
    else if (users.some((row) => row.username === form.username.trim())) next.username = 'Username already exists.'
    if (!form.mobile.trim()) next.mobile = 'Enter mobile number.'
    if (!form.password) next.password = 'Enter a password.'
    else if (form.password.length < 8) next.password = 'Password must be at least 8 characters.'
    if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match.'
    return next
  }
  const createUser = () => {
    const next = validate(); setErrors(next); if (Object.keys(next).length) return
    const stamp = nowStamp()
    const row = { id: `U-${rows.length + 1}`, name: form.name.trim(), username: form.username.trim(), email: form.email.trim(), mobile: form.mobile.trim(), role: form.role, market: form.market, gate: gateAssignedRoles.includes(form.role) ? form.gate || '—' : '—', department: form.department.trim() || '—', status: 'Active', lastLogin: '—' }
    setRows((current) => [row, ...current]); users = [row, ...users]
    pushAudit({ module: 'User Management', action: 'User Created', oldValue: '—', newValue: row.role, market: row.market, remarks: `${row.name} added as ${row.role}.` })
    setMessage(`${row.name} created successfully as ${row.role}.`)
    setCreating(false)
  }
  return <section>
    <Head title="User & Role Management" description="Manage all portal users across every role."><button className="button primary" onClick={openNew}><UserCog size={16}/> Add User</button></Head>
    {message && <Toast message={message} onClose={() => setMessage('')}/>}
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
    {creating && <ScrollModal eyebrow="APMC SUPER ADMIN · ADD USER" title="Create New User" subtitle="New users are created as Active and can sign in immediately with the credentials below." close={() => setCreating(false)} actions={<><button className="button secondary" onClick={() => setCreating(false)}>Cancel</button><button className="button primary" onClick={createUser}>Save</button></>}>
      <div className="form-grid">
        <Field label="Full Name *" value={form.name} onChange={(value) => update({ name: value })}/>
        {errors.name && <small className="field-error" style={{ gridColumn: '1 / -1', marginTop: '-.6rem' }}>{errors.name}</small>}
        <Field label="Username *" value={form.username} onChange={(value) => update({ username: value })}/>
        {errors.username && <small className="field-error" style={{ gridColumn: '1 / -1', marginTop: '-.6rem' }}>{errors.username}</small>}
        <Field label="Email" type="email" value={form.email} onChange={(value) => update({ email: value })}/>
        <Field label="Mobile Number *" value={form.mobile} onChange={(value) => update({ mobile: value })}/>
        {errors.mobile && <small className="field-error" style={{ gridColumn: '1 / -1', marginTop: '-.6rem' }}>{errors.mobile}</small>}
        <Field label="Role" value={form.role} options={roleOptions} onChange={(value) => update({ role: value, gate: '' })}/>
        <Field label="Department" value={form.department} onChange={(value) => update({ department: value })}/>
        <Field label="Market" value={form.market} options={marketOptions} onChange={(value) => update({ market: value })}/>
        {gateAssignedRoles.includes(form.role) && <Field label="Gate Assignment" value={form.gate || gateOptions[0]} options={gateOptions} onChange={(value) => update({ gate: value })}/>}
        <Field label="Password *" type="password" value={form.password} onChange={(value) => update({ password: value })}/>
        {errors.password && <small className="field-error" style={{ gridColumn: '1 / -1', marginTop: '-.6rem' }}>{errors.password}</small>}
        <Field label="Confirm Password *" type="password" value={form.confirmPassword} onChange={(value) => update({ confirmPassword: value })}/>
        {errors.confirmPassword && <small className="field-error" style={{ gridColumn: '1 / -1', marginTop: '-.6rem' }}>{errors.confirmPassword}</small>}
        <Field label="Status" value="Active" readOnly/>
      </div>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 6. Workflow Configuration                                              */
/* ---------------------------------------------------------------------- */

export function WorkflowConfiguration() {
  const [rows, setRows] = useState(workflowRules)
  const [editing, setEditing] = useState(null)
  const toggle = (row) => {
    const stamp = nowStamp()
    const nextStatus = row.status === 'Enabled' ? 'Disabled' : 'Enabled'
    setRows((current) => current.map((r) => r.id === row.id ? { ...r, status: nextStatus, lastUpdated: stamp.date, updatedBy: currentAdmin.name } : r))
    setEditing((current) => current ? { ...current, status: nextStatus, lastUpdated: stamp.date, updatedBy: currentAdmin.name } : current)
    pushAudit({ module: 'Workflow Configuration', action: `${row.title} ${nextStatus}`, oldValue: row.status, newValue: nextStatus, market: 'APMC Vashi Main Market', remarks: row.title })
  }
  return <section>
    <Head title="Workflow Configuration" description="Business workflow rules that govern approvals, reminders, assignment and escalation — no coding required."/>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '.9rem' }}>{rows.map((row) => <ConfigCard key={row.id} icon={Workflow} title={row.title} note={row.description} status={row.status} onEdit={() => setEditing(row)}/>)}</div>
    {editing && <ScrollModal eyebrow="WORKFLOW CONFIGURATION" title={editing.title} subtitle="Business rule configuration" close={() => setEditing(null)} actions={<><button className="button secondary" onClick={() => setEditing(null)}>Close</button><button className="button primary" onClick={() => toggle(editing)}>{editing.status === 'Enabled' ? 'Disable Rule' : 'Enable Rule'}</button></>}>
      <div className="read-only"><span>Rule Description</span><strong>{editing.description}</strong></div>
      <div className="read-only"><span>Current Status</span><strong><Status>{editing.status}</Status></strong></div>
      <div className="read-only"><span>Last Updated</span><strong>{editing.lastUpdated}</strong></div>
      <div className="read-only"><span>Updated By</span><strong>{editing.updatedBy}</strong></div>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 7. Notification Logs                                                   */
/* ---------------------------------------------------------------------- */

export function NotificationLogs() {
  const [filters, setFilters] = useState({ date: '', type: 'All Types', recipient: '', status: 'All Statuses' })
  const [details, setDetails] = useState(null)
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const clear = () => setFilters({ date: '', type: 'All Types', recipient: '', status: 'All Statuses' })
  const filtered = notificationLogs.filter((row) => (!filters.date || row.timestamp.startsWith(filters.date)) && (filters.type === 'All Types' || row.type === filters.type) && (filters.status === 'All Statuses' || row.status === filters.status) && row.recipient.toLowerCase().includes(filters.recipient.toLowerCase()))
  return <section>
    <Head title="Notification Logs" description="Monitor every notification generated by the system — SMS, Email and Push — across all roles."/>
    <article className="panel">
      <div className="filters extended-filters">
        <label>Date<input type="date" onChange={(event) => change('date', event.target.value ? new Date(event.target.value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '')}/></label>
        <label>Notification Type<select value={filters.type} onChange={(event) => change('type', event.target.value)}><option>All Types</option>{notificationTypes.map((option) => <option key={option}>{option}</option>)}</select></label>
        <label className="filter-search"><Search size={17}/><input placeholder="Search recipient" value={filters.recipient} onChange={(event) => change('recipient', event.target.value)}/></label>
        <label>Status<select value={filters.status} onChange={(event) => change('status', event.target.value)}><option>All Statuses</option><option>Delivered</option><option>Failed</option></select></label>
        <button className="button secondary" onClick={clear}>Clear Filters</button>
      </div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Date &amp; Time</th><th>Notification Type</th><th>Recipient</th><th>Trigger Event</th><th>Delivery Channel</th><th>Delivery Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((row) => <tr key={row.id}><td>{row.timestamp}</td><td>{row.type}</td><td>{row.recipient}</td><td>{row.trigger}</td><td>{row.channel}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="View Details" onClick={() => setDetails(row)}><Eye size={15}/></button></td></tr>)}</tbody></table></div>
      <div className="pagination"><span>Showing {filtered.length} of {notificationLogs.length} notifications</span></div>
    </article>
    {details && <ScrollModal eyebrow="NOTIFICATION DETAILS" title={details.trigger} subtitle={`${details.type} · ${details.channel} · ${details.timestamp}`} close={() => setDetails(null)}>
      <div className="read-only"><span>Recipient</span><strong>{details.recipient}</strong></div>
      <div className="read-only"><span>Delivery Status</span><strong><Status>{details.status}</Status></strong></div>
      <div className="read-only" style={{ whiteSpace: 'pre-wrap' }}><span>Message</span><strong>{details.body}</strong></div>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 8. Language Management                                                 */
/* ---------------------------------------------------------------------- */

const emptyLanguageForm = () => ({ name: '', code: '', displayName: '', direction: 'Left to Right', active: true })

export function LanguageManagement() {
  const [rows, setRows] = useState(languages)
  const [editingLang, setEditingLang] = useState(null)
  const [labels, setLabels] = useState({})
  const [labelSearch, setLabelSearch] = useState('')
  const [page, setPage] = useState(1)
  const [previewLang, setPreviewLang] = useState(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(emptyLanguageForm())
  const [errors, setErrors] = useState({})
  const [toast, setToast] = useState('')
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const openEdit = (row) => { setEditingLang(row); setLabels({ ...(labelSeed[row.code] || {}) }); setLabelSearch(''); setPage(1) }
  const filteredEntries = translationEntries.filter((entry) => `${entry.key} ${entry.en} ${entry.module}`.toLowerCase().includes(labelSearch.toLowerCase()))
  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / LABELS_PER_PAGE))
  const pageEntries = filteredEntries.slice((page - 1) * LABELS_PER_PAGE, page * LABELS_PER_PAGE)
  const saveLabels = () => {
    labelSeed[editingLang.code] = { ...(labelSeed[editingLang.code] || {}), ...labels }
    const filled = translationEntries.filter((entry) => (labelSeed[editingLang.code][entry.key] || '').trim()).length
    languages = languages.map((row) => row.code === editingLang.code ? { ...row, completion: Math.round((filled / translationEntries.length) * 100) } : row)
    setRows(languages)
    pushAudit({ module: 'Language Management', action: 'Labels Updated', oldValue: '—', newValue: editingLang.name, market: '—', remarks: `Translation labels updated for ${editingLang.name}.` })
    setToast('Translation updated successfully.')
    setEditingLang(null)
  }
  const triggerImport = (row) => {
    const input = document.createElement('input')
    input.type = 'file'; input.accept = '.json,.csv'
    input.onchange = () => {
      pushAudit({ module: 'Language Management', action: 'Translation Imported', oldValue: '—', newValue: row.name, market: '—', remarks: `Translation file imported for ${row.name}.` })
      setToast(`Translation file imported successfully for ${row.name}.`)
    }
    input.click()
  }
  const exportLang = (row) => {
    const file = new Blob([JSON.stringify(labelSeed[row.code] || {}, null, 2)], { type: 'application/json' })
    const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${row.code}-translations.json`; link.click(); URL.revokeObjectURL(link.href)
    setToast(`Translation file exported for ${row.name}.`)
  }
  const openNewLanguage = () => { setForm(emptyLanguageForm()); setErrors({}); setCreating(true) }
  const validateLanguage = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Enter a language name.'
    if (!form.code.trim()) next.code = 'Enter a language code.'
    else if (languages.some((row) => row.code === form.code.trim().toLowerCase())) next.code = 'This language code already exists.'
    if (!form.displayName.trim()) next.displayName = 'Enter a display name.'
    return next
  }
  const createLanguage = () => {
    const next = validateLanguage(); setErrors(next); if (Object.keys(next).length) return
    const code = form.code.trim().toLowerCase()
    const row = { code, name: form.name.trim(), displayName: form.displayName.trim(), direction: form.direction, completion: 0, status: form.active ? 'Active' : 'Inactive' }
    languages = [...languages, row]; setRows(languages)
    labelSeed[code] = Object.fromEntries(translationEntries.map((entry) => [entry.key, '']))
    pushAudit({ module: 'Language Management', action: 'Language Added', oldValue: '—', newValue: row.name, market: '—', remarks: `${row.name} (${code.toUpperCase()}) added to the portal.` })
    setToast('Language added successfully.')
    setCreating(false)
  }
  return <section>
    <Head title="Language Management" description="Manage portal translations across every module."><button className="button primary" onClick={openNewLanguage}><Globe2 size={16}/> Add Language</button></Head>
    {toast && <Toast message={toast} onClose={() => setToast('')}/>}
    <article className="panel">
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Language</th><th>Code</th><th>Direction</th><th>Translation Completion</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map((row) => <tr key={row.code}><td>{row.name}</td><td>{row.code.toUpperCase()}</td><td>{row.direction || 'Left to Right'}</td><td>{row.completion}%</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="Edit Labels" onClick={() => openEdit(row)}>Edit Labels</button><button title="Import" onClick={() => triggerImport(row)}>Import</button><button title="Export" onClick={() => exportLang(row)}><Download size={15}/></button><button title="Preview" onClick={() => setPreviewLang(row)}><Eye size={15}/></button></td></tr>)}</tbody></table></div>
    </article>
    {editingLang && <ScrollModal eyebrow="APMC SUPER ADMIN · LANGUAGE MANAGEMENT" title={`Edit Labels — ${editingLang.name}`} subtitle={`${translationEntries.length} portal labels across ${translationModules.length} modules`} close={() => setEditingLang(null)} actions={<><button className="button secondary" onClick={() => setEditingLang(null)}>Cancel</button><button className="button primary" onClick={saveLabels}>Save</button></>}>
      <label className="filter-search" style={{ width: '100%' }}><Search size={17}/><input placeholder="Search translation keys, English text or module" value={labelSearch} onChange={(event) => { setLabelSearch(event.target.value); setPage(1) }}/></label>
      <div className="form-grid">{pageEntries.map((entry) => <Field key={entry.key} label={`${entry.en} · ${entry.module}`} value={labels[entry.key] ?? ''} onChange={(next) => setLabels((current) => ({ ...current, [entry.key]: next }))}/>)}</div>
      {pageEntries.length === 0 && <p className="muted">No translation keys match "{labelSearch}".</p>}
      <div className="pagination">
        <span>Showing {pageEntries.length ? (page - 1) * LABELS_PER_PAGE + 1 : 0}–{(page - 1) * LABELS_PER_PAGE + pageEntries.length} of {filteredEntries.length} labels</span>
        <div><button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button><button className="current">{page} / {totalPages}</button><button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button></div>
      </div>
    </ScrollModal>}
    {previewLang && <ScrollModal eyebrow="LANGUAGE PREVIEW" title={`${previewLang.name} Interface Preview`} subtitle="Sample of translated portal labels" close={() => setPreviewLang(null)}>
      {translationEntries.slice(0, 12).map((entry) => <div className="read-only" key={entry.key}><span>{entry.en}</span><strong>{(labelSeed[previewLang.code] || {})[entry.key] || <em>Not translated</em>}</strong></div>)}
    </ScrollModal>}
    {creating && <ScrollModal eyebrow="APMC SUPER ADMIN · ADD LANGUAGE" title="Add Language" subtitle="New languages start at 0% translation completion." close={() => setCreating(false)} actions={<><button className="button secondary" onClick={() => setCreating(false)}>Cancel</button><button className="button primary" onClick={createLanguage}>Save</button></>}>
      <div className="form-grid">
        <Field label="Language Name *" value={form.name} onChange={(value) => update({ name: value })}/>
        {errors.name && <small className="field-error" style={{ gridColumn: '1 / -1', marginTop: '-.6rem' }}>{errors.name}</small>}
        <Field label="Language Code *" value={form.code} onChange={(value) => update({ code: value })}/>
        {errors.code && <small className="field-error" style={{ gridColumn: '1 / -1', marginTop: '-.6rem' }}>{errors.code}</small>}
        <Field label="Display Name *" value={form.displayName} onChange={(value) => update({ displayName: value })}/>
        {errors.displayName && <small className="field-error" style={{ gridColumn: '1 / -1', marginTop: '-.6rem' }}>{errors.displayName}</small>}
        <Field label="Direction" value={form.direction} options={['Left to Right', 'Right to Left']} onChange={(value) => update({ direction: value })}/>
        <Field label="Active" value={form.active ? 'Active' : 'Inactive'} options={['Active', 'Inactive']} onChange={(value) => update({ active: value === 'Active' })}/>
      </div>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 9. Audit Center                                                        */
/* ---------------------------------------------------------------------- */

const auditModules = [...new Set(auditRows.map((row) => row.module))]

export function AuditCenter() {
  const [filters, setFilters] = useState({ date: '', user: 'All Users', module: 'All Modules', status: 'All Statuses', search: '' })
  const [toast, setToast] = useState('')
  const change = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const filtered = auditRows.filter((row) => (!filters.date || row.timestamp.startsWith(filters.date)) && (filters.user === 'All Users' || row.user === filters.user) && (filters.module === 'All Modules' || row.module === filters.module) && (filters.status === 'All Statuses' || row.status === filters.status) && `${row.action} ${row.remarks}`.toLowerCase().includes(filters.search.toLowerCase()))
  const clear = () => setFilters({ date: '', user: 'All Users', module: 'All Modules', status: 'All Statuses', search: '' })
  const uniqueUsers = [...new Set(auditRows.map((row) => row.user))]
  const exportAudit = () => { exportRowsAsCsv(filtered, [{ key: 'timestamp', label: 'Timestamp' }, { key: 'user', label: 'User' }, { key: 'module', label: 'Module' }, { key: 'action', label: 'Action' }, { key: 'status', label: 'Status' }, { key: 'remarks', label: 'Remarks' }], 'audit-center.csv'); setToast('Audit log exported successfully.') }
  return <section>
    <Head title="Audit Center" description="One complete, immutable audit log across the entire portal."><button className="button secondary" onClick={exportAudit}><Download size={16}/> Export</button></Head>
    {toast && <Toast message={toast} onClose={() => setToast('')}/>}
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
  const commodities = useMasterCommodities()
  const [report, setReport] = useState('user')
  const [toast, setToast] = useState('')
  const exportFile = (format) => { const file = new Blob([`APMC Digital Mandi - ${systemReportTypes.find(([key]) => key === report)[1]}\nGenerated ${new Date().toISOString()}`], { type: 'text/plain' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = `${report}-report.${format}`; link.click(); URL.revokeObjectURL(link.href); setToast(`${systemReportTypes.find(([key]) => key === report)[1]} exported as ${format.toUpperCase()}.`) }
  return <section>
    <Head title="System Reports" description="Administrative reports only — no business/financial dashboards."><button className="button secondary" onClick={() => exportFile('pdf')}><Download size={16}/> PDF</button><button className="button secondary" onClick={() => exportFile('xlsx')}><Download size={16}/> Excel</button><button className="button secondary" onClick={() => exportFile('csv')}><Download size={16}/> CSV</button></Head>
    {toast && <Toast message={toast} onClose={() => setToast('')}/>}
    <article className="panel">
      <div className="filters">{systemReportTypes.map(([key, label]) => <button key={key} className={`button ${report === key ? 'primary' : 'secondary'}`} onClick={() => setReport(key)}>{label}</button>)}</div>
      {report === 'user' && <div className="table-wrap"><table className="data-table"><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Last Login</th></tr></thead><tbody>{users.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.role}</td><td><Status>{row.status}</Status></td><td>{row.lastLogin}</td></tr>)}</tbody></table></div>}
      {report === 'role' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Role</th><th>User Count</th></tr></thead><tbody>{roleOptions.map((role) => <tr key={role}><td>{role}</td><td>{users.filter((row) => row.role === role).length}</td></tr>)}</tbody></table></div>}
      {report === 'config' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Configuration Item</th><th>Current Value</th></tr></thead><tbody><tr><td>Active Fee Version</td><td>{feeVersions.find((row) => row.status === 'Active')?.version}</td></tr><tr><td>Enabled Workflow Rules</td><td>{workflowRules.filter((row) => row.status === 'Enabled').length} of {workflowRules.length}</td></tr><tr><td>Active Languages</td><td>{languages.filter((row) => row.status === 'Active').length}</td></tr></tbody></table></div>}
      {report === 'audit' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Timestamp</th><th>Module</th><th>Action</th><th>User</th></tr></thead><tbody>{auditRows.slice(0, 10).map((row) => <tr key={row.id}><td>{row.timestamp}</td><td>{row.module}</td><td>{row.action}</td><td>{row.user}</td></tr>)}</tbody></table></div>}
      {report === 'usage' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Metric</th><th>Value</th></tr></thead><tbody><tr><td>Total Users</td><td>{users.length}</td></tr><tr><td>Active Sessions</td><td>09</td></tr><tr><td>Today's Transactions</td><td>14</td></tr><tr><td>Storage Used</td><td>{license.storageUsed}</td></tr></tbody></table></div>}
      {report === 'login' && <div className="table-wrap"><table className="data-table"><thead><tr><th>User</th><th>Role</th><th>Last Login</th><th>Status</th></tr></thead><tbody>{users.map((row) => <tr key={row.id}><td>{row.name}</td><td>{row.role}</td><td>{row.lastLogin}</td><td><Status>{row.status}</Status></td></tr>)}</tbody></table></div>}
      {report === 'master' && <div className="table-wrap"><table className="data-table"><thead><tr><th>Master</th><th>Total Records</th><th>Active</th></tr></thead><tbody><tr><td>Commodity Master</td><td>{commodities.length}</td><td>{commodities.filter((row) => row.status === 'Active').length}</td></tr>{Object.entries(masterConfigs).map(([key, config]) => <tr key={key}><td>{config.title}</td><td>{config.seed.length}</td><td>{config.seed.filter((row) => row.status === 'Active').length}</td></tr>)}</tbody></table></div>}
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
  const [restoring, setRestoring] = useState(null)
  const runBackup = () => {
    const stamp = nowStamp()
    const entry = { id: `BK-${backupSeq++}`, date: `${stamp.date}, ${stamp.time}`, type: 'Manual', size: `${(2.2 + Math.round((rows.length % 5) * 3) / 100).toFixed(1)} GB`, status: 'Success' }
    backups = [entry, ...backups]; setRows(backups)
    pushAudit({ module: 'Backup & Recovery', action: 'Manual Backup Triggered', oldValue: '—', newValue: entry.id, market: '—', remarks: 'Manual backup completed successfully.' })
    setMessage(`Manual backup ${entry.id} completed successfully.`)
  }
  const confirmRestore = () => {
    pushAudit({ module: 'Backup & Recovery', action: 'Backup Restored', oldValue: '—', newValue: restoring.id, market: '—', remarks: `System restored from backup ${restoring.id}.` })
    setMessage(`System successfully restored from backup ${restoring.id}.`)
    setRestoring(null)
  }
  return <section>
    <Head title="Backup & Recovery" description="Scheduled and manual backups, retention and restore."><button className="button primary" onClick={runBackup}><Database size={16}/> Run Manual Backup</button></Head>
    {message && <Toast message={message} onClose={() => setMessage('')}/>}
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
      <Kpi label="Last Backup Status" value="Success" note={rows[0]?.date}/>
      <Kpi label="Retention Policy" value="30 Days" note="Rolling daily backups"/>
      <Kpi label="Storage Used" value={license.storageUsed} note="Of allocated quota"/>
    </div>
    <article className="panel">
      <PanelTitle title="Backup History" note="Most recent first"/>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Backup ID</th><th>Date</th><th>Type</th><th>Size</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.date}</td><td>{row.type}</td><td>{row.size}</td><td><Status>{row.status}</Status></td><td className="table-actions"><button title="Restore" onClick={() => setRestoring(row)}><RefreshCcw size={15}/> Restore</button></td></tr>)}</tbody></table></div>
    </article>
    {restoring && <ScrollModal eyebrow="CONFIRM RESTORE" title={`Restore from ${restoring.id}?`} subtitle={`Backup taken on ${restoring.date}`} close={() => setRestoring(null)} actions={<><button className="button secondary" onClick={() => setRestoring(null)}>Cancel</button><button className="button primary" onClick={confirmRestore}>Confirm Restore</button></>}>
      <div className="alert warning"><AlertTriangle size={18}/><span>Restoring will roll back system data to the state captured in this backup. This action is logged in the Audit Center.</span></div>
    </ScrollModal>}
  </section>
}

/* ---------------------------------------------------------------------- */
/* 13. System Settings                                                    */
/* ---------------------------------------------------------------------- */

const monthOptions = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function SystemSettings() {
  const [form, setForm] = useState({ portalName: 'APMC Digital Mandi', timezone: 'Asia/Kolkata (IST)', currency: 'INR (₹)', financialYear: 'April – March', customStartMonth: 'May', customEndMonth: 'April', sessionTimeout: '20', minPasswordLength: '8', mfa: 'Enabled' })
  const [message, setMessage] = useState('')
  const update = (patch) => setForm((current) => ({ ...current, ...patch }))
  const activeFinancialYear = form.financialYear === 'Custom Financial Year' ? `${form.customStartMonth} – ${form.customEndMonth}` : form.financialYear
  const save = () => { pushAudit({ module: 'System Settings', action: 'Settings Updated', oldValue: '—', newValue: activeFinancialYear, market: '—', remarks: 'Portal configuration saved.' }); setMessage('System Settings updated successfully.') }
  return <section>
    <Head title="System Settings" description="Portal branding, localization and security configuration."/>
    {message && <Toast message={message} onClose={() => setMessage('')}/>}
    <section className="ops-section">
      <div className="form-grid">
        <Field label="Portal Name" value={form.portalName} onChange={(value) => update({ portalName: value })}/>
        <Field label="Timezone" value={form.timezone} readOnly/>
        <Field label="Currency" value={form.currency} readOnly/>
        <Field label="Financial Year" value={form.financialYear} options={['April – March', 'January – December', 'Custom Financial Year']} onChange={(value) => update({ financialYear: value })}/>
        {form.financialYear === 'Custom Financial Year' && <>
          <Field label="Financial Year Start (Month)" value={form.customStartMonth} options={monthOptions} onChange={(value) => update({ customStartMonth: value })}/>
          <Field label="Financial Year End (Month)" value={form.customEndMonth} options={monthOptions} onChange={(value) => update({ customEndMonth: value })}/>
        </>}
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
    {message && <Toast message={message} onClose={() => setMessage('')}/>}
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
    <Head title="License Management" description="System information dashboard — license, version, health and usage at a glance."/>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
      <Kpi label="Current Product Version" value={license.version} note="Deployed release"/>
      <Kpi label="Installed Build" value={license.build} note="Current build number"/>
      <Kpi label="License Expiry" value={license.expiry} note="Renewal required before this date"/>
      <Kpi label="Database Version" value={license.dbVersion} note="Data layer version"/>
    </div>
    <div className="ops-kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginTop: '.75rem' }}>
      <Kpi label="Active Users" value={String(license.totalUsers).padStart(2, '0')} note="Licensed seats in use"/>
      <Kpi label="Storage Used" value={license.storageUsed} note="Of allocated quota"/>
      <Kpi label="Last Backup Date" value={license.lastBackup} note="Most recent successful backup"/>
      <Kpi label="Last System Update" value={license.lastUpdate} note="Most recent platform update"/>
    </div>
    <article className="panel">
      <PanelTitle title="System Health" note="Live status of core services"/>
      <div className="read-only"><span>Database Status</span><strong><Status>{systemHealth.database}</Status></strong></div>
      <div className="read-only"><span>Server Status</span><strong><Status>{systemHealth.server}</Status></strong></div>
      <div className="read-only"><span>API Status</span><strong><Status>{systemHealth.api}</Status></strong></div>
    </article>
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
