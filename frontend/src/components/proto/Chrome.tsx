import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

/** Logo resmi Muara Coffee (tanpa bingkai kotak; dipotong bulat 44px). */
export function Logo() {
  return (
    <div className="w-[44px] h-[44px] shrink-0 rounded-full overflow-hidden">
      <img src="/assets/logo-muara.png" alt="Logo Muara Coffee" className="w-full h-full object-cover" />
    </div>
  )
}

interface TopBarProps {
  title: string
  subtitle: string
  /** elemen di sisi kanan top bar (badge / tombol) */
  right?: ReactNode
  /** margin bawah header; halaman pelanggan & owner memakai mb-base */
  withMargin?: boolean
}

/** Top bar putih dengan logo, judul, subjudul, dan slot kanan. */
export function TopBar({ title, subtitle, right, withMargin = false }: TopBarProps) {
  return (
    <header
      className={`bg-qr-surface text-on-qr-surface border-b border-on-qr-surface/10 px-base pt-base pb-md flex items-center justify-between gap-md ${
        withMargin ? 'mb-base' : ''
      }`}
    >
      <div className="flex items-center gap-md min-w-0">
        <Logo />
        <div className="min-w-0">
          <h1 className="font-heading text-heading-2 text-deep-forest leading-tight">{title}</h1>
          <p className="font-caption text-caption text-on-qr-surface/70">{subtitle}</p>
        </div>
      </div>
      {right}
    </header>
  )
}

/** Badge angka bulat di kanan top bar staf. */
export function NumericBadge({ children }: { children: ReactNode }) {
  return (
    <span
      role="status"
      className="shrink-0 inline-flex items-center px-md py-sm rounded-full bg-on-qr-surface/5 text-deep-forest border border-deep-forest/20 font-mono text-mono-xs tabular-nums"
    >
      {children}
    </span>
  )
}

interface NavItem {
  key: string
  path: string
  icon: string
  label: string
}

function BottomNav({ ariaLabel, items, active }: { ariaLabel: string; items: NavItem[]; active: string }) {
  const navigate = useNavigate()
  return (
    <nav
      aria-label={ariaLabel}
      className="fixed bottom-0 left-0 right-0 z-30 px-base pb-[calc(12px+env(safe-area-inset-bottom))] pt-sm bg-qr-surface border-t border-on-qr-surface/10"
    >
      <div className="max-w-[398px] mx-auto grid grid-cols-3 gap-xs p-xs rounded-full bg-on-qr-surface/5 border border-on-qr-surface/10">
        {items.map((item) => {
          const isActive = item.key === active
          return (
            <button
              key={item.key}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => navigate(item.path)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-xs py-xs rounded-full ${
                isActive ? 'bg-deep-forest text-on-deep-forest' : 'text-on-qr-surface/70'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {item.icon}
              </span>
              <span className={`font-caption text-caption ${isActive ? 'font-bold' : ''}`}>{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

const KASIR_ITEMS: NavItem[] = [
  { key: 'pesanan', path: '/cashier', icon: 'receipt_long', label: 'Pesanan' },
  { key: 'riwayat', path: '/cashier/history', icon: 'history', label: 'Riwayat' },
  { key: 'stok', path: '/cashier/stock', icon: 'inventory_2', label: 'Stok' },
]

export function KasirNav({ active }: { active: 'pesanan' | 'riwayat' | 'stok' }) {
  return <BottomNav ariaLabel="Navigasi Kasir" items={KASIR_ITEMS} active={active} />
}

const BARISTA_ITEMS: NavItem[] = [
  { key: 'antrean', path: '/barista', icon: 'local_cafe', label: 'Antrean' },
  { key: 'selesai', path: '/barista/done', icon: 'done_all', label: 'Selesai' },
  { key: 'resep', path: '/barista/recipes', icon: 'menu_book', label: 'Resep' },
]

export function BaristaNav({ active }: { active: 'antrean' | 'selesai' | 'resep' }) {
  return <BottomNav ariaLabel="Navigasi Barista" items={BARISTA_ITEMS} active={active} />
}

const OWNER_ITEMS: NavItem[] = [
  { key: 'laporan', path: '/admin', icon: 'bar_chart', label: 'Laporan' },
  { key: 'menu', path: '/admin/menu', icon: 'menu_book', label: 'Menu' },
  { key: 'meja', path: '/admin/tables', icon: 'qr_code_2', label: 'Meja & QR' },
]

export function OwnerNav({ active }: { active: 'laporan' | 'menu' | 'meja' }) {
  return <BottomNav ariaLabel="Navigasi Owner" items={OWNER_ITEMS} active={active} />
}

/** Tombol "Stok Menu" di top bar kasir. */
export function StokMenuButton() {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => navigate('/cashier/stock')}
      className="min-h-[44px] px-md py-sm rounded-full bg-on-qr-surface/5 text-on-qr-surface border border-on-qr-surface/15 font-button text-button inline-flex items-center gap-xs"
    >
      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
        inventory_2
      </span>
      <span>Stok Menu</span>
    </button>
  )
}
