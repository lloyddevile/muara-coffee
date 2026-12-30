# Muara Coffee — Self-Order & Payment System (MVP)

Implementasi PRD *Sistem Pemesanan & Pembayaran Mandiri — Muara Coffee*: pelanggan memesan lewat scan QR meja (tanpa login), membayar QRIS Dinamis atau tunai, kasir memverifikasi dan meneruskan pesanan, barista membuat sesuai antrean FIFO, dan admin mengelola menu, meja/QR, serta laporan harian.

| Bagian | Teknologi |
| :--- | :--- |
| Frontend | React 18 + Vite 5 + TypeScript + Tailwind CSS + PWA (`vite-plugin-pwa`) |
| Backend | Go 1.23 + Gin + `pgx/v5` + JWT + SSE (Server-Sent Events) |
| Database | PostgreSQL (6 tabel, migrasi otomatis saat server start) |
| QRIS | Generator payload EMVCo dinamis (kode unik 3 digit) + webhook HP Listener |

## Struktur Proyek

```
.
├── backend/
│   ├── cmd/server/main.go            # entrypoint, routing, static SPA, expiry worker
│   ├── internal/
│   │   ├── auth/                     # JWT generate/parse
│   │   ├── config/                   # env + .env loader
│   │   ├── database/                 # koneksi, migrasi (embed SQL), seed
│   │   │   └── migrations/001_init.sql
│   │   ├── handlers/                 # auth, orders, menus, tables, webhook, reports, SSE
│   │   ├── models/                   # struct + konstanta status
│   │   ├── qris/                     # builder QRIS dinamis + CRC16
│   │   └── realtime/                 # hub SSE (audience cashier/barista/admin/public)
│   └── .env.example
├── frontend/
│   ├── public/                       # ikon PWA, favicon
│   ├── scripts/generate-icons.mjs    # generator ikon PNG (tanpa dependensi)
│   └── src/
│       ├── components/               # Toast, ConfirmButton, ShiftGate, StockPanel, modal revisi
│       ├── lib/                      # api, auth, realtime (SSE), sound (ding), format
│       └── pages/                    # Landing, Order (+ status), Login, Cashier, Barista, Admin
├── docs/screenshots/                 # tangkapan layar hasil UAT
└── prd_sistem_pemesanan_pembayaran_muara_coffee.md
```

## Prasyarat

- Go **1.23+**
- Node.js **20+** dan npm
- PostgreSQL **14+** (database kosong, misal `muara`)

## Menjalankan (Lokal / Server)

### 1. Siapkan database

```bash
# contoh membuat user + database (sesuaikan dengan PostgreSQL Anda)
psql -U postgres -c "CREATE USER muara WITH PASSWORD 'muara';"
psql -U postgres -c "CREATE DATABASE muara OWNER muara;"
```

### 2. Konfigurasi backend

```bash
cd backend
cp .env.example .env
# edit DATABASE_URL, JWT_SECRET, QRIS_LISTENER_SECRET sesuai lingkungan
```

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `PORT` | `3000` | Port server (API + frontend hasil build) |
| `DATABASE_URL` | `postgres://muara:muara@127.0.0.1:5432/muara?sslmode=disable` | Koneksi PostgreSQL |
| `JWT_SECRET` | `muara-coffee-dev-secret-change-me` | Kunci tanda tangan token staf — **ganti di production** |
| `QRIS_LISTENER_SECRET` | `muara-listener-secret` | Secret header webhook HP Listener — **ganti di production** |
| `FRONTEND_DIST` | `../frontend/dist` | Folder hasil build frontend yang disajikan Go |
| `ORDER_EXPIRY_MINUTES` | `10` | Batas waktu pembayaran (auto-expire) |
| `APP_TIMEZONE` | `Asia/Jakarta` | Zona waktu laporan harian |

