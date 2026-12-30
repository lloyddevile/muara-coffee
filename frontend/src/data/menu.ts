/**
 * Data dummy katalog menu Muara Coffee.
 * Bentuk data mengikuti field REST API backend Go (`/api/public/menus`) agar
 * mudah diganti dengan hasil fetch: id, name, category, price, is_available.
 */

export type StockCategory = 'kopi' | 'non-kopi' | 'pastry'

export type OrderCategory = 'Hot Coffee' | 'Iced Coffee' | 'Non-Coffee' | 'Pastry'

export interface MenuItem {
  /** slug unik, dipakai sebagai key keranjang & path gambar */
  id: string
  name: string
  /** kategori yang tampil di pill halaman pelanggan */
  orderCategory: OrderCategory
  /** kategori yang tampil di pill kasir & admin */
  stockCategory: StockCategory
  /** harga di halaman pelanggan (Rp) */
  price: number
  /** harga di layar kasir & kelola menu (Rp) — mengikuti desain Stitch */
  adminPrice: number
  image: string
  available: boolean
}

export const ORDER_CATEGORIES = ['Semua', 'Hot Coffee', 'Iced Coffee', 'Non-Coffee', 'Pastry'] as const
export type OrderCategoryFilter = (typeof ORDER_CATEGORIES)[number]

export const STOCK_CATEGORIES: { key: 'semua' | StockCategory; label: string }[] = [
  { key: 'semua', label: 'Semua' },
  { key: 'kopi', label: 'Kopi' },
  { key: 'non-kopi', label: 'Non-Kopi' },
  { key: 'pastry', label: 'Pastry' },
]

/** Foto banner promo di halaman pelanggan (sama dengan foto Kopi Tubruk Muara). */
export const PROMO_IMAGE = '/assets/menu/kopi-tubruk.webp'

export const INITIAL_MENU: MenuItem[] = [
  {
    id: 'oat-cappuccino',
    name: 'Oat Cappuccino',
    orderCategory: 'Hot Coffee',
    stockCategory: 'kopi',
    price: 22000,
    adminPrice: 24000,
    image: '/assets/menu/oat-cappuccino.webp',
    available: true,
  },
  {
    id: 'es-kopi-susu',
    name: 'Es Kopi Susu',
    orderCategory: 'Iced Coffee',
    stockCategory: 'kopi',
    price: 18000,
    adminPrice: 18000,
    image: '/assets/menu/es-kopi-susu.webp',
    available: true,
  },
  {
    id: 'matcha-latte',
    name: 'Matcha Latte',
    orderCategory: 'Non-Coffee',
    stockCategory: 'non-kopi',
    price: 20000,
    adminPrice: 26000,
    image: '/assets/menu/matcha-latte.webp',
    available: false,
  },
  {
    id: 'iced-americano',
    name: 'Iced Americano',
    orderCategory: 'Iced Coffee',
    stockCategory: 'kopi',
    price: 16000,
    adminPrice: 22000,
    image: '/assets/menu/iced-americano.webp',
    available: true,
  },
  {
    id: 'butter-croissant',
    name: 'Butter Croissant',
    orderCategory: 'Pastry',
    stockCategory: 'pastry',
    price: 24000,
    adminPrice: 22000,
    image: '/assets/menu/butter-croissant.webp',
    available: true,
  },
  {
    id: 'kopi-tubruk',
    name: 'Kopi Tubruk Muara',
    orderCategory: 'Hot Coffee',
    stockCategory: 'kopi',
    price: 15000,
    adminPrice: 15000,
    image: '/assets/menu/kopi-tubruk.webp',
    available: true,
  },
]

/** Ringkasan menu untuk baris stok di dashboard owner (3 item teratas, sesuai desain). */
export const DASHBOARD_MENU_IDS = ['oat-cappuccino', 'matcha-latte', 'es-kopi-susu']
