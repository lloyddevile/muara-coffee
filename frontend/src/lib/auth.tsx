import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { api, loadSession, saveSession, type StaffSession } from './api'
import type { Role, User } from './types'

interface AuthContextValue {
  user: User | null
  token: string
  login: (username: string, password: string) => Promise<User>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function homeForRole(role: Role): string {
  if (role === 'admin') return '/admin'
  if (role === 'barista') return '/barista'
  return '/cashier'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StaffSession | null>(() => loadSession())

  const login = useCallback(async (username: string, password: string) => {
    const res = await api<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: { username, password },
      auth: false,
    })
    const next: StaffSession = { token: res.token, user: res.user }
    saveSession(next)
    setSession(next)
    return res.user
  }, [])

  const logout = useCallback(() => {
    saveSession(null)
    setSession(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user: session?.user ?? null, token: session?.token ?? '', login, logout }),
    [session, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider')
  return ctx
}
