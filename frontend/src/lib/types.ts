// Shapes returned by the AegisSOC FastAPI backend (report section 3.14).
export type Severity = 'high' | 'medium' | 'low'
export type AlertStatus = 'new' | 'explained' | 'triaged' | 'awaiting_approval' | 'closed' | 'dismissed'
export type LogSource = 'firewall' | 'windows' | 'linux' | 'network'

export interface AlertSourceRef {
  title: string
  ref: string // e.g. "T1110" or "CVE-2024-1234" or a playbook id
}

export interface Alert {
  id: string
  created_at: string
  source: LogSource
  host: string | null
  src_ip: string | null
  user: string | null
  category: string | null
  technique: { id: string; name: string } | null
  severity: Severity
  status: AlertStatus
  if_score: number
  ae_score: number
  top_features: { name: string; value: number }[]
  explanation: string | null
  sources: AlertSourceRef[]
  suggested_action: string | null
}

export interface AlertFilters {
  severity?: Severity | ''
  source?: LogSource | ''
  status?: AlertStatus | ''
  since?: string // ISO time
}

export interface Stats {
  by_severity: Record<Severity, number>
  by_source: { source: LogSource; count: number }[]
  over_time: { time: string; count: number }[]
  open_alerts: number
  awaiting_approval: number
}
