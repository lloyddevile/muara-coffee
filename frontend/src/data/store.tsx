import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { INITIAL_MENU, type MenuItem } from './menu'
import {
  INITIAL_BARISTA_DONE,
  INITIAL_BARISTA_QUEUE,
  INITIAL_CASHIER_MENUNGGU,
  INITIAL_CASHIER_SIAP,
  type BaristaDoneOrder,
  type BaristaQueueOrder,
  type CashierOrder,
  type OrderLine,
} from './orders'
import { INITIAL_HISTORY, type HistoryOrder } from './history'
import { INITIAL_TABLES, type TableRow } from './tables'
import { nowWIB } from '../lib/proto'

/** Satu baris keranjang pelanggan (belum tentu sudah jadi pesanan). */
export interface CartLine {
  menuId: string
  qty: number
  note?: string
  /** catatan ditampilkan dengan gaya teks tebal (mengikuti desain Stitch) */
  noteStrong?: boolean
}

/** Keranjang contoh saat aplikasi dibuka: 2 item • Rp 40.000 (Budi, Meja 05). */
export const INITIAL_CART: CartLine[] = [
  { menuId: 'oat-cappuccino', qty: 1, note: 'Less Ice, Extra Shot', noteStrong: true },
  { menuId: 'es-kopi-susu', qty: 1, note: 'Normal Sugar' },
]

const UNIQUE_CODE = 127

export function orderSubtotal(order: Pick<CashierOrder, 'lines'>): number {
  return order.lines.reduce((sum, line) => sum + line.price * line.qty, 0)
}

export function orderTotal(order: Pick<CashierOrder, 'lines' | 'uniqueCode'>): number {
  return orderSubtotal(order) + order.uniqueCode
}

export function linesSummary(lines: OrderLine[]): string {
  return lines.map((line) => `${line.qty}x ${line.name}`).join(', ')
}

function nextSeq(list: { seq: number }[]): number {
  return list.reduce((max, item) => Math.max(max, item.seq), 0) + 1
}

interface Board {
  siap: CashierOrder[]
  menunggu: CashierOrder[]
  queue: BaristaQueueOrder[]
  done: BaristaDoneOrder[]
  history: HistoryOrder[]
  tables: TableRow[]
}

interface ProtoStoreValue {
  // Menu & stok (dipakai bersama oleh pelanggan, kasir, dan owner)
  menu: MenuItem[]
  toggleMenu: (id: string) => void
  // Keranjang pelanggan
  cart: CartLine[]
  addToCart: (menuId: string) => void
  setCartQty: (menuId: string, qty: number) => void
  cartCount: number
  cartSubtotal: number
  uniqueCode: number
  // Kasir
  siap: CashierOrder[]
  menunggu: CashierOrder[]
  markPaid: (id: string) => void
  cancelOrder: (id: string) => void
  reviseOrder: (id: string, lines: OrderLine[]) => void
  forwardToBarista: (id: string) => void
  // Barista
  queue: BaristaQueueOrder[]
  done: BaristaDoneOrder[]
  completeQueueOrder: (id: string) => void
  markServed: (id: string) => void
  // Riwayat kasir
  history: HistoryOrder[]
  // Meja & QR
  tables: TableRow[]
  toggleTable: (id: string) => void
}

const ProtoStoreContext = createContext<ProtoStoreValue | null>(null)

