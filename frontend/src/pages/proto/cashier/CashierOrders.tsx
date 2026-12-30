import { useState } from 'react'
import { KasirNav, StokMenuButton, TopBar } from '../../../components/proto/Chrome'
import type { CashierOrder, OrderLine } from '../../../data/orders'
import { linesSummary, orderTotal, useProtoStore } from '../../../data/store'
import { formatRp } from '../../../lib/proto'

function orderNotes(order: CashierOrder): string | null {
  const notes = order.lines
    .map((line) => line.note)
    .filter((note): note is string => Boolean(note))
  return notes.length > 0 ? notes.join(' • ') : null
}

/** Layar 3 — Kasir: Gatekeeper Pesanan (/cashier). */
export default function CashierOrders() {
  const { siap, menunggu, markPaid, cancelOrder, reviseOrder, forwardToBarista } = useProtoStore()
  const [shiftActive, setShiftActive] = useState(false)
  const [tab, setTab] = useState<'siap' | 'menunggu'>('siap')
  const [reviseId, setReviseId] = useState<string | null>(null)
  const [draft, setDraft] = useState<OrderLine[]>([])

  const openRevise = (order: CashierOrder) => {
    setReviseId(order.id)
    setDraft(order.lines.map((line) => ({ ...line })))
  }

  const closeRevise = () => {
    setReviseId(null)
    setDraft([])
  }

  const revisingOrder = reviseId ? siap.find((o) => o.id === reviseId) ?? menunggu.find((o) => o.id === reviseId) : undefined
  const draftTotal = draft.reduce((sum, line) => sum + line.price * line.qty, 0) + (revisingOrder?.uniqueCode ?? 0)

  const changeDraftQty = (index: number, delta: number) => {
    setDraft((prev) =>
      prev.map((line, i) => (i === index ? { ...line, qty: Math.max(1, line.qty + delta) } : line)),
    )
  }

  const saveRevise = () => {
    if (reviseId) reviseOrder(reviseId, draft)
    closeRevise()
  }

  return (
    <div className="max-w-[430px] md:max-w-4xl mx-auto min-h-screen flex flex-col bg-bg-primary pb-[100px]">
      <TopBar title="Muara Coffee" subtitle="Muara Coffee • Kasir" right={<StokMenuButton />} />

      <div className="px-base pt-base pb-md flex flex-col gap-md">
        {/* Audio Shift Activation Banner Button */}
        <button
          id="btn-shift-audio"
          type="button"
          onClick={() => setShiftActive(true)}
          className="w-full min-h-[48px] px-base py-sm rounded-full bg-primary text-on-primary font-button text-button hover:bg-primary-hover transition-colors duration-state-change inline-flex items-center justify-center gap-sm"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            volume_up
          </span>
          <span id="shift-audio-label">
            {shiftActive ? 'Shift Aktif (Suara Menyala)' : 'Mulai Shift (Aktifkan Suara)'}
          </span>
        </button>

        {/* Non-Blocking Top Toast */}
        <div
          role="status"
          className="rounded-md bg-qr-surface text-on-qr-surface px-base py-md flex items-center justify-between gap-sm"
        >
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-deep-forest text-[20px]" aria-hidden="true">
              notifications_active
            </span>
            <span className="font-body text-body font-semibold text-on-qr-surface">
              Pesanan baru masuk — Meja 05
            </span>
          </div>
          <span className="font-mono text-mono-xs text-deep-forest font-bold tabular-nums">Baru saja</span>
        </div>
      </div>

      <main className="px-base flex flex-col gap-base">
        {/* Segmented 2-Tab Bar (Mobile) */}
        <div
          role="tablist"
          aria-label="Kategori antrean kasir"
          className="md:hidden grid grid-cols-2 gap-xs p-xs rounded-full bg-qr-surface border border-on-qr-surface/15"
        >
          <button
            role="tab"
            id="tab-menunggu"
            type="button"
            aria-selected={tab === 'menunggu'}
            aria-controls="panel-menunggu"
            onClick={() => setTab('menunggu')}
            className={`cashier-tab min-h-[44px] px-sm py-sm rounded-full font-button text-button transition-colors duration-state-change ${
              tab === 'menunggu' ? 'bg-deep-forest text-on-deep-forest' : 'text-on-qr-surface/75'
            }`}
          >
            <span>Menunggu Bayar ({menunggu.length})</span>
          </button>
          <button
            role="tab"
            id="tab-siap"
            type="button"
            aria-selected={tab === 'siap'}
            aria-controls="panel-siap"
            onClick={() => setTab('siap')}
            className={`cashier-tab min-h-[44px] px-sm py-sm rounded-full font-button text-button transition-colors duration-state-change ${
              tab === 'siap' ? 'bg-deep-forest text-on-deep-forest' : 'text-on-qr-surface/75'
            }`}
          >
            <span>Siap Diteruskan ({siap.length})</span>
          </button>
        </div>

        {/* 2-Column Kanban on Tablet / Tabbed on Mobile */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-base items-start">
          {/* Panel: Siap Diteruskan */}
          <section
            id="panel-siap"
            role="tabpanel"
            aria-labelledby="tab-siap"
            className={`${tab === 'siap' ? 'flex' : 'hidden'} md:flex flex-col gap-md`}
          >
            <h2 className="hidden md:block font-heading text-heading-3 text-primary">
              Siap Diteruskan ({siap.length})
            </h2>

            {siap.length === 0 && (
              <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-xxl flex flex-col items-center justify-center text-center gap-sm">
                <span className="material-symbols-outlined text-deep-forest text-[36px]" aria-hidden="true">
                  local_cafe
                </span>
                <p className="font-heading text-heading-3 text-on-qr-surface">Belum ada pesanan siap diteruskan</p>
                <p className="font-caption text-caption text-on-qr-surface/70">
                  Pesanan yang sudah lunas akan muncul di sini.
                </p>
              </div>
            )}

            {siap.map((order) => {
              const note = orderNotes(order)
              return (
                <article
                  key={order.id}
                  className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/10 p-base flex flex-col gap-md"
                >
                  <header className="flex items-center justify-between gap-sm">
                    <div className="flex items-center gap-sm">
                      <span className="px-md py-xs rounded-full bg-accent-yellow text-on-accent-yellow font-caption text-caption font-bold">
                        {order.table}
                      </span>
                      <h3 className="font-heading text-heading-3 text-on-qr-surface">{order.customer}</h3>
                    </div>
                    <span className="px-md py-xs rounded-full bg-deep-forest text-primary font-caption text-caption font-bold">
                      {order.paymentStatus}
                    </span>
                  </header>
                  <div className="flex flex-col gap-xs">
                    <p className="font-body text-body text-on-qr-surface font-semibold">
                      {linesSummary(order.lines)}
                    </p>
                    {note && (
                      <p className="font-caption text-caption text-deep-forest font-semibold">• {note}</p>
                    )}
                    <p className="font-mono text-mono-xs text-on-qr-surface/80 font-bold tabular-nums mt-xs">
                      Total: {formatRp(orderTotal(order))} • {order.method === 'QRIS' ? 'QRIS' : 'Tunai'}
                    </p>
                  </div>
                  <footer className="flex items-center gap-sm pt-xs">
                    <button
                      type="button"
                      onClick={() => openRevise(order)}
                      className="min-h-[48px] px-base rounded-full bg-on-qr-surface/5 text-on-qr-surface border border-on-qr-surface/15 font-button text-button"
                    >
                      <span>Revisi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => forwardToBarista(order.id)}
                      className="forward-btn flex-1 min-h-[52px] px-base rounded-full bg-primary text-on-primary font-button text-button hover:bg-primary-hover transition-colors duration-state-change"
                    >
                      <span>Teruskan ke Barista</span>
                    </button>
                  </footer>
                </article>
              )
            })}
          </section>

          {/* Panel: Menunggu Bayar */}
          <section
            id="panel-menunggu"
            role="tabpanel"
            aria-labelledby="tab-menunggu"
            className={`${tab === 'menunggu' ? 'flex' : 'hidden'} md:flex flex-col gap-md`}
          >
            <h2 className="hidden md:block font-heading text-heading-3 text-accent-yellow">
              Menunggu Bayar ({menunggu.length})
            </h2>

            {menunggu.length === 0 && (
              <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-xxl flex flex-col items-center justify-center text-center gap-sm">
                <span className="material-symbols-outlined text-deep-forest text-[36px]" aria-hidden="true">
                  payments
                </span>
                <p className="font-heading text-heading-3 text-on-qr-surface">Tidak ada yang menunggu bayar</p>
                <p className="font-caption text-caption text-on-qr-surface/70">
                  Pesanan tunai baru dari pelanggan akan tampil di sini.
                </p>
              </div>
            )}

            {menunggu.map((order) => {
              const note = orderNotes(order)
              return (
                <article
                  key={order.id}
                  className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/10 p-base flex flex-col gap-md"
                >
                  <header className="flex items-center justify-between gap-sm">
                    <div className="flex items-center gap-sm">
                      <span className="px-md py-xs rounded-full bg-accent-yellow text-on-accent-yellow font-caption text-caption font-bold">
                        {order.table}
                      </span>
                      <h3 className="font-heading text-heading-3 text-on-qr-surface">{order.customer}</h3>
                    </div>
                    <span className="px-md py-xs rounded-full bg-accent-yellow/25 text-on-qr-surface border border-accent-yellow font-mono text-mono-xs font-bold tabular-nums">
                      Menunggu Tunai • {order.waitingLabel ?? '00:00'}
                    </span>
                  </header>
                  <div className="flex flex-col gap-xs">
                    <p className="font-body text-body text-on-qr-surface font-semibold">
                      {linesSummary(order.lines)}
                    </p>
                    {note && <p className="font-caption text-caption text-on-qr-surface/70">• {note}</p>}
                    <p className="font-mono text-mono-xs text-on-qr-surface/80 font-bold tabular-nums mt-xs">
                      Total: {formatRp(orderTotal(order))} • Tunai
                    </p>
                  </div>
                  <footer className="flex items-center gap-sm pt-xs">
                    <button
                      type="button"
                      onClick={() => cancelOrder(order.id)}
                      className="min-h-[48px] px-lg rounded-full bg-error-badge text-on-error-badge font-button text-button"
                    >
                      <span>Batal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => markPaid(order.id)}
                      className="flex-1 min-h-[48px] px-base rounded-full bg-accent-yellow text-on-accent-yellow font-button text-button hover:bg-accent-yellow-dark"
                    >
                      <span>Tandai Lunas</span>
                    </button>
                  </footer>
                </article>
              )
            })}
          </section>
        </div>
      </main>

      <KasirNav active="pesanan" />

      {/* Modal Revisi Pesanan */}
      {reviseId && revisingOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Revisi Pesanan"
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-base md:items-center"
        >
          <div className="w-full max-w-[398px] rounded-lg bg-qr-surface text-on-qr-surface p-base flex flex-col gap-md">
            <div className="flex items-center justify-between gap-sm">
              <h2 className="font-heading text-heading-3 text-deep-forest">Revisi Pesanan</h2>
              <span className="px-md py-xs rounded-full bg-accent-yellow text-on-accent-yellow font-caption text-caption font-bold">
                {revisingOrder.table} • {revisingOrder.customer}
              </span>
            </div>

            <div className="flex flex-col gap-sm">
              {draft.map((line, index) => (
                <div key={line.menuId} className="flex items-center justify-between gap-md">
                  <div className="min-w-0">
                    <p className="font-body text-body font-semibold text-on-qr-surface truncate">{line.name}</p>
                    <p className="font-mono text-mono-xs text-on-qr-surface/70 tabular-nums">
                      {formatRp(line.price)}
                    </p>
                  </div>
                  <div className="flex items-center gap-xs shrink-0">
                    <button
                      type="button"
                      aria-label={`Kurangi ${line.name}`}
                      onClick={() => changeDraftQty(index, -1)}
                      className="w-[40px] h-[40px] rounded-full bg-on-qr-surface/5 text-on-qr-surface border border-on-qr-surface/15 inline-flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        remove
                      </span>
                    </button>
                    <span className="w-8 text-center font-mono text-mono-md text-on-qr-surface font-bold tabular-nums">
                      {line.qty}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tambah ${line.name}`}
                      onClick={() => changeDraftQty(index, 1)}
                      className="w-[40px] h-[40px] rounded-full bg-on-qr-surface/5 text-on-qr-surface border border-on-qr-surface/15 inline-flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        add
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-sm border-t border-on-qr-surface/10">
              <span className="font-body text-body text-on-qr-surface/70">Total baru</span>
              <span className="font-mono text-mono-md text-deep-forest font-bold tabular-nums">
                {formatRp(draftTotal)}
              </span>
            </div>

            <div className="flex items-center gap-sm">
              <button
                type="button"
                onClick={closeRevise}
                className="min-h-[48px] px-base rounded-full bg-on-qr-surface/5 text-on-qr-surface border border-on-qr-surface/15 font-button text-button"
              >
                <span>Batal</span>
              </button>
              <button
                type="button"
                onClick={saveRevise}
                className="flex-1 min-h-[48px] px-base rounded-full bg-deep-forest text-on-deep-forest font-button text-button hover:bg-bg-elevated transition-colors duration-state-change"
              >
                <span>Simpan Perubahan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
