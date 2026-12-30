import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  IconArrowRight,
  IconCheck,
  IconChevronLeft,
  IconCoffee,
  IconLock,
  IconMinus,
  IconPlus,
  IconQr,
  IconRefresh,
  IconTrash,
  IconUsers,
  IconWarning,
  IconX,
} from '../components/Icons'
import { useToast } from '../components/Toast'
import { api, errorMessage } from '../lib/api'
import { rupiah } from '../lib/format'
import { useRealtime } from '../lib/realtime'
import type { Menu, Order, TableInfo } from '../lib/types'
import { CupArt, CatIcon, type CatKind, type CupVariant } from './order/CupArt'
import { OrderStatus } from './order/OrderStatus'
import '../styles/order-redesign.css'

type SizeId = 'S' | 'M' | 'L'

const SIZES: { id: SizeId; label: string }[] = [
  { id: 'S', label: 'Small' },
  { id: 'M', label: 'Medium' },
  { id: 'L', label: 'Large' },
]
const SIZE_LABEL: Record<SizeId, string> = { S: 'Small', M: 'Medium', L: 'Large' }
const CARD_TONES = ['is-mocha', 'is-cream', 'is-sand'] as const

interface CartLine {
  qty: number
  notes: string
  size: SizeId
}

interface CatDef {
  id: string
  label: string
  kind: CatKind
  tone: string
}

const BASE_CATS: CatDef[] = [
  { id: 'all', label: 'Semua', kind: 'other', tone: '#F7F0E2' },
  { id: 'hot', label: 'Hot Coffee', kind: 'hot', tone: '#EDDCC6' },
  { id: 'iced', label: 'Iced Coffee', kind: 'iced', tone: '#D9B08A' },
  { id: 'non', label: 'Non-Coffee', kind: 'non', tone: '#F7F0E2' },
  { id: 'pastry', label: 'Pastry', kind: 'pastry', tone: '#CFA07A' },
]
const MAPPED_CATEGORIES = new Set(['Kopi', 'Non-Kopi', 'Makanan'])

type Step = 'menu' | 'review'

const NAME_KEY = 'muara_customer_name'

function isIced(menu: Menu): boolean {
  return /(^|\s)(es|iced|dingin|cold|frappe|ice)(\s|$)/i.test(menu.name)
}

function cupVariant(menu: Menu): CupVariant {
  if (menu.category === 'Non-Kopi') {
    return /matcha|teh|tea|lemon/i.test(menu.name) ? 'matcha' : 'iced'
  }
  if (menu.category === 'Makanan') return 'pastry'
  if (menu.category === 'Lainnya') return 'water'
  return isIced(menu) ? 'iced' : 'hot'
}

function matchesCat(menu: Menu, catId: string): boolean {
  switch (catId) {
    case 'all':
      return true
    case 'hot':
      return menu.category === 'Kopi' && !isIced(menu)
    case 'iced':
      return menu.category === 'Kopi' && isIced(menu)
    case 'non':
      return menu.category === 'Non-Kopi'
    case 'pastry':
      return menu.category === 'Makanan'
    default:
      return menu.category === catId
  }
}

function tableLabel(tableNumber: string): string {
  return /^\d+$/.test(tableNumber) ? tableNumber.padStart(2, '0') : tableNumber
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  )
}

