import { useNavigate } from 'react-router-dom'
import { OwnerNav, TopBar } from '../../../components/proto/Chrome'
import { DASHBOARD_MENU_IDS } from '../../../data/menu'
import { ADMIN_DAILY_SUMMARY } from '../../../data/reports'
import { useProtoStore } from '../../../data/store'
import { formatRp } from '../../../lib/proto'

/** Layar 9 — Owner: Dashboard & Stok (/admin). */
export default function AdminDashboard() {
  const navigate = useNavigate()
  const { menu, toggleMenu } = useProtoStore()
  const summary = ADMIN_DAILY_SUMMARY
  const rows = DASHBOARD_MENU_IDS.map((id) => menu.find((item) => item.id === id)).filter(
    (item): item is NonNullable<typeof item> => Boolean(item),
  )

  return (
    <div className="max-w-[430px] mx-auto min-h-screen flex flex-col bg-bg-primary pb-[100px]">
      <TopBar
        title="Dashboard Owner"
        subtitle="Muara Coffee • Admin"
        withMargin
        right={
          <button
            type="button"
            className="min-h-[44px] px-md py-sm rounded-full bg-on-qr-surface/5 text-on-qr-surface border border-on-qr-surface/15 font-button text-button inline-flex items-center gap-xs"
          >
            <span>Hari Ini</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              expand_more
            </span>
          </button>
        }
      />

      <main className="px-base flex flex-col gap-base">
        {/* Hero Revenue Card (Matcha Green) */}
        <section aria-label="Pendapatan hari ini">
          <div className="rounded-lg bg-primary text-on-primary p-lg flex flex-col gap-xs">
            <p className="font-body text-body font-semibold text-on-primary/80">Pendapatan Hari Ini</p>
            <p className="font-mono text-[30px] leading-tight font-bold text-on-primary tabular-nums">
              {formatRp(summary.revenue)}
            </p>
            <div className="flex items-center gap-xs pt-xs">
              <span className="inline-flex items-center px-sm py-xs rounded-full bg-bg-primary text-primary font-mono text-mono-xs tabular-nums">
                {summary.growth}
              </span>
              <span className="font-body text-body font-semibold text-on-primary">• {summary.orders} Pesanan</span>
            </div>
          </div>
        </section>

        {/* 2-Column Payment Split Grid */}
        <section aria-label="Rincian metode pembayaran" className="grid grid-cols-2 gap-md items-stretch">
          <article className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-base flex flex-col justify-between gap-sm h-full">
            <span className="font-caption text-caption text-on-qr-surface/70">QRIS Otomatis</span>
            <p className="font-mono text-mono-md text-on-qr-surface tabular-nums font-bold">
              {formatRp(summary.qrisRevenue)}
            </p>
            <span className="font-mono text-mono-xs text-deep-forest font-semibold tabular-nums">
              {summary.qrisTransactions} tx
            </span>
          </article>

          <article className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-base flex flex-col justify-between gap-sm h-full">
            <span className="font-caption text-caption text-on-qr-surface/70">Tunai / Kasir</span>
            <p className="font-mono text-mono-md text-on-qr-surface tabular-nums font-bold">
              {formatRp(summary.cashRevenue)}
            </p>
            <span className="font-mono text-mono-xs text-deep-forest font-semibold tabular-nums">
              {summary.cashTransactions} tx
            </span>
          </article>
        </section>

        {/* Compact Bar Chart Card: Penjualan Mingguan */}
        <section aria-label="Grafik penjualan mingguan">
          <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-base flex flex-col gap-md">
            <div className="flex items-center justify-between gap-sm">
              <h2 className="font-heading text-heading-3 text-on-qr-surface">Penjualan Mingguan</h2>
              <span className="font-mono text-mono-xs text-deep-forest font-semibold tabular-nums">
                {summary.weeklyTotal}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-xs items-end h-[108px] pt-sm">
              {summary.weeklyBars.map((bar) => (
                <div key={bar.label} className="flex flex-col items-center gap-xs h-full justify-end">
                  <div
                    className={`w-full rounded-sm ${bar.highlight ? 'bg-deep-forest' : 'bg-primary'}`}
                    style={{ height: `${bar.height}%` }}
                  ></div>
                  <span
                    className={`font-caption text-caption ${
                      bar.highlight ? 'text-deep-forest font-bold' : 'text-on-qr-surface/70'
                    }`}
                  >
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-xs border-t border-on-qr-surface/10">
              <span className="font-caption text-caption text-on-qr-surface/70">{summary.weeklyPeak}</span>
              <span className="font-mono text-mono-xs text-deep-forest font-semibold tabular-nums">
                {summary.weeklyGrowth}
              </span>
            </div>
          </div>
        </section>

        {/* Quick Menu & Stock List */}
        <section aria-label="Kelola stok menu" className="flex flex-col gap-sm">
          <h2 className="font-heading text-heading-3 text-text-primary">Kelola Stok &amp; Menu</h2>

          {rows.map((item) => (
            <div
              key={item.id}
              className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-md flex items-center justify-between gap-md"
            >
              <div className="flex items-center gap-md min-w-0">
                <img
                  src={item.image}
                  alt={item.name}
                  className={`w-[44px] h-[44px] rounded-sm object-cover shrink-0 ${
                    item.available ? '' : 'opacity-60'
                  }`}
                />
                <div className="min-w-0">
                  <p className="font-body text-body font-semibold text-on-qr-surface">{item.name}</p>
                  <p className="font-mono text-mono-xs text-on-qr-surface/70 tabular-nums">
                    {formatRp(item.price)} •{' '}
                    <span
                      className={`stock-status font-semibold ${
                        item.available ? 'text-deep-forest' : 'text-error-badge'
                      }`}
                    >
                      {item.available ? 'Tersedia' : 'Habis'}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-sm shrink-0">
                <button
                  type="button"
                  aria-label={`Ubah ${item.name}`}
                  onClick={() => navigate('/admin/menu')}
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

      <OwnerNav active="laporan" />
    </div>
  )
}
