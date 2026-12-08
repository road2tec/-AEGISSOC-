import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Bot,
  BrainCircuit,
  Building2,
  Cpu,
  FileText,
  GraduationCap,
  HeartPulse,
  KeyRound,
  Layers,
  Lock,
  MessageSquareText,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Workflow,
} from 'lucide-react'
import { useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { PipelineIllustration } from '../components/PipelineIllustration'
import { PublicHeader } from '../components/PublicHeader'
import { useReveal } from '../components/useReveal'

const FEATURES = [
  {
    icon: Layers,
    title: 'Unified log collection',
    body: 'Firewall, Windows event, Linux syslog and router or switch logs arrive through Syslog, Winlogbeat and a Python forwarder, and are normalized into one JSON schema.',
  },
  {
    icon: BrainCircuit,
    title: 'Two unsupervised detectors',
    body: 'An Isolation Forest and an Autoencoder learn normal activity only, so they can flag unusual behaviour that no hand-written rule covers. No labelled attack data needed.',
  },
  {
    icon: MessageSquareText,
    title: 'Grounded explanations',
    body: 'An LLM with retrieval explains each alert in plain language, using MITRE ATT&CK techniques, CVE records and playbooks, and shows the passages it relied on.',
  },
  {
    icon: Bot,
    title: 'Four AI agents',
    body: 'Threat detection, malware analysis, incident response and report agents classify alerts, group related ones, suggest response steps and open tickets.',
  },
  {
    icon: BellRing,
    title: 'Real-time alerting',
    body: 'Alerts appear on the live dashboard with filters for severity, source and time, and are pushed to the team by e-mail or Telegram.',
  },
  {
    icon: FileText,
    title: 'Automatic PDF reports',
    body: 'When an alert is closed, the report agent writes an incident report with the explanation, timeline, analyst decision and actions taken.',
  },
]

const STEPS = [
  { title: 'Collect', body: 'Collector agents gather logs from the firewall, Windows, Linux and network devices.' },
  { title: 'Normalize', body: 'Each source is parsed, cleaned and mapped to the common schema; the raw line is kept as evidence.' },
  { title: 'Build features', body: 'Failed logins, distinct ports, traffic volume and new processes are counted over time windows.' },
  { title: 'Score', body: 'Isolation Forest and the Autoencoder score each window. Severity is higher when both agree.' },
  { title: 'Explain', body: 'For anomalous windows, the LLM reads related ATT&CK and CVE passages and explains the threat.' },
  { title: 'Triage', body: 'Agents classify the threat, group related alerts, suggest actions and create a ticket.' },
  { title: 'Approve and report', body: 'The analyst approves or rejects each action; the alert is closed with a PDF report.' },
]

const BENEFITS = [
  { icon: GraduationCap, title: 'Campus and lab networks', body: 'Watch labs, student portals and admin systems from one machine, with plain-language guidance for the administrator.' },
  { icon: Building2, title: 'Small and mid-sized businesses', body: 'Continuous monitoring and incident reports without hiring a security team or buying a commercial SIEM.' },
  { icon: HeartPulse, title: 'Clinics and bank branches', body: 'A low-cost monitoring layer for smaller sites that do not run their own SOC.' },
  { icon: ScanSearch, title: 'Catches what rules miss', body: 'Unsupervised models flag unusual activity even when nobody has written a rule for it yet.' },
  { icon: Sparkles, title: 'Fewer, clearer alerts', body: 'Related alerts are grouped into one incident, and each carries an explanation and next steps.' },
  { icon: Cpu, title: 'Runs on ordinary hardware', body: 'Open-source components packaged with Docker, designed for a single machine with 16 GB RAM.' },
]

const CONTROLS = [
  { icon: Lock, text: 'Dashboard and API require sign-in; only analyst accounts can approve actions.' },
  { icon: KeyRound, text: 'Collectors authenticate to the ingest endpoint with a token.' },
  { icon: UserCheck, text: 'Agents only suggest responses. Blocking an IP or isolating a host needs analyst approval.' },
  { icon: ShieldCheck, text: 'Only alert summaries with masked user names are sent to the LLM, never raw logs.' },
]

const LIMITS = [
  'Unusual is not always malicious: some false positives are expected and are reviewed by an analyst.',
  'Public benchmarks (CICIDS-2017, UNSW-NB15) are network-flow data, so lab host logs are tested separately.',
  'Explanation quality depends on the knowledge base and the LLM; the cited passages are stored for checking.',
  'The first version targets lab scale on one machine. Detection accuracy will be measured in Stage-II.',
]

const delay = (i: number) => ({ '--reveal-delay': `${Math.min(i, 6) * 70}ms` }) as CSSProperties

function SectionHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children?: string }) {
  return (
    <div className="reveal mx-auto max-w-2xl text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h2>
      {children && <p className="mt-3 text-ink-soft">{children}</p>}
    </div>
  )
}

