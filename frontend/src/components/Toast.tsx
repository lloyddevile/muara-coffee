import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { IconCheck, IconWarning, IconX } from './Icons'

export type ToastKind = 'info' | 'success' | 'warning' | 'error'

export interface ToastOptions {
  description?: string
  kind?: ToastKind
  duration?: number
}

interface ToastItem {
  id: number
  title: string
  description?: string
  kind: ToastKind
}

interface ToastContextValue {
  show: (title: string, options?: ToastOptions) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const STYLES: Record<ToastKind, string> = {
  info: 'border-l-sky-500 bg-white',
  success: 'border-l-emerald-500 bg-white',
  warning: 'border-l-amber-500 bg-white',
  error: 'border-l-red-500 bg-white',
}

const ICON_STYLES: Record<ToastKind, string> = {
  info: 'bg-sky-100 text-sky-700',
  success: 'bg-emerald-100 text-emerald-700',
  warning: 'bg-amber-100 text-amber-700',
  error: 'bg-red-100 text-red-700',
}

function ToastIcon({ kind }: { kind: ToastKind }) {
  if (kind === 'success') return <IconCheck className="h-4 w-4" />
  if (kind === 'warning' || kind === 'error') return <IconWarning className="h-4 w-4" />
  return <span className="text-xs font-bold">i</span>
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const counter = useRef(0)

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const show = useCallback(
    (title: string, options: ToastOptions = {}) => {
      const id = ++counter.current
      const item: ToastItem = {
        id,
        title,
        description: options.description,
        kind: options.kind ?? 'info',
      }
      setToasts((prev) => [...prev.slice(-3), item])
      const duration = options.duration ?? 4500
      window.setTimeout(() => dismiss(id), duration)
    },
    [dismiss],
  )

  const value = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-3 pt-safe"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-coffee-200/70 border-l-4 p-3 shadow-soft ${STYLES[t.kind]}`}
          >
            <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${ICON_STYLES[t.kind]}`}>
              <ToastIcon kind={t.kind} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug text-coffee-900">{t.title}</p>
              {t.description && <p className="mt-0.5 text-xs leading-snug text-coffee-600">{t.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="-mr-1 -mt-1 rounded-full p-1.5 text-coffee-400 hover:bg-coffee-100 hover:text-coffee-700"
              aria-label="Tutup notifikasi"
            >
              <IconX className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast harus dipakai di dalam ToastProvider')
  return ctx
}
