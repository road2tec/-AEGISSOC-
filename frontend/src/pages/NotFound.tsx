import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PublicHeader } from '../components/PublicHeader'

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <PublicHeader showNav={false} />
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
        <span className="icon-tile h-12 w-12"><Compass className="h-6 w-6" aria-hidden /></span>
        <h1 className="mt-4 text-2xl font-bold text-ink">Page not found</h1>
        <p className="mt-2 text-ink-muted">The page you were looking for does not exist.</p>
        <Link to="/" className="btn-primary mt-6">Back to home</Link>
      </div>
    </div>
  )
}
