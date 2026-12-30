import { useEffect, useRef, useState } from 'react'
import { OwnerNav, TopBar } from '../../../components/proto/Chrome'
import { FEATURED_TABLE, TABLES_SUMMARY } from '../../../data/tables'
import { useProtoStore } from '../../../data/store'

/** Layar 11 — Owner: Meja & QR (/admin/tables). */
export default function AdminTables() {
  const { tables, toggleTable } = useProtoStore()
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    },
    [],
  )

  const handleCopy = () => {
    const url = `${window.location.origin}${FEATURED_TABLE.path}`
    try {
      void navigator.clipboard?.writeText(url)
    } catch {
      // clipboard tidak tersedia (mis. http) — label tetap berubah sebagai umpan balik
    }
    setCopied(true)
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="max-w-[430px] mx-auto min-h-screen flex flex-col bg-bg-primary pb-[104px]">
      <TopBar
        title="Meja & QR"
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
            <span>Meja</span>
          </button>
        }
      />

      <main className="px-base flex flex-col gap-base">
        {/* Summary Stats */}
        <section aria-label="Ringkasan meja" className="grid grid-cols-2 gap-md">
          <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-md flex flex-col gap-xs">
            <span className="font-caption text-caption text-on-qr-surface/70">Total Meja Aktif</span>
            <span className="font-mono text-heading-1 text-deep-forest tabular-nums">
              {TABLES_SUMMARY.totalActive}
            </span>
            <span className="font-caption text-caption text-on-qr-surface/70">{TABLES_SUMMARY.split}</span>
          </div>
          <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-md flex flex-col gap-xs">
            <span className="font-caption text-caption text-on-qr-surface/70">Scan QR Hari Ini</span>
            <span className="font-mono text-heading-1 text-on-qr-surface tabular-nums">
              {TABLES_SUMMARY.scansToday}
            </span>
            <span className="font-caption text-caption text-deep-forest font-semibold">
              {TABLES_SUMMARY.busiest}
            </span>
          </div>
        </section>

        {/* Highlighted Scannable QR Preview Card */}
        <section aria-label="Pratinjau QR Meja 05">
          <div className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-base flex items-center justify-between gap-md">
            <div className="flex items-center gap-md min-w-0">
              {/* Pure White QR Card Surface */}
              <div className="w-[76px] h-[76px] shrink-0 rounded-sm bg-on-qr-surface/5 border border-on-qr-surface/10 p-sm flex items-center justify-center">
                <span className="material-symbols-outlined text-on-qr-surface text-[56px]" aria-hidden="true">
                  qr_code_2
                </span>
              </div>
              <div className="min-w-0 flex flex-col gap-xs">
                <span className="px-sm py-xs rounded-full bg-accent-yellow text-on-accent-yellow font-caption text-caption font-bold self-start">
                  {FEATURED_TABLE.number}
                </span>
                <p className="font-heading text-heading-3 text-on-qr-surface truncate">{FEATURED_TABLE.area}</p>
                <p className="font-mono text-mono-xs text-deep-forest font-semibold truncate tabular-nums">
                  {FEATURED_TABLE.path}
                </p>
              </div>
            </div>
            <button
              id="btn-copy-qr"
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] px-md rounded-full bg-primary text-on-primary font-button text-button shrink-0 hover:bg-primary-hover transition-colors duration-state-change"
            >
              <span>{copied ? 'Tersalin!' : 'Salin Link'}</span>
            </button>
          </div>
        </section>

        {/* Table List */}
        <section aria-label="Daftar meja dan QR" className="flex flex-col gap-sm">
          <h2 className="font-heading text-heading-3 text-text-primary">Daftar Meja</h2>

          {tables.map((table) => (
            <div
              key={table.id}
              className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-md flex items-center justify-between gap-md"
            >
              <div className="flex items-center gap-md min-w-0">
                <span
                  className={`px-md py-xs rounded-full font-caption text-caption font-bold shrink-0 ${
                    table.active
                      ? 'bg-accent-yellow text-on-accent-yellow'
                      : 'bg-on-qr-surface/10 text-on-qr-surface/70'
                  }`}
                >
                  {table.number}
                </span>
                <div className="min-w-0">
                  <p
                    className={`font-body text-body font-semibold truncate ${
                      table.active ? 'text-on-qr-surface' : 'text-on-qr-surface/65'
                    }`}
                  >
                    {table.area} • {table.active ? table.spot : 'Nonaktif'}
                  </p>
                  <p className="font-mono text-mono-xs text-on-qr-surface/70 tabular-nums">
                    {table.path} • {table.scans} scan
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={table.active}
                aria-label={`Aktifkan ${table.number}`}
                onClick={() => toggleTable(table.id)}
                className={`table-toggle relative inline-flex items-center w-[52px] h-8 p-xs rounded-full shrink-0 transition-colors duration-state-change ${
                  table.active ? 'bg-primary' : 'bg-on-qr-surface/20'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full transition-transform duration-state-change ${
                    table.active
                      ? 'bg-on-primary translate-x-5'
                      : 'bg-qr-surface translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </section>
      </main>

      <OwnerNav active="meja" />
    </div>
  )
}
