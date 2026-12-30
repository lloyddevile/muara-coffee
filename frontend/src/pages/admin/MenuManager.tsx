import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { IconEdit, IconPlus, IconX } from '../../components/Icons'
import { useToast } from '../../components/Toast'
import { api, errorMessage } from '../../lib/api'
import { rupiah } from '../../lib/format'
import { useRealtime } from '../../lib/realtime'
import type { Menu } from '../../lib/types'

interface MenuForm {
  id: number | null
  name: string
  category: string
  description: string
  price: string
  is_available: boolean
}

const EMPTY_FORM: MenuForm = {
  id: null,
  name: '',
  category: 'Kopi',
  description: '',
  price: '',
  is_available: true,
}

export function MenuManager() {
  const { show } = useToast()
  const [menus, setMenus] = useState<Menu[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState<MenuForm | null>(null)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await api<{ menus: Menu[] }>('/menus')
      setMenus(res.menus)
      setLoadError('')
    } catch (err) {
      setLoadError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useRealtime('staff', {
    'menu:updated': () => void load(),
  })

  const categories = useMemo(() => Array.from(new Set(menus.map((m) => m.category))), [menus])

  const openCreate = () => {
    setFormError('')
    setForm({ ...EMPTY_FORM, category: categories[0] ?? 'Kopi' })
  }

  const openEdit = (m: Menu) => {
    setFormError('')
    setForm({
      id: m.id,
      name: m.name,
      category: m.category,
      description: m.description,
      price: String(m.price),
      is_available: m.is_available,
    })
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!form) return
    const name = form.name.trim()
    if (!name) {
      setFormError('Nama menu wajib diisi.')
      return
    }
    const price = Number(form.price)
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Harga harus berupa angka 0 atau lebih.')
      return
    }
    const body = {
      name,
      category: form.category.trim() || 'Lainnya',
      description: form.description.trim(),
      price: Math.round(price),
      is_available: form.is_available,
    }
    setSaving(true)
    setFormError('')
    try {
      if (form.id) {
        await api(`/admin/menus/${form.id}`, { method: 'PUT', body })
        show(`Menu ${name} diperbarui.`, { kind: 'success' })
      } else {
        await api('/admin/menus', { method: 'POST', body })
        show(`Menu ${name} ditambahkan.`, { kind: 'success' })
      }
      setForm(null)
      await load()
    } catch (err) {
      setFormError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (m: Menu) => {
    setBusyId(m.id)
    try {
      await api(`/admin/menus/${m.id}`, { method: 'DELETE' })
      show(`Menu ${m.name} dihapus.`, { kind: 'success' })
      await load()
    } catch (err) {
      show(errorMessage(err), { kind: 'error' })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-coffee-900">Kelola Menu &amp; Harga</h2>
          <p className="text-xs text-coffee-500">
            {menus.length} menu · perubahan harga tidak mengubah transaksi yang sudah tercatat.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <IconPlus className="h-4 w-4" /> Tambah Menu
        </button>
      </div>

      {loadError && (
        <div className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{loadError}</div>
      )}

      {loading ? (
        <div className="card p-10 text-center text-sm text-coffee-500">Memuat menu...</div>
      ) : menus.length === 0 ? (
        <div className="card p-10 text-center text-sm text-coffee-500">Belum ada menu. Tambahkan menu pertama.</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {menus.map((m) => (
            <article key={m.id} className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-coffee-900">{m.name}</h3>
                    <span className="chip bg-coffee-100 text-coffee-700">{m.category}</span>
                  </div>
                  {m.description && (
                    <p className="mt-1 text-xs leading-relaxed text-coffee-500">{m.description}</p>
                  )}
                </div>
                <span
                  className={`chip shrink-0 ${
                    m.is_available ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                  }`}
                >
                  {m.is_available ? 'Tersedia' : 'Habis'}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <p className="text-lg font-extrabold text-coffee-900">{rupiah(m.price)}</p>
                <div className="flex items-center gap-1.5">
                  <button type="button" className="btn-secondary px-3 py-2 text-xs" onClick={() => openEdit(m)}>
                    <IconEdit className="h-3.5 w-3.5" /> Edit
                  </button>
                  <ConfirmButton
                    className="btn px-3 py-2 text-xs text-red-700 ring-1 ring-red-200 hover:bg-red-50"
                    confirmClassName="btn-danger px-3 py-2 text-xs"
                    label="Hapus"
                    confirmLabel="Ya, hapus"
                    onConfirm={() => remove(m)}
                    disabled={busyId === m.id}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {form && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? 'Edit menu' : 'Tambah menu'}
        >
          <form
            onSubmit={save}
            className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-soft sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-coffee-200 p-4">
              <h3 className="text-lg font-extrabold text-coffee-900">
                {form.id ? 'Edit Menu' : 'Tambah Menu Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setForm(null)}
                className="rounded-full p-2 text-coffee-500 hover:bg-coffee-100"
                aria-label="Tutup"
              >
                <IconX className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <div>
                <label className="label" htmlFor="menu-name">
                  Nama menu
                </label>
                <input
                  id="menu-name"
                  className="input"
                  maxLength={80}
                  placeholder="Contoh: Kopi Susu Muara"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="menu-category">
                    Kategori
                  </label>
                  <input
                    id="menu-category"
                    className="input"
                    list="menu-categories"
                    maxLength={40}
                    placeholder="Kopi"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  />
                  <datalist id="menu-categories">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="label" htmlFor="menu-price">
                    Harga (Rp)
                  </label>
                  <input
                    id="menu-price"
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={500}
                    placeholder="22000"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="menu-desc">
                  Deskripsi (opsional)
                </label>
                <textarea
                  id="menu-desc"
                  className="input min-h-[72px] resize-y"
                  maxLength={240}
                  placeholder="Deskripsi singkat menu"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2.5 rounded-xl bg-coffee-50 p-3 text-sm font-semibold text-coffee-800">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-coffee-700"
                  checked={form.is_available}
                  onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                />
                Tersedia untuk dipesan pelanggan
              </label>

              {formError && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700" role="alert">
                  {formError}
                </p>
              )}
            </div>

            <div className="flex gap-2 border-t border-coffee-200 p-4 pb-safe">
              <button type="button" className="btn-secondary flex-1 py-3" onClick={() => setForm(null)} disabled={saving}>
                Batal
              </button>
              <button type="submit" className="btn-primary flex-1 py-3" disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
