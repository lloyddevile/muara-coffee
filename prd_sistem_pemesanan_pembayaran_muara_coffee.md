# Product Requirements Document (PRD)
## Sistem Pemesanan & Pembayaran Mandiri — Muara Coffee

| Atribut | Detail |
| :--- | :--- |
| **Nama Produk** | Muara Coffee — Self-Order & Payment System |
| **Versi Dokumen** | 1.0 (MVP) |
| **Tanggal** | 28 Desember 2026 |
| **Tim Pengembang** | 3 Orang (Frontend Mobile-First/PWA & Backend Go) |
| **Status** | Siap Review Tim & Klien |

---

## 1. Ringkasan Eksekutif & Latar Belakang

### Masalah (*Problem Statement*)
Saat ini, operasional pemesanan dan pembayaran di **Muara Coffee** masih dilakukan secara manual. Hal ini menimbulkan beberapa kendala, terutama saat jam ramai:
1. Antrean menumpuk di meja kasir untuk mencatat pesanan dan menerima pembayaran.
2. Risiko salah catat menu, catatan pesanan (*less ice*, dll.), atau tertukarnya nomor meja.
3. Barista kesulitan menjaga urutan pembuatan minuman secara adil ketika pesanan datang beruntun.

### Solusi yang Ditawarkan
Membangun **aplikasi web berbasis Mobile-First (PWA)** yang terintegrasi dengan **QR Code Meja**, **QRIS Dinamis Mandiri (via HP Listener)**, **Dashboard Kasir (*Gatekeeper*)**, dan **Layar Antrean Barista (FIFO)**. Pelanggan dapat memesan langsung dari meja tanpa menginstal aplikasi, sementara Kasir tetap memegang kendali penuh atas verifikasi pembayaran dan revisi sebelum pesanan diteruskan ke Barista.

---

## 2. Tujuan & Metrik Keberhasilan (*Goals & KPIs*)

| Tujuan Bisnis | Metrik Keberhasilan (Target MVP) |
| :--- | :--- |
| **Mempercepat proses pemesanan** | Pelanggan dapat menyelesaikan pemesanan dari scan QR hingga konfirmasi dalam waktu **< 2 menit**. |
| **Mengurangi kesalahan pesanan** | Penurunan kasus salah meja dan salah item berkat *auto-fill* QR meja dan halaman *Order Review*. |
| **Menjaga ketertiban antrean Barista** | 100% pesanan yang masuk ke Barista terurut otomatis secara FIFO berdasarkan waktu diteruskan Kasir (`forwarded_at`). |
| **Efisiensi verifikasi QRIS** | Pembayaran QRIS terverifikasi otomatis (*Lunas Otomatis*) via HP Listener dalam **< 10 detik** sejak notifikasi merchant masuk, dengan *fallback* manual tetap tersedia. |

---

## 3. Target Pengguna (*User Personas*)

1. **Pelanggan (End-User):** Pengunjung Muara Coffee yang menggunakan *smartphone* pribadi. Menginginkan proses pesan yang cepat, tanpa login/registrasi, dan jelas status pembayarannya.
2. **Kasir (*Gatekeeper*):** Staf operasional yang menggunakan Tablet atau HP. Membutuhkan tampilan antrean yang rapi (tidak tertutup *popup* menumpuk) untuk mengecek pembayaran, merevisi pesanan, dan mengatur stok menu.
3. **Barista:** Staf pembuat minuman yang menggunakan HP. Membutuhkan tampilan *thumb-friendly* (mudah dioperasikan satu tangan), notifikasi suara yang jelas, dan daftar antrean berurutan.
4. **Admin / Owner:** Pemilik usaha yang membutuhkan kontrol penuh atas daftar menu, harga, QR meja, dan rekap pendapatan harian.

---

## 4. Ruang Lingkup Produk (*Product Scope*)

### A. Masuk dalam Lingkup MVP (*In-Scope*)
* Pemesanan *dine-in* via scan QR Meja (tanpa login pelanggan).
* Validasi stok menu *real-time* (*Tersedia / Habis*).
* Halaman pengecekan terakhir (*Order Review*) sebelum pembayaran.
* Dua metode pembayaran: **QRIS Dinamis Mandiri** (kode unik + HP Listener + *fallback* verifikasi manual) dan **Tunai/Manual di Kasir**.
* Batas waktu pembayaran otomatis **10 menit** (*Auto-Expire*).
* Dashboard Kasir (*Card List* 2 Kolom/Tab + *Toast* + suara *ding*, revisi item/catatan, tombol *Teruskan ke Barista*, dan *toggle* stok cepat).
* Layar Antrean Barista (To-Do List FIFO + *Toast* + suara *ding* + tombol *Selesai*).
* Dashboard Admin (CRUD menu & harga, kelola meja & generate QR, laporan pendapatan harian).

