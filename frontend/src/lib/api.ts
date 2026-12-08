import type { Alert, AlertFilters, Stats } from './types'

const TOKEN_KEY = 'aegissoc-token'

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}
export function setToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token)
    else window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  let res: Response
  try {
    res = await fetch(path, { ...init, headers })
  } catch {
    throw new ApiError(0, 'Cannot reach the AegisSOC backend. Check that the API server is running.')
  }
  if (res.status === 401 && token && !path.startsWith('/api/auth/')) {
    // Expired or revoked session: drop it and go back to sign-in.
    setToken(null)
    try {
      window.localStorage.removeItem('aegissoc-user')
    } catch {
      /* ignore */
    }
    window.location.assign('/login')
  }
  if (!res.ok) {
    let detail = res.statusText || 'Request failed'
    try {
      const body = await res.json()
      if (typeof body?.detail === 'string') detail = body.detail
    } catch {
      /* non-JSON error */
    }
    throw new ApiError(res.status, detail)
  }
  return (await res.json()) as T
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: { name: string; email: string } }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string) =>
    request<{ token: string; user: { name: string; email: string } }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  alerts: (filters: AlertFilters = {}) => {
    const q = new URLSearchParams()
    Object.entries(filters).forEach(([k, val]) => val && q.set(k, String(val)))
    const qs = q.toString()
    return request<Alert[]>(`/api/alerts${qs ? `?${qs}` : ''}`)
  },
  alert: (id: string) => request<Alert>(`/api/alerts/${encodeURIComponent(id)}`),
  decide: (id: string, decision: 'approve' | 'reject', note?: string) =>
    request<Alert>(`/api/alerts/${encodeURIComponent(id)}/decision`, {
      method: 'POST',
      body: JSON.stringify({ decision, note }),
    }),
  stats: () => request<Stats>('/api/stats'),
  reportUrl: (id: string) => `/api/reports/${encodeURIComponent(id)}`,
}

/** Downloads the PDF incident report with the auth header attached. */
export async function downloadReport(id: string) {
  const token = getToken()
  const res = await fetch(api.reportUrl(id), { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  if (!res.ok) throw new ApiError(res.status, 'Report is not available yet.')
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `aegissoc-incident-${id}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}
