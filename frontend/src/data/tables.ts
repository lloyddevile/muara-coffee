/**
 * Data dummy meja & QR (layar owner "Meja & QR").
 * `path` mengikuti format link QR yang tercetak di meja: /order?meja=05.
 */

export interface TableRow {
  id: string
  number: string
  area: string
  spot: string
  path: string
  scans: number
  active: boolean
}

export const TABLES_SUMMARY = {
  totalActive: 10,
  split: '6 Dalam • 4 Teras',
  scansToday: 64,
  busiest: 'Meja 05 paling ramai',
}

export const FEATURED_TABLE = {
  number: 'Meja 05',
  area: 'Area Dalam',
  path: '/order?meja=05',
}

export const INITIAL_TABLES: TableRow[] = [
  { id: 'meja-01', number: 'Meja 01', area: 'Area Dalam', spot: 'Dekat Bar', path: '/order?meja=01', scans: 9, active: true },
  { id: 'meja-02', number: 'Meja 02', area: 'Area Dalam', spot: 'Sudut Jendela', path: '/order?meja=02', scans: 11, active: true },
  { id: 'meja-03', number: 'Meja 03', area: 'Area Dalam', spot: 'Sofa', path: '/order?meja=03', scans: 8, active: true },
  { id: 'meja-07', number: 'Meja 07', area: 'Teras Luar', spot: 'Kanopi', path: '/order?meja=07', scans: 12, active: true },
  { id: 'meja-08', number: 'Meja 08', area: 'Teras Luar', spot: 'Kanopi', path: '/order?meja=08', scans: 0, active: false },
]