Saat start, backend otomatis menjalankan **migrasi 6 tabel** (`users`, `tables`, `menus`, `orders`, `order_items`, `settings`) dan **seed** (3 akun staf, 8 meja + token QR, 14 menu contoh, payload QRIS statis demo).

### 3. Build frontend lalu jalankan server

```bash
cd frontend
npm install
npm run build          # hasil di frontend/dist (PWA + service worker)
cd ../backend
go mod download
go run ./cmd/server    # http://localhost:3000
```

Atau gunakan Makefile dari root: `make build && make run`.

**Mode pengembangan frontend** (hot reload): jalankan backend di port 3000, lalu di terminal lain:

```bash
cd frontend && npm run dev   # http://localhost:5173, /api diteruskan ke :3000
```

### 4. Buka aplikasi

| Halaman | URL | Akses |
| :--- | :--- | :--- |
| Beranda | `/` | Publik |
| Pesan (pelanggan) | `/order?qr_token=...` | Publik (scan QR meja) |
| Login staf | `/login` | Publik |
| Kasir | `/cashier` | `cashier`, `admin` |
| Barista | `/barista` | `barista`, `admin` |
| Admin / Owner | `/admin` | `admin` |

### Akun demo (hasil seed)

| Peran | Username | Password |
| :--- | :--- | :--- |
| Kasir | `kasir` | `kasir123` |
| Barista | `barista` | `barista123` |
| Admin / Owner | `admin` | `admin123` |

> Ganti password/hapus akun demo sebelum go-live. Halaman `/login` menyediakan tombol isi cepat akun demo untuk keperluan UAT.

## Alur Uji Cepat (UAT)

1. Login **Admin** → tab **Meja & QR** → tombol **QR & Cetak** pada salah satu meja → **Unduh PNG** / **Cetak QR**. Buka tautan QR (atau scan dengan HP).
2. Di `/order`: nama meja terisi otomatis dan terkunci, pilih menu, isi catatan (mis. *less ice*), menu berlabel **Habis** tidak bisa ditambah. Tekan **Lanjut ke Ringkasan** → cek ulang → **Konfirmasi & Bayar**.
3. Pilih **QRIS**: halaman status menampilkan QR dinamis + nominal unik (total + kode unik 3 digit) dan countdown 10 menit. Pilih **Tunai**: tampil instruksi bayar di kasir.
4. Login **Kasir** di perangkat lain → tekan **Mulai Shift** (mengaktifkan audio) → kartu pesanan masuk muncul *real-time* dengan toast + suara *ding*.
   - Tunai: **Tandai Lunas (Tunai)**. QRIS: badge **Lunas Otomatis** muncul setelah webhook masuk, atau pakai **Verifikasi Manual**.
   - Kolom/tab 1 = `WAITING_PAYMENT` & `WAITING_CASH` (dengan countdown); kolom/tab 2 = `PAID_AUTO` & `PAID_MANUAL`.
   - **Revisi Item/Catatan** (modal), **Batalkan**, **Teruskan ke Barista**, dan tombol **Stok** untuk toggle stok cepat.
5. Login **Barista** → **Mulai Shift** → antrean FIFO (`forwarded_at ASC`) muncul dengan toast + suara *ding* → tombol **Selesai** yang besar.
6. Halaman status pelanggan berubah otomatis: *Menunggu Pembayaran* → *Pembayaran Lunas* → *Sedang Dibuat* → *Pesanan Selesai*.
7. Login **Admin** → **Laporan Harian**: total pendapatan, jumlah transaksi, pemisahan QRIS vs tunai, item terjual, menu terlaris, daftar transaksi.

## Integrasi QRIS Dinamis Mandiri (HP Listener)

### Cara kerja

