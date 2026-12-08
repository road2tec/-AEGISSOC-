/**
 * Animated diagram of the AegisSOC pipeline (report figure 3.1), drawn in SVG.
 * Colours come from Tailwind fill-/stroke- classes (CSS properties), which do
 * resolve theme variables, unlike presentation attributes.
 */
const SOURCES = ['Firewall', 'Windows', 'Linux syslog', 'Network device']

export function PipelineIllustration() {
  return (
    <svg viewBox="0 0 500 360" className="h-auto w-full" role="img" aria-labelledby="pipeline-title pipeline-desc">
      <title id="pipeline-title">AegisSOC pipeline</title>
      <desc id="pipeline-desc">
        Logs from firewall, Windows, Linux and network devices are collected and normalized, scored by Isolation Forest and an
        Autoencoder, explained by an LLM with retrieval, handled by four agents, and held for analyst approval.
      </desc>
      <defs>
        <linearGradient id="pl-node" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="[stop-color:rgb(var(--grad-from))]" />
          <stop offset="1" className="[stop-color:rgb(var(--grad-to))]" />
        </linearGradient>
      </defs>

      {/* flows: sources -> collector */}
      {SOURCES.map((_, i) => {
        const y = 52 + i * 76
        return (
          <path
            key={i}
            d={`M128 ${y} C 152 ${y}, 152 176, 176 176`}
            className="animate-dash fill-none stroke-brand-500/70"
            strokeWidth="2"
            strokeDasharray="6 6"
            style={{ animationDelay: `${i * -0.3}s` }}
          />
        )
      })}
      {/* collector -> detection */}
      <path d="M288 160 C 310 160, 306 76, 330 76" className="animate-dash fill-none stroke-brand-500/70" strokeWidth="2" strokeDasharray="6 6" />
      {/* right column connectors */}
      {[
        [128, 150],
        [210, 232],
        [272, 292],
      ].map(([a, b]) => (
        <path key={a} d={`M405 ${a} L405 ${b}`} className="animate-dash fill-none stroke-accent-500/80" strokeWidth="2" strokeDasharray="6 6" />
      ))}

      {/* sources */}
      {SOURCES.map((label, i) => {
        const y = 34 + i * 76
        return (
          <g key={label}>
            <rect x="16" y={y} width="112" height="36" rx="10" className="fill-surface stroke-tint-2" strokeWidth="1.5" />
            <circle cx="32" cy={y + 18} r="4" className="fill-success" />
            <text x="42" y={y + 22.5} className="fill-ink text-[12px] font-semibold">
              {label}
            </text>
          </g>
        )
      })}

      {/* collector */}
      <rect x="176" y="120" width="112" height="112" rx="16" className="fill-surface stroke-brand-300" strokeWidth="1.5" />
      <text x="232" y="150" textAnchor="middle" className="fill-ink text-[12px] font-bold">
        Collect &amp;
      </text>
      <text x="232" y="166" textAnchor="middle" className="fill-ink text-[12px] font-bold">
        normalize
      </text>
      {[184, 198, 212].map((y, i) => (
        <rect key={y} x="196" y={y} width={[72, 56, 64][i]} height="6" rx="3" className="fill-brand-200" />
      ))}

      {/* detection engine */}
      <rect x="330" y="24" width="150" height="104" rx="16" fill="url(#pl-node)" />
      <circle cx="458" cy="44" r="6" className="origin-[458px_44px] animate-pulse-ring fill-white/70" />
      <circle cx="458" cy="44" r="4" className="fill-white" />
      <text x="346" y="50" className="fill-white text-[12.5px] font-bold">
        Detection engine
      </text>
      <rect x="346" y="62" width="118" height="24" rx="12" className="fill-white/20" />
      <text x="405" y="78" textAnchor="middle" className="fill-white text-[11px] font-semibold">
        Isolation Forest
      </text>
      <rect x="346" y="94" width="118" height="24" rx="12" className="fill-white/20" />
      <text x="405" y="110" textAnchor="middle" className="fill-white text-[11px] font-semibold">
        Autoencoder
      </text>

      {/* explain */}
      <rect x="330" y="150" width="150" height="60" rx="14" className="fill-surface stroke-accent-300" strokeWidth="1.5" />
      <text x="405" y="174" textAnchor="middle" className="fill-ink text-[12px] font-bold">
        LLM + RAG
      </text>
      <text x="405" y="192" textAnchor="middle" className="fill-ink-muted text-[10.5px]">
        ATT&amp;CK · CVE · playbooks
      </text>

      {/* agents */}
      <rect x="330" y="232" width="150" height="40" rx="12" className="fill-surface stroke-tint-2" strokeWidth="1.5" />
      <text x="405" y="256.5" textAnchor="middle" className="fill-ink text-[12px] font-semibold">
        Four AI agents
      </text>

      {/* approval */}
      <rect x="330" y="292" width="150" height="44" rx="14" className="fill-success-soft stroke-success/40" strokeWidth="1.5" />
      <path d="M350 314 l5 5 l9 -10" className="fill-none stroke-success-ink" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="372" y="318.5" className="fill-success-ink text-[12px] font-bold">
        Analyst approval
      </text>
    </svg>
  )
}
