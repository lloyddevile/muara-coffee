import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Logo } from '../../../components/proto/Chrome'
import { ORDER_CATEGORIES, PROMO_IMAGE, type OrderCategoryFilter } from '../../../data/menu'
import { useProtoStore } from '../../../data/store'
import { formatRp, useTableInfo } from '../../../lib/proto'

/** Layar 1 — Pelanggan: Menu & Order (/order). */
export default function OrderMenu() {
  const navigate = useNavigate()
  const table = useTableInfo()
  const { menu, addToCart, cartCount, cartSubtotal } = useProtoStore()
  const [activeCat, setActiveCat] = useState<OrderCategoryFilter>('Semua')
  const [query, setQuery] = useState('')

  const visibleMenu = useMemo(() => {
    const q = query.trim().toLowerCase()
    return menu.filter((item) => {
      const matchCat = activeCat === 'Semua' || item.orderCategory === activeCat
      const matchSearch = !q || item.name.toLowerCase().includes(q)
      return matchCat && matchSearch
    })
  }, [menu, activeCat, query])

  return (
    <div className="max-w-[430px] mx-auto min-h-screen flex flex-col bg-bg-primary pb-[108px]">
      {/* Top Bar */}
      <header className="bg-qr-surface text-on-qr-surface border-b border-on-qr-surface/10 px-base pt-base pb-md mb-base flex items-center justify-between gap-md">
        <div className="flex items-center gap-md min-w-0">
          <Logo />
          <div className="min-w-0">
            <p className="font-caption text-caption text-on-qr-surface/70">Selamat Datang di</p>
            <h1 className="font-heading text-heading-2 text-deep-forest leading-tight">Muara Coffee</h1>
          </div>
        </div>
        <span
          role="status"
          className="shrink-0 inline-flex items-center gap-xs px-md py-sm rounded-full bg-wood-accent text-bg-primary font-caption text-caption font-bold"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            table_restaurant
          </span>
          <span>{table.label}</span>
        </span>
      </header>

      <main className="px-base flex flex-col gap-base">
        {/* Search Bar */}
        <section aria-label="Pencarian menu">
          <label className="relative flex items-center">
            <span className="sr-only font-caption text-caption">Cari kopi atau camilan</span>
            <span
              className="absolute left-base text-on-qr-surface/60 pointer-events-none inline-flex items-center"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-[20px]">search</span>
            </span>
            <input
              id="menu-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kopi atau camilan..."
              className="w-full min-h-[48px] pl-[44px] pr-lg py-md rounded-full bg-qr-surface text-on-qr-surface placeholder:text-on-qr-surface/60 border border-on-qr-surface/15 focus:border-border-focus focus:ring-2 focus:ring-border-focus/30 focus:outline-none font-body text-body"
            />
          </label>
        </section>

        {/* Promo Banner */}
        <section aria-label="Tentang Muara Coffee">
          <div className="rounded-lg bg-cream-highlight text-bg-primary p-base grid grid-cols-[1fr_112px] items-center gap-md overflow-hidden">
            <div className="flex flex-col gap-xs">
              <span className="inline-flex self-start px-sm py-xs rounded-full bg-wood-accent text-bg-primary font-caption text-caption font-bold">
                Racikan Muara
              </span>
              <h2 className="font-heading text-heading-2 text-bg-primary leading-tight text-balance">
                Tempat Bermuara &amp; Ngopi Santai
              </h2>
              <p className="font-caption text-caption text-deep-forest/85">
                Pesan langsung dari meja • Disajikan segar dari bar
              </p>
            </div>
            <div className="w-[112px] h-[92px] rounded-md overflow-hidden bg-wood-accent/20">
              <img src={PROMO_IMAGE} alt="Sajian Kopi Muara Coffee" className="w-full h-full object-cover" />
            </div>
          </div>
        </section>

        {/* Category Pills */}
        <section aria-label="Kategori menu">
          <div id="category-pills" className="flex items-center gap-sm overflow-x-auto no-scrollbar pb-xs">
            {ORDER_CATEGORIES.map((cat) => {
              const isActive = cat === activeCat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCat(cat)}
                  aria-pressed={isActive}
                  className={`cat-pill shrink-0 min-h-[44px] px-base py-sm rounded-full font-button text-button transition-colors duration-state-change ${
                    isActive
                      ? 'bg-qr-surface text-on-qr-surface'
                      : 'bg-bg-surface text-text-secondary border border-border-subtle hover:text-text-primary'
                  }`}
                >
                  <span>{cat}</span>
                </button>
              )
            })}
          </div>
        </section>

        {/* 2-Column Muara Menu Grid */}
        <section aria-label="Daftar menu">
          <div id="menu-grid" className="grid grid-cols-2 gap-md items-stretch">
            {visibleMenu.map((item) =>
              item.available ? (
                <article
                  key={item.id}
                  data-category={item.orderCategory}
                  className="menu-card rounded-lg bg-cream-highlight text-bg-primary p-md flex flex-col justify-between gap-sm h-full"
                >
                  <header className="flex items-center justify-between"></header>
                  <div className="aspect-square w-full overflow-hidden rounded-md bg-wood-accent/15">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex items-end justify-between gap-xs">
                    <div className="min-w-0">
                      <h3 className="font-heading text-heading-3 text-bg-primary leading-tight">{item.name}</h3>
                      <p className="font-mono text-mono-sm text-deep-forest tabular-nums mt-xs">
                        {formatRp(item.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Tambah ${item.name}`}
                      onClick={() => addToCart(item.id)}
                      className="add-item-btn w-[44px] h-[44px] shrink-0 rounded-full bg-deep-forest text-cream-highlight hover:bg-bg-elevated active:scale-95 transition-transform duration-state-change inline-flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        add
                      </span>
                    </button>
                  </div>
                </article>
              ) : (
                <article
                  key={item.id}
                  data-category={item.orderCategory}
                  aria-disabled="true"
                  className="menu-card rounded-lg bg-cream-highlight text-bg-primary p-md flex flex-col justify-between gap-sm h-full opacity-60 grayscale"
                >
                  <header className="flex items-center justify-between gap-xs">
                    <span className="inline-flex items-center px-sm py-xs rounded-full bg-bg-primary text-cream-highlight font-caption text-caption font-bold">
                      Habis
                    </span>
                  </header>
                  <div className="aspect-square w-full overflow-hidden rounded-md bg-wood-accent/15">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex items-end justify-between gap-xs">
                    <div className="min-w-0">
                      <h3 className="font-heading text-heading-3 text-bg-primary leading-tight">{item.name}</h3>
                      <p className="font-mono text-mono-sm text-deep-forest tabular-nums mt-xs">
                        {formatRp(item.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled
                      aria-label={`${item.name} habis`}
                      className="w-[44px] h-[44px] shrink-0 rounded-full bg-bg-elevated text-cream-highlight/70 cursor-not-allowed inline-flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        block
                      </span>
                    </button>
                  </div>
                </article>
              ),
            )}
          </div>
        </section>
      </main>

      {/* Floating Sticky Bottom Cart Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-qr-surface text-on-qr-surface border-t border-on-qr-surface/10 px-base pb-[calc(16px+env(safe-area-inset-bottom))] pt-md">
        <div className="max-w-[398px] mx-auto flex items-center justify-between gap-md">
          <div className="flex items-center gap-sm min-w-0">
            <span className="material-symbols-outlined text-deep-forest text-[20px]" aria-hidden="true">
              shopping_bag
            </span>
            <span id="cart-summary" className="font-mono text-mono-sm text-on-qr-surface tabular-nums">
              {cartCount} Item • {formatRp(cartSubtotal)}
            </span>
          </div>
          <button
            id="btn-cek-pesanan"
            type="button"
            onClick={() => navigate(`/order/review${table.query}`)}
            className="shrink-0 min-h-[44px] px-lg py-sm rounded-full bg-deep-forest text-on-deep-forest font-button text-button hover:bg-bg-elevated active:scale-[0.98] transition-transform duration-state-change inline-flex items-center gap-xs"
          >
            <span>Cek Pesanan</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
