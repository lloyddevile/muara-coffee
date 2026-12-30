import { useMemo, useState } from 'react'
import { BaristaNav, NumericBadge, TopBar } from '../../../components/proto/Chrome'
import { BARISTA_AVG_BREW, BARISTA_DONE_BASE_COUNT, type BaristaDoneStatus } from '../../../data/orders'
import { useProtoStore } from '../../../data/store'

type DoneFilter = 'semua' | BaristaDoneStatus

/** Layar 7 — Barista: Selesai (/barista/done). */
export default function BaristaDone() {
  const { done, markServed } = useProtoStore()
  const [filter, setFilter] = useState<DoneFilter>('semua')

  const counts = useMemo(
    () => ({
      semua: done.length,
      siap: done.filter((o) => o.status === 'siap').length,
      diantar: done.filter((o) => o.status === 'diantar').length,
    }),
    [done],
  )

  const visible = done.filter((order) => filter === 'semua' || order.status === filter)

  return (
    <div className="max-w-[430px] mx-auto min-h-screen flex flex-col bg-bg-primary pb-[104px]">
      <TopBar
        title="Muara Coffee"
        subtitle="Muara Coffee • Barista"
        right={<NumericBadge>{BARISTA_DONE_BASE_COUNT + done.length} Selesai</NumericBadge>}
      />

      <div className="px-base pt-base pb-md flex flex-col gap-md">
        {/* Non-Blocking Summary Strip */}
        <div
          role="status"
          className="rounded-md bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 px-base py-md flex items-center justify-between gap-sm"
        >
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-deep-forest text-[20px]" aria-hidden="true">
              timer
            </span>
            <span className="font-body text-body font-semibold">Rata-rata seduh hari ini</span>
          </div>
          <span className="font-mono text-mono-xs text-deep-forest font-bold tabular-nums">{BARISTA_AVG_BREW}</span>
        </div>
      </div>

      <main className="px-base flex flex-col gap-base">
        {/* Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter pesanan selesai"
          className="flex items-center gap-sm overflow-x-auto no-scrollbar pb-xs"
        >
          {(
            [
              { key: 'semua', label: 'Semua' },
              { key: 'siap', label: 'Siap Ambil' },
              { key: 'diantar', label: 'Sudah Diantar' },
            ] as { key: DoneFilter; label: string }[]
          ).map((item) => {
            const isActive = filter === item.key
            return (
              <button
                key={item.key}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setFilter(item.key)}
                className={`done-filter min-h-[44px] px-base rounded-full font-button text-button shrink-0 transition-colors duration-state-change ${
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

        {/* Completed Orders List */}
        <section aria-label="Daftar pesanan selesai" className="flex flex-col gap-md">
          {visible.length === 0 && (
            <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-xxl flex flex-col items-center justify-center text-center gap-sm">
              <span className="material-symbols-outlined text-deep-forest text-[36px]" aria-hidden="true">
                done_all
              </span>
              <p className="font-heading text-heading-3 text-on-qr-surface">Belum ada pesanan di filter ini</p>
            </div>
          )}

          {visible.map((order) => {
            const isReady = order.status === 'siap'
            return (
              <article
                key={order.id}
                data-status={order.status}
                className={`done-card rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-base flex flex-col ${
                  isReady ? 'gap-md' : 'gap-sm'
                }`}
              >
                <header className="flex items-center justify-between gap-sm">
                  <span className="font-mono text-mono-sm text-deep-forest tabular-nums font-bold">
                    #{order.seq} • {order.table} — {order.customer}
                  </span>
                  {isReady ? (
                    <span className="status-pill px-md py-xs rounded-full bg-accent-yellow text-on-accent-yellow font-caption text-caption font-bold">
                      Siap Ambil
                    </span>
                  ) : (
                    <span className="px-md py-xs rounded-full bg-deep-forest text-on-deep-forest font-caption text-caption font-bold">
                      Sudah Diantar
                    </span>
                  )}
                </header>
                <div className="flex flex-col gap-xs">
                  <p className="font-heading text-heading-3 text-on-qr-surface">{order.headline}</p>
                  {order.note && (
                    <p className="font-caption text-caption text-deep-forest font-semibold">{order.note}</p>
                  )}
                  <p className="font-mono text-mono-xs text-on-qr-surface/70 tabular-nums mt-xs">
                    Selesai {order.doneAt} • {order.duration}
                  </p>
                </div>
                {isReady && (
                  <button
                    type="button"
                    onClick={() => markServed(order.id)}
                    className="mark-served-btn w-full min-h-[48px] px-base rounded-full bg-primary text-on-primary font-button text-button hover:bg-primary-hover transition-colors duration-state-change"
                  >
                    <span>Tandai Sudah Diantar</span>
                  </button>
                )}
              </article>
            )
          })}
        </section>
      </main>

      <BaristaNav active="selesai" />
    </div>
  )
}
