import { BrainCircuit, MessageSquareText, ShieldCheck, UserCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ThemeSwitcher } from '../theme/ThemeSwitcher'
import { Logo } from './Logo'

const POINTS = [
  { icon: BrainCircuit, text: 'Unsupervised detection with Isolation Forest and an Autoencoder' },
  { icon: MessageSquareText, text: 'Plain-language explanations grounded in MITRE ATT&CK and CVE' },
  { icon: UserCheck, text: 'Every response action waits for analyst approval' },
]

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* brand panel */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-sidebar-from via-sidebar-from to-sidebar-to p-10 text-sidebar-ink lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 animate-blob rounded-full bg-brand-500/30 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-80 w-80 animate-blob rounded-full bg-accent-500/25 blur-3xl" style={{ animationDelay: '-7s' }} aria-hidden />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative my-auto max-w-md animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Analyst workspace
          </span>
          <h2 className="mt-4 text-3xl font-bold leading-tight text-white xl:text-4xl">See, understand and act on threats in your network.</h2>
          <ul className="mt-8 space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <Icon className="h-[18px] w-[18px] text-white" aria-hidden />
                </span>
                <span className="pt-1.5 text-sm text-sidebar-ink">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-sidebar-muted">AegisSOC · Adaptive AI-Powered Security Operations Center</p>
      </aside>

      {/* form panel */}
      <main className="relative flex min-w-0 flex-col bg-page">
        <div className="flex h-16 items-center justify-between px-4 sm:px-8">
          <span className="lg:invisible">
            <Logo />
          </span>
          <div className="flex items-center gap-1">
            <Link to="/" className="btn-ghost hidden sm:inline-flex">Home</Link>
            <ThemeSwitcher />
          </div>
        </div>
        <div className="flex flex-1 items-start justify-center px-4 pb-10 pt-4 sm:items-center sm:px-8 sm:py-8">
          <div className="w-full max-w-md animate-fade-up">
            <div className="card p-6 sm:p-8">
              <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
              <p className="mt-1.5 text-sm text-ink-muted">{subtitle}</p>
              <div className="mt-6">{children}</div>
            </div>
            <p className="mt-5 text-center text-sm text-ink-muted">{footer}</p>
          </div>
        </div>
      </main>
    </div>
  )
}