export function ProtoStoreProvider({ children }: { children: ReactNode }) {
  const [menu, setMenu] = useState<MenuItem[]>(INITIAL_MENU)
  const [cart, setCart] = useState<CartLine[]>(INITIAL_CART)
  const [board, setBoard] = useState<Board>({
    siap: INITIAL_CASHIER_SIAP,
    menunggu: INITIAL_CASHIER_MENUNGGU,
    queue: INITIAL_BARISTA_QUEUE,
    done: INITIAL_BARISTA_DONE,
    history: INITIAL_HISTORY,
    tables: INITIAL_TABLES,
  })

  const toggleMenu = useCallback((id: string) => {
    setMenu((prev) => prev.map((item) => (item.id === id ? { ...item, available: !item.available } : item)))
  }, [])

  const addToCart = useCallback((menuId: string) => {
    setCart((prev) => {
      const existing = prev.find((line) => line.menuId === menuId)
      if (existing) {
        return prev.map((line) => (line.menuId === menuId ? { ...line, qty: line.qty + 1 } : line))
      }
      return [...prev, { menuId, qty: 1 }]
    })
  }, [])

  const setCartQty = useCallback((menuId: string, qty: number) => {
    setCart((prev) =>
      prev.map((line) => (line.menuId === menuId ? { ...line, qty: Math.max(1, qty) } : line)),
    )
  }, [])

  const { cartCount, cartSubtotal } = useMemo(() => {
    let count = 0
    let subtotal = 0
    for (const line of cart) {
      const item = menu.find((m) => m.id === line.menuId)
      if (!item) continue
      count += line.qty
      subtotal += item.price * line.qty
    }
    return { cartCount: count, cartSubtotal: subtotal }
  }, [cart, menu])

  const markPaid = useCallback((id: string) => {
    setBoard((b) => {
      const order = b.menunggu.find((o) => o.id === id)
      if (!order) return b
      return {
        ...b,
        menunggu: b.menunggu.filter((o) => o.id !== id),
        siap: [{ ...order, paymentStatus: 'Lunas Manual' }, ...b.siap],
      }
    })
  }, [])

  const cancelOrder = useCallback((id: string) => {
    const time = nowWIB()
    setBoard((b) => {
      const order = b.menunggu.find((o) => o.id === id)
      if (!order) return b
      const seq = nextSeq(b.history)
      const entry: HistoryOrder = {
        id: `H-${seq}`,
        seq,
        table: order.table,
        customer: order.customer,
        itemsSummary: linesSummary(order.lines),
        total: orderTotal(order),
        method: order.method === 'QRIS' ? 'QRIS' : 'Tunai',
        time,
        status: 'batal',
      }
      return {
        ...b,
        menunggu: b.menunggu.filter((o) => o.id !== id),
        history: [entry, ...b.history],
      }
    })
  }, [])

  const reviseOrder = useCallback((id: string, lines: OrderLine[]) => {
    setBoard((b) => ({
      ...b,
      menunggu: b.menunggu.map((o) => (o.id === id ? { ...o, lines } : o)),
      siap: b.siap.map((o) => (o.id === id ? { ...o, lines } : o)),
    }))
  }, [])

  const forwardToBarista = useCallback((id: string) => {
    setBoard((b) => {
      const order = b.siap.find((o) => o.id === id)
      if (!order) return b
      const firstNote = order.lines.find((line) => line.note)?.note
      const entry: BaristaQueueOrder = {
        id: order.id,
        seq: nextSeq(b.queue),
        table: order.table,
        customer: order.customer,
        headline: linesSummary(order.lines),
        note: firstNote ? `• ${firstNote}` : undefined,
        waited: 'Baru saja',
      }
      return {
        ...b,
        siap: b.siap.filter((o) => o.id !== id),
        queue: [...b.queue, entry],
      }
    })
  }, [])

  const completeQueueOrder = useCallback((id: string) => {
    const time = nowWIB()
    setBoard((b) => {
      const order = b.queue.find((o) => o.id === id)
      if (!order) return b
      const entry: BaristaDoneOrder = {
        id: `D-${order.id}`,
        seq: nextSeq(b.done),
        table: order.table,
        customer: order.customer,
        headline: order.headline,
        note: order.note,
        status: 'siap',
        doneAt: time,
        duration: '3 mnt 40 dtk',
      }
      return {
        ...b,
        queue: b.queue.filter((o) => o.id !== id),
        done: [entry, ...b.done],
      }
    })
  }, [])

  const markServed = useCallback((id: string) => {
    setBoard((b) => ({
      ...b,
      done: b.done.map((o) => (o.id === id ? { ...o, status: 'diantar' } : o)),
    }))
  }, [])

  const toggleTable = useCallback((id: string) => {
    setBoard((b) => ({
      ...b,
      tables: b.tables.map((t) => (t.id === id ? { ...t, active: !t.active } : t)),
    }))
  }, [])

  const value: ProtoStoreValue = {
    menu,
    toggleMenu,
    cart,
    addToCart,
    setCartQty,
    cartCount,
    cartSubtotal,
    uniqueCode: UNIQUE_CODE,
    siap: board.siap,
    menunggu: board.menunggu,
    markPaid,
    cancelOrder,
    reviseOrder,
    forwardToBarista,
    queue: board.queue,
    done: board.done,
    completeQueueOrder,
    markServed,
    history: board.history,
    tables: board.tables,
    toggleTable,
  }

  return <ProtoStoreContext.Provider value={value}>{children}</ProtoStoreContext.Provider>
}

export function useProtoStore(): ProtoStoreValue {
  const ctx = useContext(ProtoStoreContext)
  if (!ctx) throw new Error('useProtoStore harus dipakai di dalam ProtoStoreProvider')
  return ctx
}
