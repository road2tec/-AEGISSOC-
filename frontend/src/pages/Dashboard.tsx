import { AlertOctagon, ArrowRight, Bell, Clock3, ShieldAlert } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { SeverityBadge, StatusBadge } from '../components/Badges'
import { tooltipStyle } from '../components/ChartTooltip'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { api } from '../lib/api'
import { formatTime, SOURCE_LABEL } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { useChartColors } from '../theme/useChartColors'
import { useReducedMotion } from '../theme/useReducedMotion'

function Kpi({ label, value, icon: Icon, tone }: { label: string; value: number; icon: typeof Bell; tone: string }) {
  return (
    <div className="card flex min-w-0 items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-glow">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm text-ink-muted">{label}</p>
        <p className="text-2xl font-bold tabular-nums text-ink">{value.toLocaleString()}</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const stats = useAsync(() => api.stats(), [])
  const recent = useAsync(() => api.alerts(), [])
  const c = useChartColors()
  const animate = !useReducedMotion()
  const tt = tooltipStyle(c)

  if (stats.loading) return <div className="card"><LoadingState label="Loading overview" /></div>
  if (stats.error || !stats.data) return <div className="card"><ErrorState error={stats.error ?? new Error('No data')} onRetry={stats.reload} /></div>
  const s = stats.data

  const timeData = s.over_time.map((p) => ({ ...p, label: formatTime(p.time) }))
  const sourceData = s.by_source.map((p) => ({ ...p, label: SOURCE_LABEL[p.source] ?? p.source }))

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Open alerts" value={s.open_alerts} icon={Bell} tone="bg-brand-50 text-brand-700" />
        <Kpi label="Awaiting approval" value={s.awaiting_approval} icon={Clock3} tone="bg-warning-soft text-warning-ink" />
        <Kpi label="High severity" value={s.by_severity.high} icon={AlertOctagon} tone="bg-danger-soft text-danger-ink" />
        <Kpi label="Medium severity" value={s.by_severity.medium} icon={ShieldAlert} tone="bg-accent-50 text-accent-700" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="card min-w-0 p-4 sm:p-5 xl:col-span-2" aria-labelledby="t-over-time">
          <h2 id="t-over-time" className="font-semibold text-ink">Alerts over time</h2>
          <div className="mt-4 h-64">
            {timeData.length === 0 ? (
              <EmptyState title="No alerts in this period" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={c.brand} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={c.brand} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: c.tick, fontSize: 11 }} axisLine={{ stroke: c.axis }} tickLine={false} minTickGap={24} />
                  <YAxis allowDecimals={false} tick={{ fill: c.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip {...tt} cursor={{ stroke: c.axis }} />
                  <Area isAnimationActive={animate} type="monotone" dataKey="count" name="Alerts" stroke={c.brand} strokeWidth={2} fill="url(#area-fill)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="card min-w-0 p-4 sm:p-5" aria-labelledby="t-by-source">
          <h2 id="t-by-source" className="font-semibold text-ink">Alerts by source</h2>
          <div className="mt-4 h-64">
            {sourceData.length === 0 ? (
              <EmptyState title="No alerts yet" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sourceData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: c.tick, fontSize: 11 }} axisLine={{ stroke: c.axis }} tickLine={false} interval={0} />
                  <YAxis allowDecimals={false} tick={{ fill: c.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip {...tt} />
                  <Bar isAnimationActive={animate} dataKey="count" name="Alerts" fill={c.accent} radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      <section className="card min-w-0" aria-labelledby="t-recent">
        <div className="flex items-center justify-between gap-3 border-b border-tint-2 px-4 py-3 sm:px-5">
          <h2 id="t-recent" className="font-semibold text-ink">Recent alerts</h2>
          <Link to="/app/alerts" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
            View all <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        {recent.loading ? (
          <LoadingState />
        ) : recent.error ? (
          <ErrorState error={recent.error} onRetry={recent.reload} />
        ) : !recent.data?.length ? (
          <EmptyState title="No alerts yet">Alerts appear here when the detection engine flags a window.</EmptyState>
        ) : (
          <ul className="divide-y divide-tint-2">
            {recent.data.slice(0, 6).map((a) => (
              <li key={a.id}>
                <Link to={`/app/alerts/${a.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3 transition hover:bg-tint-1 sm:px-5">
                  <SeverityBadge value={a.severity} />
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{a.category ?? 'Unclassified anomaly'}</span>
                  <span className="text-sm text-ink-muted">{a.host ?? a.src_ip ?? '—'}</span>
                  <StatusBadge value={a.status} />
                  <span className="w-full text-xs text-ink-muted sm:w-auto">{formatTime(a.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
