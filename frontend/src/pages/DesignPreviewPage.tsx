import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/jetbrains-mono/index.css'
import '../styles/editorial-preview.css'

/**
 * Halaman contoh (statis) untuk arah desain "Editorial Specialty Coffee".
 * Belum memakai API dan belum mengubah halaman asli.
 */

const categories = ['Semua', 'Kopi', 'Non-Kopi', 'Makanan', 'Lainnya']

const menu = [
  { no: '01', cat: 'Kopi', name: 'Kopi Susu Muara', desc: 'Espresso, susu segar, dan gula aren khas Muara.', price: 'Rp 22.000', qty: 2 },
  { no: '02', cat: 'Kopi', name: 'Americano', desc: 'Double shot espresso dengan air panas.', price: 'Rp 18.000', qty: 0 },
  { no: '03', cat: 'Kopi', name: 'Cappuccino', desc: 'Espresso, susu steam, dan busa susu tebal.', price: 'Rp 25.000', qty: 0 },
  { no: '04', cat: 'Non-Kopi', name: 'Matcha Latte', desc: 'Matcha Jepang dengan susu segar.', price: 'Rp 28.000', qty: 0 },
  { no: '05', cat: 'Makanan', name: 'Croissant Butter', desc: 'Croissant renyah dengan mentega.', price: 'Rp 22.000', qty: 0 },
  { no: '06', cat: 'Non-Kopi', name: 'Red Velvet Latte', desc: 'Latte red velvet creamy.', price: 'Rp 28.000', qty: 0, off: true },
]

