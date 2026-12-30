export type Role = 'cashier' | 'barista' | 'admin'

export interface User {
  id: number
  name: string
  username: string
  role: Role
}

export interface TableInfo {
  id: number
  table_number: string
}

export interface Table extends TableInfo {
  qr_token: string
  is_active: boolean
  created_at: string
}

export interface Menu {
  id: number
  name: string
  category: string
  description: string
  price: number
  is_available: boolean
  created_at?: string
  updated_at?: string
}

export type OrderStatus =
  | 'WAITING_PAYMENT'
  | 'WAITING_CASH'
  | 'PAID_AUTO'
  | 'PAID_MANUAL'
  | 'QUEUED_BARISTA'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'CANCELED'

export type PaymentMethod = 'QRIS' | 'CASH'

export interface OrderItem {
  id: number
  order_id: number
  menu_id: number | null
  menu_name: string
  price: number
  quantity: number
  notes: string
  subtotal: number
}

export interface Order {
  id: number
  order_code: string
  table_id: number | null
  table_number: string
  customer_name: string
  payment_method: PaymentMethod
  status: OrderStatus
  total_amount: number
  unique_code: number | null
  payable_amount: number
  qr_payload?: string
  payment_reference?: string
  paid_at: string | null
  forwarded_at: string | null
  completed_at: string | null
  canceled_at: string | null
  expires_at: string | null
  created_at: string
  updated_at: string
  items: OrderItem[]
}

export interface CashierOrdersResponse {
  waiting: Order[]
  paid: Order[]
  queued_count: number
  server_time: string
}

export interface TopItem {
  menu_name: string
  quantity: number
  revenue: number
}

export interface DailyReport {
  date: string
  timezone: string
  total_transactions: number
  total_revenue: number
  qris_revenue: number
  qris_transactions: number
  cash_revenue: number
  cash_transactions: number
  items_sold: number
  top_items: TopItem[]
  orders: Order[]
}
