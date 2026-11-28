import { useState, useEffect, useRef } from "react";

const ROBUX_ADMIN_WA = "6283114900053";
const ROBUX_ADMIN_DISPLAY = "0831-1490-0053";
const PRESETS = [
  { qty: 50, sub: "Rp 10rb" },
  { qty: 100, sub: "Rp 20rb" },
  { qty: 200, sub: "Rp 40rb" },
  { qty: 300, sub: "Rp 60rb" },
  { qty: 500, sub: "Rp 100rb" },
  { qty: 1000, sub: "Rp 180rb", hot: true },
];
const GAMEPASS_WA_TEXT =
  "Halo Admin Robux Rockstar.Store, saya mau beli Gamepass Roblox:\n• Nama Map: \n• Nama Gamepass: \n• Username Roblox: \n\nBoleh dibantu cek harganya ya min!";
const GUIDE_FAQS = [
  {
    q: "Apa bedanya Username dan Display Name di Roblox?",
    a: "Buka aplikasi Roblox → klik Profil kamu. Di bawah nama besar ada tulisan kecil yang diawali tanda @ (contoh: @SuperFuryyy). Tulis kata setelah @ itu (tanpa tanda @-nya) di kolom Username Roblox!",
  },
  {
    q: "Kenapa muncul tulisan 'Username tidak ditemukan'?",
    a: "Biasanya karena kamu mengisi Display Name (nama tampilan) atau ada salah huruf / spasi. Cek lagi tulisan yang diawali @ di profil Roblox kamu ya, nanti foto avatar kamu otomatis muncul dengan centang hijau ✓.",
  },
  {
    q: "Apakah Top Up Robux di sini aman untuk akun utama?",
    a: "100% aman dan legal! Rockstar.Store tidak memakai generator palsu atau jalur ilegal, sehingga akun utama kamu tetap aman dari banned.",
  },
  {
    q: "Bagaimana cara beli Gamepass ALL MAP?",
    a: "Gampang banget! Klik tombol 'Chat Admin Robux untuk Beli Gamepass' di atas, lalu kirim Nama Map (misal Blox Fruits, Steal a Brainrot, Grow a Garden, Fisch), Nama Gamepass, dan Username Roblox kamu.",
  },
  {
    q: "Kalau masih bingung cara bayar atau cara order gimana?",
    a: "Tenang! Langsung chat WA Admin Robux di 0831-1490-0053 — Mimin siap bantu pelan-pelan sampai Robux atau Gamepass masuk ke akunmu.",
  },
];

function calcPricing(rawQty) {
  const qty = Math.max(50, Math.min(10000, Math.round(Number(rawQty) || 50)));
  const rate = qty >= 1000 ? 180 : 200;
  const total = qty * rate;
  const normalTotal = qty * 200;
  const hemat = Math.max(0, normalTotal - total);
  return { qty, rate, total, normalTotal, hemat, isGrosir: qty >= 1000 };
}

