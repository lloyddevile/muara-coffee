/**
 * Data dummy riwayat pesanan kasir (tab Riwayat).
 */

export type HistoryStatus = 'selesai' | 'batal'

export interface HistoryOrder {
  id: string
  seq: number
  table: string
  customer: string
  itemsSummary: string
  note?: string
  total: number
  method: 'QRIS' | 'Tunai'
  time: string
  status: HistoryStatus
}

export const INITIAL_HISTORY: HistoryOrder[] = [
  {
    id: 'H-18',
    seq: 18,
    table: 'Meja 04',
    customer: 'Andi',
    itemsSummary: '1x Matcha Latte, 1x Butter Croissant',
    total: 52184,
    method: 'QRIS',
    time: '14:22 WIB',
    status: 'selesai',
  },
  {
    id: 'H-17',
    seq: 17,
    table: 'Meja 01',
    customer: 'Nadia',
    itemsSummary: '2x Es Kopi Susu',
    note: '• Less Sugar',
    total: 36000,
    method: 'Tunai',
    time: '14:05 WIB',
    status: 'selesai',
  },
  {
    id: 'H-16',
    seq: 16,
    table: 'Meja 06',
    customer: 'Raka',
    itemsSummary: '1x Iced Americano',
    total: 22000,
    method: 'Tunai',
    time: '13:48 WIB',
    status: 'batal',
  },
  {
    id: 'H-15',
    seq: 15,
    table: 'Meja 03',
    customer: 'Tari',
    itemsSummary: '1x Oat Cappuccino, 1x Es Kopi Susu',
    total: 42109,
    method: 'QRIS',
    time: '13:19 WIB',
    status: 'selesai',
  },
  {
    id: 'H-14',
    seq: 14,
    table: 'Meja 10',
    customer: 'Bagas',
    itemsSummary: '2x Butter Croissant',
    total: 44000,
    method: 'QRIS',
    time: '12:52 WIB',
    status: 'selesai',
  },
]