1. Saat pelanggan memilih QRIS, backend memilih **kode unik 1–999** yang belum dipakai pesanan QRIS aktif, lalu menyusun payload **QRIS dinamis** (EMVCo TLV, tag `01=12`, tag `54=nominal`) dari payload QRIS statis merchant.
2. `payable_amount = total_amount + unique_code`. Pelanggan membayar tepat sesuai nominal tersebut.
3. Aplikasi listener di HP merchant membaca notifikasi pembayaran masuk dan memanggil webhook dengan nominal tersebut.
4. Backend mencocokkan nominal dengan pesanan `WAITING_PAYMENT` tertua, mengubah status menjadi `PAID_AUTO`, lalu memancarkan event `order:paid` ke kasir.
5. Kode unik otomatis dilepas saat pesanan lunas, kedaluwarsa (`EXPIRED`), atau dibatalkan (`CANCELED`) — dijaga oleh partial unique index di PostgreSQL.

### Payload QRIS statis merchant

Secara default backend memakai payload QRIS **demo** (`MUARA COFFEE`, PAN/MID contoh) agar sistem bisa diuji tanpa merchant asli. Untuk go-live, ganti nilai setting `qris_static_payload` dengan payload QRIS statis asli dari penyedia QRIS Anda (string yang sama dengan hasil scan QRIS statis toko):

```sql
UPDATE settings SET value = '<payload-qris-statis-asli>', updated_at = now()
WHERE key = 'qris_static_payload';
```

### Kontrak Webhook

```
POST /api/webhooks/qris-listener
Content-Type: application/json
X-Listener-Secret: <QRIS_LISTENER_SECRET>
```

Body:

```json
{
  "amount": 44094,
  "reference": "TRX-20261228-0001",
  "merchant_id": "ID1024000000001"
}
```

- `amount` (wajib): nominal yang diterima, angka atau string (`"44094"`, `"44.094"`, `"Rp 44.094"`).
- `reference` (opsional): ID transaksi dari aplikasi listener; dipakai untuk idempotensi.
- `merchant_id` (opsional, dicatat untuk audit listener).

Respons:

| Kondisi | Status | Body |
| :--- | :--- | :--- |
| Cocok dengan pesanan menunggu | `200` | `{"status":"paid","order":{...}}` |
| `reference` sudah pernah diproses | `200` | `{"status":"duplicate",...}` |
| Tidak ada pesanan `WAITING_PAYMENT` dengan nominal itu | `404` | `{"error":"..."}` |
| Secret salah / kosong | `401` | `{"error":"Secret listener tidak valid."}` |

Contoh uji:

```bash
curl -X POST http://localhost:3000/api/webhooks/qris-listener \
  -H 'Content-Type: application/json' \
  -H 'X-Listener-Secret: muara-listener-secret' \
  -d '{"amount": 44094, "reference": "TRX-001"}'
```

> Jika notifikasi HP Listener terlambat atau gagal, kasir tetap dapat menekan **Verifikasi Manual** (`PAID_MANUAL`) setelah memeriksa bukti transfer pelanggan.

## Ringkasan API

Autentikasi staf: `Authorization: Bearer <JWT>` (token berlaku 24 jam). Untuk SSE boleh memakai `?token=<JWT>`.

### Publik (tanpa login)

| Method | Path | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Cek kesehatan server + database |
| `GET` | `/api/public/table/:qr_token` | Validasi token QR meja → `{table:{id, table_number}}` |
| `GET` | `/api/public/menus` | Daftar menu + status `is_available` |
| `POST` | `/api/public/orders` | Buat pesanan `{qr_token, customer_name, payment_method, items:[{menu_id, quantity, notes}]}` |
| `GET` | `/api/public/orders/:code` | Status pesanan + `server_time` (untuk countdown) |
| `GET` | `/api/public/events` | SSE publik (`menu:updated`) |
| `POST` | `/api/webhooks/qris-listener` | Webhook pembayaran QRIS (header `X-Listener-Secret`) |

### Staf

