import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { api, getToken, setToken } from './api'

interface User {
  name: string
  email: string
}
interface AuthValue {
  token: string | null
  user: User | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthValue | null>(null)
const USER_KEY = 'aegissoc-user'

function readUser(): User | null {
  try {
    const raw = window.localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTok] = useState<string | null>(() => getToken())
  const [user, setUser] = useState<User | null>(() => readUser())

  const accept = useCallback((res: { token: string; user: User }) => {
    setToken(res.token)
    try {
      window.localStorage.setItem(USER_KEY, JSON.stringify(res.user))
    } catch {
      /* ignore */
    }
    setTok(res.token)
    setUser(res.user)
  }, [])

  const value = useMemo<AuthValue>(
    () => ({
      token,
      user,
      login: async (email, password) => accept(await api.login(email, password)),
      register: async (name, email, password) => accept(await api.register(name, email, password)),
      logout: () => {
        // Revoke the token server-side; the local session is cleared either way.
        if (getToken()) api.logout().catch(() => undefined)
        setToken(null)
        try {
          window.localStorage.removeItem(USER_KEY)
        } catch {
          /* ignore */
        }
        setTok(null)
        setUser(null)
      },
    }),
    [token, user, accept],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
