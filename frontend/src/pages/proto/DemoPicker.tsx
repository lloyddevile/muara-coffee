import { Link } from 'react-router-dom'

const ACTORS = [
  {
    to: '/order?meja=05',
    icon: 'table_restaurant',
    title: 'Pelanggan',
    caption: 'Menu, keranjang, review & QRIS — Meja 05',
  },
  {
    to: '/cashier',
    icon: 'receipt_long',
    title: 'Kasir',
    caption: 'Pesanan masuk, riwayat, dan stok menu',
  },
  {
    to: '/barista',
    icon: 'local_cafe',
    title: 'Barista',
    caption: 'Antrean FIFO, pesanan selesai, dan resep SOP',
  },
  {
    to: '/admin',
    icon: 'bar_chart',
    title: 'Owner / Admin',
    caption: 'Dashboard, kelola menu, dan meja & QR',
  },
]

/** Halaman pilih demo 4 aktor di route "/". */
export default function DemoPicker() {
  return (
    <div className="max-w-[430px] mx-auto min-h-screen flex flex-col bg-bg-primary px-base py-xxl gap-lg">
      <header className="flex flex-col items-center text-center gap-sm">
        <div className="w-[72px] h-[72px] shrink-0 rounded-full overflow-hidden">
          <img src="/assets/logo-muara.png" alt="Logo Muara Coffee" className="w-full h-full object-cover" />
        </div>
        <h1 className="font-heading text-heading-1 text-text-primary">Muara Coffee</h1>
        <p className="font-body text-body text-text-secondary">Pilih layar demo</p>
      </header>

      <nav aria-label="Pilih aktor demo" className="flex flex-col gap-md">
        {ACTORS.map((actor) => (
          <Link
            key={actor.to}
            to={actor.to}
            className="rounded-lg bg-qr-surface text-on-qr-surface border border-on-qr-surface/15 p-base flex items-center justify-between gap-md active:scale-[0.98] transition-transform duration-state-change"
          >
            <div className="flex items-center gap-md min-w-0">
              <span className="w-[44px] h-[44px] shrink-0 rounded-full bg-deep-forest text-on-deep-forest inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  {actor.icon}
                </span>
              </span>
              <div className="min-w-0">
                <p className="font-heading text-heading-3 text-on-qr-surface">{actor.title}</p>
                <p className="font-caption text-caption text-on-qr-surface/70">{actor.caption}</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-deep-forest text-[20px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        ))}
      </nav>
    </div>
  )
}