| Method | Path | Peran | Fungsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | publik | Login staf → `{token, user}` |
| `GET` | `/api/auth/me` | semua staf | Profil dari token |
| `GET` | `/api/events?token=` | semua staf | SSE real-time sesuai peran |
| `GET` | `/api/menus` | semua staf | Daftar menu lengkap |
| `GET` | `/api/cashier/orders` | kasir, admin | `{waiting, paid, queued_count}` |
| `POST` | `/api/orders/:id/verify` | kasir, admin | Verifikasi manual / tandai lunas → `PAID_MANUAL` |
| `PUT` | `/api/orders/:id/items` | kasir, admin | Revisi item/catatan (hitung ulang total & QRIS) |
| `POST` | `/api/orders/:id/cancel` | kasir, admin | Batalkan pesanan (sebelum diteruskan) |
| `POST` | `/api/orders/:id/forward` | kasir, admin | Teruskan ke barista → `QUEUED_BARISTA` + `forwarded_at` |
| `PATCH` | `/api/menus/:id/availability` | kasir, admin | Toggle stok cepat `{is_available}` |
| `GET` | `/api/barista/queue` | barista, admin | Antrean FIFO (`forwarded_at ASC`) |
| `POST` | `/api/orders/:id/complete` | barista, admin | Selesaikan pesanan → `COMPLETED` + `completed_at` |
| `POST/PUT/DELETE` | `/api/admin/menus[/:id]` | admin | CRUD menu & harga |
| `GET/POST/PUT/DELETE` | `/api/admin/tables[/:id]` | admin | Kelola meja |
| `POST` | `/api/admin/tables/:id/regenerate-token` | admin | Acak token QR meja (QR lama tidak berlaku) |
| `GET` | `/api/admin/reports/daily?date=YYYY-MM-DD` | admin | Rekap harian |

### Event Real-Time (SSE)

| Event | Dikirim ke | Kapan |
| :--- | :--- | :--- |
| `order:new` | kasir, admin | Pesanan baru dibuat pelanggan |
| `order:paid` | kasir, admin | Webhook QRIS sukses atau verifikasi manual |
| `order:updated` | kasir, admin | Revisi item/catatan |
| `order:canceled` | kasir, admin | Pesanan dibatalkan kasir |
| `order:expired` | kasir, admin | Auto-expire 10 menit (worker tiap 5 detik) |
| `order:forwarded` | barista, kasir, admin | Kasir meneruskan pesanan ke barista |
| `order:completed` | barista, kasir, admin | Barista menekan **Selesai** |
| `menu:updated` | publik, kasir, barista, admin | CRUD menu / toggle stok |

Format tiap pesan SSE: `data: {"type":"order:new","data":{...},"time":"..."}`. Klien Android/iOS menerima event langsung (< 2 detik pada jaringan stabil); halaman juga melakukan polling ringan sebagai cadangan (menu 30 detik, status pelanggan 2,5 detik, antrean staf 15 detik).

## Model Data (6 Tabel)

| Tabel | Isi |
| :--- | :--- |
| `users` | Akun staf: `name`, `username`, `password_hash` (bcrypt), `role` (`cashier`/`barista`/`admin`) |
| `tables` | Meja: `table_number`, `qr_token` (unik), `is_active` |
| `menus` | Menu: `name`, `category`, `description`, `price`, `is_available` |
| `orders` | Pesanan: `order_code`, `table_id`/`table_number`, `customer_name`, `payment_method`, `status`, `total_amount`, `unique_code`, `payable_amount`, `qr_payload`, `payment_reference`, `verified_by`, `paid_at`, `forwarded_at`, `completed_at`, `canceled_at`, `expires_at` |
| `order_items` | Snapshot item: `menu_id` (opsional), `menu_name`, `price`, `quantity`, `notes`, `subtotal` |
| `settings` | Key-value: `qris_static_payload` |

Status pesanan: `WAITING_PAYMENT` → `PAID_AUTO` / `PAID_MANUAL` → `QUEUED_BARISTA` → `COMPLETED`; jalur lain: `WAITING_CASH` → `PAID_MANUAL`; `EXPIRED` (otomatis setelah 10 menit) atau `CANCELED` (oleh kasir).

