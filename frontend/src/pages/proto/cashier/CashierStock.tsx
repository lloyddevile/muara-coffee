import { useMemo, useState } from 'react'
import { KasirNav, StokMenuButton, TopBar } from '../../../components/proto/Chrome'
import { STOCK_CATEGORIES, type StockCategory } from '../../../data/menu'
import { useProtoStore } from '../../../data/store'
import { formatRp } from '../../../lib/proto'

type StockFilter = 'semua' | StockCategory

/** Layar 5 — Kasir: Stok Menu (/cashier/stock). */
export default function CashierStock() {
  const { menu, toggleMenu } = useProtoStore()
  const [activeCat, setActiveCat] = useState<StockFilter>('semua')
  const [query, setQuery] = useState('')

  const counts = useMemo(() => {
    const result: Record<StockFilter, number> = { semua: menu.length, kopi: 0, 'non-kopi': 0, pastry: 0 }
    for (const item of menu) result[item.stockCategory] += 1
    return result
  }, [menu])

  const summary = useMemo(() => {
    const available = menu.filter((item) => item.available).length
    return { available, out: menu.length - available }
  }, [menu])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return menu.filter((item) => {
      const matchCat = activeCat === 'semua' || item.stockCategory === activeCat
      const matchQuery = !q || item.name.toLowerCase().includes(q)
      return matchCat && matchQuery
    })
  }, [menu, activeCat, query])

  return (
    <div className="max-w-[430px] md:max-w-4xl mx-auto min-h-screen flex flex-col bg-bg-primary pb-[104px]">
      <TopBar title="Muara Coffee" subtitle="Muara Coffee • Kasir" right={<StokMenuButton />} />

      <main className="px-base pt-base flex flex-col gap-base">
        {/* White Search Bar */}
        <div className="relative flex items-center">
          <span
            className="material-symbols-outlined text-on-qr-surface/60 text-[20px] absolute left-base pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            id="stock-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari menu untuk ubah stok"
            placeholder="Cari menu untuk ubah stok..."
            className="w-full min-h-[48px] pl-[44px] pr-base rounded-full bg-qr-surface text-on-qr-surface placeholder:text-on-qr-surface/60 border border-on-qr-surface/15 font-body text-body focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter kategori menu"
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
                className={`stock-cat min-h-[44px] px-md rounded-full font-button text-button shrink-0 transition-colors duration-state-change ${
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

        {/* Live Stock Summary */}
        <div className="flex items-center justify-between gap-sm">
          <h2 className="font-heading text-heading-3 text-text-primary">Ketersediaan Menu</h2>
          <span id="stock-summary" className="font-mono text-mono-xs text-primary font-bold tabular-nums">
            {summary.available} Tersedia • {summary.out} Habis
          </span>
        </div>

        {/* Stock Toggle List */}
        <section aria-label="Daftar Stok Menu" className="grid grid-cols-1 md:grid-cols-2 gap-md">
          {visible.map((item) => (
            <article
              key={item.id}
              data-name={item.name.toLowerCase()}
              className="stock-card rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-md flex items-center justify-between gap-md"
            >
              <div className="flex items-center gap-md min-w-0">
                <img
                  src={item.image}
                  alt={item.name}
                  className={`w-[52px] h-[52px] rounded-sm object-cover shrink-0 ${
                    item.available ? '' : 'opacity-50 grayscale'
                  }`}
                />
                <div className="min-w-0">
                  <h3 className="font-heading text-heading-3 text-on-qr-surface truncate">{item.name}</h3>
                  <div className="flex items-center gap-sm mt-xs">
                    <span className="font-mono text-mono-xs text-on-qr-surface/70 tabular-nums font-bold">
                      {formatRp(item.adminPrice)}
                    </span>
                    {item.available ? (
                      <span className="stock-status font-caption text-caption text-deep-forest font-semibold">
                        • Tersedia
                      </span>
                    ) : (
                      <span className="stock-status px-sm py-xs rounded-full bg-error-badge text-on-error-badge font-caption text-caption font-semibold">
                        Habis
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={item.available}
                aria-label={`Stok ${item.name}`}
                onClick={() => toggleMenu(item.id)}
                className={`stock-toggle relative inline-flex items-center w-[52px] h-[32px] shrink-0 rounded-full transition-colors duration-state-change ${
                  item.available ? 'bg-primary' : 'bg-on-qr-surface/20'
                }`}
              >
                <span
                  className={`toggle-thumb inline-block w-[24px] h-[24px] rounded-full transition-transform duration-state-change ${
                    item.available
                      ? 'bg-on-primary translate-x-[24px]'
                      : 'bg-qr-surface translate-x-[4px]'
                  }`}
                />
              </button>
            </article>
          ))}
        </section>
      </main>

      <KasirNav active="stok" />
    </div>
  )
}
