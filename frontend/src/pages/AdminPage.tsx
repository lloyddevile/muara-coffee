import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CupLogo, IconCoffee, IconLogout, IconQr, IconReceipt, IconStore } from '../components/Icons'
import { useAuth } from '../lib/auth'
import { MenuManager } from './admin/MenuManager'
import { TablesManager } from './admin/TablesManager'
import { ReportsPage } from './admin/ReportsPage'

type AdminTab = 'menu' | 'tables' | 'reports'

const TABS: { id: AdminTab; label: string; short: string; icon: ReactNode }[] = [
  { id: 'menu', label: 'Menu & Harga', short: 'Menu', icon: <IconCoffee className="h-4 w-4" /> },
  { id: 'tables', label: 'Meja & QR', short: 'Meja & QR', icon: <IconQr className="h-4 w-4" /> },
  { id: 'reports', label: 'Laporan Harian', short: 'Laporan', icon: <IconReceipt className="h-4 w-4" /> },
]

export default function AdminPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState<AdminTab>('menu')

  return (
    <div className="min-h-screen bg-coffee-50">
      <header className="sticky top-0 z-30 bg-coffee-800 text-white shadow-sm pt-safe">
        <div className="mx-auto max-w-5xl px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CupLogo className="h-9 w-9" />
              <div className="leading-tight">
                <p className="text-base font-extrabold tracking-tight">Admin / Owner</p>
                <p className="text-[11px] text-coffee-100">{user?.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Link
                to="/cashier"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-2 text-xs font-bold hover:bg-white/20"
              >
                <IconStore className="h-4 w-4" /> <span className="hidden sm:inline">Buka Kasir</span>
              </Link>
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

          <nav className="no-scrollbar -mx-1 mt-3 flex gap-1.5 overflow-x-auto">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-t-xl px-3.5 py-2.5 text-sm font-bold transition ${
                  tab === t.id ? 'bg-coffee-50 text-coffee-900' : 'text-coffee-100 hover:bg-white/10'
                }`}
              >
                {t.icon}
                <span className="hidden sm:inline">{t.label}</span>
                <span className="sm:hidden">{t.short}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-5">
        {tab === 'menu' && <MenuManager />}
        {tab === 'tables' && <TablesManager />}
        {tab === 'reports' && <ReportsPage />}
      </main>
    </div>
  )
}
