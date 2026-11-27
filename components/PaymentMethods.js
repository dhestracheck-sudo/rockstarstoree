const methods = [
  { name: "QRIS", image: "/optimized/payment-qris.webp?v=logos-20261026-2", width: 474, height: 244 },
  { name: "GoPay", image: "/optimized/payment-gopay.webp?v=logos-20261026-2", width: 64, height: 64 },
  { name: "DANA", image: "/optimized/payment-dana.webp?v=logos-20261026-2", width: 72, height: 96 },
  { name: "ShopeePay", image: "/optimized/payment-shopee.webp?v=logos-20261026-2", width: 110, height: 110 },
  { name: "OVO", image: "/optimized/payment-ovo.webp?v=logos-20261026-2", width: 64, height: 86 },
  { name: "Transfer Bank", image: "/optimized/all-bank.webp?v=logos-20261026-2", srcSet: "/optimized/all-bank-108.webp 108w, /optimized/all-bank.webp 160w", sizes: "64px", kind: "bank", alt: "ALL BANK", width: 160, height: 107 },
  { name: "Binance Pay", image: "/optimized/payment-binance.webp?v=logos-20261026-2", srcSet: "/optimized/payment-binance-104.webp 104w, /optimized/payment-binance.webp 512w", sizes: "64px", kind: "binance", alt: "BINANCE", width: 512, height: 107 },
];

export default function PaymentMethods() {
  return (
    <section className="brand-payment" aria-labelledby="brandPaymentTitle">
      <div className="brand-payment-copy">
        <span className="brand-payment-kicker">TOKO ROBLOX</span>
        <h2 id="brandPaymentTitle">ROCKSTAR.STORE</h2>
        <p>
          Tempat kamu naik kelas jadi <strong>sepuh Roblox</strong> dengan cepat & aman. Rockstar.Store menyediakan <b style={{ color: "#ffffff" }}>akun Roblox data polos</b>, <b style={{ color: "#ffffff" }}>item & pet Brainrot langka</b>, <b style={{ color: "#ffffff" }}>top up Robux</b>, serta <b style={{ color: "#ffffff" }}>jasa joki manual 100%</b> tanpa script ilegal.
        </p>
        <p>
          Semua transaksi dilindungi panduan <strong>anti-hackback</strong>, stok terverifikasi, dan <strong>proses kilat</strong> langsung ditangani admin resmi — dari pilihan ramah kantong hingga akun sultan.
        </p>
        <p className="brand-payment-promise">
          Wujudkan akun dan item Roblox impianmu sekarang di ROCKSTAR.STORE — Solusi Sepuh Roblox Indonesia & Malaysia!
        </p>
      </div>

      <div className="payment-methods" aria-labelledby="paymentMethodsTitle">
        <h3 id="paymentMethodsTitle">PILIHAN METODE PEMBAYARAN</h3>
        <div className="payment-method-grid">
          {methods.map((method) => (
            <div className="payment-method" key={method.name}>
              <div className={`payment-method-mark ${method.kind || ""}`}>
                <img
                  src={method.image}
                  srcSet={method.srcSet}
                  sizes={method.sizes}
                  alt={method.alt || method.name}
                  width={method.width}
                  height={method.height}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <span>{method.name}</span>
            </div>
          ))}
        </div>
        <p>Tersedia metode pembayaran lengkap untuk kemudahan transaksi.</p>
      </div>
    </section>
  );
}
