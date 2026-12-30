import { BaristaNav, NumericBadge, TopBar } from '../../../components/proto/Chrome'
import { useProtoStore } from '../../../data/store'
import { pad2 } from '../../../lib/proto'

/** Layar 6 — Barista: Antrean FIFO (/barista). */
export default function BaristaQueue() {
  const { queue, completeQueueOrder } = useProtoStore()

  return (
    <div className="max-w-[430px] mx-auto min-h-screen flex flex-col bg-bg-primary pb-[100px]">
      <TopBar
        title="Muara Coffee"
        subtitle="Muara Coffee • Barista"
        right={<NumericBadge>{queue.length} Pesanan • FIFO</NumericBadge>}
      />

      <div className="px-base pt-base pb-md flex flex-col gap-md">
        {/* Non-Blocking Top Toast */}
        <div
          role="status"
          className="rounded-md bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 px-base py-md flex items-center justify-between gap-sm"
        >
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-deep-forest text-[20px]" aria-hidden="true">
              coffee
            </span>
            <span className="font-body text-body font-semibold">Pesanan baru — Meja 05 (Budi)</span>
          </div>
          <span className="font-mono text-mono-xs text-deep-forest font-bold tabular-nums">FIFO</span>
        </div>
      </div>

      {/* Vertical FIFO Card Stack */}
      <main className="px-base flex flex-col gap-base">
        <div id="fifo-stack" className="flex flex-col gap-base">
          {queue.map((order) => (
            <article
              key={order.id}
              className="fifo-card rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-base flex flex-col gap-md"
            >
              <header className="flex items-center justify-between gap-sm">
                <span className="font-mono text-mono-sm text-deep-forest tabular-nums font-bold">
                  #{pad2(order.seq)} • {order.table} — {order.customer}
                </span>
                <span className="font-mono text-mono-xs text-on-qr-surface/70 tabular-nums">{order.waited}</span>
              </header>
              <div className="flex flex-col gap-xs py-xs">
                <p className="font-heading text-heading-1 text-on-qr-surface leading-tight">{order.headline}</p>
                {order.note && (
                  <p className="font-body text-body-lg text-deep-forest font-semibold">{order.note}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => completeQueueOrder(order.id)}
                className="done-btn w-full min-h-[52px] px-xl py-md rounded-full bg-deep-forest text-on-deep-forest font-button text-button hover:bg-deep-forest/90 active:scale-[0.98] transition-transform duration-state-change"
              >
                <span>Selesai</span>
              </button>
            </article>
          ))}
        </div>

        {/* Empty State */}
        {queue.length === 0 && (
          <div
            id="fifo-empty"
            className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-xxl flex flex-col items-center justify-center text-center gap-sm"
          >
            <span className="material-symbols-outlined text-deep-forest text-[36px]" aria-hidden="true">
              local_cafe
            </span>
            <p className="font-heading text-heading-3 text-on-qr-surface">Belum ada pesanan aktif — santai dulu</p>
            <p className="font-caption text-caption text-on-qr-surface/70">
              Pesanan baru dari kasir akan muncul otomatis di sini.
            </p>
          </div>
        )}
      </main>

      <BaristaNav active="antrean" />
    </div>
  )
}
