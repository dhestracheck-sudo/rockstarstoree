import { useState, useEffect, useRef } from "react";

const ROBUX_ADMIN_WA = "6283114900053";
const ROBUX_ADMIN_DISPLAY = "0831-1490-0053";
const PRESETS = [50, 100, 200, 300, 500, 1000];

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
  const [lookupState, setLookupState] = useState("idle"); // idle | loading | found | notfound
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
    <section className="rbx-studio-wrap" aria-label="Kalkulator dan Order Top Up Robux">
      <div className="rbx-card">
        <div className="rbx-sec-label">Pilih Jumlah</div>
        <div className="rbx-preset-grid" role="group" aria-label="Pilihan cepat jumlah Robux">
          {PRESETS.map((v) => (
            <button
              key={v}
              type="button"
              className={`rbx-preset-btn${v === info.qty ? " active" : ""}${v >= 1000 ? " is-hot" : ""}`}
              onClick={() => pickQty(v)}
            >
              {v >= 1000 && <span className="rbx-preset-tag">HEMAT 🔥</span>}
              <span className="rbx-preset-rs">R$</span>
              <strong>{v.toLocaleString("id-ID")}</strong>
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
            <span className="rbx-box-prefix rbx-prefix-rp">Rp</span>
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
            <span className="rbx-mark-mid">1.000 R$ (Hemat)</span>
            <span>2.000 R$</span>
          </div>
          <p className="rbx-small-note">
            *Minimal pembelian 50 R$, bisa ketik manual hingga 10.000 R$. Beli 1.000 R$ ke atas
            otomatis lebih hemat.
          </p>
        </div>

        <div className="rbx-user-sec">
          <label className="rbx-sec-label" htmlFor="rbxCardUsername">
            Username Roblox <span className="rbx-req">*</span>
          </label>
          <input
            id="rbxCardUsername"
            className="rbx-text-input"
            type="text"
            maxLength={25}
            autoComplete="username"
            placeholder="Masukkan username Roblox"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setErrMsg("");
            }}
          />
          <p className="rbx-small-note">
            Catatan: username, bukan display name — yang di profil diawali @ tanpa tanda @-nya.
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
          ⚠️ Silakan cek limit maksimal penerimaan Robux di akun kamu: buka{" "}
          <b>Settings → Account Info</b> → pastikan batas penerimaan cukup untuk jumlah yang dibeli.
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
        </div>
      </div>
    </section>
  );
}
