import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CupLogo } from '../components/Icons'
import { useToast } from '../components/Toast'
import { errorMessage } from '../lib/api'
import { homeForRole, useAuth } from '../lib/auth'
import type { Role } from '../lib/types'

const DEMO_ACCOUNTS: { label: string; username: string; password: string; role: Role }[] = [
  { label: 'Kasir', username: 'kasir', password: 'kasir123', role: 'cashier' },
  { label: 'Barista', username: 'barista', password: 'barista123', role: 'barista' },
  { label: 'Admin', username: 'admin', password: 'admin123', role: 'admin' },
]

const NEXT_ROLES: Record<string, Role[]> = {
  '/cashier': ['cashier', 'admin'],
  '/barista': ['barista', 'admin'],
  '/admin': ['admin'],
}

export function targetFor(role: Role, next: string | null): string {
  if (next && NEXT_ROLES[next]?.includes(role)) return next
  return homeForRole(role)
}

export default function LoginPage() {
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next')
  const { show } = useToast()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user) navigate(targetFor(user.role, next), { replace: true })
  }, [user, next, navigate])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const logged = await login(username.trim(), password)
      show(`Selamat datang, ${logged.name}`, { kind: 'success' })
      navigate(targetFor(logged.role, next), { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-coffee-800 via-coffee-700 to-coffee-900 px-4 py-8 pt-safe pb-safe">
      <div className="w-full max-w-sm">
        <div className="mb-5 text-center text-white">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
            <CupLogo className="h-12 w-12" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Masuk Staf</h1>
          <p className="mt-1 text-sm text-coffee-100">Muara Coffee — Kasir, Barista &amp; Admin</p>
        </div>

        <form onSubmit={submit} className="rounded-3xl bg-white p-5 shadow-soft">
          <div className="mb-3">
            <label className="label" htmlFor="username">
              Username
            </label>
            <input
              id="username"
              className="input"
              autoComplete="username"
              autoCapitalize="none"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="contoh: kasir"
            />
          </div>
          <div className="mb-4">
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="input"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full py-3 text-base" disabled={busy}>
            {busy ? 'Memeriksa...' : 'Masuk'}
          </button>

          <div className="mt-5 rounded-2xl bg-coffee-50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-coffee-500">Akun demo (ketuk untuk isi)</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username)
                    setPassword(acc.password)
                    setError('')
                  }}
                  className="rounded-xl border border-coffee-200 bg-white px-2 py-2 text-center text-xs font-semibold text-coffee-700 transition hover:border-coffee-400 hover:bg-coffee-100"
                >
                  {acc.label}
                  <span className="mt-0.5 block text-[10px] font-normal text-coffee-400">
                    {acc.username}/{acc.password}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </form>

        <div className="mt-4 flex items-center justify-between text-sm text-coffee-100">
          <Link to="/" className="hover:text-white hover:underline">
            ← Kembali ke beranda
          </Link>
          {user && (
            <button type="button" onClick={logout} className="hover:text-white hover:underline">
              Keluar dari akun {user.name}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
