import type { User } from './types'

const AUTH_KEY = 'muara_staff_auth'

export interface StaffSession {
  token: string
  user: User
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function loadSession(): StaffSession | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed.token === 'string' && parsed.user) return parsed as StaffSession
  } catch {
    // ignore corrupted storage
  }
  return null
}

export function saveSession(session: StaffSession | null) {
  if (session) localStorage.setItem(AUTH_KEY, JSON.stringify(session))
  else localStorage.removeItem(AUTH_KEY)
}

export function getToken(): string {
  return loadSession()?.token ?? ''
}

interface ApiOptions {
  method?: string
  body?: unknown
  auth?: boolean
  signal?: AbortSignal
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, signal } = options
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi internet kamu.', 0)
  }

  let data: unknown = null
  const contentType = res.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    try {
      data = await res.json()
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : '') || `Permintaan gagal (${res.status}).`
    throw new ApiError(message, res.status)
  }
  return data as T
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  return 'Terjadi kesalahan. Coba lagi.'
}
