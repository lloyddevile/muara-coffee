import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CupLogo, IconBell, IconCheck, IconClock, IconCoffee, IconLogout, IconRefresh } from '../components/Icons'
import { ShiftGate } from '../components/ShiftGate'
import { useToast } from '../components/Toast'
import { api, errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatTime, itemsSummary, relativeTime, rupiah } from '../lib/format'
import { useRealtime } from '../lib/realtime'
import { playDing } from '../lib/sound'
import type { Order } from '../lib/types'

export default function BaristaPage() {
  return (
    <ShiftGate
      storageKey="muara_shift_barista"
      title="Mulai Shift Barista"
      subtitle="Antrean pesanan tampil berurutan dari yang paling awal diteruskan kasir. Aktifkan suara dulu agar notifikasi pesanan masuk terdengar."
    >
      <BaristaBoard />
    </ShiftGate>
  )
}

function BaristaBoard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { show } = useToast()

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [offset, setOffset] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  const load = useCallback(async () => {
    try {
      const res = await api<{ orders: Order[]; server_time: string }>('/barista/queue')
      setOrders(res.orders)
      setOffset(new Date(res.server_time).getTime() - Date.now())
      setLoadError('')
    } catch (err) {
      setLoadError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => void load(), 15000)
    return () => window.clearInterval(timer)
  }, [load])

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(tick)
  }, [])

  useRealtime('staff', {
    'order:forwarded': (o: Order) => {
      playDing()
      show(`Pesanan masuk antrean — Meja ${o.table_number}`, {
        description: `${o.customer_name} • ${itemsSummary(o)}`,
        kind: 'info',
      })
      void load()
    },
    'order:completed': () => void load(),
    'order:updated': () => void load(),
  })

  const complete = async (o: Order) => {
    setBusyId(o.id)
    try {
      await api(`/orders/${o.id}/complete`, { method: 'POST' })
      show(`Pesanan Meja ${o.table_number} selesai.`, { kind: 'success' })
      await load()
    } catch (err) {
      show(errorMessage(err), { kind: 'error' })
    } finally {
      setBusyId(null)
    }
  }

  const serverNow = now + offset

  return (
    <div className="min-h-screen bg-coffee-50">
      <header className="sticky top-0 z-30 bg-coffee-800 text-white shadow-sm pt-safe">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <CupLogo className="h-9 w-9" />
            <div className="leading-tight">
              <p className="text-base font-extrabold tracking-tight">Barista</p>
              <p className="flex items-center gap-1.5 text-[11px] text-coffee-100">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Shift aktif · {user?.name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold">
              <IconBell className="h-3.5 w-3.5" /> Suara aktif
            </span>
            <button
              type="button"
              className="rounded-lg p-2 text-coffee-100 hover:bg-white/10"
              aria-label="Keluar"
              title="Keluar"
              onClick={() => {
                logout()
                navigate('/login', { replace: true })
              }}
            >
              <IconLogout className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pb-24 pt-4">
        <div className="mb-3 flex items-end justify-between gap-2 px-1">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-coffee-900">
              Antrean Barista{' '}
              <span className="rounded-full bg-coffee-800 px-2.5 py-0.5 text-sm font-bold text-white">{orders.length}</span>
            </h1>
            <p className="mt-0.5 text-xs text-coffee-500">Urutan FIFO: pesanan yang paling awal diteruskan ada di paling atas.</p>
          </div>
        </div>

        {loadError && (
          <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            <span>{loadError}</span>
            <button type="button" className="btn-secondary px-2.5 py-1.5 text-xs" onClick={() => void load()}>
              <IconRefresh className="h-3.5 w-3.5" /> Coba Lagi
            </button>
          </div>
        )}

        {loading && orders.length === 0 ? (
          <div className="card p-10 text-center text-sm text-coffee-500">Memuat antrean...</div>
        ) : orders.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-12 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-coffee-100 text-coffee-600">
              <IconCoffee className="h-8 w-8" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold text-coffee-900">Antrean masih kosong</h2>
            <p className="mt-1 max-w-xs text-sm leading-relaxed text-coffee-600">
              Pesanan yang sudah lunas dan diteruskan kasir akan muncul di sini lengkap dengan suara notifikasi.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((o, idx) => {
              const busy = busyId === o.id
              return (
                <article key={o.id} className="card overflow-hidden shadow-soft">
                  <div className="flex items-start justify-between gap-3 border-b border-coffee-200/70 bg-coffee-50/70 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-coffee-800 text-base font-extrabold text-white">
                        #{idx + 1}
                      </span>
                      <div className="leading-tight">
                        <p className="text-2xl font-extrabold tracking-tight text-coffee-900">Meja {o.table_number}</p>
                        <p className="text-xs font-semibold text-coffee-600">{o.customer_name}</p>
                      </div>
                    </div>
                    <div className="text-right text-[11px] leading-tight text-coffee-500">
                      <p className="inline-flex items-center gap-1 font-semibold text-coffee-700">
                        <IconClock className="h-3.5 w-3.5" />
                        {relativeTime(o.forwarded_at, serverNow)}
                      </p>
                      <p className="mt-0.5">{o.order_code}</p>
                      <p>{formatTime(o.forwarded_at)}</p>
                    </div>
                  </div>

                  <div className="space-y-3 px-4 py-4">
                    {o.items.map((it) => (
                      <div key={it.id}>
                        <div className="flex items-baseline gap-2.5">
                          <span className="shrink-0 rounded-lg bg-coffee-800 px-2 py-0.5 text-base font-extrabold text-white">
                            {it.quantity}×
                          </span>
                          <span className="text-lg font-bold leading-snug text-coffee-900">{it.menu_name}</span>
                        </div>
                        {it.notes && (
                          <p className="mt-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-sm font-semibold text-amber-900">
                            Catatan: {it.notes}
                          </p>
                        )}
                      </div>
                    ))}
                    <p className="pt-1 text-xs text-coffee-500">
                      {o.payment_method === 'QRIS' ? 'Lunas QRIS' : 'Lunas Tunai'} · {rupiah(o.payable_amount)}
                    </p>
                  </div>

                  <div className="px-4 pb-4 pb-safe">
                    <button
                      type="button"
                      className="btn-success min-h-16 w-full rounded-2xl py-4 text-lg font-extrabold tracking-wide"
                      disabled={busy}
                      onClick={() => void complete(o)}
                    >
                      {busy ? (
                        'Menyimpan...'
                      ) : (
                        <>
                          <IconCheck className="h-6 w-6" /> Selesai
                        </>
                      )}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
