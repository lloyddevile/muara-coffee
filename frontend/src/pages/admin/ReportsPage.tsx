import { useCallback, useEffect, useState } from 'react'
import { IconRefresh, IconReceipt } from '../../components/Icons'
import { api, errorMessage } from '../../lib/api'
import { formatDateTime, rupiah, todayWIB } from '../../lib/format'
import type { DailyReport } from '../../lib/types'

export function ReportsPage() {
  const [date, setDate] = useState(() => todayWIB())
  const [report, setReport] = useState<DailyReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async (day: string) => {
    setLoading(true)
    try {
      const res = await api<DailyReport>(`/admin/reports/daily?date=${encodeURIComponent(day)}`)
      setReport(res)
      setError('')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(date)
  }, [date, load])

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-coffee-900">Laporan Pendapatan Harian</h2>
          <p className="text-xs text-coffee-500">
            Dihitung dari snapshot harga saat transaksi (zona waktu Asia/Jakarta).
          </p>
        </div>
        <div className="flex items-end gap-2">
          <div>
            <label className="label" htmlFor="report-date">
              Tanggal
            </label>
            <input
              id="report-date"
              type="date"
              className="input py-2"
              value={date}
              max={todayWIB()}
              onChange={(e) => setDate(e.target.value || todayWIB())}
            />
          </div>
          <button
            type="button"
            className="btn-secondary py-2.5"
            onClick={() => setDate(todayWIB())}
            disabled={date === todayWIB()}
          >
            Hari Ini
          </button>
        </div>
      </div>

      {error && <div className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

      {loading && !report ? (
        <div className="card p-10 text-center text-sm text-coffee-500">Memuat laporan...</div>
      ) : !report ? (
        <div className="card p-8 text-center">
          <button type="button" className="btn-primary" onClick={() => void load(date)}>
            <IconRefresh className="h-4 w-4" /> Muat Ulang
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="card col-span-2 bg-coffee-800 p-4 text-white lg:col-span-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-coffee-200">Total Pendapatan</p>
              <p className={`mt-1 text-2xl font-extrabold tracking-tight ${loading ? 'opacity-60' : ''}`}>
                {rupiah(report.total_revenue)}
              </p>
              <p className="mt-1 text-[11px] text-coffee-200">Termasuk kode unik QRIS</p>
            </div>
            <div className="card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-coffee-500">Transaksi</p>
              <p className="mt-1 text-2xl font-extrabold text-coffee-900">{report.total_transactions}</p>
              <p className="mt-1 text-[11px] text-coffee-500">{report.items_sold} item terjual</p>
            </div>
            <div className="card p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-violet-700">
                <span className="inline-block h-2 w-2 rounded-full bg-violet-500" /> QRIS
              </p>
              <p className="mt-1 text-xl font-extrabold text-coffee-900">{rupiah(report.qris_revenue)}</p>
              <p className="mt-1 text-[11px] text-coffee-500">{report.qris_transactions} transaksi</p>
            </div>
            <div className="card p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-coffee-600">
                <span className="inline-block h-2 w-2 rounded-full bg-coffee-500" /> Tunai
              </p>
              <p className="mt-1 text-xl font-extrabold text-coffee-900">{rupiah(report.cash_revenue)}</p>
              <p className="mt-1 text-[11px] text-coffee-500">{report.cash_transactions} transaksi</p>
            </div>
          </div>

          {/* Top items */}
          <section className="card p-4">
            <h3 className="text-sm font-extrabold text-coffee-900">Menu Terlaris</h3>
            {report.top_items.length === 0 ? (
              <p className="mt-2 text-sm text-coffee-500">Belum ada penjualan pada tanggal ini.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {report.top_items.map((it, i) => (
                  <div key={it.menu_name} className="flex items-center gap-3 rounded-xl bg-coffee-50 px-3 py-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-coffee-800 text-xs font-extrabold text-white">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-coffee-900">{it.menu_name}</p>
                      <p className="text-[11px] text-coffee-500">{it.quantity} terjual</p>
                    </div>
                    <span className="shrink-0 text-sm font-extrabold text-coffee-800">{rupiah(it.revenue)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Transactions */}
          <section className="card p-4">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-coffee-900">
              <IconReceipt className="h-4 w-4" /> Daftar Transaksi ({report.orders.length})
            </h3>
            {report.orders.length === 0 ? (
              <p className="mt-2 text-sm text-coffee-500">Belum ada transaksi lunas pada tanggal ini.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {report.orders.map((o) => (
                  <div key={o.id} className="rounded-xl border border-coffee-200/70 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-coffee-900">
                          Meja {o.table_number} · {o.customer_name}
                        </p>
                        <p className="text-[11px] text-coffee-500">
                          {formatDateTime(o.paid_at)} · {o.order_code}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-extrabold text-coffee-900">{rupiah(o.payable_amount)}</p>
                        <span
                          className={`chip ${
                            o.payment_method === 'QRIS' ? 'bg-violet-100 text-violet-800' : 'bg-coffee-100 text-coffee-700'
                          }`}
                        >
                          {o.payment_method === 'QRIS' ? 'QRIS' : 'Tunai'}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-coffee-600">
                      {o.items.map((it) => `${it.quantity}× ${it.menu_name}${it.notes ? ` (${it.notes})` : ''}`).join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
