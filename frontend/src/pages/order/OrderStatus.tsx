import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { IconCheck, IconClock, IconCoffee, IconRefresh, IconWarning } from '../../components/Icons'
import { api, errorMessage } from '../../lib/api'
import { formatClock, isWaiting, rupiah, statusLabel } from '../../lib/format'
import type { Order, OrderStatus as Status } from '../../lib/types'
import '../../styles/order-redesign.css'

interface Props {
  orderCode: string
  onReorder: () => void
}

interface StatusMeta {
  title: string
  subtitle: string
  tone: 'yellow' | 'matcha' | 'pink' | 'muted'
}

function statusMeta(status: Status): StatusMeta {
  switch (status) {
    case 'WAITING_PAYMENT':
      return {
        title: 'Menunggu Pembayaran',
        subtitle: 'Selesaikan pembayaran QRIS sebelum waktu habis.',
        tone: 'yellow',
      }
    case 'WAITING_CASH':
      return {
        title: 'Bayar di Kasir',
        subtitle: 'Tunjukkan halaman ini ke kasir untuk membayar.',
        tone: 'yellow',
      }
    case 'PAID_AUTO':
      return {
        title: 'Pembayaran Lunas',
        subtitle: 'QRIS terverifikasi otomatis. Pesanan segera diteruskan ke barista.',
        tone: 'matcha',
      }
    case 'PAID_MANUAL':
      return {
        title: 'Pembayaran Lunas',
        subtitle: 'Pembayaran sudah diverifikasi kasir. Pesanan segera diteruskan ke barista.',
        tone: 'matcha',
      }
    case 'QUEUED_BARISTA':
      return {
        title: 'Sedang Dibuat',
        subtitle: 'Barista sedang menyiapkan pesananmu sesuai urutan antrean.',
        tone: 'matcha',
      }
    case 'COMPLETED':
      return {
        title: 'Pesanan Selesai',
        subtitle: 'Pesananmu sudah siap. Selamat menikmati!',
        tone: 'matcha',
      }
    case 'EXPIRED':
      return {
        title: 'Waktu Pembayaran Habis',
        subtitle: 'Batas waktu 10 menit sudah lewat dan pesanan dibatalkan otomatis. Silakan pesan ulang.',
        tone: 'pink',
      }
    case 'CANCELED':
      return {
        title: 'Pesanan Dibatalkan',
        subtitle: 'Pesanan dibatalkan oleh kasir. Hubungi kasir bila ada pertanyaan.',
        tone: 'muted',
      }
  }
}

const TIMELINE = ['Dipesan', 'Lunas', 'Dibuat', 'Selesai']

function timelineIndex(status: Status): number {
  switch (status) {
    case 'WAITING_PAYMENT':
    case 'WAITING_CASH':
      return 0
    case 'PAID_AUTO':
    case 'PAID_MANUAL':
      return 1
    case 'QUEUED_BARISTA':
      return 2
    case 'COMPLETED':
      return 3
    default:
      return -1
  }
}

function tableLabel(tableNumber: string): string {
  return /^\d+$/.test(tableNumber) ? tableNumber.padStart(2, '0') : tableNumber
}