export default function Landing() {
  const root = useRef<HTMLDivElement>(null)
  useReveal(root)

  return (
    <div ref={root} className="min-h-screen overflow-x-hidden">
      <PublicHeader />

      {/* ---------- Hero ---------- */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-50 via-page to-accent-50" aria-hidden />
        <div className="pointer-events-none absolute -left-24 -top-24 -z-10 h-80 w-80 animate-blob rounded-full bg-brand-400/25 blur-3xl" aria-hidden />
        <div
          className="pointer-events-none absolute -right-20 top-24 -z-10 h-96 w-96 animate-blob rounded-full bg-accent-400/20 blur-3xl"
          style={{ animationDelay: '-6s' }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.35] [background-image:radial-gradient(rgb(var(--tint-3))_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
          aria-hidden
        />

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-14 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[1.05fr_1fr] lg:gap-12 lg:pb-20">
          <div className="min-w-0">
            <span className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-brand-200 bg-surface/70 px-3 py-1 text-xs font-semibold text-brand-700 shadow-sm backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
              Open-source AI security operations
            </span>
            <h1
              className="mt-4 animate-fade-up text-[2rem] font-extrabold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]"
              style={{ animationDelay: '80ms' }}
            >
              Turn noisy security logs into <span className="gradient-text">clear, explained alerts</span>
            </h1>
            <p className="mt-4 max-w-xl animate-fade-up text-base text-ink-soft sm:text-lg" style={{ animationDelay: '160ms' }}>
              AegisSOC collects logs from your firewall, Windows, Linux and network devices, finds unusual activity with machine learning, and
              explains every alert in plain language, so a small team can see, understand and act on threats.
            </p>
            <div className="mt-6 flex animate-fade-up flex-wrap gap-3" style={{ animationDelay: '240ms' }}>
              <Link to="/register" className="btn-primary px-5 py-3">
                Get started <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <a href="#how-it-works" className="btn-glass px-5 py-3">
                <Workflow className="h-4 w-4" aria-hidden /> See how it works
              </a>
            </div>
            <ul className="mt-6 flex animate-fade-up flex-wrap gap-2" style={{ animationDelay: '320ms' }} aria-label="Core technologies">
              {['Isolation Forest', 'Autoencoder', 'LLM + RAG', 'MITRE ATT&CK'].map((t) => (
                <li key={t} className="rounded-lg border border-tint-2 bg-surface/60 px-2.5 py-1 text-xs font-medium text-ink-soft backdrop-blur">
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative min-w-0 animate-fade-up" style={{ animationDelay: '200ms' }}>
            <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-tr from-brand-500/20 to-accent-500/20 blur-2xl" aria-hidden />
            <div className="animate-float rounded-3xl border border-tint-2 bg-surface/80 p-4 shadow-2xl shadow-brand-900/10 backdrop-blur-xl sm:p-5">
              <div className="mb-3 flex items-center gap-1.5" aria-hidden>
                <span className="h-2.5 w-2.5 rounded-full bg-danger/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
                <span className="ml-2 text-xs font-medium text-ink-muted">Alert pipeline</span>
              </div>
              <PipelineIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="scroll-mt-20 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow="Features" title="One pipeline from raw log to resolved incident">
            Each layer feeds the next, so detection, explanation and reporting work from the same evidence.
          </SectionHeading>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }, i) => (
              <article
                key={title}
                className="reveal card group min-w-0 p-5 transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-glow"
                style={delay(i)}
              >
                <span className="icon-tile h-11 w-11 transition-transform duration-300 group-hover:scale-110">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-semibold text-ink">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Timeline ---------- */}
      <section id="how-it-works" className="scroll-mt-20 border-y border-tint-2 bg-surface/60 py-14 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <SectionHeading eyebrow="How it works" title="Seven steps for every window of log data">
            Normal windows are stored and nothing else happens. Anomalous ones move through explanation, triage and approval.
          </SectionHeading>
          <ol className="relative mt-10 grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-x-10">
            <span className="absolute bottom-4 left-[19px] top-4 w-px bg-gradient-to-b from-brand-400 via-accent-400 to-transparent md:hidden" aria-hidden />
            {STEPS.map((s, i) => (
              <li key={s.title} className="reveal relative flex min-w-0 gap-4" style={delay(i)}>
                <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-grad-from to-grad-to text-sm font-bold text-white shadow-glow">
                  {i + 1}
                </span>
                <div className="card min-w-0 flex-1 p-4">
                  <h3 className="font-semibold text-ink">{s.title}</h3>
                  <p className="mt-1 text-sm text-ink-soft">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Benefits ---------- */}
      <section id="benefits" className="scroll-mt-20 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow="Who it is for" title="Built for teams without a full SOC" />
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map(({ icon: Icon, title, body }, i) => (
              <div key={title} className="reveal flex min-w-0 gap-4 rounded-2xl p-4 transition hover:bg-surface hover:shadow-card" style={delay(i)}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold text-ink">{title}</h3>
                  <p className="mt-1 text-sm text-ink-soft">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Security & limitations ---------- */}
      <section id="security" className="scroll-mt-20 pb-14 sm:pb-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 sm:px-6 lg:grid-cols-2">
          <div className="reveal card min-w-0 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="icon-tile h-10 w-10">
                <Lock className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="text-xl font-bold text-ink">Security and privacy controls</h2>
            </div>
            <ul className="mt-5 space-y-3">
              {CONTROLS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex gap-3 text-sm text-ink-soft">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="reveal card min-w-0 p-5 sm:p-6" style={delay(1)}>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning-ink">
                <AlertTriangle className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="text-xl font-bold text-ink">Known limitations</h2>
            </div>
            <ul className="mt-5 space-y-3">
              {LIMITS.map((t) => (
                <li key={t} className="flex gap-3 text-sm text-ink-soft">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" aria-hidden />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="px-4 pb-14 sm:px-6 sm:pb-16">
        <div className="reveal relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-br from-grad-from via-primary to-sidebar-from px-6 py-10 text-center shadow-glow sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 animate-blob rounded-full bg-white/15 blur-2xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 animate-blob rounded-full bg-white/10 blur-2xl" style={{ animationDelay: '-8s' }} aria-hidden />
          <h2 className="relative text-2xl font-bold text-white sm:text-3xl">Bring explained, AI-assisted monitoring to your network</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/85">
            Create an analyst account, connect your collectors and review alerts with the evidence behind them.
          </p>
          <div className="relative mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn bg-white px-5 py-3 text-slate-900 shadow-lg hover:bg-white/90">
              Create account <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link to="/login" className="btn border border-white/40 bg-white/10 px-5 py-3 text-white backdrop-blur hover:bg-white/20">
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-tint-2 bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="min-w-0">
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-ink-muted">
              Adaptive AI-powered Security Operations Center for colleges and small organizations.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">Product</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {[
                ['#features', 'Features'],
                ['#how-it-works', 'How it works'],
                ['#security', 'Security'],
              ].map(([href, l]) => (
                <li key={href}>
                  <a href={href} className="text-ink-muted transition hover:text-brand-700">
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">Account</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/login" className="text-ink-muted transition hover:text-brand-700">Sign in</Link>
              </li>
              <li>
                <Link to="/register" className="text-ink-muted transition hover:text-brand-700">Create account</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">Built with</h3>
            <p className="mt-3 text-sm text-ink-muted">FastAPI, MongoDB, Scikit-learn, TensorFlow, React and Docker.</p>
          </div>
        </div>
        <div className="border-t border-tint-2">
          <p className="mx-auto max-w-7xl px-4 py-4 text-xs text-ink-muted sm:px-6">
            AegisSOC · B.E. Computer Engineering project, Navsahyadri Education Society’s Group of Institutions, Pune.
          </p>
        </div>
      </footer>
    </div>
  )
}
