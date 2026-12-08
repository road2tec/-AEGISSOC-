import type { AlertStatus, Severity } from '../lib/types'
import { SEVERITY_LABEL, STATUS_LABEL } from '../lib/format'

const sev: Record<Severity, string> = {
  high: 'bg-danger-soft text-danger-ink ring-danger/25',
  medium: 'bg-warning-soft text-warning-ink ring-warning/25',
  low: 'bg-tint-1 text-ink-soft ring-tint-3',
}
export function SeverityBadge({ value }: { value: Severity }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${sev[value]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {SEVERITY_LABEL[value]}
    </span>
  )
}

const st: Record<AlertStatus, string> = {
  new: 'bg-brand-50 text-brand-700 ring-brand-200',
  explained: 'bg-brand-50 text-brand-700 ring-brand-200',
  triaged: 'bg-accent-50 text-accent-700 ring-accent-200',
  awaiting_approval: 'bg-warning-soft text-warning-ink ring-warning/25',
  closed: 'bg-success-soft text-success-ink ring-success/25',
  dismissed: 'bg-tint-1 text-ink-muted ring-tint-3',
}
export function StatusBadge({ value }: { value: AlertStatus }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${st[value]}`}>
      {STATUS_LABEL[value]}
    </span>
  )
}