export default function RobuxOrderCard() {
  const [qty, setQty] = useState(50);
  const [qtyText, setQtyText] = useState("50");
  const [username, setUsername] = useState("");
  const [lookupState, setLookupState] = useState("idle");
  const [verifiedUser, setVerifiedUser] = useState(null);
  const [errMsg, setErrMsg] = useState("");
  const cacheRef = useRef({});
  const seqRef = useRef(0);

  useEffect(() => {
    try {
      const saved = String(localStorage.getItem("rs_rbx_user") || "").trim();
      if (saved) setUsername(saved);
    } catch {}
  }, []);

  useEffect(() => {
    const clean = String(username || "").trim().replace(/^@+/, "");
    if (clean.length < 3) {
      setLookupState("idle");
      setVerifiedUser(null);
      return;
    }
    if (!/^[A-Za-z0-9_]{3,20}$/.test(clean)) {
      setLookupState("notfound");
      setVerifiedUser(null);
      return;
    }
    const key = clean.toLowerCase();
    if (cacheRef.current[key]) {
      const c = cacheRef.current[key];
      if (c.found) {
        setVerifiedUser(c);
        setLookupState("found");
      } else {
        setVerifiedUser(null);
        setLookupState("notfound");
      }
      return;
    }

    setLookupState("loading");
    setVerifiedUser(null);
    const seq = ++seqRef.current;
    const timer = setTimeout(() => {
      fetch(`/api/roblox-user?username=${encodeURIComponent(clean)}`)
        .then((r) => r.json())
        .then((d) => {
          if (seq !== seqRef.current) return;
          if (d && d.ok && d.found) {
            cacheRef.current[key] = d;
            setVerifiedUser(d);
            setLookupState("found");
          } else if (d && d.ok && !d.found) {
            cacheRef.current[key] = { found: false };
            setVerifiedUser(null);
            setLookupState("notfound");
          } else {
            setLookupState("idle");
          }
        })
        .catch(() => {
          if (seq === seqRef.current) setLookupState("idle");
        });
    }, 420);

    return () => clearTimeout(timer);
  }, [username]);

  const info = calcPricing(qty);
  const sliderVal = Math.max(50, Math.min(2000, info.qty));
  const pct = ((sliderVal - 50) / (2000 - 50)) * 100;

  const pickQty = (val) => {
    const n = Math.max(50, Math.min(10000, Math.round(Number(val) || 50)));
    setQty(n);
    setQtyText(String(n));
    setErrMsg("");
  };

  const handleQtyChange = (raw) => {
    const clean = String(raw || "").replace(/\D/g, "");
    setQtyText(clean);
    if (!clean) return;
    const n = Math.min(10000, Number(clean));
    if (Number.isFinite(n) && n > 0) {
      setQty(n);
      setErrMsg("");
    }
  };

  const handleQtyBlur = () => {
    const n = Math.max(50, Math.min(10000, Math.round(Number(qtyText) || 50)));
    setQty(n);
    setQtyText(String(n));
  };

  const handleOrder = () => {
    handleQtyBlur();
    const cleanUser = String(username || "").trim().replace(/^@+/, "");
    if (cleanUser.length < 3) {
      setErrMsg("Masukkan Username Roblox kamu terlebih dahulu (minimal 3 karakter, tanpa tanda @).");
      return;
    }
    const finalUser = verifiedUser?.username || cleanUser;
    try {
      localStorage.setItem("rs_rbx_user", finalUser);
    } catch {}
    const lines = [
      "Halo Admin Robux Rockstar.Store, saya mau Top Up Robux:",
      `• Jumlah: ${info.qty.toLocaleString("id-ID")} Robux (R$)`,
      `• Total Pembayaran: Rp ${info.total.toLocaleString("id-ID")}`,
      `• Username Roblox: ${finalUser}`,
      "",
      "Mohon info metode pembayaran & prosesnya ya min!",
    ];
    window.open(
      `https://wa.me/${ROBUX_ADMIN_WA}?text=${encodeURIComponent(lines.join("\n"))}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="rbx-studio-wrap">
      <section className="rbx-intro-card" aria-label="Info Robux Username Rockstar.Store">
        <div className="rbx-intro-head">
          <img src="/ROBUX.webp" alt="Robux" width={42} height={42} loading="eager" decoding="async" />
          <div>
            <h3>
              Robux <span>Username</span>
            </h3>
            <div className="rbx-intro-tags">
              <span>⚡ Tanpa Login &amp; Password</span>
              <span>🔥 Hemat Beli &ge;1.000 R$</span>
            </div>
          </div>
        </div>
        <p className="rbx-intro-desc">
          Robux dikirim langsung ke username Roblox-mu lewat fitur Send Robux resmi Rockstar.Store.{" "}
          <b>Tanpa gamepass, tanpa login, tanpa password.</b>
        </p>
        <ol className="rbx-intro-steps">
          <li>
            <span>1.</span> Pilih jumlah Robux (mulai 50 R$ sampai 10.000 R$ — beli 1.000 R$ ke atas otomatis lebih hemat)
          </li>
          <li>
            <span>2.</span> Masukkan username Roblox kamu (bukan display name) hingga muncul foto avatar &amp; centang hijau ✓
          </li>
          <li>
            <span>3.</span> Klik Order via WA Admin Robux, bayar (QRIS / DANA / GoPay / Bank / MYR) — admin langsung kirim ke akunmu!
          </li>
        </ol>
      </section>

      <section className="rbx-age-notice rbx-age-standalone" role="note" aria-label="Himbauan penerimaan Robux">
        <div className="rbx-age-head">
          <span className="rbx-age-shield" aria-hidden="true">🛡️</span>
          <strong>Akunmu harus bisa menerima Robux</strong>
        </div>
        <p>Akun wajib verifikasi usia 18+. Kalau usia akun di bawah 18, wajib tertaut email parental.</p>
      </section>

      <section className="rbx-card" aria-label="Kalkulator dan Order Top Up Robux">
        <div className="rbx-step-head">
          <span className="rbx-step-num">1</span>
          <span className="rbx-sec-label" style={{ margin: 0 }}>Pilih Jumlah Robux</span>
        </div>
        <div className="rbx-preset-grid" role="group" aria-label="Pilihan cepat jumlah Robux">
          {PRESETS.map((p) => (
            <button
              key={p.qty}
              type="button"
              className={`rbx-preset-btn${p.qty === info.qty ? " active" : ""}${p.hot ? " is-hot" : ""}`}
              onClick={() => pickQty(p.qty)}
            >
              {p.hot && <span className="rbx-preset-tag">HEMAT 🔥</span>}
              <span className="rbx-preset-rs">R$</span>
              <strong>{p.qty.toLocaleString("id-ID")}</strong>
              <span className="rbx-preset-sub">{p.sub}</span>
            </button>
          ))}
        </div>

        <div className="rbx-dual-row">
          <label className="rbx-box-field" htmlFor="rbxCardQtyInput">
            <span className="rbx-box-prefix">R$</span>
            <input
              id="rbxCardQtyInput"
              type="number"
              inputMode="numeric"
              min="50"
              max="10000"
              step="10"
              value={qtyText}
              onChange={(e) => handleQtyChange(e.target.value)}
              onBlur={handleQtyBlur}
              aria-label="Jumlah Robux"
            />
          </label>
          <div className="rbx-box-field rbx-box-total" aria-live="polite">
            <span className="rbx-box-prefix rbx-prefix-rp">Total</span>
            <strong>Rp {info.total.toLocaleString("id-ID")}</strong>
          </div>
        </div>

        {info.isGrosir && (
          <div className="rbx-rate-live is-grosir">
            🔥 <b>Paket Hemat Aktif!</b> Kamu langsung hemat{" "}
            <b>Rp {info.hemat.toLocaleString("id-ID")}</b> untuk pembelian &ge;1.000 R$.
          </div>
        )}

        <div className="rbx-slider-wrap">
          <input
            className="rbx-slider"
            type="range"
            min="50"
            max="2000"
            step="50"
            value={sliderVal}
            style={{ "--rbx-pct": `${pct.toFixed(1)}%` }}
            onChange={(e) => pickQty(e.target.value)}
            aria-label="Geser jumlah Robux"
          />
          <div className="rbx-slider-marks">
            <span>50 R$</span>
            <span className="rbx-mark-mid">1.000 R$ (Hemat 🔥)</span>
            <span>2.000 R$</span>
          </div>
          <p className="rbx-small-note">
            *Minimal 50 R$, bisa ketik manual hingga 10.000 R$. Beli 1.000 R$ ke atas otomatis lebih hemat.
          </p>
        </div>

        <div className="rbx-user-sec">
          <div className="rbx-step-head">
            <span className="rbx-step-num">2</span>
            <label className="rbx-sec-label" htmlFor="rbxCardUsername" style={{ margin: 0 }}>
              Masukkan Username Roblox <span className="rbx-req">*</span>
            </label>
          </div>
          <input
            id="rbxCardUsername"
            className="rbx-text-input"
            type="text"
            maxLength={25}
            autoComplete="username"
            placeholder="Contoh: SuperFuryyy"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setErrMsg("");
            }}
          />
          <p className="rbx-small-note">
            Catatan: tulis <b>username</b> (yang ada tanda @ di profil Roblox), bukan display name — tanpa tanda @.
          </p>

          <div className="rbx-user-status-wrap" aria-live="polite">
            {lookupState === "loading" && (
              <div className="rbx-user-card is-loading">
                <span className="rbx-user-spin" aria-hidden="true">⏳</span>
                <div className="rbx-user-meta">
                  <strong>Mencari akun Roblox...</strong>
                  <span>Mohon tunggu sebentar</span>
                </div>
              </div>
            )}
            {lookupState === "found" && verifiedUser && (
              <div className="rbx-user-card is-found">
                {verifiedUser.avatarUrl ? (
                  <img
                    className="rbx-user-ava"
                    src={verifiedUser.avatarUrl}
                    alt={verifiedUser.username}
                    width={46}
                    height={46}
                    decoding="async"
                  />
                ) : (
                  <div className="rbx-user-ava rbx-user-ava-fb">👤</div>
                )}
                <div className="rbx-user-meta">
                  <strong>{verifiedUser.username}</strong>
                  <span className="rbx-user-ok-txt">Username ditemukan</span>
                </div>
                <span className="rbx-user-check" aria-hidden="true">✓</span>
              </div>
            )}
            {lookupState === "notfound" && (
              <div className="rbx-user-card is-notfound">
                <span className="rbx-user-spin" aria-hidden="true">❌</span>
                <div className="rbx-user-meta">
                  <strong>Username tidak ditemukan</strong>
                  <span>Pastikan pakai username (diawali @), bukan display name.</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="rbx-warn-box">
          ⚠️ Cek limit maksimal penerimaan Robux di akun kamu: buka <b>Settings → Account Info</b> → pastikan batas penerimaan cukup untuk jumlah yang dibeli.
        </div>

        <div className="rbx-help-box">
          <div className="rbx-help-info">
            <strong>💬 Bingung cara order atau mau tanya stok Robux?</strong>
            <span>
              Hubungi langsung <b>WA Admin Robux: {ROBUX_ADMIN_DISPLAY} (+62 831-1490-0053)</b>
            </span>
          </div>
          <a
            className="rbx-help-wa"
            href={`https://wa.me/${ROBUX_ADMIN_WA}?text=${encodeURIComponent(
              "Halo Admin Robux Rockstar.Store, saya masih bingung & mau tanya seputar Top Up Robux."
            )}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            💬 Chat Admin Robux
          </a>
        </div>

        {errMsg && (
          <div className="rbx-err-box" role="alert">
            ⚠️ {errMsg}
          </div>
        )}

        <div className="rbx-footer-pay">
          <div className="rbx-step-head" style={{ marginBottom: "10px" }}>
            <span className="rbx-step-num">3</span>
            <span className="rbx-sec-label" style={{ margin: 0 }}>Cek Total &amp; Klik Order</span>
          </div>
          <div className="rbx-pay-summary">
            <div className="rbx-pay-left">
              <span className="rbx-pay-lbl">Total Pembayaran</span>
              <small>
                {info.qty.toLocaleString("id-ID")} Robux (R$)
                {info.isGrosir ? " • Paket Hemat 🔥" : ""}
              </small>
            </div>
            <div className="rbx-pay-right">
              {info.hemat > 0 && (
                <s className="rbx-pay-coret">Rp {info.normalTotal.toLocaleString("id-ID")}</s>
              )}
              <strong className="rbx-pay-total">Rp {info.total.toLocaleString("id-ID")}</strong>
            </div>
          </div>
          <div className="rbx-pay-acts" style={{ gridTemplateColumns: "1fr" }}>
            <button type="button" className="rbx-btn-order" onClick={handleOrder}>
              ⚡ Lanjutkan Order via WA Admin Robux
            </button>
          </div>
          <div className="rbx-trust-strip">
            <span>🔒 Legal &amp; Aman</span>
            <span>⚡ Proses Kilat</span>
            <span>💳 QRIS / DANA / GoPay / Bank / MYR</span>
          </div>
        </div>
      </section>

      <section className="rbx-gp-card" aria-label="Beli Gamepass All Map Roblox">
        <div className="rbx-gp-head">
          <span className="rbx-gp-badge">🎮 GAMEPASS ALL MAP ROBLOX</span>
          <h3>Mau Beli Gamepass Map Favoritmu?</h3>
          <p>
            Terima order Gamepass untuk <b>SEMUA MAP ROBLOX</b>! Tinggal chat Admin Robux sebutkan nama map, nama Gamepass, dan username kamu.
          </p>
        </div>
        <div className="rbx-gp-maps">
          <span>🍍 Blox Fruits</span>
          <span>🧠 Steal a Brainrot</span>
          <span>🌱 Grow a Garden</span>
          <span>🎣 Fisch</span>
          <span>🏠 Brookhaven</span>
          <span>✨ Semua Map Lainnya</span>
        </div>
        <div className="rbx-gp-foot">
          <div className="rbx-gp-num">
            📱 WA Admin Robux: <b>{ROBUX_ADMIN_DISPLAY} (+62 831-1490-0053)</b>
          </div>
          <a
            className="rbx-gp-btn"
            href={`https://wa.me/${ROBUX_ADMIN_WA}?text=${encodeURIComponent(GAMEPASS_WA_TEXT)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            🎮 Chat Admin Robux — Beli Gamepass All Map →
          </a>
        </div>
      </section>

      <section className="rbx-guide-card" aria-label="Panduan dan FAQ Cara Order Robux">
        <h3 className="rbx-guide-title">📖 Cara Order Robux (Gampang Banget — 4 Langkah!)</h3>
        <div className="rbx-guide-grid">
          <div className="rbx-guide-step">
            <b>1. Pilih Jumlah Robux</b>
            <p>Klik kotak angka (50 – 1.000 R$), geser garis kuning, atau ketik sendiri jumlah Robux yang kamu mau.</p>
          </div>
          <div className="rbx-guide-step">
            <b>2. Tulis Username Roblox</b>
            <p>Ketik username asli kamu (yang pakai @ di profil), lalu tunggu sampai foto avatar &amp; centang hijau <b>Username ditemukan ✓</b> muncul.</p>
          </div>
          <div className="rbx-guide-step">
            <b>3. Klik Tombol Order</b>
            <p>Tekan tombol kuning <b>Lanjutkan Order via WA Admin</b>. Chat WhatsApp ke Admin Robux otomatis terisi rapi — tinggal kirim!</p>
          </div>
          <div className="rbx-guide-step">
            <b>4. Bayar &amp; Robux Masuk</b>
            <p>Bayar lewat QRIS, DANA, GoPay, OVO, ShopeePay, Bank, atau MYR, kirim bukti transfer, lalu Admin Robux langsung proses!</p>
          </div>
        </div>

        <h3 className="rbx-guide-title" style={{ marginTop: "18px" }}>❓ FAQ Cara Order (Biar Makin Paham)</h3>
        <div className="rbx-faq-list">
          {GUIDE_FAQS.map((f, idx) => (
            <details className="rbx-faq-item" key={idx}>
              <summary>{f.q}</summary>
              <div className="rbx-faq-ans">{f.a}</div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