export default function DesignPreviewPage() {
  return (
    <div className="ed">
      <div className="wrap">
        {/* Intro */}
        <header className="intro">
          <div>
            <p className="eyebrow">Muara Coffee — Arah desain 01 (contoh)</p>
            <h1 className="serif">
              Editorial <em>Specialty</em> Coffee
            </h1>
          </div>
          <div>
            <p className="lead">
              Referensi: Onyx Coffee Lab, Blue Bottle, Coffee Supreme. Kertas krem, tinta espresso, judul serif besar,
              garis tipis, dan kartu pesanan seperti struk. Tanpa bayangan tebal, tanpa sudut bulat seragam.
            </p>
            <div className="palette">
              <span className="swatch">
                <i style={{ background: '#F2ECE1' }} /> Paper F2ECE1
              </span>
              <span className="swatch">
                <i style={{ background: '#FBF8F2' }} /> Card FBF8F2
              </span>
              <span className="swatch">
                <i style={{ background: '#1C1713' }} /> Ink 1C1713
              </span>
              <span className="swatch">
                <i style={{ background: '#B0451F' }} /> Accent B0451F
              </span>
              <span className="swatch">
                <i style={{ background: '#35583F' }} /> Green 35583F
              </span>
            </div>
          </div>
        </header>

        <div className="grid">
          {/* ============ Pelanggan ============ */}
          <section>
            <div className="panel-head">
              <h2 className="serif">Pelanggan — Menu</h2>
              <span>Layar HP · 390 px</span>
            </div>

            <div className="phone">
              <div className="phone-screen">
                <div className="brandbar">
                  <div className="wordmark serif">
                    Muara <em>Coffee</em>
                  </div>
                  <div className="tabletag">Meja 01</div>
                </div>

                <div className="phone-body">
                  <h3 className="phone-title serif">
                    Pilih menu,
                    <br />
                    lalu lanjut.
                  </h3>
                  <p className="phone-sub">Pesan dari meja. Bayar QRIS atau tunai di kasir.</p>

                  <div className="field">
                    <label>Nama pemesan</label>
                    <input defaultValue="Budi" aria-label="Nama pemesan (contoh)" />
                  </div>

                  <div className="tabs" role="tablist" aria-label="Kategori menu (contoh)">
                    {categories.map((c, i) => (
                      <button key={c} type="button" className={i === 0 ? 'active' : ''}>
                        {c}
                      </button>
                    ))}
                  </div>

                  <div>
                    {menu.map((m) => (
                      <div key={m.no} className={`menu-row${m.off ? ' is-off' : ''}`}>
                        <div className="menu-row-top">
                          <div>
                            <div className="menu-meta">
                              {m.no} · {m.cat}
                            </div>
                            <div className="menu-name serif">
                              {m.name}
                              {m.off && <span className="off-tag">Habis</span>}
                            </div>
                            <div className="menu-desc">{m.desc}</div>
                            <div className="menu-price">{m.price}</div>
                          </div>
                          {m.qty > 0 ? (
                            <div className="stepper" aria-label="Jumlah (contoh)">
                              <button type="button" aria-label="Kurangi">
                                −
                              </button>
                              <span>{m.qty}</span>
                              <button type="button" aria-label="Tambah">
                                +
                              </button>
                            </div>
                          ) : (
                            <button type="button" className="add-btn" disabled={m.off}>
                              {m.off ? 'Habis' : 'Tambah'}
                            </button>
                          )}
                        </div>
                        {m.qty > 0 && (
                          <div className="notes">
                            <label>Catatan</label>
                            <input defaultValue="less ice" aria-label="Catatan (contoh)" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="phone-foot">
                  <div>
                    <div className="sum-label">Total · 2 item</div>
                    <div className="sum-value serif">Rp 44.000</div>
                  </div>
                  <button type="button" className="cta">
                    Lanjut ke Ringkasan →
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ============ Kasir ============ */}
          <section>
            <div className="panel-head">
              <h2 className="serif">Kasir — Daftar Pesanan</h2>
              <span>Tablet / desktop · 2 kolom</span>
            </div>

            <div className="desk">
              <div className="desk-top">
                <div className="left">
                  <h3 className="serif">Kasir</h3>
                  <span className="live">
                    <i /> Shift aktif · 10.42
                  </span>
                </div>
                <div className="right">
                  <button type="button" className="ghost-btn">
                    Stok
                  </button>
                  <button type="button" className="ghost-btn">
                    Keluar
                  </button>
                </div>
              </div>

              <div className="desk-cols">
                {/* Kolom 1 */}
                <div className="col">
                  <div className="col-head">
                    <span className="label">Belum Bayar</span>
                    <span className="count">
                      1<small>tiket</small>
                    </span>
                  </div>
                  <p className="col-desc">QRIS &amp; tunai · batas 10 menit</p>

                  <div className="ticket">
                    <div className="ticket-top">
                      <div>
                        <div className="ticket-table serif">Meja 03</div>
                        <div className="ticket-code">MC-7K2P9A · 10.41</div>
                      </div>
                      <span className="stamp amber">Menunggu QRIS</span>
                    </div>
                    <div className="ticket-customer">
                      <span className="name">Sari</span>
                      <span className="when">sisa 08.17</span>
                    </div>
                    <div className="item">
                      <span className="q">1×</span>
                      <span className="n">Cappuccino</span>
                      <span className="dots" />
                      <span className="p">Rp 25.000</span>
                    </div>
                    <div className="item-note">Catatan: oat milk</div>
                    <div className="item">
                      <span className="q">1×</span>
                      <span className="n">Croissant Butter</span>
                      <span className="dots" />
                      <span className="p">Rp 22.000</span>
                    </div>
                    <div className="ticket-total">
                      <span className="lbl">Total tagihan</span>
                      <span className="val serif">
                        Rp 47.115
                        <small>termasuk kode unik 115</small>
                      </span>
                    </div>
                    <div className="ticket-actions">
                      <button type="button" className="cta">
                        Tandai Lunas
                      </button>
                      <div className="pair">
                        <button type="button" className="ghost-btn">
                          Revisi
                        </button>
                        <button type="button" className="ghost-btn danger">
                          Batalkan
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Kolom 2 */}
                <div className="col">
                  <div className="col-head">
                    <span className="label">Siap Diteruskan</span>
                    <span className="count">
                      1<small>tiket</small>
                    </span>
                  </div>
                  <p className="col-desc">Sudah lunas · verifikasi lalu teruskan</p>

                  <div className="ticket">
                    <div className="ticket-top">
                      <div>
                        <div className="ticket-table serif">Meja 01</div>
                        <div className="ticket-code">MC-XQ2PG6 · 10.38</div>
                      </div>
                      <span className="stamp green">Lunas Otomatis</span>
                    </div>
                    <div className="ticket-customer">
                      <span className="name">Budi</span>
                      <span className="when">QRIS · 10.39</span>
                    </div>
                    <div className="item">
                      <span className="q">2×</span>
                      <span className="n">Kopi Susu Muara</span>
                      <span className="dots" />
                      <span className="p">Rp 44.000</span>
                    </div>
                    <div className="item-note">Catatan: less ice</div>
                    <div className="ticket-total">
                      <span className="lbl">Total dibayar</span>
                      <span className="val serif">
                        Rp 44.094
                        <small>kode unik 094</small>
                      </span>
                    </div>
                    <div className="ticket-actions">
                      <button type="button" className="cta">
                        Teruskan ke Barista →
                      </button>
                      <div className="pair">
                        <button type="button" className="ghost-btn">
                          Revisi Item
                        </button>
                        <button type="button" className="ghost-btn danger">
                          Batalkan
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Catatan arah */}
        <section className="notes-grid">
          <div>
            <h4 className="serif">Tipografi</h4>
            <div className="sample-type serif">
              Kopi <em>susu</em>
            </div>
            <ul>
              <li>
                <span>Judul &amp; nama menu</span> <span>Fraunces</span>
              </li>
              <li>
                <span>Teks isi</span> <span>Inter</span>
              </li>
              <li>
                <span>Harga, kode, label</span> <span>JetBrains Mono</span>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="serif">Komponen</h4>
            <ul>
              <li>
                <span>Sudut</span> <span>0 px (tajam)</span>
              </li>
              <li>
                <span>Garis pemisah</span> <span>1 px ink / putus-putus</span>
              </li>
              <li>
                <span>Tombol utama</span> <span>Hitam pekat, huruf mono</span>
              </li>
              <li>
                <span>Status lunas</span> <span>Stempel miring</span>
              </li>
              <li>
                <span>Bayangan</span> <span>Tidak ada</span>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="serif">Perasaan yang dituju</h4>
            <p>
              Seperti lembar menu cetak dan struk kasir kedai kopi. Tenang, hangat, dan jelas. Angka harga mudah
              dibaca. Tombol tetap besar untuk jari di HP.
            </p>
            <p style={{ marginTop: 8 }}>
              Halaman ini hanya contoh statis. Halaman asli belum diubah. Kalau setuju, arah ini dipakai ke semua
              halaman: pelanggan, kasir, barista, admin, landing, dan login.
            </p>
          </div>
        </section>

        <div className="foot-note">
          <span>Muara Coffee · Contoh arah desain · /preview</span>
          <a className="back" href="/">
            Kembali ke beranda
          </a>
        </div>
      </div>
    </div>
  )
}
