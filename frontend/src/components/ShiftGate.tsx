import { useState, type ReactNode } from 'react'
import { CupLogo, IconBell } from './Icons'
import { playDing, unlockAudio } from '../lib/sound'

interface ShiftGateProps {
  storageKey: string
  title: string
  subtitle: string
  children: ReactNode
}

/**
 * Full-screen "Mulai Shift" gate that unlocks browser audio with a user
 * gesture before the cashier/barista dashboard starts receiving events.
 */
export function ShiftGate({ storageKey, title, subtitle, children }: ShiftGateProps) {
  const [started, setStarted] = useState(() => sessionStorage.getItem(storageKey) === '1')
  const [busy, setBusy] = useState(false)

  if (started) return <>{children}</>

  const start = async () => {
    setBusy(true)
    await unlockAudio()
    playDing()
    sessionStorage.setItem(storageKey, '1')
    setStarted(true)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-coffee-800 via-coffee-700 to-coffee-900 px-5 pt-safe pb-safe">
      <div className="w-full max-w-sm text-center text-white">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-white/10 ring-1 ring-white/20">
          <CupLogo className="h-14 w-14" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-coffee-100">{subtitle}</p>

        <div className="mt-6 rounded-2xl bg-white/10 p-4 text-left text-sm ring-1 ring-white/15">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-300/20 text-amber-200">
              <IconBell className="h-4 w-4" />
            </span>
            <div>
              <p className="font-semibold">Aktifkan suara notifikasi</p>
              <p className="mt-0.5 text-xs leading-relaxed text-coffee-100">
                Browser HP butuh satu ketukan sebelum mengizinkan suara <em>ding</em>. Tekan tombol di bawah untuk
                memulai shift dan menguji bunyi notifikasi.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={start}
          disabled={busy}
          className="mt-6 w-full rounded-2xl bg-amber-400 px-6 py-4 text-base font-extrabold text-coffee-900 shadow-lg transition hover:bg-amber-300 active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? 'Menyiapkan...' : 'Mulai Shift'}
        </button>
        <p className="mt-4 text-[11px] text-coffee-200">Suara tidak berbunyi? Periksa volume media HP dan izin suara browser.</p>
      </div>
    </div>
  )
}
