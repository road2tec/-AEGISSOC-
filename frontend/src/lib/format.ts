import type { AlertStatus, LogSource, Severity } from './types'

export const SOURCE_LABEL: Record<LogSource, string> = {
  firewall: 'Firewall',
  windows: 'Windows',
  linux: 'Linux',
  network: 'Network device',
}
export const STATUS_LABEL: Record<AlertStatus, string> = {
  new: 'New',
  explained: 'Explained',
  triaged: 'Triaged',
  awaiting_approval: 'Awaiting approval',
  closed: 'Closed',
  dismissed: 'Dismissed',
}
export const SEVERITY_LABEL: Record<Severity, string> = { high: 'High', medium: 'Medium', low: 'Low' }

export function formatTime(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
