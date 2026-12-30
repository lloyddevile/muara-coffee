import { Link } from 'react-router-dom'
import {
  CupLogo,
  IconArrowRight,
  IconClock,
  IconCoffee,
  IconQr,
  IconReceipt,
  IconStore,
  IconUsers,
} from '../components/Icons'

const steps = [
  {
    icon: <IconQr className="h-6 w-6" />,
    title: 'Scan QR di Meja',
    text: 'Nomor meja terisi otomatis. Tidak perlu install aplikasi atau daftar akun.',
  },
  {
    icon: <IconCoffee className="h-6 w-6" />,
    title: 'Pilih Menu & Catatan',
    text: 'Atur jumlah dan tulis catatan seperti less ice atau tanpa gula.',
  },
  {
    icon: <IconReceipt className="h-6 w-6" />,
    title: 'Bayar QRIS atau Tunai',
    text: 'QRIS terverifikasi otomatis dalam hitungan detik. Tunai dibayar di kasir.',
  },
  {
    icon: <IconClock className="h-6 w-6" />,
    title: 'Tunggu Pesanan Jadi',
    text: 'Pantau status pesanan langsung dari HP sampai siap diantar ke meja.',
  },
]

const staffLinks = [
  {
    to: '/cashier',
    icon: <IconStore className="h-6 w-6" />,
    title: 'Kasir',
    text: 'Verifikasi pembayaran, revisi pesanan, teruskan ke barista, atur stok cepat.',
  },
  {
    to: '/barista',
    icon: <IconCoffee className="h-6 w-6" />,
    title: 'Barista',
    text: 'Antrean FIFO dengan notifikasi suara dan tombol Selesai yang mudah dijangkau.',
  },
  {
    to: '/admin',
    icon: <IconUsers className="h-6 w-6" />,
    title: 'Admin / Owner',
    text: 'Kelola menu, meja & QR Code, serta lihat laporan pendapatan harian.',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-coffee-50">
      <header className="sticky top-0 z-30 border-b border-coffee-200/60 bg-coffee-50/90 backdrop-blur pt-safe">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <CupLogo className="h-9 w-9" />
            <div className="leading-tight">
              <p className="text-base font-extrabold tracking-tight text-coffee-900">Muara Coffee</p>
              <p className="text-[11px] font-medium text-coffee-500">Self-Order &amp; Payment</p>
            </div>
          </Link>
          <Link to="/order" className="btn-primary px-3.5 py-2 text-xs sm:text-sm">
            Pesan Sekarang
            <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-4 pb-10 pt-8 sm:pt-12">
          <div className="grid items-center gap-8 md:grid-cols-2">
            <div>
              <span className="chip bg-coffee-100 text-coffee-700">
                <IconQr className="h-3.5 w-3.5" />
                Pesan mandiri dari meja
              </span>
              <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-coffee-900 sm:text-4xl">
                Pesan kopi favoritmu, tanpa antre di kasir.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-coffee-600 sm:text-base">
                Scan QR Code di meja, pilih menu, lalu bayar dengan QRIS atau tunai. Kasir memverifikasi, barista
                membuat pesanan sesuai urutan, dan kamu tinggal duduk menunggu.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/order" className="btn-primary px-5 py-3 text-base">
                  Mulai Pesan
                  <IconArrowRight className="h-4 w-4" />
                </Link>
                <a href="#staf" className="btn-secondary px-5 py-3 text-base">
                  Akses Staf
                </a>
              </div>
              <p className="mt-3 text-xs text-coffee-500">
                Tanpa login untuk pelanggan. Khusus pelanggan di dalam kafe — scan QR yang tertera di meja.
              </p>
            </div>

            <div className="relative">
              <div className="card overflow-hidden p-5 shadow-soft">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-coffee-400">Contoh pesanan</p>
                    <p className="text-lg font-extrabold text-coffee-900">Meja 5 · QRIS</p>
                  </div>
                  <span className="chip bg-emerald-100 text-emerald-700">Lunas Otomatis</span>
                </div>
                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="font-semibold text-coffee-800">2× Kopi Susu Muara</span>
                    <span className="text-coffee-600">Rp 44.000</span>
                  </div>
                  <p className="-mt-1.5 text-xs italic text-amber-700">Catatan: less ice</p>
                  <div className="flex justify-between gap-3">
                    <span className="font-semibold text-coffee-800">1× Croissant Butter</span>
                    <span className="text-coffee-600">Rp 22.000</span>
                  </div>
                </div>
                <div className="mt-4 border-t border-dashed border-coffee-200 pt-3 text-sm">
                  <div className="flex justify-between text-coffee-600">
                    <span>Total</span>
                    <span>Rp 66.000</span>
                  </div>
                  <div className="flex justify-between text-coffee-600">
                    <span>Kode unik</span>
                    <span>+ Rp 417</span>
                  </div>
                  <div className="mt-1 flex justify-between text-base font-extrabold text-coffee-900">
                    <span>Total bayar</span>
                    <span>Rp 66.417</span>
                  </div>
                </div>
                <div className="mt-4 flex gap-1.5">
                  {['Dipesan', 'Lunas', 'Dibuat', 'Selesai'].map((label, i) => (
                    <span
                      key={label}
                      className={`h-1.5 flex-1 rounded-full ${i <= 1 ? 'bg-emerald-500' : 'bg-coffee-200'}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white py-10">
          <div className="mx-auto max-w-5xl px-4">
            <h2 className="text-xl font-extrabold tracking-tight text-coffee-900 sm:text-2xl">Cara pesan dalam 2 menit</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s) => (
                <div key={s.title} className="card p-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-coffee-100 text-coffee-700">
                    {s.icon}
                  </span>
                  <h3 className="mt-3 font-bold text-coffee-900">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-coffee-600">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="staf" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-10">
          <h2 className="text-xl font-extrabold tracking-tight text-coffee-900 sm:text-2xl">Akses Staf</h2>
          <p className="mt-1 text-sm text-coffee-600">Halaman staf dilindungi login sesuai peran masing-masing.</p>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {staffLinks.map((s) => (
              <Link key={s.to} to={s.to} className="card group p-5 transition hover:border-coffee-400 hover:shadow-soft">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-coffee-800 text-coffee-50">
                  {s.icon}
                </span>
                <h3 className="mt-3 flex items-center justify-between font-bold text-coffee-900">
                  {s.title}
                  <IconArrowRight className="h-4 w-4 text-coffee-400 transition group-hover:translate-x-0.5 group-hover:text-coffee-700" />
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-coffee-600">{s.text}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-coffee-200/70 py-6 text-center text-xs text-coffee-500">
        Muara Coffee — Sistem Pemesanan &amp; Pembayaran Mandiri · MVP v1.0
      </footer>
    </div>
  )
}
