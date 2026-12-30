/**
 * Data dummy pesanan aktif untuk kasir dan barista.
 * Struktur mengikuti pesanan backend Go (order_code, table_number,
 * customer_name, items[], payment_method, status, total_amount, unique_code).
 */

export type PaymentMethod = 'QRIS' | 'CASH'

export interface OrderLine {
  menuId: string
  name: string
  qty: number
  /** harga satuan yang dipakai pada pesanan ini (Rp) */
  price: number
  note?: string
}

export type CashierPaymentStatus = 'Lunas Otomatis' | 'Lunas Manual' | 'Menunggu Tunai'

export interface CashierOrder {
  id: string
  table: string
  customer: string
  lines: OrderLine[]
  /** kode unik QRIS (0 untuk tunai) */
  uniqueCode: number
  method: PaymentMethod
  paymentStatus: CashierPaymentStatus
  /** label waktu tunggu tunai, mis. "08:12" */
  waitingLabel?: string
}

export interface BaristaQueueOrder {
  id: string
  /** nomor antrean FIFO, mis. 1 -> "#01" */
  seq: number
  table: string
  customer: string
  headline: string
  note?: string
  waited: string
}

export type BaristaDoneStatus = 'siap' | 'diantar'

export interface BaristaDoneOrder {
  id: string
  seq: number
  table: string
  customer: string
  headline: string
  note?: string
  status: BaristaDoneStatus
  doneAt: string
  duration: string
}

/** Pesanan yang sudah lunas dan siap diteruskan ke barista. */
export const INITIAL_CASHIER_SIAP: CashierOrder[] = [
  {
    id: 'ORD-05127',
    table: 'Meja 05',
    customer: 'Budi',
    lines: [{ menuId: 'oat-cappuccino', name: 'Oat Cappuccino', qty: 2, price: 20000, note: 'Less Ice, Extra Shot' }],
    uniqueCode: 127,
    method: 'QRIS',
    paymentStatus: 'Lunas Otomatis',
  },
  {
    id: 'ORD-09214',
    table: 'Meja 09',
    customer: 'Rina',
    lines: [
      { menuId: 'butter-croissant', name: 'Butter Croissant', qty: 1, price: 22000 },
      { menuId: 'iced-americano', name: 'Iced Americano', qty: 1, price: 18000 },
    ],
    uniqueCode: 214,
    method: 'QRIS',
    paymentStatus: 'Lunas Otomatis',
  },
]

/** Pesanan tunai yang menunggu pembayaran di kasir. */
export const INITIAL_CASHIER_MENUNGGU: CashierOrder[] = [
  {
    id: 'ORD-02180',
    table: 'Meja 02',
    customer: 'Siti',
    lines: [{ menuId: 'es-kopi-susu', name: 'Es Kopi Susu', qty: 1, price: 18000, note: 'Less Sugar' }],
    uniqueCode: 0,
    method: 'CASH',
    paymentStatus: 'Menunggu Tunai',
    waitingLabel: '08:12',
  },
  {
    id: 'ORD-07300',
    table: 'Meja 07',
    customer: 'Dika',
    lines: [{ menuId: 'kopi-tubruk', name: 'Kopi Tubruk Muara', qty: 2, price: 15000 }],
    uniqueCode: 0,
    method: 'CASH',
    paymentStatus: 'Menunggu Tunai',
    waitingLabel: '06:45',
  },
]

/** Antrean FIFO barista (diproses dari urutan paling atas). */
export const INITIAL_BARISTA_QUEUE: BaristaQueueOrder[] = [
  {
    id: 'Q-01',
    seq: 1,
    table: 'Meja 05',
    customer: 'Budi',
    headline: '2x Oat Cappuccino',
    note: '• Less Ice, Extra Shot',
    waited: '3 mnt lalu',
  },
  {
    id: 'Q-02',
    seq: 2,
    table: 'Meja 02',
    customer: 'Siti',
    headline: '1x Es Kopi Susu',
    note: '• Less Sugar',
    waited: '5 mnt lalu',
  },
  {
    id: 'Q-03',
    seq: 3,
    table: 'Meja 08',
    customer: 'Anton',
    headline: '1x Iced Americano',
    waited: '7 mnt lalu',
  },
]

/** Pesanan selesai dibuat barista (tab Selesai). */
export const INITIAL_BARISTA_DONE: BaristaDoneOrder[] = [
  {
    id: 'D-17',
    seq: 17,
    table: 'Meja 01',
    customer: 'Nadia',
    headline: '2x Es Kopi Susu',
    note: '• Less Sugar',
    status: 'siap',
    doneAt: '14:04 WIB',
    duration: '2 mnt 50 dtk',
  },
  {
    id: 'D-18',
    seq: 18,
    table: 'Meja 04',
    customer: 'Andi',
    headline: '1x Matcha Latte, 1x Butter Croissant',
    status: 'diantar',
    doneAt: '14:20 WIB',
    duration: '3 mnt 15 dtk',
  },
  {
    id: 'D-15',
    seq: 15,
    table: 'Meja 03',
    customer: 'Tari',
    headline: '1x Oat Cappuccino, 1x Es Kopi Susu',
    status: 'diantar',
    doneAt: '13:18 WIB',
    duration: '4 mnt 10 dtk',
  },
  {
    id: 'D-14',
    seq: 14,
    table: 'Meja 10',
    customer: 'Bagas',
    headline: '2x Butter Croissant',
    note: '• Hangatkan',
    status: 'diantar',
    doneAt: '12:51 WIB',
    duration: '3 mnt 20 dtk',
  },
]

/** Total pesanan selesai hari ini di luar 4 kartu yang tampil (badge "12 Selesai"). */
export const BARISTA_DONE_BASE_COUNT = 8

/** Ringkasan strip di halaman selesai barista. */
export const BARISTA_AVG_BREW = '3 mnt 40 dtk'
