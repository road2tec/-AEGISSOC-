import { Download, FileText, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SeverityBadge, StatusBadge } from '../components/Badges'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { api, downloadReport } from '../lib/api'
import { formatTime, SOURCE_LABEL } from '../lib/format'
import { useAsync } from '../lib/useAsync'

export default function Reports() {
  const closed = useAsync(async () => {
    const [c, d] = await Promise.all([api.alerts({ status: 'closed' }), api.alerts({ status: 'dismissed' })])
    return [...c, ...d].sort((x, y) => y.created_at.localeCompare(x.created_at))
  }, [])
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const get = async (id: string) => {
    setBusy(id)
    setErr(null)
    try {
      await downloadReport(id)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">The report agent writes a PDF incident report when an alert is closed or dismissed.</p>
      {err && <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-ink" role="alert">{err}</p>}
      <section className="card min-w-0">
        {closed.loading ? (
          <LoadingState label="Loading reports" />
        ) : closed.error ? (
          <ErrorState error={closed.error} onRetry={closed.reload} />
        ) : !closed.data?.length ? (
          <EmptyState title="No reports yet">Reports appear once an analyst closes or dismisses an alert.</EmptyState>
        ) : (
          <ul className="divide-y divide-tint-2">
            {closed.data.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <FileText className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <Link to={`/app/alerts/${a.id}`} className="block truncate font-medium text-ink hover:text-brand-700">
                    {a.category ?? 'Unclassified anomaly'}
                  </Link>
                  <p className="truncate text-xs text-ink-muted">
                    {SOURCE_LABEL[a.source]} · {a.host ?? a.src_ip ?? '—'} · {formatTime(a.created_at)}
                  </p>
                </div>
                <SeverityBadge value={a.severity} />
                <StatusBadge value={a.status} />
                <button type="button" className="btn-secondary !py-2" onClick={() => get(a.id)} disabled={busy === a.id}>
                  {busy === a.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />} PDF
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
