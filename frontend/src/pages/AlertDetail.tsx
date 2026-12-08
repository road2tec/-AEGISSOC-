import { ArrowLeft, BookOpen, Check, Download, Loader2, Sparkles, Wrench, X } from 'lucide-react'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link, useParams } from 'react-router-dom'
import { SeverityBadge, StatusBadge } from '../components/Badges'
import { tooltipStyle } from '../components/ChartTooltip'
import { ErrorState, LoadingState } from '../components/States'
import { api, downloadReport } from '../lib/api'
import { formatTime, SOURCE_LABEL } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { useChartColors } from '../theme/useChartColors'
import { useReducedMotion } from '../theme/useReducedMotion'

function Field({ label, value, mono }: { label: string; value: string | null; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className={`mt-0.5 truncate text-sm font-medium text-ink ${mono ? 'font-mono' : ''}`}>{value ?? '—'}</dd>
    </div>
  )
}

export default function AlertDetail() {
  const { id = '' } = useParams()
  const { data: a, error, loading, reload, setData } = useAsync(() => api.alert(id), [id])
  const [busy, setBusy] = useState<'approve' | 'reject' | 'report' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const c = useChartColors()
  const animate = !useReducedMotion()

  if (loading) return <div className="card"><LoadingState label="Loading alert" /></div>
  if (error || !a) return <div className="card"><ErrorState error={error ?? new Error('Alert not found')} onRetry={reload} /></div>

  const decide = async (d: 'approve' | 'reject') => {
    setBusy(d)
    setActionError(null)
    try {
      setData(await api.decide(a.id, d))
    } catch (e) {
      setActionError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }
  const report = async () => {
    setBusy('report')
    setActionError(null)
    try {
      await downloadReport(a.id)
    } catch (e) {
      setActionError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const done = a.status === 'closed' || a.status === 'dismissed'

  return (
    <div className="space-y-4">
      <Link to="/app/alerts" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All alerts
      </Link>

      <section className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge value={a.severity} />
              <StatusBadge value={a.status} />
            </div>
            <h2 className="mt-2 text-xl font-bold text-ink">{a.category ?? 'Unclassified anomaly'}</h2>
            {a.technique && (
              <p className="mt-0.5 text-sm text-ink-soft">
                MITRE ATT&amp;CK <span className="font-mono font-semibold text-brand-700">{a.technique.id}</span> · {a.technique.name}
              </p>
            )}
          </div>
          {done && (
            <button type="button" className="btn-secondary" onClick={report} disabled={busy === 'report'}>
              {busy === 'report' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
              PDF report
            </button>
          )}
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-tint-2 pt-4 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="Detected" value={formatTime(a.created_at)} />
          <Field label="Source" value={SOURCE_LABEL[a.source]} />
          <Field label="Host" value={a.host} mono />
          <Field label="Source IP" value={a.src_ip} mono />
          <Field label="User" value={a.user} />
          <Field label="Alert ID" value={a.id} mono />
        </dl>
      </section>

      {actionError && (
        <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-ink" role="alert">{actionError}</p>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <section className="card min-w-0 p-4 sm:p-5 xl:col-span-3" aria-labelledby="t-explain">
          <h3 id="t-explain" className="flex items-center gap-2 font-semibold text-ink">
            <Sparkles className="h-4 w-4 text-brand-700" aria-hidden /> Explanation
          </h3>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
            {a.explanation ?? 'The explanation has not been generated yet.'}
          </p>
          {a.sources.length > 0 && (
            <>
              <h4 className="mt-5 flex items-center gap-2 text-sm font-semibold text-ink">
                <BookOpen className="h-4 w-4 text-brand-700" aria-hidden /> Sources used
              </h4>
              <ul className="mt-2 flex flex-wrap gap-2">
                {a.sources.map((s) => (
                  <li key={s.ref} className="rounded-lg border border-tint-2 bg-tint-1 px-2.5 py-1 text-xs text-ink-soft">
                    <span className="font-mono font-semibold text-ink">{s.ref}</span> · {s.title}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="card min-w-0 p-4 sm:p-5 xl:col-span-2" aria-labelledby="t-scores">
          <h3 id="t-scores" className="font-semibold text-ink">Detection scores</h3>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-tint-1 p-3">
              <p className="text-xs text-ink-muted">Isolation Forest</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-ink">{a.if_score.toFixed(3)}</p>
            </div>
            <div className="rounded-xl bg-tint-1 p-3">
              <p className="text-xs text-ink-muted">Autoencoder error</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-ink">{a.ae_score.toFixed(3)}</p>
            </div>
          </div>
          {a.top_features.length > 0 && (
            <>
              <h4 className="mt-4 text-sm font-semibold text-ink">Most unusual features</h4>
              <div className="mt-2 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={a.top_features} layout="vertical" margin={{ top: 0, right: 12, left: 4, bottom: 0 }}>
                    <CartesianGrid stroke={c.grid} strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tick={{ fill: c.tick, fontSize: 11 }} axisLine={{ stroke: c.axis }} tickLine={false} />
                    <YAxis type="category" dataKey="name" width={130} tick={{ fill: c.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip {...tooltipStyle(c)} />
                    <Bar isAnimationActive={animate} dataKey="value" name="Value" fill={c.brand} radius={[0, 6, 6, 0]} maxBarSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </section>
      </div>

      {a.suggested_action && (
        <section className="card p-4 sm:p-5" aria-labelledby="t-action">
          <h3 id="t-action" className="flex items-center gap-2 font-semibold text-ink">
            <Wrench className="h-4 w-4 text-brand-700" aria-hidden /> Suggested response
          </h3>
          <p className="mt-2 text-sm text-ink-soft">{a.suggested_action}</p>
          {a.status === 'awaiting_approval' ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={() => decide('approve')} disabled={busy !== null}>
                {busy === 'approve' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />} Approve action
              </button>
              <button type="button" className="btn-secondary" onClick={() => decide('reject')} disabled={busy !== null}>
                {busy === 'reject' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <X className="h-4 w-4" aria-hidden />} Reject as false positive
              </button>
            </div>
          ) : (
            <p className="mt-3 text-xs text-ink-muted">No decision is pending for this alert.</p>
          )}
        </section>
      )}
    </div>
  )
}