export function OrderStatus({ orderCode, onReorder }: Props) {
  const [order, setOrder] = useState<Order | null>(null)
  const [offset, setOffset] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [loadError, setLoadError] = useState('')
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const terminalRef = useRef(false)

  const load = useCallback(async () => {
    try {
      const res = await api<{ order: Order; server_time: string }>(
        `/public/orders/${encodeURIComponent(orderCode)}`,
        { auth: false },
      )
      setOrder(res.order)
      setOffset(new Date(res.server_time).getTime() - Date.now())
      setLoadError('')
      terminalRef.current = ['COMPLETED', 'EXPIRED', 'CANCELED'].includes(res.order.status)
    } catch (err) {
      setLoadError(errorMessage(err))
    }
  }, [orderCode])

  useEffect(() => {
    terminalRef.current = false
    setOrder(null)
    setQrDataUrl('')
    void load()
    const poll = window.setInterval(() => {
      if (!terminalRef.current) void load()
    }, 2500)
    return () => window.clearInterval(poll)
  }, [load])

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(tick)
  }, [])

  useEffect(() => {
    if (!order?.qr_payload || order.status !== 'WAITING_PAYMENT') {
      setQrDataUrl('')
      return
    }
    let cancelled = false
    QRCode.toDataURL(order.qr_payload, {
      width: 560,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0b2f1f', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('')
      })
    return () => {
      cancelled = true
    }
  }, [order?.qr_payload, order?.status])

  const meta = useMemo(() => (order ? statusMeta(order.status) : null), [order])

  if (loadError && !order) {
    return (
      <div className="ord">
        <div className="o-shell">
          <div className="o-center">
            <div className="o-state-icon is-warn">
              <IconWarning />
            </div>
            <h1>Status pesanan tidak dapat dimuat</h1>
            <p>{loadError}</p>
            <div className="o-actions">
              <button type="button" className="o-btn-white" onClick={() => void load()}>
                <IconRefresh /> Coba Lagi
              </button>
              <button type="button" className="o-btn-dark" onClick={onReorder}>
                Kembali ke Menu
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!order || !meta) {
    return (
      <div className="ord">
        <div className="o-shell">
          <div className="o-center">
            <div className="o-spinner" />
            <p style={{ marginTop: 0 }}>Memuat status pesanan...</p>
          </div>
        </div>
      </div>
    )
  }

  const serverNow = now + offset
  const expiresMs = order.expires_at ? new Date(order.expires_at).getTime() : 0
  const remaining = Math.max(0, expiresMs - serverNow)
  const createdMs = new Date(order.created_at).getTime()
  const totalWindow = Math.max(1000, expiresMs - createdMs)
  const pctLeft = Math.min(100, Math.max(0, (remaining / totalWindow) * 100))
  const waiting = isWaiting(order.status)
  const tIndex = timelineIndex(order.status)

  const copyAmount = async () => {
    try {
      await navigator.clipboard.writeText(String(order.payable_amount))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="ord">
      <div className="o-shell">
        <header className="o-head">
          <div className="o-topbar">
            <div className="o-brand">
              <span className="o-brand-icon">
                <IconCoffee />
              </span>
              Muara Coffee
            </div>
            <span className="o-table-badge">
              Meja {tableLabel(order.table_number)}
            </span>
          </div>
        </header>

        <main>
          {/* Status hero */}
          <section className={`o-hero is-${meta.tone}`}>
            <div className="o-hero-top">
              <div>
                <p className="o-hero-kicker">Status Pesanan</p>
                <h1>{meta.title}</h1>
              </div>
              <span className="o-hero-badge">{statusLabel(order.status)}</span>
            </div>
            <p className="o-hero-desc">{meta.subtitle}</p>

            {waiting && (
              <div className="o-timer">
                <div className="o-timer-row">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <IconClock width={15} height={15} /> Sisa waktu bayar
                  </span>
                  <strong className={remaining <= 120000 ? 'is-danger' : ''}>{formatClock(remaining)}</strong>
                </div>
                <div className="o-timer-bar">
                  <i className={remaining <= 120000 ? 'is-danger' : ''} style={{ width: `${pctLeft}%` }} />
                </div>
                <p>Pesanan otomatis kedaluwarsa bila belum dibayar dalam 10 menit.</p>
              </div>
            )}

            {tIndex >= 0 && (
              <div className="o-timeline">
                {TIMELINE.map((label, i) => (
                  <div key={label} style={{ display: 'contents' }}>
                    <div
                      className={`o-tl-step ${i < tIndex ? 'is-done' : i === tIndex ? 'is-now' : ''}`}
                    >
                      <span className="o-tl-dot">{i < tIndex ? <IconCheck /> : i + 1}</span>
                      {label}
                    </div>
                    {i < TIMELINE.length - 1 && <div className={`o-tl-line ${i < tIndex ? 'is-done' : ''}`} />}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* QRIS payment */}
          {order.status === 'WAITING_PAYMENT' && order.payment_method === 'QRIS' && (
            <section className="o-panel" style={{ textAlign: 'center' }}>
              <p className="o-label" style={{ marginTop: 0 }}>
                Scan QRIS untuk membayar
              </p>
              <div className="o-qr-box">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt={`QRIS pembayaran ${order.order_code}`} />
                ) : (
                  <div className="o-qr-loading">Menyiapkan QR...</div>
                )}
              </div>
              <p className="o-subline" style={{ marginTop: 14 }}>
                Total bayar (termasuk kode unik)
              </p>
              <p className="o-amount is-accent">{rupiah(order.payable_amount)}</p>
              <p className="o-subline">
                Total pesanan {rupiah(order.total_amount)} + kode unik {rupiah(order.unique_code ?? 0)}
              </p>
              <button type="button" className="o-ghost" onClick={() => void copyAmount()}>
                {copied ? 'Nominal disalin ✓' : 'Salin nominal'}
              </button>

              <ol className="o-steps" style={{ textAlign: 'left' }}>
                <li>1. Buka aplikasi e-wallet atau mobile banking apa pun yang mendukung QRIS.</li>
                <li>
                  2. Scan QR di atas, lalu pastikan nama merchant <strong>MUARA COFFEE</strong>.
                </li>
                <li>
                  3. Bayar tepat <strong>{rupiah(order.payable_amount)}</strong> sampai 3 digit terakhir agar
                  terverifikasi otomatis.
                </li>
                <li>
                  4. Status berubah menjadi <strong>Lunas</strong> otomatis dalam beberapa detik.
                </li>
              </ol>
              <p className="o-subline" style={{ marginTop: 12 }}>
                Sudah bayar tapi status belum berubah? Tunjukkan bukti transfer ke kasir untuk verifikasi manual.
              </p>
            </section>
          )}

          {/* Cash payment */}
          {order.status === 'WAITING_CASH' && (
            <section className="o-panel" style={{ textAlign: 'center' }}>
              <p className="o-label" style={{ marginTop: 0 }}>
                Total yang dibayar di kasir
              </p>
              <p className="o-amount is-accent">{rupiah(order.payable_amount)}</p>
              <ol className="o-steps" style={{ textAlign: 'left' }}>
                <li>
                  1. Datang ke kasir dan sebutkan <strong>Meja {order.table_number}</strong> serta kode pesanan{' '}
                  <strong>{order.order_code}</strong>.
                </li>
                <li>2. Bayar tunai sesuai total di atas.</li>
                <li>3. Kasir menandai pesanan lunas, lalu status di halaman ini berubah otomatis.</li>
              </ol>
              <button type="button" className="o-ghost" onClick={() => void copyAmount()}>
                {copied ? 'Nominal disalin ✓' : 'Salin nominal'}
              </button>
            </section>
          )}

          {/* Order details */}
          <section className="o-panel">
            <div className="o-panel-head">
              <h2>Rincian Pesanan</h2>
              <span className="o-subline" style={{ marginTop: 0 }}>
                {order.customer_name} · Meja {order.table_number}
              </span>
            </div>
            <div style={{ marginTop: 8 }}>
              {order.items.map((it) => (
                <div key={it.id} className="o-line" style={{ padding: '9px 0' }}>
                  <div className="o-line-main">
                    <p className="o-line-name" style={{ fontSize: 12.5 }}>
                      {it.quantity}× {it.menu_name}
                    </p>
                    {it.notes && <p className="o-note-line">Catatan: {it.notes}</p>}
                  </div>
                  <span className="o-line-price" style={{ fontSize: 12.5 }}>
                    {rupiah(it.subtotal)}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 10 }}>
              <div className="o-row">
                <span>Total pesanan</span>
                <span>{rupiah(order.total_amount)}</span>
              </div>
              {order.payment_method === 'QRIS' && order.unique_code != null && (
                <div className="o-row">
                  <span>Kode unik</span>
                  <span>+ {rupiah(order.unique_code)}</span>
                </div>
              )}
              <div className="o-total">
                <span>{order.payment_method === 'QRIS' ? 'Total bayar' : 'Total'}</span>
                <span>{rupiah(order.payable_amount)}</span>
              </div>
              <div className="o-row" style={{ marginTop: 6, fontSize: 11.5 }}>
                <span>Metode pembayaran</span>
                <span>{order.payment_method === 'QRIS' ? 'QRIS Dinamis' : 'Tunai di Kasir'}</span>
              </div>
              <div className="o-row" style={{ fontSize: 11.5 }}>
                <span>Kode pesanan</span>
                <strong>{order.order_code}</strong>
              </div>
            </div>
          </section>

          {waiting && (
            <p className="o-live">
              <span className="o-dot" />
              Halaman ini memperbarui status secara otomatis.
            </p>
          )}

          {(tIndex === -1 || order.status === 'COMPLETED') && (
            <div className="o-status-actions">
              <button type="button" className="o-cta" onClick={onReorder}>
                Pesan Lagi
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