### B. Di Luar Lingkup MVP (*Out-of-Scope*)
* Sistem login/registrasi pelanggan, poin loyalitas, atau voucher promo.
* Integrasi *Payment Gateway* berbayar (Midtrans/Xendit) — diganti dengan QRIS Mandiri + HP Listener.
* Sistem *refund* otomatis atau pencatatan selisih *nombok* secara otomatis di sistem (selisih harga revisi diselesaikan manual di kasir).
* Manajemen inventaris bahan baku (gramasi kopi, susu, gula).
* Cetak struk fisik otomatis ke printer thermal (dapat dipertimbangkan pada fase selanjutnya).

---

## 5. Kebutuhan Fungsional & *User Stories*

### Modul 1: Sisi Pelanggan (`/order`)
* **US-01 (Scan QR Meja):** Sebagai Pelanggan, saya ingin nomor meja otomatis terisi saat saya men-scan QR Code di meja, agar saya tidak salah memasukkan nomor meja.
  * *Kriteria Penerimaan:* URL mengandung `qr_token` yang valid; nomor meja tampil dan terkunci (*read-only*).
* **US-02 (Pilih Menu & Stok):** Sebagai Pelanggan, saya ingin melihat daftar menu yang tersedia beserta harganya dan menambahkan catatan khusus, sementara menu yang habis tidak bisa saya klik.
  * *Kriteria Penerimaan:* Menu dengan `is_available = false` berlabel *"Habis"* dan tombol tambah dinonaktifkan secara *real-time*.
* **US-03 (Order Review):** Sebagai Pelanggan, saya ingin mengecek ulang seluruh pesanan (nama, meja, item, catatan, total) sebelum membayar agar tidak terjadi salah pesan.
  * *Kriteria Penerimaan:* Pelanggan wajib melewati halaman ringkasan dan masih bisa mengubah/menghapus item sebelum klik konfirmasi bayar.
* **US-04 (Pembayaran & Countdown):** Sebagai Pelanggan, saya ingin memilih bayar via QRIS atau Tunai dan melihat status pesanan saya beserta sisa waktu bayar (10 menit).
  * *Kriteria Penerimaan:* Metode QRIS menampilkan QRIS Dinamis + nominal dengan kode unik; status otomatis berubah menjadi *"Lunas"* saat pembayaran terverifikasi.

### Modul 2: Sisi Kasir (`/cashier`)
* **US-05 (Pantau Pesanan Real-Time):** Sebagai Kasir, saya ingin melihat semua pesanan masuk dalam bentuk *Card List* (2 Kolom di Tablet / 2 Tab di HP) disertai *Toast* dan suara *ding* agar tidak kewalahan saat ramai.
  * *Kriteria Penerimaan:* Kolom/Tab 1 menampilkan `WAITING_PAYMENT` & `WAITING_CASH` (+ countdown 10 menit); Kolom/Tab 2 menampilkan `PAID_AUTO` & `PAID_MANUAL`.
* **US-06 (Verifikasi Pembayaran):** Sebagai Kasir, saya ingin melihat badge *"Lunas Otomatis"* untuk QRIS yang berhasil ditangkap HP Listener, serta tombol *"Tandai Lunas"* / *"Verifikasi Manual"* untuk bayar tunai atau *fallback* QRIS.
  * *Kriteria Penerimaan:* Klik verifikasi mengubah status ke `PAID_MANUAL` dan memindahkan *card* ke Kolom/Tab 2.
* **US-07 (Revisi & Teruskan ke Barista):** Sebagai Kasir, saya ingin bisa merevisi item/catatan pesanan atau membatalkan pesanan, lalu menekan **"Teruskan ke Barista"** jika pesanan sudah siap dibuat.
  * *Kriteria Penerimaan:* Klik teruskan mengubah status ke `QUEUED_BARISTA` dan mencatat `forwarded_at`.
* **US-08 (Toggle Stok Cepat):** Sebagai Kasir, saya ingin menandai menu *Habis / Tersedia* dalam satu klik agar pelanggan langsung tidak bisa memesan menu yang kosong.

### Modul 3: Sisi Barista (`/barista`)
* **US-09 (Antrean FIFO & Notifikasi):** Sebagai Barista, saya ingin menerima notifikasi *Toast* + suara *ding* saat Kasir meneruskan pesanan, dan melihat daftar pesanan berurutan dari yang paling awal diteruskan.
  * *Kriteria Penerimaan:* Daftar diurutkan berdasarkan `forwarded_at ASC` (terlama di atas), menampilkan nomor meja, nama pelanggan, item, dan catatan dengan jelas.
