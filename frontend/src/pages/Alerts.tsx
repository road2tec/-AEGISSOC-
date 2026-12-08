import { ChevronRight, Filter, RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { SeverityBadge, StatusBadge } from '../components/Badges'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { api } from '../lib/api'
import { formatTime, SOURCE_LABEL, STATUS_LABEL } from '../lib/format'
import type { AlertFilters, AlertStatus, LogSource, Severity } from '../lib/types'
import { useAsync } from '../lib/useAsync'

const RANGES = [
  { value: '', label: 'Any time' },
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
]
const HOURS: Record<string, number> = { '24h': 24, '7d': 24 * 7, '30d': 24 * 30 }

export default function Alerts() {
  const [severity, setSeverity] = useState<Severity | ''>('')
  const [source, setSource] = useState<LogSource | ''>('')
  const [status, setStatus] = useState<AlertStatus | ''>('')
  const [range, setRange] = useState('')
  const [since, setSince] = useState<string | undefined>(undefined)
  const pickRange = (value: string) => {
    setRange(value)
    setSince(value ? new Date(Date.now() - HOURS[value] * 3600_000).toISOString() : undefined)
  }

  const filters = useMemo<AlertFilters>(() => ({ severity, source, status, since }), [severity, source, status, since])

  const { data, error, loading, reload } = useAsync(() => api.alerts(filters), [filters])
  const active = severity || source || status || range

  return (
    <div className="space-y-4">
      <section className="card p-4" aria-label="Filters">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
          <Filter className="h-4 w-4 text-brand-700" aria-hidden /> Filters
          {active && (
            <button
              type="button"
              className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
              onClick={() => {
                setSeverity('')
                setSource('')
                setStatus('')
                pickRange('')
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reset
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="min-w-0">
            <span className="label">Severity</span>
            <select className="input" value={severity} onChange={(e) => setSeverity(e.target.value as Severity | '')}>
              <option value="">All severities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
          <label className="min-w-0">
            <span className="label">Source</span>
            <select className="input" value={source} onChange={(e) => setSource(e.target.value as LogSource | '')}>
              <option value="">All sources</option>
              {Object.entries(SOURCE_LABEL).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </label>
          <label className="min-w-0">
            <span className="label">Status</span>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value as AlertStatus | '')}>
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </label>
          <label className="min-w-0">
            <span className="label">Time</span>
            <select className="input" value={range} onChange={(e) => pickRange(e.target.value)}>
              {RANGES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="card min-w-0 overflow-hidden" aria-label="Alert list">
        {loading ? (
          <LoadingState label="Loading alerts" />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data?.length ? (
          <EmptyState title="No alerts match these filters">Try widening the time range or clearing a filter.</EmptyState>
        ) : (
          <>
            {/* table: md and up */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-tint-1 text-xs uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Severity</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Alert</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Source</th>
                    <th scope="col" className="hidden px-4 py-3 font-semibold lg:table-cell">Host / IP</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Time</th>
                    <th scope="col" className="w-10 px-2 py-3"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tint-2">
                  {data.map((a) => (
                    <tr key={a.id} className="group transition hover:bg-tint-1">
                      <td className="px-4 py-3"><SeverityBadge value={a.severity} /></td>
                      <td className="max-w-[18rem] px-4 py-3">
                        <Link to={`/app/alerts/${a.id}`} className="block truncate font-medium text-ink hover:text-brand-700">
                          {a.category ?? 'Unclassified anomaly'}
                        </Link>
                        {a.technique && <span className="text-xs text-ink-muted">{a.technique.id} · {a.technique.name}</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{SOURCE_LABEL[a.source]}</td>
                      <td className="hidden px-4 py-3 font-mono text-xs text-ink-soft lg:table-cell">{a.host ?? a.src_ip ?? '—'}</td>
                      <td className="px-4 py-3"><StatusBadge value={a.status} /></td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-muted">{formatTime(a.created_at)}</td>
                      <td className="px-2 py-3">
                        <Link to={`/app/alerts/${a.id}`} className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition group-hover:translate-x-0.5 hover:bg-surface hover:text-brand-700" aria-label={`Open alert ${a.id}`}>
                          <ChevronRight className="h-4 w-4" aria-hidden />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* cards: small screens */}
            <ul className="divide-y divide-tint-2 md:hidden">
              {data.map((a) => (
                <li key={a.id}>
                  <Link to={`/app/alerts/${a.id}`} className="block px-4 py-3 transition hover:bg-tint-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge value={a.severity} />
                      <StatusBadge value={a.status} />
                      <span className="ml-auto text-xs text-ink-muted">{formatTime(a.created_at)}</span>
                    </div>
                    <p className="mt-1.5 truncate font-medium text-ink">{a.category ?? 'Unclassified anomaly'}</p>
                    <p className="truncate text-xs text-ink-muted">
                      {SOURCE_LABEL[a.source]} · {a.host ?? a.src_ip ?? '—'}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="border-t border-tint-2 px-4 py-2.5 text-xs text-ink-muted">{data.length} alert{data.length === 1 ? '' : 's'}</p>
          </>
        )}
      </section>
    </div>
  )
}
