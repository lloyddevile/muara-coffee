import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import QRCode from 'qrcode'
import { useProtoStore } from '../../../data/store'
import { formatRp, pad2, useTableInfo } from '../../../lib/proto'

type PaymentChoice = 'qris' | 'tunai'

/** Durasi countdown QRIS: 10 menit. */
const QRIS_SECONDS = 10 * 60

/** Layar 2 — Pelanggan: Review & Bayar (/order/review). */
export default function OrderReview() {
  const navigate = useNavigate()
  const table = useTableInfo()
  const { menu, cart, setCartQty, cartSubtotal, uniqueCode } = useProtoStore()

  const [name, setName] = useState('Budi')
  const [nameError, setNameError] = useState(false)
  const [method, setMethod] = useState<PaymentChoice>('qris')
  const [secondsLeft, setSecondsLeft] = useState(QRIS_SECONDS)
  const [submitted, setSubmitted] = useState(false)
  const [qrSvg, setQrSvg] = useState('')

  const lines = useMemo(
    () =>
      cart
        .map((line) => ({ line, item: menu.find((m) => m.id === line.menuId) }))
        .filter((entry): entry is { line: (typeof cart)[number]; item: NonNullable<typeof entry.item> } => Boolean(entry.item)),
    [cart, menu],
  )

  const isQris = method === 'qris'
  const total = isQris ? cartSubtotal + uniqueCode : cartSubtotal

  // Countdown 10 menit untuk QRIS.
  useEffect(() => {
    if (!isQris) return
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isQris])

  const timerLabel = `${pad2(Math.floor(secondsLeft / 60))}:${pad2(secondsLeft % 60)}`

  // QR asli (bisa di-scan) di atas latar putih bersih #FFFFFF.
  useEffect(() => {
    if (!isQris) return
    let active = true
    const payload = `MUARA-COFFEE|QRIS|${table.label}|${formatRp(total)}`
    QRCode.toString(payload, {
      type: 'svg',
      width: 176,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#121714', light: '#FFFFFF' },
    })
      .then((svg) => {
        if (active) setQrSvg(svg)
      })
      .catch(() => {
        if (active) setQrSvg('')
      })
    return () => {
      active = false
    }
  }, [isQris, total, table.label])

  const handleConfirm = () => {
    if (!name.trim()) {
      setSubmitted(false)
      setNameError(true)
      return
    }
    setNameError(false)
    setSubmitted(true)
  }

  return (
    <div className="max-w-[430px] mx-auto min-h-screen flex flex-col bg-bg-primary pb-[108px]">
      {/* Back Header */}
      <header className="bg-qr-surface text-on-qr-surface border-b border-on-qr-surface/10 px-base pt-base pb-md mb-base flex items-center justify-between gap-md">
        <div className="flex items-center gap-md">
          <button
            type="button"
            aria-label="Kembali ke menu"
            onClick={() => navigate(`/order${table.query}`)}
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-full bg-on-qr-surface/5 text-on-qr-surface border border-on-qr-surface/15 hover:bg-on-qr-surface/10 transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <h1 className="font-heading text-heading-2 text-deep-forest">Review Pesanan</h1>
        </div>
        <span
          role="status"
          className="inline-flex items-center px-md py-sm rounded-full bg-accent-yellow text-on-accent-yellow font-caption text-caption font-bold"
        >
          <span>{table.label}</span>
        </span>
      </header>

      <main className="px-base flex flex-col gap-base">
        {submitted && (
          <div
            role="status"
            className="rounded-md bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 px-base py-md flex items-center gap-sm"
          >
            <span className="material-symbols-outlined text-deep-forest text-[20px]" aria-hidden="true">
              check_circle
            </span>
            <span className="font-body text-body font-semibold">
              Pesanan {table.label} terkirim ke kasir — {formatRp(total)}
            </span>
          </div>
        )}

        {/* Required Nama Pemesan */}
        <section aria-label="Identitas pemesan">
          <label className="flex flex-col gap-xs">
            <span className="font-body text-body font-semibold text-text-primary">
              Nama Pemesan <span className="text-error">*</span>
            </span>
            <input
              id="customer-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (e.target.value.trim()) setNameError(false)
              }}
              placeholder="Contoh: Budi"
              required
              className="w-full min-h-[48px] px-base py-md rounded-md bg-qr-surface text-on-qr-surface placeholder:text-on-qr-surface/50 border border-on-qr-surface/15 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-lg"
            />
            {nameError && (
              <span className="font-caption text-caption text-error">Mohon isi nama pemesan terlebih dahulu.</span>
            )}
          </label>
        </section>

        {/* Itemized Order Summary */}
        <section
          aria-label="Ringkasan pesanan"
          className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/10 p-base flex flex-col gap-md"
        >
          <h2 className="font-heading text-heading-3 text-deep-forest">Rincian Pesanan</h2>

          {lines.map(({ line, item }) => (
            <div
              key={line.menuId}
              className="flex items-start justify-between gap-md pb-md border-b border-on-qr-surface/10"
            >
              <div className="min-w-0 flex-1">
                <p className="font-body text-body font-semibold text-on-qr-surface">{item.name}</p>
                {line.note &&
                  (line.noteStrong ? (
                    <p className="font-caption text-caption text-deep-forest font-semibold mt-xs">
                      Catatan: {line.note}
                    </p>
                  ) : (
                    <p className="font-caption text-caption text-on-qr-surface/70 mt-xs">Catatan: {line.note}</p>
                  ))}
                <p className="font-mono text-mono-sm text-on-qr-surface font-bold tabular-nums mt-xs">
                  {formatRp(item.price)}
                </p>
              </div>
              <div className="flex items-center gap-xs shrink-0">
                <button
                  type="button"
                  aria-label={`Kurangi ${item.name}`}
                  onClick={() => setCartQty(line.menuId, line.qty - 1)}
                  className="qty-btn w-[44px] h-[44px] rounded-full bg-on-qr-surface/5 text-on-qr-surface border border-on-qr-surface/15 inline-flex items-center justify-center"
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
                  aria-label={`Tambah ${item.name}`}
                  onClick={() => setCartQty(line.menuId, line.qty + 1)}
                  className="qty-btn w-[44px] h-[44px] rounded-full bg-on-qr-surface/5 text-on-qr-surface border border-on-qr-surface/15 inline-flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    add
                  </span>
                </button>
              </div>
            </div>
          ))}

          {lines.length === 0 && (
            <p className="font-body text-body text-on-qr-surface/70">Keranjang masih kosong. Pilih menu dulu, ya.</p>
          )}

          {/* Totals */}
          <div className="flex flex-col gap-xs pt-xs">
            <div className="flex items-center justify-between">
              <span className="font-body text-body text-on-qr-surface/70">Subtotal</span>
              <span id="subtotal-val" className="font-mono text-mono-sm text-on-qr-surface tabular-nums">
                {formatRp(cartSubtotal)}
              </span>
            </div>
            {isQris && (
              <div id="unique-code-row" className="flex items-center justify-between">
                <span className="font-body text-body text-on-qr-surface/70">Kode Unik QRIS</span>
                <span className="font-mono text-mono-sm text-deep-forest font-bold tabular-nums">
                  +{formatRp(uniqueCode)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between pt-sm border-t border-on-qr-surface/10">
              <span className="font-heading text-heading-3 text-on-qr-surface">Total Bayar</span>
              <span id="total-val" className="font-mono text-mono-lg text-deep-forest font-bold tabular-nums">
                {formatRp(total)}
              </span>
            </div>
          </div>
        </section>

        {/* Payment Selector */}
        <section aria-label="Pilih metode pembayaran" className="flex flex-col gap-sm">
          <h2 className="font-heading text-heading-3 text-text-primary">Metode Pembayaran</h2>
          <div className="grid grid-cols-1 gap-sm">
            <button
              type="button"
              aria-pressed={isQris}
              onClick={() => setMethod('qris')}
              className={`pay-option min-h-[52px] w-full rounded-lg bg-qr-surface text-on-qr-surface p-base flex items-center justify-between gap-md text-left ${
                isQris ? 'border-2 border-primary' : 'border border-on-qr-surface/15'
              }`}
            >
              <div className="flex items-center gap-md">
                <span className="material-symbols-outlined text-deep-forest text-[24px]" aria-hidden="true">
                  qr_code_scanner
                </span>
                <div>
                  <p className="font-heading text-heading-3 text-on-qr-surface">QRIS Dinamis (Otomatis)</p>
                  <p className="font-caption text-caption text-on-qr-surface/70">
                    Verifikasi instan tanpa antre ke kasir
                  </p>
                </div>
              </div>
              {isQris ? (
                <span className="w-6 h-6 rounded-full bg-deep-forest flex items-center justify-center shrink-0">
                  <span className="w-3 h-3 rounded-full bg-primary"></span>
                </span>
              ) : (
                <span className="w-6 h-6 rounded-full border-2 border-on-qr-surface/30 shrink-0"></span>
              )}
            </button>

            <button
              type="button"
              aria-pressed={!isQris}
              onClick={() => setMethod('tunai')}
              className={`pay-option min-h-[52px] w-full rounded-lg bg-qr-surface text-on-qr-surface p-base flex items-center justify-between gap-md text-left ${
                !isQris ? 'border-2 border-primary' : 'border border-on-qr-surface/15'
              }`}
            >
              <div className="flex items-center gap-md">
                <span className="material-symbols-outlined text-on-qr-surface/70 text-[24px]" aria-hidden="true">
                  payments
                </span>
                <div>
                  <p className="font-heading text-heading-3 text-on-qr-surface">Tunai / Bayar di Kasir</p>
                  <p className="font-caption text-caption text-on-qr-surface/70">
                    Tunjukkan pesanan ke kasir untuk konfirmasi
                  </p>
                </div>
              </div>
              {!isQris ? (
                <span className="w-6 h-6 rounded-full bg-deep-forest flex items-center justify-center shrink-0">
                  <span className="w-3 h-3 rounded-full bg-primary"></span>
                </span>
              ) : (
                <span className="w-6 h-6 rounded-full border-2 border-on-qr-surface/30 shrink-0"></span>
              )}
            </button>
          </div>
        </section>

        {/* Pure White QRIS Block (strictly #FFFFFF for scannability) */}
        {isQris && (
          <section
            id="qris-block"
            aria-label="Kode QRIS Pembayaran"
            className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-lg flex flex-col items-center gap-md"
          >
            <div className="flex items-center justify-between w-full">
              <span className="font-heading text-heading-3 text-on-qr-surface font-bold">QRIS Muara Coffee</span>
              <span className="shrink-0 whitespace-nowrap px-md py-xs rounded-full bg-accent-yellow text-on-accent-yellow font-mono text-mono-xs tabular-nums font-bold">
                Selesaikan dalam <span id="qris-timer">{timerLabel}</span>
              </span>
            </div>

            {/* Crisp Scannable QR Matrix (hitam #121714 di atas putih #FFFFFF) */}
            <div className="p-md rounded-md border border-border-subtle/20 bg-qr-surface">
              {qrSvg ? (
                <div
                  className="w-[176px] h-[176px] bg-qr-surface [&>svg]:block [&>svg]:w-[176px] [&>svg]:h-[176px]"
                  role="img"
                  aria-label="Kode QRIS Muara Coffee"
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
              ) : (
                <div className="w-[176px] h-[176px] bg-qr-surface" aria-hidden="true" />
              )}
            </div>

            <div className="text-center">
              <p className="font-caption text-caption text-on-qr-surface/70">
                Nominal Transfer Tepat (termasuk kode unik)
              </p>
              <p id="qris-amount" className="font-mono text-mono-lg text-on-qr-surface tabular-nums font-bold mt-xs">
                {formatRp(total)}
              </p>
            </div>
          </section>
        )}
      </main>

      {/* Sticky Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-qr-surface border-t border-on-qr-surface/10 px-base pt-md pb-[calc(16px+env(safe-area-inset-bottom))]">
        <div className="max-w-[398px] mx-auto">
          <button
            id="btn-confirm-order"
            type="button"
            onClick={handleConfirm}
            className="w-full min-h-[52px] px-xl py-md rounded-full bg-deep-forest text-on-deep-forest font-button text-button hover:bg-bg-elevated active:scale-[0.98] transition-transform duration-state-change"
          >
            <span>{submitted ? 'Pesanan Terkirim' : 'Konfirmasi Pesanan'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
