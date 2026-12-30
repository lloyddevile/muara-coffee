import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CupLogo,
  IconArrowRight,
  IconBell,
  IconClock,
  IconCoffee,
  IconEdit,
  IconLogout,
  IconRefresh,
} from '../components/Icons'
import { ConfirmButton } from '../components/ConfirmButton'
import { ReviseOrderModal } from '../components/cashier/ReviseOrderModal'
import { ShiftGate } from '../components/ShiftGate'
import { StockPanel } from '../components/StockPanel'
import { useToast } from '../components/Toast'
import { api, errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatClock, formatTime, isPaid, isWaiting, itemsSummary, remainingMs, rupiah, statusLabel } from '../lib/format'
import { useRealtime } from '../lib/realtime'
import { playDing } from '../lib/sound'
import type { CashierOrdersResponse, Menu, Order } from '../lib/types'

export default function CashierPage() {
  return (
    <ShiftGate
      storageKey="muara_shift_cashier"
      title="Mulai Shift Kasir"
      subtitle="Dashboard kasir memantau pesanan masuk secara real-time. Aktifkan suara dulu agar notifikasi pesanan baru terdengar."
    >
      <CashierBoard />
    </ShiftGate>
  )
}

type Tab = 'waiting' | 'paid'

function CashierBoard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { show } = useToast()

  const [data, setData] = useState<CashierOrdersResponse | null>(null)
  const [menus, setMenus] = useState<Menu[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [activeTab, setActiveTab] = useState<Tab>('waiting')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [showStock, setShowStock] = useState(false)
  const [reviseOrder, setReviseOrder] = useState<Order | null>(null)
  const [offset, setOffset] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  const load = useCallback(async () => {
    try {
      const res = await api<CashierOrdersResponse>('/cashier/orders')
      setData(res)
      setOffset(new Date(res.server_time).getTime() - Date.now())
      setLoadError('')
    } catch (err) {
      setLoadError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  const loadMenus = useCallback(async () => {
    try {
      const res = await api<{ menus: Menu[] }>('/menus')
      setMenus(res.menus)
    } catch {
      // stock panel will show the last known list
    }
  }, [])

  useEffect(() => {
    void load()
    void loadMenus()
    const timer = window.setInterval(() => void load(), 15000)
    return () => window.clearInterval(timer)
  }, [load, loadMenus])

  useEffect(() => {
    if (!showStock) return
    void loadMenus()
  }, [showStock, loadMenus])

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(tick)
  }, [])

  useRealtime('staff', {
    'order:new': (o: Order) => {
      playDing()
      show(`Pesanan baru — Meja ${o.table_number}`, {
        description: `${o.customer_name} • ${o.payment_method === 'QRIS' ? 'QRIS' : 'Tunai'} • ${rupiah(o.payable_amount)} • ${itemsSummary(o)}`,
        kind: 'info',
      })
      void load()
    },
    'order:paid': (o: Order) => {
      playDing()
      show(
        o.status === 'PAID_AUTO'
          ? `QRIS lunas otomatis — Meja ${o.table_number}`
          : `Pembayaran terverifikasi — Meja ${o.table_number}`,
        {
          description: `${o.customer_name} • ${rupiah(o.payable_amount)} sudah lunas. Tekan "Teruskan ke Barista" bila pesanan siap dibuat.`,
          kind: 'success',
        },
      )
      void load()
    },
    'order:updated': () => void load(),
    'order:canceled': () => void load(),
    'order:expired': (o: Order) => {
      show(`Pesanan kedaluwarsa — Meja ${o.table_number}`, {
        description: `${o.customer_name} tidak membayar dalam batas waktu. Kode unik QRIS dilepas kembali.`,
        kind: 'warning',
      })
      void load()
    },
    'order:completed': () => void load(),
    'menu:updated': () => {
      void loadMenus()
      void load()
    },
  })

  const runAction = async (order: Order, action: () => Promise<unknown>, successMessage: string) => {
    setBusyId(order.id)
    try {
      await action()
      show(successMessage, { kind: 'success' })
      await load()
    } catch (err) {
      show(errorMessage(err), { kind: 'error' })
    } finally {
      setBusyId(null)
    }
  }

  const verify = (o: Order) =>
    runAction(o, () => api(`/orders/${o.id}/verify`, { method: 'POST' }), `Meja ${o.table_number} ditandai lunas.`)

  const forward = (o: Order) =>
    runAction(o, () => api(`/orders/${o.id}/forward`, { method: 'POST' }), `Pesanan Meja ${o.table_number} diteruskan ke barista.`)

  const cancel = async (o: Order) => {
    await runAction(o, () => api(`/orders/${o.id}/cancel`, { method: 'POST' }), `Pesanan Meja ${o.table_number} dibatalkan.`)
  }

  const waiting = data?.waiting ?? []
  const paid = data?.paid ?? []
  const queued = data?.queued_count ?? 0
  const serverNow = now + offset

  return (
    <div className="min-h-screen bg-coffee-50">
      <header className="sticky top-0 z-30 bg-coffee-800 text-white shadow-sm pt-safe">
        <div className="mx-auto max-w-6xl px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CupLogo className="h-9 w-9" />
              <div className="leading-tight">
                <p className="text-base font-extrabold tracking-tight">Kasir</p>
                <p className="flex items-center gap-1.5 text-[11px] text-coffee-100">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Shift aktif · notifikasi suara menyala
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {user?.role === 'admin' && (
                <Link to="/admin" className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-coffee-50 hover:bg-white/10">
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={() => setShowStock(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-2 text-xs font-bold hover:bg-white/20"
              >
                <IconCoffee className="h-4 w-4" /> Stok
              </button>
              <button
                type="button"
                className="rounded-lg p-2 text-coffee-100 hover:bg-white/10"
                title={`Keluar (${user?.name})`}
                aria-label="Keluar"
                onClick={() => {
                  logout()
                  navigate('/login', { replace: true })
                }}
              >
                <IconLogout className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-coffee-100">
            <span className="rounded-full bg-white/10 px-2.5 py-1">{user?.name}</span>
            <span className="rounded-full bg-white/10 px-2.5 py-1">Di barista: {queued}</span>
            <span className="ml-auto inline-flex items-center gap-1 text-coffee-200">
              <IconBell className="h-3.5 w-3.5" /> Suara notifikasi aktif
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 pb-20 pt-4 sm:px-4">
        {loadError && (
          <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            <span>{loadError}</span>
            <button type="button" className="btn-secondary px-2.5 py-1.5 text-xs" onClick={() => void load()}>
              <IconRefresh className="h-3.5 w-3.5" /> Coba Lagi
            </button>
          </div>
        )}

        {/* Mobile tabs */}
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-coffee-100 p-1 md:hidden">
          <button
            type="button"
            onClick={() => setActiveTab('waiting')}
            className={`rounded-lg px-3 py-2.5 text-sm font-bold transition ${
              activeTab === 'waiting' ? 'bg-white text-coffee-900 shadow-sm' : 'text-coffee-600'
            }`}
          >
            Belum Bayar ({waiting.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('paid')}
            className={`rounded-lg px-3 py-2.5 text-sm font-bold transition ${
              activeTab === 'paid' ? 'bg-white text-coffee-900 shadow-sm' : 'text-coffee-600'
            }`}
          >
            Siap Diteruskan ({paid.length})
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Column
            title="Belum Bayar"
            subtitle="WAITING_PAYMENT & WAITING_CASH · countdown 10 menit"
            count={waiting.length}
            dot="bg-amber-500"
            className={activeTab === 'waiting' ? 'block' : 'hidden md:block'}
          >
            {loading && !data ? (
              <EmptyCard text="Memuat pesanan..." />
            ) : waiting.length === 0 ? (
              <EmptyCard text="Belum ada pesanan yang menunggu pembayaran." />
            ) : (
              waiting.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  nowMs={serverNow}
                  busy={busyId === o.id}
                  onVerify={verify}
                  onForward={forward}
                  onCancel={cancel}
                  onRevise={setReviseOrder}
                />
              ))
            )}
          </Column>

          <Column
            title="Siap Diteruskan"
            subtitle="PAID_AUTO & PAID_MANUAL · verifikasi lalu teruskan"
            count={paid.length}
            dot="bg-emerald-500"
            className={activeTab === 'paid' ? 'block' : 'hidden md:block'}
          >
            {loading && !data ? (
              <EmptyCard text="Memuat pesanan..." />
            ) : paid.length === 0 ? (
              <EmptyCard text="Belum ada pesanan yang lunas. Pesanan QRIS otomatis muncul di sini." />
            ) : (
              paid.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  nowMs={serverNow}
                  busy={busyId === o.id}
                  onVerify={verify}
                  onForward={forward}
                  onCancel={cancel}
                  onRevise={setReviseOrder}
                />
              ))
            )}
          </Column>
        </div>
      </main>

      {showStock && (
        <StockPanel
          menus={menus}
          onClose={() => setShowStock(false)}
          onChanged={async () => {
            await loadMenus()
          }}
        />
      )}

      {reviseOrder && (
        <ReviseOrderModal
          order={reviseOrder}
          menus={menus}
          onClose={() => setReviseOrder(null)}
          onSaved={(updated) => {
            setReviseOrder(null)
            show(`Revisi pesanan Meja ${updated.table_number} disimpan.`, { kind: 'success' })
            void load()
          }}
        />
      )}
    </div>
  )
}

function Column({
  title,
  subtitle,
  count,
  dot,
  className,
  children,
}: {
  title: string
  subtitle: string
  count: number
  dot: string
  className: string
  children: ReactNode
}) {
  return (
    <section className={className}>
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-coffee-900">
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${dot}`} />
            {title}
            <span className="rounded-full bg-coffee-100 px-2 py-0.5 text-xs font-bold text-coffee-700">{count}</span>
          </h2>
          <p className="mt-0.5 text-[11px] text-coffee-500">{subtitle}</p>
        </div>
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  )
}

function EmptyCard({ text }: { text: string }) {
  return <div className="card p-8 text-center text-sm text-coffee-500">{text}</div>
}

interface OrderCardProps {
  order: Order
  nowMs: number
  busy: boolean
  onVerify: (o: Order) => void
  onForward: (o: Order) => void
  onCancel: (o: Order) => Promise<void>
  onRevise: (o: Order) => void
}

function OrderCard({ order, nowMs, busy, onVerify, onForward, onCancel, onRevise }: OrderCardProps) {
  const waiting = isWaiting(order.status)
  const paid = isPaid(order.status)
  const remaining = remainingMs(order, nowMs)
  const urgent = waiting && remaining <= 120000

  const badgeClass =
    order.status === 'PAID_AUTO'
      ? 'bg-emerald-100 text-emerald-800'
      : order.status === 'PAID_MANUAL'
        ? 'bg-sky-100 text-sky-800'
        : 'bg-amber-100 text-amber-800'

  return (
    <article className={`card p-4 ${urgent ? 'ring-2 ring-red-300' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-11 shrink-0 items-center justify-center rounded-xl bg-coffee-800 px-2.5 text-sm font-extrabold text-white">
            Meja {order.table_number}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold text-coffee-900">{order.customer_name}</p>
            <p className="text-[11px] text-coffee-500">
              {order.order_code} · masuk {formatTime(order.created_at)}
            </p>
          </div>
        </div>
        <span className={`chip shrink-0 ${badgeClass}`}>{statusLabel(order.status)}</span>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
        <span
          className={`chip ${
            order.payment_method === 'QRIS' ? 'bg-violet-100 text-violet-800' : 'bg-coffee-100 text-coffee-700'
          }`}
        >
          {order.payment_method === 'QRIS' ? 'QRIS' : 'Tunai'}
        </span>
        {order.payment_method === 'QRIS' && order.unique_code != null && (
          <span className="text-coffee-500">
            Total {rupiah(order.total_amount)} + kode unik {rupiah(order.unique_code)}
          </span>
        )}
        {waiting && order.expires_at && (
          <span
            className={`ml-auto inline-flex items-center gap-1 font-mono text-sm font-extrabold tabular-nums ${
              urgent ? 'text-red-600' : 'text-coffee-700'
            }`}
          >
            <IconClock className="h-4 w-4" /> {formatClock(remaining)}
          </span>
        )}
        {paid && order.paid_at && (
          <span className="ml-auto text-coffee-500">Lunas {formatTime(order.paid_at)}</span>
        )}
      </div>

      <div className="mt-3 space-y-1.5 rounded-xl bg-coffee-50 p-3">
        {order.items.map((it) => (
          <div key={it.id} className="text-sm">
            <div className="flex justify-between gap-2">
              <span className="min-w-0 font-semibold text-coffee-800">
                <span className="font-extrabold">{it.quantity}×</span> {it.menu_name}
              </span>
              <span className="shrink-0 text-coffee-600">{rupiah(it.subtotal)}</span>
            </div>
            {it.notes && <p className="text-xs italic text-amber-700">Catatan: {it.notes}</p>}
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-end justify-between gap-2">
        <span className="text-[11px] leading-tight text-coffee-500">
          {order.payment_method === 'QRIS' && order.unique_code != null
            ? 'Total tagihan sudah termasuk kode unik QRIS'
            : 'Total tagihan'}
        </span>
        <span className="text-lg font-extrabold text-coffee-900">{rupiah(order.payable_amount)}</span>
      </div>

      {waiting && order.payment_method === 'CASH' && (
        <>
          <button
            type="button"
            className="btn-primary mt-3 w-full min-h-12 py-3 text-base"
            disabled={busy}
            onClick={() => onVerify(order)}
          >
            {busy ? 'Memproses...' : 'Tandai Lunas (Tunai)'}
          </button>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-secondary flex-1 px-3 py-2 text-xs"
              disabled={busy}
              onClick={() => onRevise(order)}
            >
              <IconEdit className="h-3.5 w-3.5" /> Revisi
            </button>
            <ConfirmButton
              className="btn-secondary flex-1 px-3 py-2 text-xs text-red-700"
              confirmClassName="btn-danger flex-1 px-3 py-2 text-xs"
              label="Batalkan"
              confirmLabel="Ya, batalkan"
              onConfirm={() => onCancel(order)}
              disabled={busy}
            />
          </div>
        </>
      )}

      {waiting && order.payment_method === 'QRIS' && (
        <>
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
            Menunggu notifikasi QRIS otomatis. Bila pelanggan sudah bayar tapi notifikasi terlambat, cek bukti transfer
            lalu verifikasi manual.
          </p>
          <button
            type="button"
            className="btn mt-2 w-full min-h-12 border border-amber-300 bg-amber-50 py-3 text-base text-amber-900 hover:bg-amber-100"
            disabled={busy}
            onClick={() => onVerify(order)}
          >
            {busy ? 'Memproses...' : 'Verifikasi Manual'}
          </button>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-secondary flex-1 px-3 py-2 text-xs"
              disabled={busy}
              onClick={() => onRevise(order)}
            >
              <IconEdit className="h-3.5 w-3.5" /> Revisi
            </button>
            <ConfirmButton
              className="btn-secondary flex-1 px-3 py-2 text-xs text-red-700"
              confirmClassName="btn-danger flex-1 px-3 py-2 text-xs"
              label="Batalkan"
              confirmLabel="Ya, batalkan"
              onConfirm={() => onCancel(order)}
              disabled={busy}
            />
          </div>
        </>
      )}

      {paid && (
        <>
          <button
            type="button"
            className="btn-primary mt-3 w-full min-h-14 py-3.5 text-base"
            disabled={busy}
            onClick={() => onForward(order)}
          >
            {busy ? 'Memproses...' : 'Teruskan ke Barista'}
            {!busy && <IconArrowRight className="h-5 w-5" />}
          </button>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-secondary flex-1 px-3 py-2 text-xs"
              disabled={busy}
              onClick={() => onRevise(order)}
            >
              <IconEdit className="h-3.5 w-3.5" /> Revisi Item/Catatan
            </button>
            <ConfirmButton
              className="btn-secondary flex-1 px-3 py-2 text-xs text-red-700"
              confirmClassName="btn-danger flex-1 px-3 py-2 text-xs"
              label="Batalkan"
              confirmLabel="Ya, batalkan"
              onConfirm={() => onCancel(order)}
              disabled={busy}
            />
          </div>
        </>
      )}
    </article>
  )
}
