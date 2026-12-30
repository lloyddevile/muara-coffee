import { useCallback, useEffect, useState, type FormEvent } from 'react'
import QRCode from 'qrcode'
import { ConfirmButton } from '../../components/ConfirmButton'
import { IconDownload, IconEdit, IconPlus, IconPrinter, IconQr, IconX } from '../../components/Icons'
import { useToast } from '../../components/Toast'
import { api, errorMessage } from '../../lib/api'
import type { Table } from '../../lib/types'

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function orderUrlFor(table: Table): string {
  return `${window.location.origin}/order?qr_token=${encodeURIComponent(table.qr_token)}`
}

export function TablesManager() {
  const { show } = useToast()
  const [tables, setTables] = useState<Table[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [newNumber, setNewNumber] = useState('')
  const [adding, setAdding] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

  const [qrTable, setQrTable] = useState<Table | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [editTable, setEditTable] = useState<Table | null>(null)
  const [editNumber, setEditNumber] = useState('')
  const [editActive, setEditActive] = useState(true)
  const [editError, setEditError] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await api<{ tables: Table[] }>('/admin/tables')
      setTables(res.tables)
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

  useEffect(() => {
    if (!qrTable) {
      setQrDataUrl('')
      return
    }
    let cancelled = false
    QRCode.toDataURL(orderUrlFor(qrTable), {
      width: 720,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#33231A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('')
      })
    return () => {
      cancelled = true
    }
  }, [qrTable])

  const addTable = async (e: FormEvent) => {
    e.preventDefault()
    const number = newNumber.trim()
    if (!number) {
      show('Nomor meja wajib diisi.', { kind: 'warning' })
      return
    }
    setAdding(true)
    try {
      await api('/admin/tables', { method: 'POST', body: { table_number: number } })
      show(`Meja ${number} ditambahkan.`, { kind: 'success' })
      setNewNumber('')
      await load()
    } catch (err) {
      show(errorMessage(err), { kind: 'error' })
    } finally {
      setAdding(false)
    }
  }

  const openEdit = (t: Table) => {
    setEditTable(t)
    setEditNumber(t.table_number)
    setEditActive(t.is_active)
    setEditError('')
  }

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault()
    if (!editTable) return
    const number = editNumber.trim()
    if (!number) {
      setEditError('Nomor meja wajib diisi.')
      return
    }
    setSavingEdit(true)
    setEditError('')
    try {
      await api(`/admin/tables/${editTable.id}`, {
        method: 'PUT',
        body: { table_number: number, is_active: editActive },
      })
      show(`Meja ${number} diperbarui.`, { kind: 'success' })
      setEditTable(null)
      await load()
    } catch (err) {
      setEditError(errorMessage(err))
    } finally {
      setSavingEdit(false)
    }
  }

  const regenerate = async (t: Table) => {
    setBusyId(t.id)
    try {
      await api(`/admin/tables/${t.id}/regenerate-token`, { method: 'POST' })
      show(`Token QR Meja ${t.table_number} diperbarui. QR lama tidak berlaku lagi.`, { kind: 'success' })
      if (qrTable?.id === t.id) setQrTable(null)
      await load()
    } catch (err) {
      show(errorMessage(err), { kind: 'error' })
    } finally {
      setBusyId(null)
    }
  }

  const remove = async (t: Table) => {
    setBusyId(t.id)
    try {
      await api(`/admin/tables/${t.id}`, { method: 'DELETE' })
      show(`Meja ${t.table_number} dihapus.`, { kind: 'success' })
      if (qrTable?.id === t.id) setQrTable(null)
      await load()
    } catch (err) {
      show(errorMessage(err), { kind: 'error' })
    } finally {
      setBusyId(null)
    }
  }

  const downloadQr = () => {
    if (!qrTable || !qrDataUrl) return
    const a = document.createElement('a')
    a.href = qrDataUrl
    a.download = `qr-meja-${qrTable.table_number}.png`
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  const printQr = () => {
    if (!qrTable || !qrDataUrl) return
    const frame = document.createElement('iframe')
    frame.style.position = 'fixed'
    frame.style.right = '0'
    frame.style.bottom = '0'
    frame.style.width = '0'
    frame.style.height = '0'
    frame.style.border = '0'
    document.body.appendChild(frame)
    const doc = frame.contentWindow?.document
    if (!doc) {
      frame.remove()
      show('Browser tidak mengizinkan cetak. Silakan unduh PNG lalu cetak dari galeri.', { kind: 'warning' })
      return
    }
    const number = escapeHtml(qrTable.table_number)
    const url = escapeHtml(orderUrlFor(qrTable))
    doc.open()
    doc.write(
      `<!doctype html><html><head><title>QR Meja ${number}</title><style>
        body{font-family:ui-sans-serif,system-ui,sans-serif;text-align:center;padding:28px;color:#33231A}
        h1{margin:0;font-size:24px}h2{margin:6px 0 14px;font-size:40px}
        img{width:340px;height:340px}p{margin:8px 0;color:#5A3E2C;font-size:13px}
        .url{font-size:11px;color:#8E6848;word-break:break-all}
      </style></head><body>
        <h1>Muara Coffee</h1>
        <h2>Meja ${number}</h2>
        <img src="${qrDataUrl}" alt="QR Meja ${number}" />
        <p><strong>Scan untuk lihat menu &amp; pesan dari meja</strong></p>
        <p class="url">${url}</p>
      </body></html>`,
    )
    doc.close()
    const win = frame.contentWindow
    if (win) {
      win.focus()
      win.print()
    }
    window.setTimeout(() => frame.remove(), 2000)
  }

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-lg font-extrabold tracking-tight text-coffee-900">Kelola Meja &amp; QR Code</h2>
        <p className="text-xs text-coffee-500">
          Setiap meja punya token QR unik. Unduh atau cetak QR lalu tempel di meja.
        </p>
      </div>

      <form onSubmit={addTable} className="card mb-4 flex flex-col gap-2 p-3.5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="label" htmlFor="new-table">
            Nomor meja baru
          </label>
          <input
            id="new-table"
            className="input"
            maxLength={10}
            placeholder="Contoh: 9 atau VIP 1"
            value={newNumber}
            onChange={(e) => setNewNumber(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary py-2.5 sm:w-auto" disabled={adding}>
          <IconPlus className="h-4 w-4" /> {adding ? 'Menambah...' : 'Tambah Meja'}
        </button>
      </form>

      {loadError && <div className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{loadError}</div>}

      {loading ? (
        <div className="card p-10 text-center text-sm text-coffee-500">Memuat meja...</div>
      ) : tables.length === 0 ? (
        <div className="card p-10 text-center text-sm text-coffee-500">Belum ada meja. Tambahkan meja pertama di atas.</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((t) => (
            <article key={t.id} className="card flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xl font-extrabold tracking-tight text-coffee-900">Meja {t.table_number}</h3>
                  <p className="mt-0.5 break-all font-mono text-[10px] text-coffee-400">token: {t.qr_token}</p>
                </div>
                <span
                  className={`chip shrink-0 ${t.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-600'}`}
                >
                  {t.is_active ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" className="btn-primary px-3 py-2 text-xs" onClick={() => setQrTable(t)}>
                  <IconQr className="h-3.5 w-3.5" /> QR &amp; Cetak
                </button>
                <button type="button" className="btn-secondary px-3 py-2 text-xs" onClick={() => openEdit(t)}>
                  <IconEdit className="h-3.5 w-3.5" /> Edit
                </button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <ConfirmButton
                  className="btn-secondary px-3 py-2 text-xs"
                  confirmClassName="btn px-3 py-2 text-xs bg-amber-500 text-white hover:bg-amber-600"
                  label="Acak Token"
                  confirmLabel="Ya, acak token"
                  onConfirm={() => regenerate(t)}
                  disabled={busyId === t.id}
                />
                <ConfirmButton
                  className="btn px-3 py-2 text-xs text-red-700 ring-1 ring-red-200 hover:bg-red-50"
                  confirmClassName="btn-danger px-3 py-2 text-xs"
                  label="Hapus"
                  confirmLabel="Ya, hapus"
                  onConfirm={() => remove(t)}
                  disabled={busyId === t.id}
                />
              </div>
            </article>
          ))}
        </div>
      )}

      {/* QR modal */}
      {qrTable && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`QR Meja ${qrTable.table_number}`}
        >
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 text-center shadow-soft sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-coffee-900">QR Meja {qrTable.table_number}</h3>
              <button
                type="button"
                onClick={() => setQrTable(null)}
                className="rounded-full p-2 text-coffee-500 hover:bg-coffee-100"
                aria-label="Tutup"
              >
                <IconX className="h-5 w-5" />
              </button>
            </div>
            <div className="mx-auto mt-3 w-fit rounded-2xl border-4 border-coffee-800 bg-white p-2">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt={`QR Meja ${qrTable.table_number}`} className="h-60 w-60" />
              ) : (
                <div className="flex h-60 w-60 items-center justify-center text-sm text-coffee-400">Menyiapkan QR...</div>
              )}
            </div>
            <p className="mt-3 text-sm font-bold text-coffee-900">Meja {qrTable.table_number} · Muara Coffee</p>
            <p className="mx-auto mt-1 max-w-xs break-all text-[11px] leading-relaxed text-coffee-500">
              {orderUrlFor(qrTable)}
            </p>
            {!qrTable.is_active && (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Meja ini nonaktif. QR tidak bisa dipakai memesan sampai meja diaktifkan kembali.
              </p>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" className="btn-secondary py-2.5 text-sm" onClick={downloadQr} disabled={!qrDataUrl}>
                <IconDownload className="h-4 w-4" /> Unduh PNG
              </button>
              <button type="button" className="btn-primary py-2.5 text-sm" onClick={printQr} disabled={!qrDataUrl}>
                <IconPrinter className="h-4 w-4" /> Cetak QR
              </button>
            </div>
            <p className="mt-2 text-[11px] text-coffee-500">
              Halaman cetak memuat nama meja, QR besar, dan alamat tautan.
            </p>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editTable && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit meja"
        >
          <form
            onSubmit={saveEdit}
            className="w-full max-w-sm rounded-t-3xl bg-white p-5 shadow-soft sm:rounded-3xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-coffee-900">Edit Meja</h3>
              <button
                type="button"
                onClick={() => setEditTable(null)}
                className="rounded-full p-2 text-coffee-500 hover:bg-coffee-100"
                aria-label="Tutup"
              >
                <IconX className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-3 space-y-3">
              <div>
                <label className="label" htmlFor="edit-table-number">
                  Nomor meja
                </label>
                <input
                  id="edit-table-number"
                  className="input"
                  maxLength={10}
                  value={editNumber}
                  onChange={(e) => setEditNumber(e.target.value)}
                />
              </div>
              <label className="flex items-center gap-2.5 rounded-xl bg-coffee-50 p-3 text-sm font-semibold text-coffee-800">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-coffee-700"
                  checked={editActive}
                  onChange={(e) => setEditActive(e.target.checked)}
                />
                Meja aktif (QR bisa dipakai memesan)
              </label>
              {editError && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700" role="alert">
                  {editError}
                </p>
              )}
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" className="btn-secondary flex-1 py-2.5" onClick={() => setEditTable(null)} disabled={savingEdit}>
                Batal
              </button>
              <button type="submit" className="btn-primary flex-1 py-2.5" disabled={savingEdit}>
                {savingEdit ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
