import { useMemo, useState } from 'react'
import { KasirNav, StokMenuButton, TopBar } from '../../../components/proto/Chrome'
import { CASHIER_SHIFT_SUMMARY } from '../../../data/reports'
import { useProtoStore } from '../../../data/store'
import { formatRp } from '../../../lib/proto'

type HistoryFilter = 'semua' | 'selesai' | 'batal'

/** Layar 4 — Kasir: Riwayat (/cashier/history). */
export default function CashierHistory() {
  const { history } = useProtoStore()
  const [filter, setFilter] = useState<HistoryFilter>('semua')

  const counts = useMemo(
    () => ({
      semua: history.length,
      selesai: history.filter((o) => o.status === 'selesai').length,
      batal: history.filter((o) => o.status === 'batal').length,
    }),
    [history],
  )

  const visible = history.filter((order) => filter === 'semua' || order.status === filter)

  return (
    <div className="max-w-[430px] md:max-w-4xl mx-auto min-h-screen flex flex-col bg-bg-primary pb-[104px]">
      <TopBar title="Muara Coffee" subtitle="Muara Coffee • Kasir" right={<StokMenuButton />} />

      <main className="px-base pt-base flex flex-col gap-base">
        {/* Shift Summary Stats */}
        <section aria-label="Ringkasan Shift Hari Ini" className="grid grid-cols-2 gap-md">
          <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/10 p-md flex flex-col gap-xs">
            <span className="font-caption text-caption text-on-qr-surface/70">Transaksi Hari Ini</span>
            <span className="font-mono text-heading-1 text-deep-forest tabular-nums">
              {CASHIER_SHIFT_SUMMARY.transactions}
            </span>
            <span className="font-caption text-caption text-on-qr-surface/70">
              {CASHIER_SHIFT_SUMMARY.canceled} dibatalkan
            </span>
          </div>
          <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/10 p-md flex flex-col gap-xs">
            <span className="font-caption text-caption text-on-qr-surface/70">Total Masuk</span>
            <span className="font-mono text-heading-3 text-deep-forest tabular-nums font-bold">
              {formatRp(CASHIER_SHIFT_SUMMARY.revenue)}
            </span>
            <span className="font-caption text-caption text-on-qr-surface/70">
              QRIS {CASHIER_SHIFT_SUMMARY.qrisCount} • Tunai {CASHIER_SHIFT_SUMMARY.cashCount}
            </span>
          </div>
        </section>

        {/* Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter riwayat pesanan"
          className="flex items-center gap-sm overflow-x-auto no-scrollbar pb-xs"
        >
          {(
            [
              { key: 'semua', label: 'Semua' },
              { key: 'selesai', label: 'Selesai' },
              { key: 'batal', label: 'Dibatalkan' },
            ] as { key: HistoryFilter; label: string }[]
          ).map((item) => {
            const isActive = filter === item.key
            return (
              <button
                key={item.key}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setFilter(item.key)}
                className={`history-filter min-h-[44px] px-base rounded-full font-button text-button shrink-0 transition-colors duration-state-change ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'bg-qr-surface text-on-qr-surface/80 border border-on-qr-surface/15'
                }`}
              >
                {item.label} ({counts[item.key]})
              </button>
            )
          })}
        </div>

        {/* History List */}
        <section aria-label="Daftar Riwayat Pesanan" className="flex flex-col gap-md">
          {visible.length === 0 && (
            <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-xxl flex flex-col items-center justify-center text-center gap-sm">
              <span className="material-symbols-outlined text-deep-forest text-[36px]" aria-hidden="true">
                history
              </span>
              <p className="font-heading text-heading-3 text-on-qr-surface">Belum ada riwayat di filter ini</p>
            </div>
          )}

          {visible.map((order) => {
            const isCanceled = order.status === 'batal'
            return (
              <article
                key={order.id}
                data-status={order.status}
                className="history-card rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/10 p-base flex flex-col gap-sm"
              >
                <header className="flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-sm">
                    <span
                      className={`font-mono text-mono-sm font-bold tabular-nums ${
                        isCanceled ? 'text-on-qr-surface/70' : 'text-deep-forest'
                      }`}
                    >
                      #{order.seq}
                    </span>
                    <span
                      className={`px-md py-xs rounded-full font-caption text-caption font-bold ${
                        isCanceled
                          ? 'bg-on-qr-surface/10 text-on-qr-surface'
                          : 'bg-accent-yellow text-on-accent-yellow'
                      }`}
                    >
                      {order.table}
                    </span>
                    <h2 className="font-heading text-heading-3 text-on-qr-surface">{order.customer}</h2>
                  </div>
                  <span
                    className={`px-md py-xs rounded-full font-caption text-caption font-bold ${
                      isCanceled
                        ? 'bg-error-badge text-on-error-badge'
                        : 'bg-deep-forest text-primary'
                    }`}
                  >
                    {isCanceled ? 'Dibatalkan' : 'Selesai'}
                  </span>
                </header>
                <div className="flex flex-col gap-xs">
                  <p
                    className={`font-body text-body font-semibold ${
                      isCanceled ? 'text-on-qr-surface/80' : 'text-on-qr-surface'
                    }`}
                  >
                    {order.itemsSummary}
                  </p>
                  {order.note && (
                    <p className="font-caption text-caption text-deep-forest font-semibold">{order.note}</p>
                  )}
                  <div className="flex items-center justify-between gap-sm mt-xs">
                    <p className="font-mono text-mono-xs text-on-qr-surface/80 font-bold tabular-nums">
                      Total: {formatRp(order.total)} • {order.method}
                    </p>
                    <span className="font-mono text-mono-xs text-on-qr-surface/70 tabular-nums">{order.time}</span>
                  </div>
                </div>
              </article>
            )
          })}
        </section>
      </main>

      <KasirNav active="riwayat" />
    </div>
  )
}
