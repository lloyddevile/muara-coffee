import type { Order, OrderStatus } from './types'

const WIB = 'Asia/Jakarta'

export function rupiah(value: number): string {
  return 'Rp ' + Math.round(value).toLocaleString('id-ID')
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: WIB,
  }).format(new Date(iso))
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: WIB,
  }).format(new Date(iso))
}

/** Today's date in Asia/Jakarta as YYYY-MM-DD. */
export function todayWIB(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: WIB,
  }).format(new Date())
  return parts
}

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function relativeTime(iso: string | null | undefined, nowMs: number): string {
  if (!iso) return '-'
  const diff = Math.max(0, nowMs - new Date(iso).getTime())
  const sec = Math.floor(diff / 1000)
  if (sec < 45) return 'baru saja'
  const min = Math.floor(sec / 60)
  if (min < 60) return `${Math.max(1, min)} mnt lalu`
  const hours = Math.floor(min / 60)
  return `${hours} jam lalu`
}

export function statusLabel(status: OrderStatus): string {
  switch (status) {
    case 'WAITING_PAYMENT':
      return 'Menunggu Bayar QRIS'
    case 'WAITING_CASH':
      return 'Menunggu Bayar di Kasir'
    case 'PAID_AUTO':
      return 'Lunas Otomatis'
    case 'PAID_MANUAL':
      return 'Lunas Manual'
    case 'QUEUED_BARISTA':
      return 'Sedang Dibuat'
    case 'COMPLETED':
      return 'Selesai'
    case 'EXPIRED':
      return 'Kedaluwarsa'
    case 'CANCELED':
      return 'Dibatalkan'
  }
}

export function isWaiting(status: OrderStatus): boolean {
  return status === 'WAITING_PAYMENT' || status === 'WAITING_CASH'
}

export function isPaid(status: OrderStatus): boolean {
  return status === 'PAID_AUTO' || status === 'PAID_MANUAL'
}

export function itemsSummary(order: Order): string {
  if (!order.items || order.items.length === 0) return '-'
  const first = order.items[0]
  const rest = order.items.length - 1
  const head = `${first.quantity}× ${first.menu_name}`
  return rest > 0 ? `${head} +${rest} lainnya` : head
}

export function remainingMs(order: Order, nowMs: number): number {
  if (!order.expires_at) return 0
  return Math.max(0, new Date(order.expires_at).getTime() - nowMs)
}
