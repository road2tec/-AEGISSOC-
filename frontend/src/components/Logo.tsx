import { ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Logo({ to = '/', light = false }: { to?: string; light?: boolean }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2.5 rounded-lg" aria-label="AegisSOC home">
      <span className="icon-tile h-9 w-9 transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105">
        <ShieldCheck className="h-5 w-5" aria-hidden />
      </span>
      <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>
        Aegis<span className={light ? 'text-white/70' : 'text-brand-700'}>SOC</span>
      </span>
    </Link>
  )
}