* **US-10 (Selesaikan Pesanan):** Sebagai Barista, saya ingin menekan tombol **"Selesai"** yang besar dan mudah dijangkau satu tangan setelah minuman siap diantar.
  * *Kriteria Penerimaan:* Status berubah menjadi `COMPLETED`, mencatat `completed_at`, dan *card* hilang dari antrean aktif.

### Modul 4: Sisi Admin / Owner (`/admin`)
* **US-11 (Kelola Menu & Meja):** Sebagai Admin, saya ingin menambah/mengubah/menghapus menu beserta harganya, serta mengelola nomor meja dan mengunduh/mencetak QR Code meja.
* **US-12 (Laporan Harian):** Sebagai Owner, saya ingin melihat rekap jumlah transaksi dan total pendapatan harian (terpisah antara QRIS dan Tunai) berdasarkan *snapshot* harga saat transaksi terjadi.

---

## 6. Aturan Bisnis & Penanganan *Edge Cases*

1. **Batas Waktu Pembayaran (10 Menit):** Pesanan berstatus `WAITING_PAYMENT` atau `WAITING_CASH` yang tidak dibayar dalam 10 menit otomatis berubah menjadi `EXPIRED` oleh *background job* server. Kode unik QRIS otomatis dilepas kembali.
2. **Revisi dengan Selisih Harga:** Jika pelanggan sudah lunas lalu meminta ganti menu yang lebih mahal sebelum diteruskan ke Barista, pelanggan membayar selisihnya (*nombok*) secara manual di kasir, lalu Kasir memperbarui item di dashboard.
3. **Keterlambatan Notifikasi HP Listener:** Jika notifikasi QRIS di HP Listener terlambat masuk, Kasir dapat memeriksa bukti transfer di HP pelanggan dan menekan tombol **"Verifikasi Manual"** (`PAID_MANUAL`) agar antrean tidak terhambat.
4. **Integritas Data Historis:** Perubahan harga di tabel `menus` tidak boleh mengubah total nominal pada transaksi yang sudah tercatat sebelumnya (menggunakan mekanisme *snapshot* di `order_items`).

---

## 7. Kebutuhan Non-Fungsional (*Non-Functional Requirements*)

* **Mobile-First & PWA:** Seluruh antarmuka wajib responsif untuk layar HP (*smartphone*) dan mendukung PWA (*Add to Home Screen*) agar Kasir & Barista dapat menggunakannya secara *full-screen*.
* **Kompatibilitas Audio Browser HP:** Layar Kasir dan Barista wajib menyediakan tombol **"Mulai Shift"** di awal sesi untuk memicu izin audio browser agar suara notifikasi *ding* tidak terblokir.
* **Real-Time Latency:** Pengiriman event (`order:new`, `order:paid`, `order:forwarded`, `menu:updated`) melalui WebSocket/SSE harus diterima klien dalam waktu **< 2 detik** pada koneksi internet kafe yang stabil.
* **Keamanan:**
  * Akses `/cashier`, `/barista`, dan `/admin` dilindungi autentikasi berbasis *Role-Based Access Control* (RBAC).
  * Endpoint Webhook HP Listener (`POST /api/webhooks/qris-listener`) wajib dilindungi dengan *API Key / Secret Header*.
* **Tech Stack Utama:** Frontend **React + Vite + Tailwind CSS (PWA)**; Backend **Go (Fiber/Gin/Echo)**; Database **PostgreSQL**.

---

## 8. Roadmap & Milestone Rilis

| Fase | Fokus Pekerjaan | Output Utama |
| :--- | :--- | :--- |
| **Fase 1: Fondasi** | Setup repo Frontend & Backend, migrasi 6 tabel PostgreSQL, autentikasi staf. | Kerangka proyek berjalan & database siap. |
| **Fase 2: Alur Inti (Tunai)** | Halaman `/order` (QR Meja -> Review -> Tunai), Dashboard Kasir (Verifikasi & Teruskan), Layar Barista (FIFO & Selesai). | Alur pemesanan *end-to-end* tunai bisa diuji coba. |
| **Fase 3: Real-Time & QRIS** | Integrasi WebSocket/SSE (+ suara *ding* & tombol *Mulai Shift*), *cron job auto-expire* 10 menit, dan Webhook HP Listener. | Notifikasi *real-time* & QRIS Dinamis Mandiri berfungsi penuh. |
| **Fase 4: Admin & Polish** | Dashboard Admin (CRUD menu, QR meja, laporan harian), aktivasi PWA, dan *UAT (User Acceptance Testing)* di HP asli. | Sistem siap *go-live* di Muara Coffee. |