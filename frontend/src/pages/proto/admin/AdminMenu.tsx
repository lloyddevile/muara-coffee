import { useMemo, useState } from 'react'
import { OwnerNav, TopBar } from '../../../components/proto/Chrome'
import { STOCK_CATEGORIES, type StockCategory } from '../../../data/menu'
import { useProtoStore } from '../../../data/store'
import { formatRp } from '../../../lib/proto'

type MenuFilter = 'semua' | StockCategory

/** Layar 10 — Owner: Kelola Menu (/admin/menu). */
export default function AdminMenu() {
  const { menu, toggleMenu } = useProtoStore()
  const [activeCat, setActiveCat] = useState<MenuFilter>('semua')
  const [query, setQuery] = useState('')

  const counts = useMemo(() => {
    const result: Record<MenuFilter, number> = { semua: menu.length, kopi: 0, 'non-kopi': 0, pastry: 0 }
    for (const item of menu) result[item.stockCategory] += 1
    return result
  }, [menu])

  const summary = useMemo(() => {
    const active = menu.filter((item) => item.available).length
    return { active, out: menu.length - active }
  }, [menu])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return menu.filter((item) => {
      const matchCat = activeCat === 'semua' || item.stockCategory === activeCat
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        String(item.adminPrice).includes(q) ||
        formatRp(item.adminPrice).toLowerCase().includes(q)
      return matchCat && matchQuery
    })
  }, [menu, activeCat, query])

  return (
    <div className="max-w-[430px] mx-auto min-h-screen flex flex-col bg-bg-primary pb-[104px]">
      <TopBar
        title="Kelola Menu"
        subtitle="Muara Coffee • Admin"
        withMargin
        right={
          <button
            type="button"
            className="min-h-[44px] px-md py-sm rounded-full bg-on-qr-surface/5 text-on-qr-surface border border-on-qr-surface/15 font-button text-button inline-flex items-center gap-xs"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span>Tambah</span>
          </button>
        }
      />

      <main className="px-base flex flex-col gap-base">
        {/* White Search Bar */}
        <div className="relative flex items-center">
          <span
            className="material-symbols-outlined text-on-qr-surface/60 text-[20px] absolute left-base pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            id="admin-menu-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari menu atau harga"
            placeholder="Cari menu atau harga..."
            className="w-full min-h-[48px] pl-[44px] pr-base rounded-full bg-qr-surface text-on-qr-surface placeholder:text-on-qr-surface/60 border border-on-qr-surface/15 font-body text-body focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Kategori menu"
          className="flex items-center gap-xs overflow-x-auto no-scrollbar pb-xs"
        >
          {STOCK_CATEGORIES.map((cat) => {
            const isActive = activeCat === cat.key
            return (
              <button
                key={cat.key}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveCat(cat.key)}
                className={`menu-cat min-h-[44px] px-md rounded-full font-button text-button shrink-0 transition-colors duration-state-change ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'bg-qr-surface text-on-qr-surface/80 border border-on-qr-surface/15'
                }`}
              >
                {cat.label} ({counts[cat.key]})
              </button>
            )
          })}
        </div>

        {/* Summary Header */}
        <div className="flex items-center justify-between gap-sm">
          <h2 className="font-heading text-heading-3 text-text-primary">Daftar Produk</h2>
          <span id="admin-menu-summary" className="font-mono text-mono-xs text-primary font-bold tabular-nums">
            {summary.active} Aktif • {summary.out} Habis
          </span>
        </div>

        {/* Menu List */}
        <section aria-label="Daftar menu Muara Coffee" className="flex flex-col gap-sm">
          {visible.length === 0 && (
            <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-xxl flex flex-col items-center justify-center text-center gap-sm">
              <span className="material-symbols-outlined text-deep-forest text-[36px]" aria-hidden="true">
                menu_book
              </span>
              <p className="font-heading text-heading-3 text-on-qr-surface">Menu tidak ditemukan</p>
            </div>
          )}

          {visible.map((item) => (
            <div
              key={item.id}
              data-name={item.name.toLowerCase()}
              className="menu-row rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-md flex items-center justify-between gap-md"
            >
              <div className="flex items-center gap-md min-w-0">
                <img
                  src={item.image}
                  alt={item.name}
                  className={`w-[44px] h-[44px] rounded-sm object-cover shrink-0 ${
                    item.available ? '' : 'opacity-50 grayscale'
                  }`}
                />
                <div className="min-w-0">
                  <p className="font-body text-body font-semibold text-on-qr-surface truncate">{item.name}</p>
                  {item.available ? (
                    <p className="font-mono text-mono-xs text-on-qr-surface/70 tabular-nums">
                      {formatRp(item.adminPrice)} •{' '}
                      <span className="stock-status text-deep-forest font-semibold">Tersedia</span>
                    </p>
                  ) : (
                    <div className="flex items-center gap-xs mt-xs">
                      <span className="font-mono text-mono-xs text-on-qr-surface/70 tabular-nums">
                        {formatRp(item.adminPrice)}
                      </span>
                      <span className="stock-status px-sm py-xs rounded-full bg-error-badge text-on-error-badge font-caption text-caption font-semibold">
                        Habis
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-sm shrink-0">
                <button
                  type="button"
                  aria-label={`Ubah ${item.name}`}
                  className="w-[44px] h-[44px] rounded-full bg-on-qr-surface/5 text-on-qr-surface/75 border border-on-qr-surface/10 inline-flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    edit
                  </span>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.available}
                  aria-label={`Stok ${item.name}`}
                  onClick={() => toggleMenu(item.id)}
                  className={`stock-toggle relative inline-flex items-center w-[52px] h-8 p-xs rounded-full transition-colors duration-state-change ${
                    item.available ? 'bg-primary' : 'bg-on-qr-surface/20'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full transition-transform duration-state-change ${
                      item.available
                        ? 'bg-on-primary translate-x-5'
                        : 'bg-qr-surface translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          ))}
        </section>
      </main>

      <OwnerNav active="menu" />
    </div>
  )
}
