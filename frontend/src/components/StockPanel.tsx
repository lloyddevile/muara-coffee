import { useState } from 'react'
import { IconX } from './Icons'
import { useToast } from './Toast'
import { api, errorMessage } from '../lib/api'
import { rupiah } from '../lib/format'
import type { Menu } from '../lib/types'

interface Props {
  menus: Menu[]
  onClose: () => void
  onChanged: () => void | Promise<void>
}

/** Quick stock toggle panel for the cashier: one tap to mark a menu Habis / Tersedia. */
export function StockPanel({ menus, onClose, onChanged }: Props) {
  const { show } = useToast()
  const [busyId, setBusyId] = useState<number | null>(null)

  const toggle = async (m: Menu) => {
    setBusyId(m.id)
    try {
      await api(`/menus/${m.id}/availability`, {
        method: 'PATCH',
        body: { is_available: !m.is_available },
      })
      show(`${m.name} ditandai ${!m.is_available ? 'Tersedia' : 'Habis'}.`, { kind: 'success' })
      await onChanged()
    } catch (err) {
      show(errorMessage(err), { kind: 'error' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Stok menu cepat">
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-soft sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-coffee-200 p-4">
          <div>
            <h2 className="text-lg font-extrabold text-coffee-900">Stok Menu Cepat</h2>
            <p className="text-xs leading-relaxed text-coffee-500">
              Ketuk sakelar untuk menandai menu Habis atau Tersedia. Perubahan langsung tampil di HP pelanggan.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-coffee-500 hover:bg-coffee-100" aria-label="Tutup">
            <IconX className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {menus.length === 0 && <p className="py-6 text-center text-sm text-coffee-500">Memuat menu...</p>}
          {menus.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-3 rounded-xl border border-coffee-200/70 p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-coffee-900">{m.name}</p>
                <p className="text-xs text-coffee-500">
                  {m.category} · {rupiah(m.price)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <span className={`w-16 text-right text-xs font-bold ${m.is_available ? 'text-emerald-700' : 'text-red-600'}`}>
                  {m.is_available ? 'Tersedia' : 'Habis'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={m.is_available}
                  aria-label={`Ubah status ${m.name}`}
                  disabled={busyId === m.id}
                  onClick={() => void toggle(m)}
                  className={`relative h-8 w-14 rounded-full transition disabled:opacity-60 ${
                    m.is_available ? 'bg-emerald-500' : 'bg-red-400'
                  }`}
                >
                  <span
                    className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
                      m.is_available ? 'left-7' : 'left-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-coffee-200 p-4 pb-safe">
          <button type="button" className="btn-secondary w-full py-3" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
