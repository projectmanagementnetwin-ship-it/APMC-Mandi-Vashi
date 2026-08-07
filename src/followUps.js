import { useSyncExternalStore } from 'react'

let followUpSeq = 1
let followUpRows = []

const listeners = new Set()
function notify() { listeners.forEach((fn) => fn()) }
function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
function getFollowUps() { return followUpRows }

export function useFollowUps() { return useSyncExternalStore(subscribe, getFollowUps) }

export function requestFollowUp({ trader, outstanding, requestedBy }) {
  const stamp = new Date()
  const row = { id: `FU-${followUpSeq++}`, trader, outstanding, requestedBy, assignedTo: 'Inspector Team', status: 'Pending', date: stamp.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }), time: stamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) }
  followUpRows = [row, ...followUpRows]
  notify()
  return row
}

export function resolveFollowUp(id, status) {
  followUpRows = followUpRows.map((row) => row.id === id ? { ...row, status } : row)
  notify()
}