export default function OrderPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const qrToken = searchParams.get('qr_token') ?? ''
  const orderCode = searchParams.get('order')
  const { show } = useToast()

  const [table, setTable] = useState<TableInfo | null>(null)
  const [loadingTable, setLoadingTable] = useState(Boolean(qrToken))
  const [tableError, setTableError] = useState('')
  const [menus, setMenus] = useState<Menu[]>([])
  const [menusLoaded, setMenusLoaded] = useState(false)
  const [menusError, setMenusError] = useState('')
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState<Record<number, CartLine>>({})
  const [customerName, setCustomerName] = useState(() => localStorage.getItem(NAME_KEY) ?? '')
  const [step, setStep] = useState<Step>('menu')
  const [paymentMethod, setPaymentMethod] = useState<'QRIS' | 'CASH'>('QRIS')
  const [submitting, setSubmitting] = useState(false)
  const [detail, setDetail] = useState<{ menuId: number; size: SizeId; notes: string } | null>(null)

  const loadMenus = useCallback(async () => {
    try {
      const res = await api<{ menus: Menu[] }>('/public/menus', { auth: false })
      setMenus(res.menus)
      setMenusError('')
    } catch (err) {
      setMenusError(errorMessage(err))
    } finally {
      setMenusLoaded(true)
    }
  }, [])

  const loadTable = useCallback(async () => {
    if (!qrToken) {
      setTable(null)
      setTableError('')
      setLoadingTable(false)
      return
    }
    setLoadingTable(true)
    setTableError('')
    try {
      const res = await api<{ table: TableInfo }>(`/public/table/${encodeURIComponent(qrToken)}`, { auth: false })
      setTable(res.table)
    } catch (err) {
      setTable(null)
      setTableError(errorMessage(err))
    } finally {
      setLoadingTable(false)
    }
  }, [qrToken])

  useEffect(() => {
    void loadTable()
  }, [loadTable])

  useEffect(() => {
    void loadMenus()
  }, [loadMenus])

  // Real-time menu stock updates (Tersedia / Habis).
  useRealtime('public', {
    'menu:updated': () => {
      void loadMenus()
    },
  })

  useEffect(() => {
    const timer = window.setInterval(() => void loadMenus(), 30000)
    return () => window.clearInterval(timer)
  }, [loadMenus])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [step])

  // Lock page scroll and close the detail sheet with Escape.
  useEffect(() => {
    if (!detail) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetail(null)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [detail])

  const lines = useMemo(() => {
    return menus
      .filter((m) => cart[m.id] && cart[m.id].qty > 0)
      .map((m) => {
        const line = cart[m.id]
        return { menu: m, qty: line.qty, notes: line.notes, size: line.size, subtotal: m.price * line.qty }
      })
  }, [menus, cart])

  const itemCount = lines.reduce((sum, l) => sum + l.qty, 0)
  const total = lines.reduce((sum, l) => sum + l.subtotal, 0)

  const categories = useMemo<CatDef[]>(() => {
    const extras: CatDef[] = Array.from(new Set(menus.map((m) => m.category)))
      .filter((c) => !MAPPED_CATEGORIES.has(c))
      .map((c) => ({ id: c, label: c, kind: 'other' as CatKind, tone: '#F7F0E2' }))
    return [...BASE_CATS, ...extras].filter((c) => c.id === 'all' || menus.some((m) => matchesCat(m, c.id)))
  }, [menus])

  const visibleMenus = useMemo(() => {
    const q = query.trim().toLowerCase()
    return menus.filter((m) => {
      if (!matchesCat(m, category)) return false
      if (!q) return true
      return m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)
    })
  }, [menus, category, query])

  const detailMenu = detail ? menus.find((m) => m.id === detail.menuId) ?? null : null

  const setQty = (menuId: number, qty: number) => {
    setCart((prev) => {
      const next = { ...prev }
      if (qty <= 0) delete next[menuId]
      else
        next[menuId] = {
          qty: Math.min(20, qty),
          notes: prev[menuId]?.notes ?? '',
          size: prev[menuId]?.size ?? 'M',
        }
      return next
    })
  }

  const setNotes = (menuId: number, notes: string) => {
    setCart((prev) => (prev[menuId] ? { ...prev, [menuId]: { ...prev[menuId], notes } } : prev))
  }

  const quickAdd = (menu: Menu) => {
    if (!menu.is_available) return
    setCart((prev) => {
      const cur = prev[menu.id]
      const qty = Math.min(20, (cur?.qty ?? 0) + 1)
      return { ...prev, [menu.id]: { qty, notes: cur?.notes ?? '', size: cur?.size ?? 'M' } }
    })
  }

  const openDetail = (menu: Menu) => {
    if (!menu.is_available) return
    const cur = cart[menu.id]
    setDetail({ menuId: menu.id, size: cur?.size ?? 'M', notes: cur?.notes ?? '' })
  }

  const addFromDetail = () => {
    if (!detail || !detailMenu || !detailMenu.is_available) return
    const line = detail
    setCart((prev) => {
      const cur = prev[line.menuId]
      const qty = Math.min(20, (cur?.qty ?? 0) + 1)
      return { ...prev, [line.menuId]: { qty, notes: line.notes, size: line.size } }
    })
    setDetail(null)
    show(`${detailMenu.name} ditambahkan ke pesanan.`, { kind: 'success' })
  }

  const goReview = () => {
    if (itemCount === 0) {
      show('Pilih minimal satu menu dulu.', { kind: 'warning' })
      return
    }
    if (!customerName.trim()) {
      show('Isi nama pemesan dulu ya, supaya barista tidak salah antar.', { kind: 'warning' })
      return
    }
    setStep('review')
  }

  const submitOrder = async () => {
    const name = customerName.trim()
    if (!name) {
      show('Nama pemesan wajib diisi.', { kind: 'warning' })
      return
    }
    if (lines.length === 0) {
      show('Pesanan masih kosong.', { kind: 'warning' })
      setStep('menu')
      return
    }
    const unavailable = lines.find((l) => !l.menu.is_available)
    if (unavailable) {
      show(`Menu ${unavailable.menu.name} sedang habis. Hapus dari pesanan untuk melanjutkan.`, { kind: 'warning' })
      return
    }
    setSubmitting(true)
    try {
      const res = await api<{ order: Order }>('/public/orders', {
        method: 'POST',
        auth: false,
        body: {
          qr_token: qrToken,
          customer_name: name,
          payment_method: paymentMethod,
          items: lines.map((l) => {
            const parts: string[] = []
            if (l.size !== 'M') parts.push(SIZE_LABEL[l.size])
            if (l.notes.trim()) parts.push(l.notes.trim())
            return { menu_id: l.menu.id, quantity: l.qty, notes: parts.join(' · ') }
          }),
        },
      })
      localStorage.setItem(NAME_KEY, name)
      setCart({})
      setStep('menu')
      const next = new URLSearchParams(searchParams)
      next.set('order', res.order.order_code)
      setSearchParams(next, { replace: true })
    } catch (err) {
      show(errorMessage(err), { kind: 'error' })
      void loadMenus()
    } finally {
      setSubmitting(false)
    }
  }

  const reorder = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('order')
    setSearchParams(next, { replace: true })
    setStep('menu')
    setCart({})
  }

  // -------------------------------------------------------------------------
  // Status view (after order is created)
  // -------------------------------------------------------------------------
  if (orderCode) {
    return <OrderStatus orderCode={orderCode} onReorder={reorder} />
  }

  // -------------------------------------------------------------------------
  // No QR token: ask customer to scan the table QR
  // -------------------------------------------------------------------------
  if (!qrToken) {
    return (
      <div className="ord">
        <div className="o-shell">
          <div className="o-center">
            <div className="o-state-icon">
              <IconQr />
            </div>
            <h1>Scan QR di Meja</h1>
            <p>
              Buka kamera HP lalu scan QR Code yang tertera di meja Muara Coffee. Nomor meja akan terisi otomatis dan
              menu langsung muncul.
            </p>
            <ul className="o-state-list">
              <li>1. Scan QR memakai kamera HP atau aplikasi pemindai QR.</li>
              <li>2. Buka tautan yang muncul di browser.</li>
              <li>3. Pilih menu, isi nama, lalu bayar.</li>
            </ul>
            <div className="o-actions">
              <Link to="/" className="o-btn-white">
                Ke Beranda
              </Link>
              <Link to="/admin" className="o-btn-dark">
                <IconUsers /> Cetak QR Meja (Admin)
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // -------------------------------------------------------------------------
  // Loading / invalid table
  // -------------------------------------------------------------------------
  if (loadingTable && !table) {
    return (
      <div className="ord">
        <div className="o-shell">
          <div className="o-center">
            <div className="o-spinner" />
            <p style={{ marginTop: 0 }}>Memuat meja kamu...</p>
          </div>
        </div>
      </div>
    )
  }

  if (tableError || !table) {
    return (
      <div className="ord">
        <div className="o-shell">
          <div className="o-center">
            <div className="o-state-icon is-warn">
              <IconWarning />
            </div>
            <h1>QR meja tidak valid</h1>
            <p>
              {tableError || 'Meja tidak ditemukan atau QR sudah tidak aktif.'} Silakan scan ulang QR yang ada di meja,
              atau minta bantuan kasir.
            </p>
            <div className="o-actions">
              <button type="button" className="o-btn-white" onClick={() => void loadTable()}>
                <IconRefresh /> Coba Lagi
              </button>
              <Link to="/" className="o-btn-dark">
                Ke Beranda
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const meja = tableLabel(table.table_number)

  // -------------------------------------------------------------------------
  // Menu & review view
  // -------------------------------------------------------------------------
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
            <span className="o-table-badge" title="Nomor meja terisi otomatis dari QR">
              Meja {meja}
            </span>
          </div>
          {step === 'menu' ? (
            <h1 className="o-title">
              Selamat Datang di <em>Muara Coffee</em>
            </h1>
          ) : (
            <h1 className="o-title">
              Order <em>Review</em>
            </h1>
          )}
        </header>

        {step === 'menu' ? (
          <main>
            {/* Search */}
            <div className="o-search">
              <SearchIcon />
              <input
                type="search"
                placeholder="Cari kopi, matcha, atau pastry..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Cari menu"
              />
            </div>

            {/* Promo / highlight banner */}
            <section className="o-promo" aria-label="Highlight menu">
              <span className="o-promo-kicker">Menu Favorit</span>
              <h2>Kopi susu gula aren, manis pas di hati</h2>
              <p>Pilih ukuran dan catatanmu sendiri, langsung dari meja.</p>
              <div className="o-promo-art">
                <CupArt variant="iced" />
              </div>
            </section>

            {/* Category pills */}
            <div className="o-cats" role="tablist" aria-label="Kategori menu">
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={category === c.id}
                  onClick={() => setCategory(c.id)}
                  className={`o-cat ${category === c.id ? 'is-active' : ''}`}
                >
                  <span className="o-cat-icon" style={{ background: c.tone }}>
                    <CatIcon kind={c.kind} />
                  </span>
                  {c.label}
                </button>
              ))}
            </div>

            {/* Customer name */}
            <div className="o-panel" style={{ marginTop: 10 }}>
              <label className="o-label" style={{ marginTop: 0 }} htmlFor="customer-name">
                Nama pemesan
              </label>
              <input
                id="customer-name"
                className="o-input"
                style={{ marginTop: 8 }}
                placeholder="Contoh: Budi"
                maxLength={60}
                autoComplete="name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
              <p className="o-subline" style={{ marginTop: 8 }}>
                Dipakai barista untuk mengantar pesanan ke meja <strong style={{ color: '#fff' }}>{meja}</strong>.
              </p>
            </div>

            {/* Menu grid */}
            <div className="o-grid">
              {visibleMenus.map((m, idx) => {
                const qty = cart[m.id]?.qty ?? 0
                const tone = CARD_TONES[idx % CARD_TONES.length]
                return (
                  <article
                    key={m.id}
                    className={`o-card ${tone} ${!m.is_available ? 'is-off' : ''}`}
                    onClick={() => openDetail(m)}
                    aria-disabled={!m.is_available}
                  >
                    <span className={`o-badge ${!m.is_available ? 'is-off-badge' : ''}`}>
                      {!m.is_available ? 'Habis' : idx < 2 ? 'Best Seller' : '★ 4.8'}
                    </span>
                    <div className="o-art">
                      <CupArt variant={cupVariant(m)} />
                    </div>
                    <h3 className="o-name">{m.name}</h3>
                    <div className="o-foot">
                      <div className="o-price">
                        {rupiah(m.price)}
                        {!m.is_available && <small>Stok habis</small>}
                      </div>
                      {qty === 0 ? (
                        <button
                          type="button"
                          className="o-add"
                          disabled={!m.is_available}
                          aria-label={m.is_available ? `Tambah ${m.name}` : `${m.name} habis`}
                          onClick={(e) => {
                            e.stopPropagation()
                            quickAdd(m)
                          }}
                        >
                          <IconPlus />
                        </button>
                      ) : (
                        <div className="o-step" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            aria-label={`Kurangi ${m.name}`}
                            onClick={() => setQty(m.id, qty - 1)}
                          >
                            {qty === 1 ? <IconTrash /> : <IconMinus />}
                          </button>
                          <span>{qty}</span>
                          <button
                            type="button"
                            disabled={!m.is_available || qty >= 20}
                            aria-label={`Tambah ${m.name}`}
                            onClick={() => quickAdd(m)}
                          >
                            <IconPlus />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>

            {!menusLoaded && <div className="o-empty">Memuat menu...</div>}
            {menusLoaded && menusError && menus.length === 0 && (
              <div className="o-empty">
                <p>{menusError}</p>
                <button type="button" className="o-btn-white" onClick={() => void loadMenus()}>
                  <IconRefresh /> Muat Ulang
                </button>
              </div>
            )}
            {menusLoaded && menus.length === 0 && !menusError && (
              <div className="o-empty">Belum ada menu yang tersedia.</div>
            )}
            {menusLoaded && menus.length > 0 && visibleMenus.length === 0 && (
              <div className="o-empty">
                {query.trim() ? `Menu dengan kata "${query.trim()}" tidak ditemukan.` : 'Belum ada menu di kategori ini.'}
              </div>
            )}

            <p className="o-footnote">
              Stok menu diperbarui otomatis. Menu bertanda &ldquo;Habis&rdquo; tidak bisa dipesan.
            </p>
          </main>
        ) : (
          <main>
            <button type="button" onClick={() => setStep('menu')} className="o-back">
              <IconChevronLeft /> Ubah Pesanan
            </button>

            {/* Table & name */}
            <section className="o-panel">
              <h2>Informasi Pesanan</h2>
              <div className="o-field">
                <label>Nomor meja</label>
                <div className="o-locked">
                  <IconLock /> Meja {meja}
                </div>
                <p className="o-subline">Terkunci dari QR yang kamu scan.</p>
              </div>
              <div className="o-field">
                <label htmlFor="customer-name-review">Nama pemesan</label>
                <input
                  id="customer-name-review"
                  className="o-input"
                  placeholder="Nama kamu"
                  maxLength={60}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
            </section>

            {/* Items */}
            <section className="o-panel">
              <div className="o-panel-head">
                <h2>Item Pesanan ({itemCount})</h2>
                <button type="button" className="o-link" onClick={() => setStep('menu')}>
                  + Tambah menu
                </button>
              </div>
              {lines.length === 0 ? (
                <div className="o-empty" style={{ marginTop: 12 }}>
                  Belum ada item. Kembali ke menu untuk memilih.
                </div>
              ) : (
                <div style={{ marginTop: 6 }}>
                  {lines.map((l) => (
                    <div key={l.menu.id} className="o-line">
                      <div className="o-line-main">
                        <p className="o-line-name">{l.menu.name}</p>
                        <p className="o-line-meta">
                          <span className="o-tag">{SIZE_LABEL[l.size]}</span>
                          {rupiah(l.menu.price)} × {l.qty}
                        </p>
                        {!l.menu.is_available && (
                          <p className="o-warn">
                            <IconWarning /> Menu ini baru saja habis. Hapus untuk melanjutkan.
                          </p>
                        )}
                        <input
                          className="o-input is-small"
                          placeholder="Catatan (opsional): contoh less ice, tanpa gula"
                          maxLength={160}
                          value={l.notes}
                          onChange={(e) => setNotes(l.menu.id, e.target.value)}
                          aria-label={`Catatan untuk ${l.menu.name}`}
                        />
                      </div>
                      <div className="o-line-side">
                        <span className="o-line-price">{rupiah(l.subtotal)}</span>
                        <div className="o-step">
                          <button
                            type="button"
                            aria-label={`Kurangi ${l.menu.name}`}
                            onClick={() => setQty(l.menu.id, l.qty - 1)}
                          >
                            <IconMinus />
                          </button>
                          <span>{l.qty}</span>
                          <button
                            type="button"
                            disabled={!l.menu.is_available || l.qty >= 20}
                            aria-label={`Tambah ${l.menu.name}`}
                            onClick={() => setQty(l.menu.id, l.qty + 1)}
                          >
                            <IconPlus />
                          </button>
                        </div>
                        <button
                          type="button"
                          className="o-danger"
                          aria-label={`Hapus ${l.menu.name}`}
                          onClick={() => setQty(l.menu.id, 0)}
                        >
                          <IconTrash />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Payment method */}
            <section className="o-panel">
              <h2>Metode Pembayaran</h2>
              <button
                type="button"
                onClick={() => setPaymentMethod('QRIS')}
                className={`o-pay ${paymentMethod === 'QRIS' ? 'is-active' : ''}`}
                aria-pressed={paymentMethod === 'QRIS'}
              >
                <span className="o-radio">{paymentMethod === 'QRIS' && <IconCheck />}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="o-pay-title">
                    QRIS <em>Otomatis</em>
                  </span>
                  <span className="o-pay-desc">
                    Scan QR dari e-wallet atau mobile banking apa pun. Status lunas terdeteksi otomatis.
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('CASH')}
                className={`o-pay ${paymentMethod === 'CASH' ? 'is-active' : ''}`}
                aria-pressed={paymentMethod === 'CASH'}
              >
                <span className="o-radio">{paymentMethod === 'CASH' && <IconCheck />}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="o-pay-title">Tunai di Kasir</span>
                  <span className="o-pay-desc">
                    Bayar langsung ke kasir. Pesanan diproses setelah kasir menandai lunas.
                  </span>
                </span>
              </button>
              {paymentMethod === 'QRIS' && (
                <p className="o-hint">
                  Kode unik 3 digit ditambahkan ke total agar pembayaranmu terverifikasi otomatis. Selesaikan dalam 10
                  menit.
                </p>
              )}
            </section>
          </main>
        )}
      </div>

      {/* Floating bottom cart bar */}
      {itemCount > 0 && (
        <div className="o-cart-wrap">
          <div className="o-cart">
            <div className="o-cart-info">
              <small>{itemCount} item</small>
              <strong>{rupiah(total)}</strong>
            </div>
            {step === 'menu' ? (
              <button type="button" className="o-pill-btn" onClick={goReview}>
                Order Review <IconArrowRight />
              </button>
            ) : (
              <button
                type="button"
                className="o-pill-btn"
                disabled={submitting || lines.length === 0}
                onClick={() => void submitOrder()}
              >
                {submitting ? 'Membuat pesanan...' : 'Konfirmasi & Bayar'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Menu detail sheet */}
      {detail && detailMenu && (
        <div className="o-overlay" onClick={() => setDetail(null)}>
          <div
            className="o-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={`Detail ${detailMenu.name}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="o-sheet-top">
              <button type="button" className="o-close" aria-label="Tutup detail menu" onClick={() => setDetail(null)}>
                <IconX />
              </button>
              <div className="o-sheet-art">
                <CupArt variant={cupVariant(detailMenu)} />
              </div>
            </div>
            <div className="o-sheet-body">
              <h2>{detailMenu.name}</h2>
              {detailMenu.description && <p className="o-sheet-desc">{detailMenu.description}</p>}
              <p className="o-sheet-price">{rupiah(detailMenu.price)}</p>

              <span className="o-label">Pilih ukuran</span>
              <div className="o-sizes" role="group" aria-label="Ukuran">
                {SIZES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`o-size ${detail.size === s.id ? 'is-active' : ''}`}
                    aria-pressed={detail.size === s.id}
                    onClick={() => setDetail((d) => (d ? { ...d, size: s.id } : d))}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <label className="o-label" htmlFor="detail-notes">
                Catatan
              </label>
              <input
                id="detail-notes"
                className="o-note"
                placeholder="Contoh: less ice, tanpa gula"
                maxLength={160}
                value={detail.notes}
                onChange={(e) => setDetail((d) => (d ? { ...d, notes: e.target.value } : d))}
              />

              <button
                type="button"
                className="o-cta"
                disabled={!detailMenu.is_available}
                onClick={addFromDetail}
              >
                {detailMenu.is_available ? 'Tambah ke Pesanan' : 'Menu Sedang Habis'}
                {detailMenu.is_available && <IconArrowRight />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
