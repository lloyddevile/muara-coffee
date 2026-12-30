import { useSearchParams } from 'react-router-dom'

/** Format rupiah gaya Indonesia: 22000 -> "Rp 22.000". */
export function formatRp(value: number): string {
  return 'Rp ' + Math.round(value).toLocaleString('id-ID')
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** Jam WIB saat ini, mis. "14:04 WIB". */
export function nowWIB(): string {
  const parts = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(new Date())
  return `${parts} WIB`
}

/** Token QR meja dari backend yang dikenal prototipe. */
const TABLE_TOKEN_MAP: Record<string, string> = {
  '09ce3a1b7fef770a': '05',
}

/**
 * Baca nomor meja dari URL QR: `?meja=05`, `?table=5`, atau `?table=<token>`.
 * Mengembalikan nomor 2 digit, label "Meja 05", dan query string untuk navigasi.
 */
export function useTableInfo(): { number: string; label: string; query: string } {
  const [params] = useSearchParams()
  const raw = params.get('meja') ?? params.get('table') ?? ''
  let number = '05'
  if (raw) {
    const trimmed = raw.trim()
    if (/^\d+$/.test(trimmed)) {
      number = pad2(Number(trimmed))
    } else if (TABLE_TOKEN_MAP[trimmed]) {
      number = TABLE_TOKEN_MAP[trimmed]
    } else if (/^\d+$/.test(trimmed.replace(/\D/g, ''))) {
      number = pad2(Number(trimmed.replace(/\D/g, '')))
    }
  }
  return { number, label: `Meja ${number}`, query: `?meja=${number}` }
}
