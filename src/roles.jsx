import { BadgeCheck, Building2, ClipboardCheck, Landmark, ShieldCheck, Store, Truck } from 'lucide-react'

export const roles = [
  { id: 'entry-gate', name: 'Entry Gate Operator', icon: Truck, dashboard: '/entry-gate/dashboard', color: '#0f6d78', focus: 'Vehicle arrivals and digital gate passes' },
  { id: 'exit-gate', name: 'Exit Gate Operator', icon: BadgeCheck, dashboard: '/exit-gate/dashboard', color: '#28698a', focus: 'Vehicle exit verification and movement closure' },
  { id: 'trader', name: 'Trader / Shopkeeper', icon: Store, dashboard: '/trader/dashboard', color: '#08766c', focus: 'Transaction visibility, declarations, and payments' },
  { id: 'inspector', name: 'Inspector', icon: ClipboardCheck, dashboard: '/inspector/dashboard', color: '#c0392b', focus: 'Rate bands, variance reviews, and investigations' },
  { id: 'accounts', name: 'Accounts Officer', icon: Landmark, dashboard: '/accounts/dashboard', color: '#1f7a52', focus: 'Declaration verification, fees, and collections' },
  { id: 'management', name: 'APMC Management', icon: Building2, dashboard: '/management/dashboard', color: '#3a4f8b', focus: 'Market operations, revenue, and compliance oversight' },
  { id: 'super-admin', name: 'Super Administrator', icon: ShieldCheck, dashboard: '/super-admin/dashboard', color: '#603e88', focus: 'System governance, configuration, and monitoring' },
]
