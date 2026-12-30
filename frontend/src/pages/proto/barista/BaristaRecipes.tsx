import { useMemo, useState } from 'react'
import { BaristaNav, NumericBadge, TopBar } from '../../../components/proto/Chrome'
import { RECIPES, RECIPE_CATEGORIES, type RecipeCategory } from '../../../data/recipes'

type RecipeFilter = 'semua' | RecipeCategory

/** Layar 8 — Barista: Resep SOP (/barista/recipes) — data statis lokal. */
export default function BaristaRecipes() {
  const [activeCat, setActiveCat] = useState<RecipeFilter>('semua')
  const [query, setQuery] = useState('')

  const counts = useMemo(() => {
    const result: Record<RecipeFilter, number> = { semua: RECIPES.length, espresso: 0, 'non-kopi': 0, pastry: 0 }
    for (const recipe of RECIPES) result[recipe.category] += 1
    return result
  }, [])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return RECIPES.filter((recipe) => {
      const matchCat = activeCat === 'semua' || recipe.category === activeCat
      const matchQuery = !q || recipe.name.toLowerCase().includes(q)
      return matchCat && matchQuery
    })
  }, [activeCat, query])

  return (
    <div className="max-w-[430px] mx-auto min-h-screen flex flex-col bg-bg-primary pb-[104px]">
      <TopBar
        title="Muara Coffee"
        subtitle="Muara Coffee • Barista"
        right={<NumericBadge>{RECIPES.length} Resep SOP</NumericBadge>}
      />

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
            id="recipe-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari resep minuman"
            placeholder="Cari resep minuman..."
            className="w-full min-h-[48px] pl-[44px] pr-base rounded-full bg-qr-surface text-on-qr-surface placeholder:text-on-qr-surface/60 border border-on-qr-surface/15 font-body text-body focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Kategori resep"
          className="flex items-center gap-sm overflow-x-auto no-scrollbar pb-xs"
        >
          {RECIPE_CATEGORIES.map((cat) => {
            const isActive = activeCat === cat.key
            return (
              <button
                key={cat.key}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveCat(cat.key)}
                className={`recipe-cat min-h-[44px] px-base rounded-full font-button text-button shrink-0 transition-colors duration-state-change ${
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

        {/* Recipe Cards */}
        <section aria-label="Daftar resep standar barista" className="flex flex-col gap-md">
          {visible.length === 0 && (
            <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-xxl flex flex-col items-center justify-center text-center gap-sm">
              <span className="material-symbols-outlined text-deep-forest text-[36px]" aria-hidden="true">
                menu_book
              </span>
              <p className="font-heading text-heading-3 text-on-qr-surface">Resep tidak ditemukan</p>
            </div>
          )}

          {visible.map((recipe) => (
            <article
              key={recipe.id}
              data-name={recipe.name.toLowerCase()}
              className="recipe-card rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-base flex flex-col gap-md"
            >
              <header className="flex items-center justify-between gap-md">
                <div className="flex items-center gap-md min-w-0">
                  <img
                    src={recipe.image}
                    alt={recipe.name}
                    className="w-[48px] h-[48px] rounded-sm object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <h2 className="font-heading text-heading-3 text-on-qr-surface truncate">{recipe.name}</h2>
                    <span className="font-body text-mono-xs text-deep-forest font-semibold tabular-nums">
                      {recipe.meta}
                    </span>
                  </div>
                </div>
                <span className="px-md py-xs rounded-full bg-deep-forest text-on-deep-forest font-caption text-caption font-bold shrink-0">
                  {recipe.categoryLabel}
                </span>
              </header>
              <ul className="flex flex-col gap-xs pt-xs border-t border-on-qr-surface/10 font-body text-body text-on-qr-surface/80">
                {recipe.ingredients.map((ingredient) => (
                  <li key={ingredient.name} className="flex justify-between">
                    <span>{ingredient.name}</span>
                    <span className="font-mono text-on-qr-surface font-semibold tabular-nums">
                      {ingredient.amount}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      </main>

      <BaristaNav active="resep" />
    </div>
  )
}
