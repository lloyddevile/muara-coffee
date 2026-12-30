import { useMemo, useRef, useState } from 'react'
import { IconMinus, IconPlus, IconTrash, IconWarning, IconX } from '../Icons'
import { useToast } from '../Toast'
import { api, errorMessage } from '../../lib/api'
import { isPaid, rupiah } from '../../lib/format'
import type { Menu, Order } from '../../lib/types'

interface Props {
  order: Order
  menus: Menu[]
  onClose: () => void
  onSaved: (order: Order) => void
}

interface EditLine {
  key: number
  menu_id: number
  menu_name: string
  price: number
  quantity: number
  notes: string
  available: boolean
}

export function ReviseOrderModal({ order, menus, onClose, onSaved }: Props) {
  const { show } = useToast()
  const keyCounter = useRef(1)
  const nextKey = () => ++keyCounter.current
  const [pickerOpen, setPickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [lines, setLines] = useState<EditLine[]>(() =>
    order.items.map((it) => {
      const menu = it.menu_id != null ? menus.find((m) => m.id === it.menu_id) : undefined
      return {
        key: nextKey(),
        menu_id: it.menu_id ?? 0,
        menu_name: it.menu_name,
        price: menu ? menu.price : it.price,
        quantity: it.quantity,
        notes: it.notes,
        available: Boolean(menu && menu.is_available),
      }
    }),
  )

  const newTotal = useMemo(() => lines.reduce((sum, l) => sum + l.price * l.quantity, 0), [lines])
  const diff = newTotal - order.total_amount
  const alreadyPaid = isPaid(order.status)
  const qrisWaiting = order.payment_method === 'QRIS' && order.status === 'WAITING_PAYMENT'

  const availableMenus = useMemo(() => menus.filter((m) => m.is_available), [menus])
  const invalidLine = lines.find((l) => !l.available || l.menu_id <= 0)

  const updateLine = (key: number, patch: Partial<EditLine>) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)))
  }

  const removeLine = (key: number) => {
    setLines((prev) => prev.filter((l) => l.key !== key))
  }

  const addMenu = (m: Menu) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.menu_id === m.id && l.notes.trim() === '')
      if (idx >= 0) {
        return prev.map((l, i) => (i === idx ? { ...l, quantity: Math.min(20, l.quantity + 1) } : l))
      }
      return [
        ...prev,
        {
          key: nextKey(),
          menu_id: m.id,
          menu_name: m.name,
          price: m.price,
          quantity: 1,
          notes: '',
          available: true,
        },
      ]
    })
  }

  const save = async () => {
    if (lines.length === 0) {
      show('Pesanan harus berisi minimal satu menu.', { kind: 'warning' })
      return
    }
    if (invalidLine) {
      show(`Menu ${invalidLine.menu_name} tidak tersedia. Hapus item tersebut dulu.`, { kind: 'warning' })
      return
    }
    setSaving(true)
    try {
      const res = await api<{ order: Order }>(`/orders/${order.id}/items`, {
        method: 'PUT',
        body: {
          items: lines.map((l) => ({ menu_id: l.menu_id, quantity: l.quantity, notes: l.notes.trim() })),
        },
      })
      onSaved(res.order)
    } catch (err) {
      show(errorMessage(err), { kind: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Revisi pesanan">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-soft sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-coffee-200 p-4">
          <div>
            <h2 className="text-lg font-extrabold text-coffee-900">Revisi Pesanan</h2>
            <p className="text-xs text-coffee-500">
              Meja {order.table_number} · {order.customer_name} · {order.order_code}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-coffee-500 hover:bg-coffee-100" aria-label="Tutup">
            <IconX className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {lines.length === 0 && (
            <div className="rounded-xl bg-coffee-50 p-4 text-center text-sm text-coffee-500">
              Belum ada item. Tambahkan menu di bawah.
            </div>
          )}

          {lines.map((l) => (
            <div key={l.key} className="rounded-xl border border-coffee-200/80 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-coffee-900">{l.menu_name}</p>
                  <p className="text-xs text-coffee-500">{rupiah(l.price)} × {l.quantity}</p>
                  {!l.available && (
                    <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-600">
                      <IconWarning className="h-3.5 w-3.5" />
                      {l.menu_id > 0 ? 'Menu sedang habis.' : 'Menu sudah dihapus.'} Hapus item ini untuk menyimpan.
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className="font-extrabold text-coffee-900">{rupiah(l.price * l.quantity)}</span>
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-1 rounded-lg bg-coffee-100 p-0.5">
                      <button
                        type="button"
                        className="flex h-8 w-8 items-center justify-center rounded-md bg-white text-coffee-800 shadow-sm active:scale-95"
                        onClick={() => updateLine(l.key, { quantity: Math.max(1, l.quantity - 1) })}
                        aria-label={`Kurangi ${l.menu_name}`}
                      >
                        <IconMinus className="h-4 w-4" />
                      </button>
                      <span className="w-6 text-center text-sm font-extrabold tabular-nums">{l.quantity}</span>
                      <button
                        type="button"
                        className="flex h-8 w-8 items-center justify-center rounded-md bg-coffee-700 text-white shadow-sm active:scale-95 disabled:opacity-40"
                        disabled={l.quantity >= 20}
                        onClick={() => updateLine(l.key, { quantity: Math.min(20, l.quantity + 1) })}
                        aria-label={`Tambah ${l.menu_name}`}
                      >
                        <IconPlus className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                      onClick={() => removeLine(l.key)}
                      aria-label={`Hapus ${l.menu_name}`}
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
              <input
                className="input mt-2.5 py-2 text-sm"
                placeholder="Catatan (opsional): contoh less ice"
                maxLength={160}
                value={l.notes}
                onChange={(e) => updateLine(l.key, { notes: e.target.value })}
                aria-label={`Catatan untuk ${l.menu_name}`}
              />
            </div>
          ))}

          <div className="rounded-xl border border-dashed border-coffee-300">
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-3 text-sm font-bold text-coffee-800"
            >
              <span>+ Tambah Menu</span>
              <span className="text-xs font-medium text-coffee-500">
                {availableMenus.length} tersedia {pickerOpen ? '▲' : '▼'}
              </span>
            </button>
            {pickerOpen && (
              <div className="max-h-56 space-y-1.5 overflow-y-auto border-t border-coffee-200 px-3.5 py-2.5">
                {availableMenus.length === 0 && (
                  <p className="py-2 text-center text-xs text-coffee-500">Semua menu sedang habis.</p>
                )}
                {availableMenus.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 rounded-lg bg-coffee-50 px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-coffee-900">{m.name}</p>
                      <p className="text-[11px] text-coffee-500">{rupiah(m.price)}</p>
                    </div>
                    <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={() => addMenu(m)}>
                      <IconPlus className="h-3.5 w-3.5" /> Tambah
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3 border-t border-coffee-200 p-4 pb-safe">
          <div className="flex items-center justify-between text-sm">
            <span className="text-coffee-600">Total sebelumnya</span>
            <span className="text-coffee-600">{rupiah(order.total_amount)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-bold text-coffee-900">Total baru</span>
            <span className="text-xl font-extrabold text-coffee-900">{rupiah(newTotal)}</span>
          </div>

          {alreadyPaid && diff !== 0 && (
            <p className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${diff > 0 ? 'bg-amber-50 text-amber-800' : 'bg-sky-50 text-sky-800'}`}>
              {diff > 0 ? (
                <>
                  Pesanan sudah lunas. Selisih <strong>{rupiah(diff)}</strong> ditagih manual di kasir (<em>nombok</em>)
                  sebelum pesanan diteruskan.
                </>
              ) : (
                <>
                  Pesanan sudah lunas. Total turun <strong>{rupiah(Math.abs(diff))}</strong>; selisih dikembalikan manual
                  di kasir.
                </>
              )}
            </p>
          )}
          {qrisWaiting && (
            <p className="rounded-xl bg-coffee-50 px-3 py-2 text-xs leading-relaxed text-coffee-700">
              Pesanan QRIS belum dibayar. Nominal QRIS dan kode unik akan dihitung ulang otomatis (total + kode unik).
            </p>
          )}
          {diff === 0 && alreadyPaid && (
            <p className="rounded-xl bg-coffee-50 px-3 py-2 text-xs text-coffee-700">Total tidak berubah.</p>
          )}

          <div className="flex gap-2">
            <button type="button" className="btn-secondary flex-1 py-3" onClick={onClose} disabled={saving}>
              Batal
            </button>
            <button type="button" className="btn-primary flex-1 py-3" onClick={() => void save()} disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Revisi'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
