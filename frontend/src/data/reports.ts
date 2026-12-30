/**
 * Data dummy ringkasan transaksi harian untuk kasir (riwayat) dan owner (dashboard).
 */

export interface CashierShiftSummary {
  transactions: number
  canceled: number
  revenue: number
  qrisCount: number
  cashCount: number
}

export const CASHIER_SHIFT_SUMMARY: CashierShiftSummary = {
  transactions: 18,
  canceled: 2,
  revenue: 684380,
  qrisCount: 14,
  cashCount: 4,
}

export interface WeeklyBar {
  label: string
  /** tinggi batang dalam persen */
  height: number
  highlight?: boolean
}

export interface AdminDailySummary {
  revenue: number
  growth: string
  orders: number
  qrisRevenue: number
  qrisTransactions: number
  cashRevenue: number
  cashTransactions: number
  weeklyBars: WeeklyBar[]
  weeklyTotal: string
  weeklyPeak: string
  weeklyGrowth: string
}

export const ADMIN_DAILY_SUMMARY: AdminDailySummary = {
  revenue: 2450000,
  growth: '+18%',
  orders: 64,
  qrisRevenue: 1620000,
  qrisTransactions: 42,
  cashRevenue: 830000,
  cashTransactions: 22,
  weeklyBars: [
    { label: 'Sen', height: 48 },
    { label: 'Sel', height: 54 },
    { label: 'Rab', height: 62 },
    { label: 'Kam', height: 58 },
    { label: 'Jum', height: 76 },
    { label: 'Sab', height: 94, highlight: true },
    { label: 'Min', height: 84 },
  ],
  weeklyTotal: 'Total Rp 14,8 Jt',
  weeklyPeak: 'Puncak: Sabtu (Rp 2,9 Jt)',
  weeklyGrowth: '+14% mingguan',
}