## Aturan Bisnis yang Diterapkan

1. **Auto-expire 10 menit** — worker latar belakang (interval 5 detik) mengubah `WAITING_PAYMENT`/`WAITING_CASH` yang lewat `expires_at` menjadi `EXPIRED` dan melepas kode unik QRIS.
2. **Revisi dengan selisih harga** — pesanan yang sudah lunas tetap bisa direvisi sebelum diteruskan. Modal revisi menampilkan selisih (mis. *"Selisih Rp 22.000 ditagih manual di kasir (nombok)"*); pelanggan membayar selisih secara manual, kasir menyimpan revisi.
3. **Fallback verifikasi manual** — tombol **Verifikasi Manual** mengubah `WAITING_PAYMENT` menjadi `PAID_MANUAL` dan memindahkan kartu ke kolom/tab 2.
4. **Integritas data historis** — `order_items` menyimpan snapshot nama dan harga; perubahan harga di `menus` tidak mengubah total pesanan lama maupun laporan.
5. **Kode unik unik** — partial unique index `idx_orders_active_unique_code` menjamin tidak ada dua pesanan QRIS aktif dengan kode unik sama; pemilihan kode juga menghindari tabrakan nominal.
6. **Stok real-time** — toggle stok di kasir/admin langsung memancarkan `menu:updated`; server juga menolak pesanan/revisi yang memakai menu `is_available = false`.
7. **RBAC** — `/cashier`, `/barista`, `/admin` dilindungi JWT + peran di backend dan guard rute di frontend; kasir tidak bisa memanggil endpoint barista/admin dan sebaliknya.

## Catatan Non-Fungsional & Produksi

- **Mobile-first & PWA**: manifest + service worker (`sw.js`) dibuat saat build. Di HP staf, buka halaman di Chrome/Safari lalu pilih **Add to Home Screen** agar tampil layar penuh.
- **Audio browser HP**: layar Kasir dan Barista menampilkan gerbang **Mulai Shift** yang mengunlock `AudioContext` lewat satu ketukan dan memutar bunyi *ding* uji. Suara memakai Web Audio API (tanpa file audio).
- **Keamanan**: ganti `JWT_SECRET`, `QRIS_LISTENER_SECRET`, dan password akun demo; layani lewat HTTPS (reverse proxy Nginx/Caddy) saat go-live; jangan ekspos port PostgreSQL ke publik.
- **Build ulang frontend** setiap kali mengubah kode React (`cd frontend && npm run build`). Backend menyajikan `frontend/dist` dan melakukan fallback SPA untuk rute klien, kecuali path `/api/*` (selalu JSON 404).
- **Database**: migrasi bersifat idempoten (`CREATE TABLE IF NOT EXISTS`), aman dijalankan ulang setiap start.

## Tangkapan Layar (Hasil Uji di Browser)

| Pelanggan — Menu | Pelanggan — QRIS | Pelanggan — Lunas |
| :---: | :---: | :---: |
| ![Menu](docs/screenshots/customer-menu.png) | ![QRIS](docs/screenshots/customer-qris.png) | ![Lunas](docs/screenshots/customer-paid.png) |

| Kasir — 2 Kolom (Tablet) | Kasir — Mobile | Kasir — Revisi |
| :---: | :---: | :---: |
| ![Kasir](docs/screenshots/cashier-desktop.png) | ![Kasir HP](docs/screenshots/cashier-mobile.png) | ![Revisi](docs/screenshots/cashier-revise.png) |

| Stok Cepat | Barista — Antrean FIFO | Admin — QR Meja | Admin — Laporan |
| :---: | :---: | :---: | :---: |
| ![Stok](docs/screenshots/cashier-stock.png) | ![Barista](docs/screenshots/barista-queue.png) | ![QR](docs/screenshots/admin-qr.png) | ![Laporan](docs/screenshots/admin-report.png) |
