const SHEET_URL = "https://script.google.com/macros/s/AKfycbxFQEIeLqMYXC6tN7SG8i5Un7FDM_QgEJ7-Y78uihxjHBfC01TvyEk082nKzG5y5aip/exec";
const TEKS_SHEET = "Info";
const TEKS_NAME = "INFO_TEKS";
// Supabase (sumber data utama pengganti Sheet)
const SB_URL = "https://mvzlmjgfctdxnjxveuoo.supabase.co";
const SB_KEY = "sb_publishable_ZJIbLAyJKztU0Z14ZyQpGA_9_QooXth";
function sbTable(sheet){
  sheet = String(sheet || "").toLowerCase();
  if(sheet === "akun") return "akun";
  if(sheet === "info") return "info";
  if(sheet === "topup") return "topup";
  if(sheet === "joki") return "joki";
  return "brainrot";
}
function sbCol(col){
  if(col === 1 || col === "1") return "name";
  if(col === 2 || col === "2") return "price";
  if(col === 3 || col === "3") return "stock";
  var k = String(col == null ? "" : col).trim().toLowerCase();
  return ["name","kategori","price","coret","deskripsi","stock","soldout","image","sold","dilihat"].indexOf(k) !== -1 ? k : "";
}
function sbH(extra){
  var h = { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" };
  if(extra) for(var k in extra) h[k] = extra[k];
  return h;
}
function sbList(sheet){
  return fetch(SB_URL + "/rest/v1/" + sbTable(sheet) + "?select=*&order=urutan", { headers: sbH(), cache: "no-store" })
    .then(r => r.json()).then(a => Array.isArray(a) ? a : []).catch(() => []);
}
function b64ToBlob(b64, mime){
  var bin = atob(b64), n = bin.length, u8 = new Uint8Array(n);
  for(var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: mime || "image/jpeg" });
}
function safeName(s){ return String(s || "foto").replace(/[^\w.\-]+/g, "_").slice(0, 80); }
function makeThumb(blob, maxEdge, quality){
  maxEdge = Number(maxEdge) > 0 ? Number(maxEdge) : 720;
  quality = Number(quality) > 0 ? Number(quality) : 0.82;
  return new Promise(resolve => {
    try {
      const url = URL.createObjectURL(blob);
      const im = new Image();
      im.onload = () => {
        try {
          URL.revokeObjectURL(url);
          const w0 = im.naturalWidth || 1, h0 = im.naturalHeight || 1;
          const longEdge = Math.max(w0, h0), shortEdge = Math.min(w0, h0);
          // Jaga sisi terpendek >= 420px (maks sisi panjang 720-820px): >2.3x Retina tajam di HP & hemat ~35% ruang/egress Supabase gratis
          const scLong = maxEdge / longEdge;
          const scShort = shortEdge > 0 ? Math.min(1, 420 / shortEdge) : scLong;
          const sc = Math.min(1, Math.max(scLong, Math.min(scShort, 820 / longEdge)));
          const cv = document.createElement("canvas");
          cv.width = Math.max(1, Math.round(w0 * sc));
          cv.height = Math.max(1, Math.round(h0 * sc));
          const ctx = cv.getContext("2d");
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(im, 0, 0, cv.width, cv.height);
          cv.toBlob(b => resolve(b || null), "image/webp", quality);
        } catch(e){ resolve(null); }
      };
      im.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      im.src = url;
    } catch(e){ resolve(null); }
  });
}
function makeTinyThumb(blob){
  // Crop kotak 180x180 center-cover WebP q78 (~4-6 KB): >2.6x Retina tajam di Hot Product/Keranjang & super hemat Supabase gratis
  return new Promise(resolve => {
    try {
      const url = URL.createObjectURL(blob);
      const im = new Image();
      im.onload = () => {
        try {
          URL.revokeObjectURL(url);
          const w0 = im.naturalWidth || 1, h0 = im.naturalHeight || 1;
          const side = Math.min(w0, h0);
          const sx = Math.floor((w0 - side) / 2);
          const sy = Math.floor((h0 - side) / 2);
          const out = Math.min(180, side);
          const cv = document.createElement("canvas");
          cv.width = Math.max(1, out);
          cv.height = Math.max(1, out);
          const ctx = cv.getContext("2d");
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(im, sx, sy, side, side, 0, 0, cv.width, cv.height);
          cv.toBlob(b => resolve(b || null), "image/webp", 0.78);
        } catch(e){ resolve(null); }
      };
      im.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      im.src = url;
    } catch(e){ resolve(null); }
  });
}
function extractSupabaseFotoPath(rawUrl){
  try {
    const u = new URL(String(rawUrl || "").trim());
    const prefix = "/storage/v1/object/public/foto/";
    if(u.origin !== new URL(SB_URL).origin || u.pathname.indexOf(prefix) !== 0) return "";
    const p = decodeURIComponent(u.pathname.slice(prefix.length)).replace(/^\/+/, "");
    return p.replace(/^(?:thumb_|tiny_)/, "");
  } catch(e){ return ""; }
}
function purgeSupabaseStorageUrls(urls, excludeItemName){
  // Auto-hapus file yatim (full + thumb_ + tiny_) di Supabase Storage agar ruang 1 GB gratis tidak penuh oleh foto bekas hapus
  try {
    const arr = Array.isArray(urls) ? urls : [urls];
    const exSet = new Set((Array.isArray(excludeItemName) ? excludeItemName : [excludeItemName]).map(x => String(x || "").trim()).filter(Boolean));
    const stillUsed = new Set();
    if(typeof ALL_ITEMS !== "undefined" && Array.isArray(ALL_ITEMS)){
      ALL_ITEMS.forEach(it => {
        if(!it || exSet.has(String(it.name || "").trim())) return;
        String(it.image || "").split("|").forEach(u => {
          const p = extractSupabaseFotoPath(u);
          if(p) stillUsed.add(p);
        });
      });
    }
    const prefixes = [];
    arr.forEach(u => {
      const p = extractSupabaseFotoPath(u);
      if(!p || stillUsed.has(p)) return;
      prefixes.push(p, "thumb_" + p, "tiny_" + p);
    });
    if(!prefixes.length) return Promise.resolve();
    return fetch(SB_URL + "/storage/v1/object/foto", {
      method: "DELETE",
      headers: sbH(),
      body: JSON.stringify({ prefixes: Array.from(new Set(prefixes)) })
    }).catch(() => {});
  } catch(e){ return Promise.resolve(); }
}
const ADMIN_V = "v2026.11.28-PRO";
document.getElementById("adminV").textContent = "(" + ADMIN_V + ")";

function adminImgVariant(url, prefix){
  const u = String(url || "").trim();
  if(!u) return "";
  const m = u.match(/^(.*\/storage\/v1\/object\/public\/foto\/)(?:thumb_|tiny_)?([^/?#]+)([?#].*)?$/i);
  if(!m) return u;
  return m[1] + prefix + "_" + m[2] + (m[3] || "");
}
function adminTinyImg(url){ return adminImgVariant(url, "tiny"); }
function adminThumbImg(url){ return adminImgVariant(url, "thumb"); }

function notifyToast(msg, type){
  if(typeof window.showAdminToast === "function") window.showAdminToast(msg, type);
}

function CURSHEET(){
  const s = document.getElementById("sheetSel");
  return (s && s.value) ? s.value : "Brainrot";
}

function show_(id){
  const el = document.getElementById(id);
  if(el) el.style.display = "block";
}

/* tinggi bar Tab Sheet + nav lengket (biar konten anchor tidak ketutup) */
const ADMIN_SESSION_PIN_KEY = "rs_admin_unlocked_pin_v1";
function stickSync(){
  var sb = document.getElementById("sheetBar");
  var mn = document.getElementById("miniNav");
  var bh = sb ? (sb.offsetHeight || 0) : 0;
  var nh = mn ? (mn.offsetHeight || 0) : 0;
  document.documentElement.style.setProperty("--barh", bh + "px");
  document.documentElement.style.setProperty("--stickh", (bh + nh) + "px");
}
window.addEventListener("resize", stickSync);

async function unlock(isAutoRestore){
  const pinEl = document.getElementById("pinInput");
  const errEl = document.getElementById("pinError");
  const btn = document.getElementById("unlockBtn");
  const val = String(pinEl ? pinEl.value : "").trim();
  if(!val){
    if(errEl) errEl.textContent = "Masukkan PIN terlebih dahulu.";
    if(pinEl) pinEl.focus();
    return;
  }
  if(btn){ btn.disabled = true; btn.textContent = "Memeriksa PIN..."; }
  if(errEl) errEl.textContent = "";
  try {
    const resp = await fetch("/api/admin-auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: val }),
      cache: "no-store"
    });
    const data = await resp.json().catch(() => ({ ok: false }));
    if(resp.ok && data && data.ok){
      try { sessionStorage.setItem(ADMIN_SESSION_PIN_KEY, val); } catch(_){}
      const pinCard = document.getElementById("pinCard");
      if(pinCard) pinCard.style.display = "none";
      const ab = document.getElementById("analTopBtn");
      if(ab) ab.style.display = "inline-flex";
      const lb = document.getElementById("lockAdminBtn");
      if(lb) lb.style.display = "inline-flex";
      const sb = document.getElementById("sheetBar");
      if(sb) sb.style.display = "flex";
      const ws = document.getElementById("adminWorkspace");
      if(ws) ws.style.display = "block";
      stickSync();
      loadItems();
      let curTab = "produk";
      try { curTab = sessionStorage.getItem("rs_admin_active_tab_v1") || "produk"; } catch(_){}
      if(typeof window.openAdminTab === "function") window.openAdminTab(curTab);
      if(!isAutoRestore) notifyToast("🔓 Panel Admin terbuka!", "ok");
    } else {
      if(isAutoRestore){
        try { sessionStorage.removeItem(ADMIN_SESSION_PIN_KEY); } catch(_){}
        if(pinEl) pinEl.value = "";
      } else {
        if(errEl) errEl.textContent = (data && data.error) || "PIN salah. Coba lagi.";
        if(pinEl){ pinEl.focus(); pinEl.select(); }
      }
    }
  } catch(e){
    if(errEl) errEl.textContent = "Gagal menghubungi server verifikasi. Cek koneksi.";
  } finally {
    if(btn){ btn.disabled = false; btn.textContent = "Buka Panel"; }
  }
}

function lockAdmin(){
  try { sessionStorage.removeItem(ADMIN_SESSION_PIN_KEY); } catch(_){}
  if(typeof window.resetAdminLazyCache === "function") window.resetAdminLazyCache();
  const pinEl = document.getElementById("pinInput");
  if(pinEl) pinEl.value = "";
  const errEl = document.getElementById("pinError");
  if(errEl) errEl.textContent = "";
  const ws = document.getElementById("adminWorkspace"); if(ws) ws.style.display = "none";
  const sb = document.getElementById("sheetBar"); if(sb) sb.style.display = "none";
  const ab = document.getElementById("analTopBtn"); if(ab) ab.style.display = "none";
  const lb = document.getElementById("lockAdminBtn"); if(lb) lb.style.display = "none";
  const pc = document.getElementById("pinCard"); if(pc) pc.style.display = "block";
  if(pinEl) pinEl.focus();
}

/* ===== brankas data akun (PIN-gated, pengunjung tidak bisa baca) ===== */
let AKUN_ROWS = [];
function pinH(extra){
  const h = sbH(extra);
  h["x-admin-pin"] = document.getElementById("pinInput").value || "";
  return h;
}
function loadAkunProds(){
  sbList("Akun").then(function(arr){
    try {
      const sel = document.getElementById("akunProdSel");
      sel.innerHTML = "";
      const have = {};
      (arr || []).forEach(function(o){
        const nm = String(o.name || "").trim();
        if(!nm || nm.indexOf("CAT:") === 0) return;
        have[nm] = true;
        const op = document.createElement("option");
        op.value = nm; op.textContent = nm.slice(0, 70);
        sel.appendChild(op);
      });
      // Brankas bisa berisi nama produk lama (habis rename) — tetap tampilkan biar sandi tidak "hilang"
      fetch(SB_URL + "/rest/v1/akun_data?select=product", { headers: pinH() })
        .then(r => r.json()).then(function(br){
          try {
            const seen = {};
            (br || []).forEach(function(o){
              const nm = String(o.product || "").trim();
              if(!nm || have[nm] || seen[nm]) return;
              seen[nm] = true; have[nm] = true;
              const op = document.createElement("option");
              op.value = nm; op.textContent = nm.slice(0, 60) + " ⚠️";
              sel.appendChild(op);
            });
          } catch(e) {}
          loadAkunData();
          loadAkunRekap();
        }).catch(function(){ loadAkunData(); loadAkunRekap(); });
    } catch(e) {}
  });
}
function loadAkunData(){
  const prod = document.getElementById("akunProdSel").value;
  const box = document.getElementById("akunDataList");
  const cnt = document.getElementById("akunCount");
  if(!prod){ box.innerHTML = ""; cnt.textContent = ""; return; }
  box.innerHTML = '<p class="hint">Memuat...</p>';
  fetch(SB_URL + "/rest/v1/akun_data?select=*&product=eq." + encodeURIComponent(prod) + "&order=id", { headers: pinH() })
  .then(r => r.json()).then(function(arr){
    try {
      AKUN_ROWS = Array.isArray(arr) ? arr : [];
      const readyRows = AKUN_ROWS.filter(o => String(o.status) === "ready");
      const soldRows = AKUN_ROWS.filter(o => String(o.status) === "sold");
      const trashRows = AKUN_ROWS.filter(o => String(o.status) === "hapus");
      const modalReady = readyRows.reduce((s, o) => s + (Number(o.modal) || 0), 0);
      cnt.innerHTML = "READY: <b style='color:var(--green);'>" + readyRows.length + "</b> • SOLD: <b>" + soldRows.length + "</b> • 💰 modal tertanam: <b>Rp " + modalReady.toLocaleString("id-ID") + "</b> (stok produk ikut angka READY)";
      const live = readyRows.concat(soldRows);
      let h = "";
      if(!live.length) h += '<p class="hint">Belum ada data aktif. Tambahkan di atas.</p>';
      h += live.map(function(o){
        const st = String(o.status);
        const col = st === "ready" ? "var(--green)" : "var(--mut)";
        return '<div class="arow">' +
          '<div class="ainfo"><b>#' + o.id + '</b> <span style="color:' + col + ';font-weight:700;">' + escAkun(st.toUpperCase()) + '</span><br>' +
          '<span>ID: ' + escAkun(o.akun_id) + '</span><br>' +
          '<span>PW: <span id="pw-' + o.id + '">•••</span> <a href="javascript:void(0)" onclick="togglePw(' + o.id + ')" style="color:var(--blue2);">👁</a></span><br>' +
          '<span style="color:var(--mut);">Modal: Rp ' + (Number(o.modal) || 0).toLocaleString("id-ID") + '</span></div>' +
          '<button onclick="delAkunData(' + o.id + ')" class="danger">Hapus</button></div>';
      }).join("");
      h += '<button onclick="document.getElementById(\'akunTrash\').style.display=(document.getElementById(\'akunTrash\').style.display===\'none\'?\'block\':\'none\')" class="ghost">🗑️ Sampah (' + trashRows.length + ')</button>';
      h += '<div id="akunTrash" style="display:none;">';
      if(!trashRows.length) h += '<p class="hint">Sampah kosong.</p>';
      h += trashRows.map(function(o){
        return '<div class="arow" style="opacity:.85;">' +
          '<div class="ainfo"><b>#' + o.id + '</b> <span style="color:var(--red);font-weight:700;">HAPUS</span><br>' +
          '<span>ID: ' + escAkun(o.akun_id) + '</span><br>' +
          '<span>PW: <span id="pw-' + o.id + '">•••</span> <a href="javascript:void(0)" onclick="togglePw(' + o.id + ')" style="color:var(--blue2);">👁</a></span><br>' +
          '<span style="color:var(--mut);">Modal: Rp ' + (Number(o.modal) || 0).toLocaleString("id-ID") + '</span></div>' +
          '<div class="abtn"><button onclick="restoreAkunData(' + o.id + ')" class="succ">↩️ Balikin</button>' +
          '<button onclick="purgeAkunData(' + o.id + ')" class="danger">🔥 Hapus permanen</button></div></div>';
      }).join("") + '</div>';
      box.innerHTML = h;
    } catch(e){ box.innerHTML = '<span class="err">Gagal tampilkan.</span>'; }
  }).catch(function(){ box.innerHTML = '<span class="err">Gagal ambil (cek PIN/koneksi).</span>'; });
}
function escAkun(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function loadAkunRekap(){
  const box = document.getElementById("akunRekap");
  box.innerHTML = '<p class="hint">Memuat...</p>';
  fetch(SB_URL + "/rest/v1/akun_data?select=product,status,modal", { headers: pinH() })
  .then(r => r.json()).then(function(arr){
    try {
      const m = {};
      (arr || []).forEach(function(o){
        const p = String(o.product || "").trim() || "-";
        if(!m[p]) m[p] = { ready: 0, sold: 0, hapus: 0, modal: 0 };
        const st = String(o.status);
        if(st === "ready"){ m[p].ready++; m[p].modal += Number(o.modal) || 0; }
        else if(st === "sold") m[p].sold++;
        else m[p].hapus++;
      });
      const keys = Object.keys(m).sort();
      if(!keys.length){ box.innerHTML = '<p class="hint">Brankas kosong.</p>'; return; }
      box.innerHTML = keys.map(function(p){
        return '<div class="arow">' +
          '<div class="ainfo"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escAkun(p).slice(0, 50) + '</div>' +
          '<div style="color:var(--mut);font-size:12px;">💰 modal tertanam: Rp ' + m[p].modal.toLocaleString("id-ID") + (m[p].hapus ? ' • 🗑️ ' + m[p].hapus : '') + '</div></div>' +
          '<span style="color:var(--green);font-weight:700;white-space:nowrap;">READY ' + m[p].ready + '</span>' +
          '<span style="color:var(--mut);white-space:nowrap;">SOLD ' + m[p].sold + '</span>' +
          '<button onclick="akunRekapPilih(\'' + p.replace(/\\/g, "\\\\").replace(/'/g, "\\'") + '\')">Buka</button></div>';
      }).join("");
    } catch(e){ box.innerHTML = '<span class="err">Gagal hitung.</span>'; }
  }).catch(function(){ box.innerHTML = '<span class="err">Gagal ambil.</span>'; });
}
function akunRekapPilih(p){
  const sel = document.getElementById("akunProdSel");
  if(!Array.from(sel.options).some(function(o){ return o.value === p; })){
    const op = document.createElement("option");
    op.value = p; op.textContent = String(p).slice(0, 60) + " ⚠️";
    sel.appendChild(op);
  }
  sel.value = p;
  loadAkunData();
}
function togglePw(id){
  const o = AKUN_ROWS.find(x => x.id === id);
  const el = document.getElementById("pw-" + id);
  if(!o || !el) return;
  el.textContent = (el.textContent === "•••") ? String(o.akun_pw) : "•••";
}
function addAkunData(){
  const prod = document.getElementById("akunProdSel").value;
  const aid = document.getElementById("akunIdInput").value.trim();
  const apw = document.getElementById("akunPwInput").value.trim();
  const amodal = Number(document.getElementById("akunModalInput").value) || 0;
  const st = document.getElementById("statusAkun");
  if(!prod){ st.innerHTML = '<span class="err">Pilih produk dulu.</span>'; return; }
  if(!aid || !apw){ st.innerHTML = '<span class="err">Isi ID + password.</span>'; return; }
  st.textContent = "Menyimpan...";
  fetch(SB_URL + "/rest/v1/akun_data", {
    method: "POST", headers: pinH({ Prefer: "return=representation" }),
    body: JSON.stringify({ product: prod, akun_id: aid, akun_pw: apw, modal: amodal, status: "ready" })
  }).then(r => r.json()).then(function(a){
    if(Array.isArray(a) && a.length){
      st.innerHTML = '<span class="ok">✅ Tersimpan! Stok produk +1 otomatis.</span>';
      document.getElementById("akunIdInput").value = "";
      document.getElementById("akunPwInput").value = "";
      document.getElementById("akunModalInput").value = "";
      if(typeof window.onProductRestoredReadyForIg === "function") window.onProductRestoredReadyForIg(prod);
      loadAkunData();
      loadAkunRekap();
    } else st.innerHTML = '<span class="err">Gagal simpan.</span>';
  }).catch(function(){ st.innerHTML = '<span class="err">Gagal kirim, cek koneksi.</span>'; });
}
function delAkunData(id){
  if(!confirm("Pindahkan data #" + id + " ke sampah? (bisa dibalikin)")) return;
  const prod = document.getElementById("akunProdSel")?.value || "";
  const wasReady = AKUN_ROWS.some(x => x.id === id && String(x.status) === "ready");
  const remReady = AKUN_ROWS.filter(x => x.id !== id && String(x.status) === "ready").length;
  fetch(SB_URL + "/rest/v1/akun_data?id=eq." + id, {
    method: "PATCH", headers: pinH(), body: JSON.stringify({ status: "hapus" })
  })
  .then(function(){
    if(prod && wasReady && remReady === 0 && typeof window.onProductMarkedSoldForIg === "function"){
      window.onProductMarkedSoldForIg(prod);
    }
    loadAkunData(); loadAkunRekap();
  })
  .catch(function(){ alert("Gagal hapus."); });
}
function restoreAkunData(id){
  const prod = document.getElementById("akunProdSel")?.value || "";
  fetch(SB_URL + "/rest/v1/akun_data?id=eq." + id, {
    method: "PATCH", headers: pinH(), body: JSON.stringify({ status: "ready", order_id: null })
  })
  .then(function(){
    if(prod && typeof window.onProductRestoredReadyForIg === "function"){
      window.onProductRestoredReadyForIg(prod);
    }
    loadAkunData(); loadAkunRekap();
  })
  .catch(function(){ alert("Gagal kembalikan."); });
}
function purgeAkunData(id){
  if(!confirm("HAPUS PERMANEN data #" + id + "? ID/PW hilang selamanya!")) return;
  if(!confirm("Yakin? Tidak bisa dibatalkan.")) return;
  fetch(SB_URL + "/rest/v1/akun_data?id=eq." + id, { method: "DELETE", headers: pinH() })
  .then(function(){ loadAkunData(); loadAkunRekap(); })
  .catch(function(){ alert("Gagal hapus."); });
}

let ALL_ITEMS = [];

// Foto bawaan dari kode web (dipakai kalau kolom image Sheet masih kosong).
// Dibuat otomatis dari index.html — jangan edit manual.
const FALLBACK_IMG_MAP = {"KOTAK GULUNG UNTUK BRAINROT - 1 BRAINROT RANDOM LV MAX  500SX+/S(TERGANTUNG)": "ROLL CASE BRAINROT MECHA CERBERUS 40SX.webp", "KOTAK GULUNG UNTUK BRAINROT - 1 BRAINROT RANDOM LV MAX  1SP+/S(TERGANTUNG)": "ROLL CASE BRAINROT 1SP RANDOM BRAINROT.webp", "block keberuntungan ledakan daya - 1 BRAINROT RANDOM ILAHI TDC/s+": "BLOCK KEBERUNTUNGAN LEDAKAN DAYA TDC.webp", "block keberuntungan ledakan daya - 1 BRAINROT RANDOM OMEGA QADC/s+": "BLOCK KEBERUNTUNGAN LEDAKAN DAYA QADC.webp", "Grow A Garden 2 - DAPAT 1 STAR FRUIT SEED": "GAG2 SEED STRAFRUIT.webp", "Grow A Garden 2 - DAPAT 1 SUN BLOOM SEED": "GAG2 SUN BLOOM SEED.webp", "Grow A Garden 2 - DAPAT 4 MOON BLOOM SEED (PROMO TERBATAS)": "GAG2 SEED MOON BLOOM.webp", "Grow A Garden 2 - DAPAT 4 HYPNO BLOOM SEED (PROMO TERBATAS)": "GAG 2 HYPO BLOOM.webp", "Grow A Garden 2 - DAPAT 2 DRAGON BRETH SEED": "GAG 2 DRAGON BRETH SEED.webp", "Grow A Garden 2 - DAPAT 4 VENOM SEED": "GAG2 VENOM SEED.webp", "Grow A Garden 2 - DAPAT 3 GHOST PAPER SEED": "gag 2 ghost paper seed .webp", "Grow A Garden 2 - DAPAT 2 VENUS FLY TRAP SEED": "GAG 2 VENUS FLY TRAP.webp", "Grow A Garden 2 - DAPAT 1 PET BALD EAGLE (MYTIC)": "GAG2 BALD EAGLE.webp", "Grow A Garden 2 - DAPAT 1 PET UNICORN (MYTIC)": "GAG2 UNICORN.webp|GAG2 UNICORN SKILL.webp", "Grow A Garden 2 - DAPAT 1 PET BEAR (MYTIC)": "GAG 2 BEAR PET.webp", "Grow A Garden 2 - DAPAT 1 DRAGONFLY (MYTIC)": "GAG2 DRAGONFLY.webp|GAG2 DRAGONFLY SKILL.webp", "Grow A Garden 2 - DAPAT 10 MEGA SEED": "GAG2 MEGA SEED.webp", "Grow A Garden 2 - DAPAT 300m sheckless(duit gag2)via buah": "GAG2 9M SHECKLESS.webp", "Grow A Garden 2 - DAPAT 1B sheckless(duit gag2)via buah": "GAG2 9M SHECKLESS.webp", "Grow A Garden 2 - DAPAT 15 SUPER SPRINKLE (GEAR)": "GAG2 SUPER SPRINKLE.webp", "Grow A Garden 2 - DAPAT 15 SUPER WATERING (GEAR)": "GAG 2 SUPER WATERING.webp", "be flash for brainrot - 1 BRAINROT RANDOM 10QI/S": "flash brainrot brainrot random10qi.webp", "be flash for brainrot - 1 GOD ESOK SEKOLA 50%": "flash brainrot esok god 55PERSEN.webp", "build a base and steal - 1 YETI OG(INFERNO) 1B/S": "BUILD AND STEAL BASE YETI INFERNO 1B.webp", "NAIK DAN JATUHKAN BLOCK KEBERUNTUNGAN - 1 BRAINROT MASTODONTIK OMNIVERSE (HACKER) 700SP+/s": "NAIK DAN JATUHKAN BLOCK OMNIVERSE MASTORDENTIK LV MAX 700SP.webp", "NAIK DAN JATUHKAN BLOCK KEBERUNTUNGAN - 1 BRAINROT CAPTAIN MOBY OMNIVERSE (HACKER) 300SP/s": "NAIK DAN JATUHKAN BLOCK OMINVERSE KAPTAIN MOBY LV MAX 300SP.webp", "drill for brainrot - 1 ketupat kepat inf/s(tamat)": "Screenshot 2026-04-18 102335.webp", "drill for brainrot - 2 ketupat kepat inf/s(tamat)": "Screenshot 2026-04-18 102335.webp", "drill for brainrot - 1 MY EXAME 16M/s duit bulan": "DRILL BRAINROT MY EXAME 16M S.webp", "drill for brainrot - 2 NUCLEARO 16M/s duit bulan": "DRILL BRAINROT MY EXAME 16M S.webp", "Swing obby for brainrot - naga sepuh lv 500.000(langsung tamat)": "Screenshot 2026-04-14 055828.webp", "CAPYBARA VS TANAMAN - 1 ANGEL CAPYBARA TITAN 600K DPS": "CAPYBARA VS TANAMAN ANGEL CAPYBARA TITAN 600K DPS.webp", "CAPYBARA VS TANAMAN - 1 SHINIGAMI CAPYBARA TITAN 1.3M DPS": "CAPYBARA VS TANAMAN SHINIGAMI CAPYBARA TITAN 1.3M DPS.webp", "KEKUATAN MENUMBUHKAN LENGAN ANDA - 1 BRAINROT SOVEREIGN RANDOM 500O+/S": "GROW ARM SOVEREIGN RANDOM 3O S.webp", "KEKUATAN MENUMBUHKAN LENGAN ANDA - 1 BRAINROT SOVEREIGN RANDOM 1N+/S": "GROW ARM SVOREGIN RANDOM 1 N.webp", "STEAL A EGG - 1 PET RANDOM 100M/S+": "STEAL A EGG PET RANDOM 100M.webp", "BECOME A BRAINROT - 1 BRAINROT STELLAR RANDOM LV MAX(500)": "BECOME BRAINROT STELLAR RANDOM LV MAX.webp", "BECOME A BRAINROT - UP LV MAX 2 BRAINROT BEBAS": "BECOME A BRAINROT DISPLAY.webp", "di dalam kepala brainrot - 1 ABADI RANDOM 1sp/s+": "INSIDE BRAINROT HEAD ETERHNAL 1SP.webp", "di dalam kepala brainrot - 2 ABADI RANDOM 1sp/s+": "INSIDE BRAINROT HEAD ETERHNAL 1SP.webp", "di dalam kepala brainrot - 1 ABADI RANDOM 1sx/s+": "inside brainrot head abadi 1sx.webp", "di dalam kepala brainrot - 2 ABADI RANDOM 1sx/s+": "inside brainrot head abadi 1sx.webp", "BE MONKEY FOR BRAINROT - DAPAT 1 BRAINROT ALMIGHTY 69 1SXI/S LV MAX": "BE MONKEY 69 1 SX ALGMYTI.webp", "BE MONKEY FOR BRAINROT - DAPAT 2 BRAINROT ALMIGHTY 69 1SXI/S LV MAX": "BE MONKEY 69 1 SX ALGMYTI.webp", "pecahkan tape for brainrot - 1 brainrot RANDOM 1SX+/S": "TAPE BRAINROT 1SX .webp", "pecahkan tape for brainrot - 2 brainrot RANDOM 1SX+/S": "TAPE BRAINROT 1SX .webp", "LEPAR KOIN - DAPAT 10 SUN PALACE (SOVEREIGN) 239 DD TERGANTUNG LUCK UANG": "LEMPAR KOIN TURBIN 500 DC.webp", "LEPAR KOIN - DAPAT 20 SUN PALACE (SOVEREIGN) 239 DD TERGANTUNG LUCK UANG": "LEMPAR KOIN TURBIN 500 DC.webp", "SWING WEB FOR LUCKY BLOCK - 1 BRAINROT ADMIN RANDOM 1QI/S+ TERGANTUNG REBIRTH (LANGSUNG SEPUH)": "SWING WEB BRAINROT ADMIN RANDOM 1QI.webp", "JATUH FOR BRAINROT - 1 BRAINROT RANDOM LV MAX  500N+/S": "FALL FOR BRAINROT ETERNAL RANDOM 3 N.webp", "JATUH FOR BRAINROT - 1 BRAINROT RANDOM LV MAX  1DE+/S": "FALL FOR BRAINROT BRAINROT RANDOM 10N+.webp", "JATUH FOR BRAINROT - 1 BRAINROT TRANSENDENT LV MAX 1UD+/S": "FALL FOR BRAINROT BRAINROT RANDOM 10N+.webp", "BRAIN BLAST FOR LUCKY BLOCK - 1 BRAINROT RANDOM EMPEREYAN 40 QA+/S(TERGANTUNG REBIRTH) LV MAX": "BRAINBLAST EMPERAYAEN 40QA+.webp", "BRAIN BLAST FOR LUCKY BLOCK - 2 BRAINROT RANDOM EMPEREYAN 40 QA+/S(TERGANTUNG REBIRTH) LV MAX": "BRAINBLAST EMPERAYAEN 40QA+.webp", "MINE PER KLICK - DAPAT 15 BATU 1 B": "MINE PER KLICK BATU 1 B.webp", "steal a brainrot-chat admin": "WhatsApp Image 2026-04-14 at 08.02.58.webp", "steal a brainrot-1 garam dan madung": "WhatsApp Image 2026-04-17 at 13.13.31.webp", "token tsunami brainrot(300)": "token.webp", "token tsunami brainrot(1000)": "token.webp", "token grow a garden(250)": "token.webp", "RUSH LUCKY BLOCK - 2 MALAM XEON 1.6T+/S LV MAX TERGANTUNG REBIRTH + BONUS": "RUSH LUCKY BLOCK XEON 1.6T.webp", "RUSH LUCKY BLOCK - 4 MALAM XEON 1.6T+/S LV MAX TERGANTUNG REBIRTH + BONUS": "RUSH LUCKY BLOCK XEON 1.6T.webp", "tendang block keberuntungan -DAPAT 1 brainrot ABYSALL COINATOR lv max 4.8Q/s(ASTRAL) sepuh langka": "KALB COIATOR ASTRAL 4.8Q.webp", "tendang block keberuntungan -DAPAT 2 brainrot ABYSALL COINATOR lv max 4.8Q/s(ASTRAL) sepuh langka": "KALB COIATOR ASTRAL 4.8Q.webp", "Top Up robux(via login) - 80 ROBUX": "ROBUX.webp", "Top Up robux(via login) - 160 ROBUX": "ROBUX.webp", "Top Up robux(via login) - 240 ROBUX": "ROBUX.webp", "Top Up robux(via login) - 320 ROBUX": "ROBUX.webp", "Top Up robux(via login) - 500 ROBUX": "ROBUX.webp", "Top Up robux(via login) - 1000 ROBUX": "ROBUX.webp", "Game pass ALL GAME- 1 ROBUX (CONTOH BELI GAMEPAS 86 ROBUX BERARTI 86 X 150RP)": "ROBUX.webp", "CONTOH - Akun sepuh data polos (ganti dengan akun asli)": "ROBUX.webp|token.webp", "CONTOH - Akun sepuh data polos full gamepass (ganti dengan akun asli)": "ROBUX.webp|token.webp", "CONTOH - Akun Roblox berbagai map (ganti dengan akun asli)": "ROBUX.webp|token.webp"};

function prefill(){
  const name = document.getElementById("itemSel").value;
  const o = ALL_ITEMS.find(x => String(x.name).trim() === name);
  const setT = (id, v) => { const el = document.getElementById(id); if(el) el.textContent = v; };
  if(o){
    const kat = String(o.kategori || "").trim();
    const nameIn = document.getElementById("nameInput"); if(nameIn) nameIn.value = name || "";
    const editCat = document.getElementById("editCatSel"); if(editCat && kat) editCat.value = kat;
    document.getElementById("priceInput").value = o.price || "";
    document.getElementById("stockInput").value = (o.stock === 0 || o.stock) ? o.stock : "";
    document.getElementById("soldInput").value = (o.sold === 0 || o.sold) ? o.sold : "";
    document.getElementById("coretInput").value = (o.coret > 0) ? o.coret : "";
    document.getElementById("descInput").value = String(o.deskripsi || "");
    setT("catInfo", kat || "-");
    setT("catInfo2", kat || "-");
    setT("curProdSlide", name);
    setT("curProdEdit", name);
    setT("curProdRename", name);
    renderPreview(name, o);
    renderSlides();
  } else {
    const nameIn = document.getElementById("nameInput"); if(nameIn) nameIn.value = "";
    setT("catInfo", "-"); setT("catInfo2", "-");
    setT("curProdSlide", "-"); setT("curProdEdit", "-"); setT("curProdRename", "-");
    renderPreview("", null);
    renderSlides();
  }
  updateProductCatalogSelection();
  if(typeof window.updateLivePreview === "function") window.updateLivePreview();
}

function postSet(col, value, stEl, btn, okMsg){
  const name = document.getElementById("itemSel").value;
  const st = document.getElementById(stEl);
  if(!name){ st.innerHTML = '<span class="err">Pilih barang dulu.</span>'; return Promise.resolve(false); }
  btn.disabled = true;
  st.textContent = "Menyimpan...";
  return postOne({ action: "set", item_name: name, col: col, value: value, sheet: CURSHEET() }).then(d => {
    btn.disabled = false;
    if(d.result === "success"){
      st.innerHTML = '<span class="ok">' + okMsg + '</span>';
      return true;
    }
    st.innerHTML = '<span class="err">Gagal: ' + (d.result || "?") + '</span>';
    return false;
  }).catch(() => {
    btn.disabled = false;
    st.innerHTML = '<span class="err">Gagal kirim, cek koneksi.</span>';
    return false;
  });
}

// Tambah baris ke data lokal + dropdown TANPA reset pilihan (tidak seperti loadItems).
function addLocalRow(o){
  const nm = String(o.name).trim();
  if(ALL_ITEMS.some(x => String(x.name).trim() === nm)) return;
  ALL_ITEMS.push(o);
  if(nm.indexOf("CAT:") !== 0){
    const sel = document.getElementById("itemSel");
    const op = document.createElement("option");
    op.value = nm; op.textContent = nm.slice(0, 70);
    sel.appendChild(op);
  }
  const k = String(o.kategori || "").trim();
  ["catSel","catRenameSel","addCatSel","editCatSel"].forEach(id => {
    const s = document.getElementById(id);
    if(s && k && !Array.from(s.options).some(p => p.value === k)){
      const op = document.createElement("option");
      op.value = k; op.textContent = k.slice(0, 70);
      s.appendChild(op);
    }
  });
  renderProductCatalog(document.getElementById("itemSearch")?.value || "");
}

function updItem(name, patch){
  const o = ALL_ITEMS.find(x => String(x.name).trim() === name);
  if(o){
    Object.assign(o, patch);
    updateProductCatalogSelection();
  }
  return o;
}

// Refresh tampilan TANPA reset dropdown (tidak seperti loadItems).
function syncAfterProduct(name){
  prefill();
  const o = ALL_ITEMS.find(x => String(x.name).trim() === name);
  if(o) renderPreview(name, o);
  renderSlides();
  renderProductCatalog(document.getElementById("itemSearch")?.value || "");
}

function deleteProduct(){
  const name = document.getElementById("itemSel").value;
  const st = document.getElementById("statusAll");
  if(!name){ st.innerHTML = '<span class="err">Pilih barang dulu.</span>'; return; }
  if(!confirm("HAPUS barang ini dari Sheet?\n" + name)) return;
  if(!confirm("Yakin? Tidak bisa dibatalkan.")) return;
  st.textContent = "Menghapus...";
  const doneProd = () => {
    st.innerHTML = '<span class="ok">✅ Barang dihapus!</span>';
    ALL_ITEMS = ALL_ITEMS.filter(x => String(x.name).trim() !== name);
    const sel = document.getElementById("itemSel");
    const opt = Array.from(sel.options).find(p => p.value === name);
    if(opt) opt.remove();
    syncAfterProduct(sel.value);
  };
  postOne({ action: "delete", item_name: name, sheet: CURSHEET() }).then(d => {
    if(d.result === "success"){ doneProd(); return; }
    if(String(d.result || "").indexOf("unknown action") !== -1){
      st.innerHTML = '<span class="err">Backend belum update. Deploy ulang Code.gs terbaru (New version).</span>';
      return;
    }
    st.textContent = "Memeriksa ke Sheet...";
    verifyGone([name]).then(left => {
      if(!left.length){ doneProd(); st.innerHTML += ' <span style="color:var(--mut);">(terverifikasi)</span>'; }
      else st.innerHTML = '<span class="err">Gagal: ' + (d.result || "?") + '</span>';
    });
  }).catch(() => {
    st.textContent = "Koneksi putus, memeriksa ke Sheet...";
    verifyGone([name]).then(left => {
      if(!left.length){ doneProd(); st.innerHTML += ' <span style="color:var(--mut);">(terverifikasi)</span>'; }
      else st.innerHTML = '<span class="err">Gagal kirim, cek koneksi.</span>';
    });
  });
}

// Cek nilai 1 sel di database (untuk pastikan simpan beneran).
function verifySet(name, col, value){
  return sbList(CURSHEET()).then(arr => {
    try {
      const o = arr.find(x => String(x.name).trim() === name);
      if(!o) return false;
        const key = col === 1 ? "name" : col === 2 ? "price" : col === 3 ? "stock" : col;
        const a = (o[key] !== undefined) ? String(o[key]).trim() : "";
        const b = String(value).trim();
        if(key === "price" || key === "stock" || key === "sold" || key === "coret") return Number(a) === Number(b);
        return a === b;
      } catch(e){ return false; }
    }).catch(() => false);
}

// Cek baris mana yang masih ada di database (untuk pastikan hapus beneran).
function verifyGone(names){  return sbList(CURSHEET())
    .then(arr => {
      try {
        const have = {};
        arr.forEach(o => { have[String(o.name).trim()] = true; });
        return names.filter(nm => have[nm]);
      } catch(e){ return names; }
    }).catch(() => names);
}

// Cek apakah 1 nama SUDAH ada di database (untuk pastikan tambah beneran).
function verifyExists(name){
  return sbList(CURSHEET())
    .then(arr => {
      try {
        return arr.some(o => String(o.name).trim() === name);
      } catch(e){ return false; }
    }).catch(() => false);
}

function deleteCategory(){
  const kat = document.getElementById("catRenameSel").value;
  const st = document.getElementById("statusCatRename");
  const btn = document.getElementById("delCatBtn");
  if(!kat){ st.innerHTML = '<span class="err">Pilih kategori dulu.</span>'; return; }
  const n = ALL_ITEMS.filter(o => String(o.kategori || "").trim() === kat || String(o.name).trim() === "CAT:" + kat).length;
  if(!confirm("HAPUS kategori \"" + kat + "\" + " + n + " baris (termasuk foto display)?")) return;
  if(!confirm("Yakin? Tidak bisa dibatalkan.")) return;
  btn.disabled = true;
  const names = ALL_ITEMS.filter(o => String(o.kategori || "").trim() === kat || String(o.name).trim() === "CAT:" + kat).map(o => String(o.name).trim());
  const t0 = Date.now();
  const tick = setInterval(() => {
    st.textContent = "Menghapus " + names.length + " baris sekaligus... (" + Math.round((Date.now() - t0) / 1000) + " dtk)";
  }, 500);
  st.textContent = "Menghapus " + names.length + " baris sekaligus... (0 dtk)";
  const afterDel = okCount => {
    btn.disabled = false;
    if(okCount > 0){
      ALL_ITEMS = ALL_ITEMS.filter(o => !(String(o.kategori || "").trim() === kat || String(o.name).trim() === "CAT:" + kat));
      ["catSel","catRenameSel","addCatSel","editCatSel"].forEach(id => {
        const s = document.getElementById(id);
        if(!s) return;
        const opt = Array.from(s.options).find(p => p.value === kat);
        if(opt) opt.remove();
      });
      document.getElementById("catRenameOldName").textContent = document.getElementById("catRenameSel").value || "-";
      prefillCat();
      prefill();
    }
    st.innerHTML = okCount >= names.length
      ? '<span class="ok">✅ Kategori dihapus (' + okCount + '/' + names.length + ')!</span>'
      : '<span class="err">Terhapus ' + okCount + '/' + names.length + ' — tekan lagi tombol hapus untuk sisanya.</span>';
  };
  const seqDel = () => {
    // cadangan kalau backend belum update (tanpa delmany): hapus satu-satu
    clearInterval(tick);
    let done = 0, di = 0;
    let chain = Promise.resolve(true);
    names.forEach(nm => {
      chain = chain.then(() => postOne({ action: "delete", item_name: nm, sheet: CURSHEET() }).then(d => {
        di++;
        st.textContent = "Menghapus " + di + "/" + names.length + "...";
        if(d.result === "success" || String(d.result || "").indexOf("tidak ketemu") !== -1) done++;
        return true;
      }).catch(() => true));
    });
    chain.then(() => afterDel(done)).catch(() => { btn.disabled = false; st.innerHTML = '<span class="err">Gagal kirim, cek koneksi.</span>'; });
  };
  postOne({ action: "delmany", names: names, sheet: CURSHEET() }, 90000).then(d => {
    clearInterval(tick);
    const secs = Math.round((Date.now() - t0) / 1000);
    if(d.result === "success"){ afterDel(d.deleted); st.innerHTML += ' <span style="color:var(--mut);">(' + secs + ' dtk)</span>'; return; }
    if(String(d.result || "").indexOf("unknown action") !== -1){ seqDel(); return; }
    // tulisnya mungkin berhasil tapi laporannya gagal -> verifikasi ke Sheet
    st.textContent = "Memeriksa ke Sheet...";
    verifyGone(names).then(left => {
      btn.disabled = false;
      if(!left.length){ afterDel(names.length); st.innerHTML += ' <span style="color:var(--mut);">(terverifikasi)</span>'; }
      else st.innerHTML = '<span class="err">Gagal: ' + (d.result || "?") + ' — sisa ' + left.length + ' baris, tekan lagi.</span>';
    });
  }).catch(() => {
    clearInterval(tick);
    st.textContent = "Koneksi putus, memeriksa ke Sheet...";
    verifyGone(names).then(left => {
      btn.disabled = false;
      if(!left.length){ afterDel(names.length); st.innerHTML += ' <span style="color:var(--mut);">(terverifikasi)</span>'; }
      else st.innerHTML = '<span class="err">Gagal kirim, sisa ' + left.length + ' baris — tekan lagi.</span>';
    });
  });
}

// POST dengan coba-ulang 1x khusus error transient (respon aneh/timeout).
// Error permanen (unknown action, tidak ketemu, kosong, kolom) langsung dikembalikan.
function postRetry(body, tries, ms){
  tries = tries || 2;
  return postOne(body, ms).then(d => {
    if(d.result === "success") return d;
    const r = String(d.result || "");
    const permanen = r.indexOf("unknown action") !== -1 || r.indexOf("tidak ketemu") !== -1 ||
      r.indexOf("sudah ada") !== -1 || r.indexOf("kosong") !== -1 || r.indexOf("kolom") !== -1;
    if(permanen || tries <= 1) return d;
    return postRetry(body, tries - 1, ms);
  });
}

// Cek isi kolom image di database berubah atau tidak (untuk pastikan upload beneran).
function verifyImg(name, oldFull){
  return sbList(CURSHEET())
    .then(arr => {
      try {
        const o = arr.find(x => String(x.name).trim() === name);
        const v = o ? String(o.image || "").trim() : "";
        return (v && v !== String(oldFull || "").trim()) ? v : "";
      } catch(e){ return ""; }
    }).catch(() => "");
}

function saveAll(){
  const name = document.getElementById("itemSel").value;
  const st = document.getElementById("statusAll");
  const btn = document.getElementById("saveAllBtn");
  const stickyBtn = document.getElementById("dirtySaveBtn");
  if(!name){ st.innerHTML = '<span class="err">Pilih barang dulu.</span>'; return; }
  const curObj = ALL_ITEMS.find(x => String(x.name || "").trim() === name);
  const priceRaw = document.getElementById("priceInput").value;
  const stockRaw = document.getElementById("stockInput").value;
  const soldRaw = document.getElementById("soldInput").value;
  const coretRaw = document.getElementById("coretInput").value;
  const descRaw = document.getElementById("descInput").value.trim();
  const newName = document.getElementById("nameInput").value.trim();
  const newCat = (document.getElementById("editCatSel")?.value || "").trim();

  const patch = {};
  const changedLabels = [];

  if(priceRaw !== ""){
    const v = Number(priceRaw);
    if(!(v > 0)){ st.innerHTML = '<span class="err">Harga tidak valid.</span>'; notifyToast("Harga harus lebih dari 0.", "err"); return; }
    if(!curObj || Number(curObj.price) !== v){ patch.price = v; changedLabels.push("harga"); }
  }
  if(stockRaw !== ""){
    const v = Number(stockRaw);
    if(isNaN(v) || v < 0){ st.innerHTML = '<span class="err">Stok tidak valid.</span>'; notifyToast("Stok tidak valid.", "err"); return; }
    if(!curObj || Number(curObj.stock) !== v){
      patch.stock = v;
      patch.soldout = v <= 0 ? "YA" : "";
      changedLabels.push("stok");
    }
  }
  if(soldRaw !== ""){
    const v = Number(soldRaw);
    if(isNaN(v) || v < 0){ st.innerHTML = '<span class="err">Terjual tidak valid.</span>'; notifyToast("Terjual tidak valid.", "err"); return; }
    if(!curObj || Number(curObj.sold || 0) !== v){ patch.sold = v; changedLabels.push("terjual"); }
  }
  if(coretRaw !== ""){
    const v = Number(coretRaw);
    if(isNaN(v) || v < 0){ st.innerHTML = '<span class="err">Harga coret tidak valid.</span>'; notifyToast("Harga coret tidak valid.", "err"); return; }
    if(!curObj || Number(curObj.coret || 0) !== v){ patch.coret = v; changedLabels.push("coret"); }
  } else if(curObj && Number(curObj.coret) > 0){
    patch.coret = 0; changedLabels.push("coret");
  }
  if(!curObj || String(curObj.deskripsi || "").trim() !== descRaw){
    patch.deskripsi = descRaw; changedLabels.push("deskripsi");
  }
  if(newCat && curObj && newCat !== String(curObj.kategori || "").trim()){
    patch.kategori = newCat; changedLabels.push("kategori");
  }
  if(newName && newName !== name){
    patch.name = newName; changedLabels.push("nama");
  }

  if(!changedLabels.length){
    st.innerHTML = '<span class="ok">✓ Tidak ada perubahan baru.</span>';
    notifyToast("Semua data sudah tersimpan.", "info");
    if(typeof window.syncAdminDirtyState === "function") window.syncAdminDirtyState();
    return;
  }

  const prevWasSold = curObj
    ? ((Number.isFinite(Number(curObj.stock)) && Number(curObj.stock) <= 0) || /^(ya|y|yes|habis|sold)/i.test(String(curObj.soldout || "").trim()))
    : false;
  const t0 = Date.now();
  btn.disabled = true;
  if(stickyBtn) stickyBtn.disabled = true;
  st.textContent = "Menyimpan " + changedLabels.join(", ") + " (1× kilat)...";

  postRetry({ action: "setmany", item_name: name, patch: patch, sheet: CURSHEET() }, 3).then(d => {
    btn.disabled = false;
    if(stickyBtn) stickyBtn.disabled = false;
    if(d && d.result === "success"){
      const elapsed = ((Date.now() - t0) / 1000).toFixed(2);
      const finalName = patch.name || name;
      if(patch.name){
        const sel = document.getElementById("itemSel");
        const opt = Array.from(sel.options).find(p => p.value === name);
        if(opt){ opt.value = finalName; opt.textContent = String(finalName).slice(0, 70); }
        updItem(name, patch);
        sel.value = finalName;
      } else {
        updItem(name, patch);
      }
      document.getElementById("nameInput").value = finalName;
      syncAfterProduct(finalName);
      st.innerHTML = '<span class="ok">✅ Tersimpan ' + changedLabels.length + ' perubahan (' + elapsed + ' dtk)!</span>';
      notifyToast("✅ Tersimpan (" + changedLabels.join(", ") + ") • " + elapsed + " dtk", "ok");
      if(typeof window.syncAdminDirtyState === "function") window.syncAdminDirtyState();
      if(typeof window.refreshAdminKpis === "function") window.refreshAdminKpis();
      if(patch.stock === 0 && typeof window.onProductMarkedSoldForIg === "function"){
        window.onProductMarkedSoldForIg(finalName);
      } else if(prevWasSold && Number(patch.stock) > 0 && typeof window.onProductRestoredReadyForIg === "function"){
        window.onProductRestoredReadyForIg(finalName);
      }
    } else {
      const errMsg = (d && d.result) || "gagal simpan";
      st.innerHTML = '<span class="err">Gagal: ' + errMsg + ' — tekan 🔄 Muat ulang lalu coba lagi.</span>';
      notifyToast("❌ " + errMsg, "err");
    }
  }).catch(() => {
    btn.disabled = false;
    if(stickyBtn) stickyBtn.disabled = false;
    st.innerHTML = '<span class="err">Gagal kirim, cek koneksi.</span>';
    notifyToast("❌ Gagal kirim, cek koneksi internet.", "err");
  });
}

function quickToggleSold(){
  const name = document.getElementById("itemSel")?.value || "";
  if(!name) return;
  const curObj = ALL_ITEMS.find(x => String(x.name || "").trim() === name);
  if(!curObj) return;
  const curStk = Number(curObj.stock);
  const isSold = (Number.isFinite(curStk) && curStk <= 0) || /^(ya|y|yes|habis|sold)/i.test(String(curObj.soldout || "").trim());
  const nextStock = isSold ? 1 : 0;
  const nextSoldout = isSold ? "" : "YA";
  const btn = document.getElementById("quickSoldBtn");
  if(btn) btn.disabled = true;
  postRetry({ action: "setmany", item_name: name, patch: { stock: nextStock, soldout: nextSoldout }, sheet: CURSHEET() }, 2).then(d => {
    if(btn) btn.disabled = false;
    if(d && d.result === "success"){
      updItem(name, { stock: nextStock, soldout: nextSoldout });
      const stockIn = document.getElementById("stockInput");
      if(stockIn) stockIn.value = nextStock;
      syncAfterProduct(name);
      if(typeof window.syncAdminDirtyState === "function") window.syncAdminDirtyState();
      if(typeof window.refreshAdminKpis === "function") window.refreshAdminKpis();
      notifyToast(nextStock === 0 ? "🔴 Ditandai HABIS / SOLD!" : "🟢 Diaktifkan READY (Stok 1)!", "ok");
      if(nextStock === 0 && typeof window.onProductMarkedSoldForIg === "function"){
        window.onProductMarkedSoldForIg(name);
      } else if(nextStock > 0 && typeof window.onProductRestoredReadyForIg === "function"){
        window.onProductRestoredReadyForIg(name);
      }
    } else {
      notifyToast("❌ Gagal ubah status stok.", "err");
    }
  }).catch(() => { if(btn) btn.disabled = false; notifyToast("❌ Gagal koneksi.", "err"); });
}
window.quickToggleSold = quickToggleSold;

function duplicateCurrentProduct(){
  const name = document.getElementById("itemSel")?.value || "";
  const o = ALL_ITEMS.find(x => String(x.name || "").trim() === name);
  if(!o){ notifyToast("Pilih produk dulu untuk diduplikat.", "warn"); return; }
  if(typeof window.toggleAddProdDrawer === "function") window.toggleAddProdDrawer(true);
  const setVal = (id, v) => { const el = document.getElementById(id); if(el) el.value = v; };
  setVal("addName", name + " (Copy)");
  setVal("addCatSel", String(o.kategori || "").trim());
  setVal("addPrice", Number(o.price) || "");
  setVal("addStock", Math.max(1, Number(o.stock) || 1));
  setVal("addCoret", Number(o.coret) > 0 ? Number(o.coret) : "");
  setVal("addDesc", String(o.deskripsi || ""));
  const descEl = document.getElementById("addDesc");
  if(descEl) descEl.dispatchEvent(new Event("input", { bubbles: true }));
  const nmEl = document.getElementById("addName");
  if(nmEl){ setTimeout(() => { nmEl.focus(); nmEl.select(); }, 60); }
  notifyToast("📋 Data disalin ke form Produk Baru — tinggal ubah nama & foto!", "info");
}
window.duplicateCurrentProduct = duplicateCurrentProduct;

function renameItem(){
  // digabung ke saveAll (tombol hijau) — fungsi lama tidak dipakai
  return;
}

function savePriceStock(){
  // digabung ke saveAll (tombol hijau) — fungsi lama tidak dipakai
  return;
}

function fillProductOptions(filter){
  const sel = document.getElementById("itemSel");
  const cur = sel.value;
  sel.innerHTML = "";
  const products = ALL_ITEMS.filter(o => {
    const nm = String(o.name || "").trim();
    return !!nm && nm.indexOf("CAT:") !== 0 && nm.indexOf("INFO_") !== 0;
  });
  products.forEach(o => {
    const nm = String(o.name || "").trim();
    const op = document.createElement("option");
    op.value = nm;
    op.textContent = nm.slice(0, 70);
    sel.appendChild(op);
  });
  if(cur && products.some(o => String(o.name || "").trim() === cur)) sel.value = cur;
  else if(sel.options.length) sel.selectedIndex = 0;
  sel.onchange = prefill;
  renderProductCatalog(filter);
  prefill();
}

function updateProductCatalogSelection(){
  const name = document.getElementById("itemSel")?.value || "";
  const product = ALL_ITEMS.find(o => String(o.name || "").trim() === name);
  const nameEl = document.getElementById("productCatalogSelectedName");
  const metaEl = document.getElementById("productCatalogSelectedMeta");
  const priceEl = document.getElementById("productCatalogSelectedPrice");
  const imageEl = document.getElementById("productCatalogSelectedImage");
  const fallbackEl = document.getElementById("productCatalogSelectedFallback");
  if(!nameEl || !metaEl || !priceEl || !imageEl || !fallbackEl) return;

  const stk = product ? Number(product.stock) : 0;
  const soldOut = product ? ((Number.isFinite(stk) && stk <= 0) || /^(ya|y|yes|habis|sold)/i.test(String(product.soldout || "").trim())) : false;
  nameEl.textContent = name || "Pilih produk";
  metaEl.textContent = product ? ((String(product.kategori || "").trim() || "Tanpa kategori") + " • Stok: " + (Number.isFinite(stk) ? stk : 0) + (soldOut ? " (HABIS)" : "")) : "Pilih katalog produk";
  priceEl.textContent = product ? "Rp " + (Number(product.price) || 0).toLocaleString("id-ID") : "";
  const src = product ? imgRawOf(name).v.split("|").map(s => s.trim()).filter(Boolean)[0] || "" : "";
  if(src){
    const tinySrc = adminTinyImg(src);
    const thumbSrc = adminThumbImg(src);
    imageEl.dataset.fbStep = "0";
    imageEl.src = tinySrc;
    imageEl.alt = "Foto " + name;
    imageEl.hidden = false;
    fallbackEl.hidden = true;
    imageEl.onerror = () => {
      if(imageEl.dataset.fbStep === "0" && thumbSrc && thumbSrc !== tinySrc){ imageEl.dataset.fbStep = "1"; imageEl.src = thumbSrc; }
      else if(imageEl.dataset.fbStep !== "2" && src !== imageEl.src){ imageEl.dataset.fbStep = "2"; imageEl.src = src; }
      else { imageEl.hidden = true; fallbackEl.hidden = false; }
    };
  } else {
    imageEl.removeAttribute("src");
    imageEl.alt = "";
    imageEl.hidden = true;
    fallbackEl.hidden = false;
  }
}

function renderProductCatalog(filter){
  const grid = document.getElementById("productCatalogGrid");
  const count = document.getElementById("productCatalogCount");
  const empty = document.getElementById("productCatalogEmpty");
  if(!grid || !count || !empty) return;

  const query = String(filter || "").trim().toLowerCase();
  const stockFilter = (typeof window !== "undefined" && window.ADMIN_STOCK_FILTER) ? window.ADMIN_STOCK_FILTER : "all";
  const catFilter = (typeof window !== "undefined" && window.ADMIN_CAT_FILTER) ? String(window.ADMIN_CAT_FILTER).trim() : "";
  const selectedName = document.getElementById("itemSel")?.value || "";
  const products = ALL_ITEMS.filter(o => {
    const name = String(o.name || "").trim();
    if(!name || name.indexOf("CAT:") === 0 || name.indexOf("INFO_") === 0) return false;
    const stk = Number(o.stock);
    const isSold = (Number.isFinite(stk) && stk <= 0) || /^(ya|y|yes|habis|sold)/i.test(String(o.soldout || "").trim());
    if(stockFilter === "ready" && isSold) return false;
    if(stockFilter === "sold" && !isSold) return false;
    const category = String(o.kategori || "").trim();
    if(catFilter && category !== catFilter) return false;
    return !query || name.toLowerCase().includes(query) || category.toLowerCase().includes(query);
  });
  // Urutkan produk READY di paling atas pada daftar admin juga agar lebih cepat ditemukan
  products.sort((a, b) => {
    const aSold = ((Number.isFinite(Number(a.stock)) && Number(a.stock) <= 0) || /^(ya|y|yes|habis|sold)/i.test(String(a.soldout || "").trim())) ? 1 : 0;
    const bSold = ((Number.isFinite(Number(b.stock)) && Number(b.stock) <= 0) || /^(ya|y|yes|habis|sold)/i.test(String(b.soldout || "").trim())) ? 1 : 0;
    return aSold - bSold;
  });
  window.__ADMIN_FILTERED_NAMES = products.map(o => String(o.name || "").trim());

  grid.replaceChildren();
  products.forEach(o => {
    const name = String(o.name || "").trim();
    const button = document.createElement("button");
    button.type = "button";
    button.className = "product-catalog-item";
    button.setAttribute("aria-pressed", String(name === selectedName));
    button.setAttribute("aria-label", name + ", " + (String(o.kategori || "").trim() || "Tanpa kategori") + ", Rp " + (Number(o.price) || 0).toLocaleString("id-ID"));

    const media = document.createElement("span");
    media.className = "product-catalog-image-wrap";
    const fallback = document.createElement("span");
    fallback.className = "product-catalog-placeholder";
    fallback.textContent = "📦";
    media.appendChild(fallback);
    const src = imgRawOf(name).v.split("|").map(s => s.trim()).filter(Boolean)[0] || "";
    if(src){
      const image = document.createElement("img");
      const tinySrc = adminTinyImg(src);
      const thumbSrc = adminThumbImg(src);
      image.dataset.fbStep = "0";
      image.src = tinySrc;
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      image.onerror = () => {
        if(image.dataset.fbStep === "0" && thumbSrc && thumbSrc !== tinySrc){ image.dataset.fbStep = "1"; image.src = thumbSrc; }
        else if(image.dataset.fbStep !== "2" && src !== image.src){ image.dataset.fbStep = "2"; image.src = src; }
        else { image.hidden = true; fallback.hidden = false; }
      };
      fallback.hidden = true;
      media.appendChild(image);
    }

    const copy = document.createElement("span");
    copy.className = "product-catalog-item-copy";
    const title = document.createElement("span");
    title.className = "product-catalog-item-name";
    title.textContent = name;
    const meta = document.createElement("span");
    meta.className = "product-catalog-item-meta";
    meta.textContent = String(o.kategori || "").trim() || "Tanpa kategori";
    const stk = Number(o.stock);
    const isSold = (Number.isFinite(stk) && stk <= 0) || /^(ya|y|yes|habis|sold)/i.test(String(o.soldout || "").trim());
    const rightCol = document.createElement("span");
    rightCol.className = "product-catalog-item-right";
    const price = document.createElement("span");
    price.className = "product-catalog-item-price";
    price.textContent = "Rp " + (Number(o.price) || 0).toLocaleString("id-ID");
    const badge = document.createElement("span");
    badge.className = "stock-pill " + (isSold ? "sold" : "ok");
    badge.textContent = isSold ? "HABIS" : ("Stok " + (Number.isFinite(stk) ? stk : 0));
    rightCol.append(price, badge);
    copy.append(title, meta);
    button.append(media, copy, rightCol);
    button.addEventListener("click", () => chooseCatalogProduct(name));
    grid.appendChild(button);
  });

  count.textContent = products.length + " produk" + (query ? " ditemukan" : " tersedia");
  empty.hidden = products.length > 0;
  updateProductCatalogSelection();
}

function setProductCatalogOpen(open){
  const popover = document.getElementById("productCatalogPopover");
  const toggle = document.getElementById("productCatalogToggle");
  if(!popover || !toggle) return;
  const shouldOpen = (typeof open === "boolean") ? open : popover.hidden;
  popover.hidden = !shouldOpen;
  toggle.setAttribute("aria-expanded", String(shouldOpen));
  if(shouldOpen){
    const search = document.getElementById("itemSearch");
    renderProductCatalog(search?.value || "");
    if(search) search.focus();
  }
}

function toggleProductCatalog(){ setProductCatalogOpen(); }
function closeProductCatalog(){ setProductCatalogOpen(false); }

function chooseCatalogProduct(name){
  const sel = document.getElementById("itemSel");
  if(!sel || !Array.from(sel.options).some(option => option.value === name)) return;
  if(sel.value !== name && typeof window.hasAdminUnsavedChanges === "function" && window.hasAdminUnsavedChanges()){
    if(!confirm("Ada perubahan yang belum disimpan pada produk ini. Buang perubahan dan pindah produk?")) return;
  }
  sel.value = name;
  sel.dispatchEvent(new Event("change", { bubbles:true }));
  closeProductCatalog();
  renderProductCatalog(document.getElementById("itemSearch")?.value || "");
}

function stepCatalogProduct(delta){
  const names = (Array.isArray(window.__ADMIN_FILTERED_NAMES) && window.__ADMIN_FILTERED_NAMES.length)
    ? window.__ADMIN_FILTERED_NAMES
    : Array.from(document.getElementById("itemSel")?.options || []).map(o => o.value);
  if(!names.length) return;
  const cur = document.getElementById("itemSel")?.value || "";
  const idx = names.indexOf(cur);
  const nextIdx = idx < 0 ? 0 : (idx + delta + names.length) % names.length;
  chooseCatalogProduct(names[nextIdx]);
}
window.stepCatalogProduct = stepCatalogProduct;

document.addEventListener("click", event => {
  const card = document.getElementById("mainCard");
  if(card && !card.contains(event.target)) closeProductCatalog();
});
document.addEventListener("keydown", event => {
  if(event.key !== "Escape") return;
  const popover = document.getElementById("productCatalogPopover");
  if(popover && !popover.hidden){
    closeProductCatalog();
    document.getElementById("productCatalogToggle")?.focus();
  }
});

function catList(){
  const cats = [];
  ALL_ITEMS.forEach(o => {
    const nm = String(o.name || "").trim();
    if (nm.indexOf("INFO_") === 0) return;
    const k = String(o.kategori || (nm.indexOf("CAT:") === 0 ? nm.slice(4) : "")).trim();
    if (k && k !== "INFO" && cats.indexOf(k) === -1) cats.push(k);
  });
  cats.sort();
  return cats;
}

function fillCatOptions(filter){
  const cats = catList().filter(k => !filter || k.toLowerCase().indexOf(filter) !== -1);
  ["catSel","catRenameSel","addCatSel","editCatSel"].forEach(id => {
    const s = document.getElementById(id);
    if(!s) return;
    const cur = s.value;
    s.innerHTML = "";
    cats.forEach(k => {
      const op = document.createElement("option");
      op.value = k;
      op.textContent = k.slice(0, 70);
      s.appendChild(op);
    });
    if(cur && cats.indexOf(cur) !== -1) s.value = cur;
  });
  const syncSelectedCat = () => {
    const kat = document.getElementById("catSel")?.value || "";
    const rSel = document.getElementById("catRenameSel");
    if(rSel && kat) rSel.value = kat;
    const oldLbl = document.getElementById("catRenameOldName");
    if(oldLbl) oldLbl.textContent = kat || "-";
    prefillCat();
  };
  const catSelEl = document.getElementById("catSel");
  if(catSelEl) catSelEl.onchange = syncSelectedCat;
  const rSelEl = document.getElementById("catRenameSel");
  if(rSelEl) rSelEl.onchange = () => {
    const oldLbl = document.getElementById("catRenameOldName");
    if(oldLbl) oldLbl.textContent = rSelEl.value || "-";
  };
  syncSelectedCat();
}

function loadTeks(){
  // Ambil hanya baris INFO_TEKS & INFO_KURS agar tidak mengunduh ratusan baris testimoni
  fetch(SB_URL + "/rest/v1/info?select=name,deskripsi&name=in.(INFO_TEKS,INFO_KURS)", { headers: sbH() })
    .then(function(r){ return r.json(); }).then(function(arr){
    try {
      var o = (arr || []).find(function(x){ return String(x.name || "").trim() === TEKS_NAME; });
      document.getElementById("teksInput").value = o ? String(o.deskripsi || "") : "";
      var k = (arr || []).find(function(x){ return String(x.name || "").trim() === "INFO_KURS"; });
      if(k && Number(k.deskripsi)) document.getElementById("kursInput").value = Number(k.deskripsi);
    } catch(e) {}
  });
}

const DEFAULT_ROCKSTAR_SERVERS = [
  { label: "🎲 Server Kotak Gulung untuk Brainrot", url: "https://www.roblox.com/share?code=6caff481af8f144eb47162f2e1a3e2eb&type=Server" },
  { label: "🍂 Server Fall for Brainrot", url: "https://www.roblox.com/share?code=7268a4699798254193752fa24104e7f7&type=Server" },
  { label: "🪙 Server Lempar Koin", url: "https://www.roblox.com/share?code=f0a1cedc6be4f041a22d1079ca713f2d&type=Server" },
  { label: "🌱 Server Grow A Garden 2", url: "https://www.roblox.com/share?code=41a39158889f0f40a1ba639898c22c9f&type=Server" },
  { label: "🐔 Server Tarik Telur", url: "https://www.roblox.com/share?code=592596d70f7d1044ae692f625524368e&type=Server" },
  { label: "🎲 Server Dadu Anime", url: "https://www.roblox.com/share?code=555c4557fd120c4ab3a050b2116a2e6c&type=Server" },
  { label: "🥊 Server Boxing for Brainrot", url: "https://www.roblox.com/share?code=33212d5bded8e24e8e290f40fd34b8cf&type=Server" },
  { label: "🧠 Server Become Brainrot", url: "https://www.roblox.com/share?code=a6e16fde64c68d4c85e7f68dc5596eda&type=Server" }
];
let TESTIMONI_INFO_ROWS = [];
let SERVER_DRAFTS = [];
let SERVER_SETTING_EXISTS = false;

function isPublicFotoUrl(value){
  try {
    var u = new URL(String(value || ""));
    return u.protocol === "https:" && u.hostname === new URL(SB_URL).hostname && u.pathname.indexOf("/storage/v1/object/public/foto/") === 0;
  } catch(e){ return false; }
}
function fotoThumbUrl(value){
  var u = String(value || "");
  var slash = u.lastIndexOf("/");
  return slash < 0 ? u : u.slice(0, slash + 1) + "thumb_" + u.slice(slash + 1);
}
function setTestimoniAdminListExpanded(expanded){
  const box = document.getElementById("testimoniAdminList");
  const toggle = document.getElementById("testimoniListToggle");
  if(!box || !toggle) return;
  const count = TESTIMONI_INFO_ROWS.length;
  const open = !!expanded && count > 0;
  box.style.display = open ? "grid" : "none";
  const tools = document.getElementById("testimoniBulkTools");
  if(tools) tools.style.display = open ? "flex" : "none";
  toggle.disabled = count === 0;
  toggle.setAttribute("aria-expanded", open ? "true" : "false");
  toggle.textContent = count
    ? (open ? "🙈 Sembunyikan foto" : "👁️ Tampilkan foto") + " yang sudah diunggah (" + count + ")"
    : "Belum ada foto tersimpan";
  updateTestimoniSelection();
}
function toggleTestimoniAdminList(){
  const toggle = document.getElementById("testimoniListToggle");
  const isOpen = toggle && toggle.getAttribute("aria-expanded") === "true";
  setTestimoniAdminListExpanded(!isOpen);
}
function loadTestimoniAdmin(){
  const box = document.getElementById("testimoniAdminList");
  if(!box) return Promise.resolve();
  const toggle = document.getElementById("testimoniListToggle");
  const wasExpanded = toggle && toggle.getAttribute("aria-expanded") === "true";
  if(toggle){ toggle.disabled = true; toggle.textContent = "Memuat daftar foto..."; }
  box.innerHTML = "";
  return fetch(SB_URL + "/rest/v1/info?select=name,image,deskripsi,urutan&name=like.INFO_TESTIMONI_*&order=urutan", {
    headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }
  }).then(r => r.json()).then(a => Array.isArray(a) ? a : []).catch(() => []).then(function(arr){
    TESTIMONI_INFO_ROWS = (arr || []).filter(function(row){
      return String(row.name || "").trim().indexOf("INFO_TESTIMONI_") === 0 && isPublicFotoUrl(row.image);
    }).sort(function(a,b){ return Number(a.urutan || 0) - Number(b.urutan || 0); });
    box.innerHTML = "";
    if(!TESTIMONI_INFO_ROWS.length){ setTestimoniAdminListExpanded(false); return; }
    TESTIMONI_INFO_ROWS.forEach(function(row, i){
      const card = document.createElement("div");
      card.className = "testimoni-admin-card";
      const selectLabel = document.createElement("label");
      selectLabel.className = "testimoni-card-select";
      const select = document.createElement("input");
      select.type = "checkbox";
      select.className = "testimoni-row-checkbox";
      select.value = String(row.name || "");
      select.setAttribute("aria-label", "Pilih foto testimoni " + (i + 1));
      select.onchange = function(){ card.classList.toggle("selected", select.checked); updateTestimoniSelection(); };
      selectLabel.appendChild(select);
      selectLabel.appendChild(document.createTextNode("Pilih foto ini"));
      const link = document.createElement("a");
      link.href = row.image; link.target = "_blank"; link.rel = "noopener noreferrer";
      const img = document.createElement("img");
      img.src = fotoThumbUrl(row.image); img.loading = "lazy"; img.decoding = "async";
      img.alt = "Foto testimoni " + (i + 1);
      img.onerror = function(){ if(img.src !== row.image) img.src = row.image; };
      link.appendChild(img);
      const cap = document.createElement("small"); cap.textContent = "Foto testimoni #" + (i + 1);
      card.appendChild(selectLabel); card.appendChild(link); card.appendChild(cap); box.appendChild(card);
    });
    setTestimoniAdminListExpanded(wasExpanded);
  });
}

let TESTIMONI_DELETE_BUSY = false;
function updateTestimoniSelection(){
  const box = document.getElementById("testimoniAdminList");
  const countLabel = document.getElementById("testimoniSelectionCount");
  const deleteBtn = document.getElementById("testimoniDeleteBtn");
  const selectAll = document.getElementById("testimoniSelectAll");
  if(!box || !countLabel || !deleteBtn || !selectAll) return;
  const checks = Array.from(box.querySelectorAll(".testimoni-row-checkbox"));
  const selected = checks.filter(function(check){ return check.checked; }).length;
  countLabel.textContent = selected + " dipilih dari " + checks.length;
  deleteBtn.disabled = selected === 0 || TESTIMONI_DELETE_BUSY;
  selectAll.checked = checks.length > 0 && selected === checks.length;
  selectAll.indeterminate = selected > 0 && selected < checks.length;
}
function toggleAllTestimoniRows(checked){
  document.querySelectorAll("#testimoniAdminList .testimoni-row-checkbox").forEach(function(input){
    input.checked = !!checked;
    input.closest(".testimoni-admin-card").classList.toggle("selected", !!checked);
  });
  updateTestimoniSelection();
}
function fotoStoragePath(value){
  try {
    const u = new URL(String(value || "").trim());
    const prefix = "/storage/v1/object/public/foto/";
    if(!isPublicFotoUrl(u.href) || u.pathname.indexOf(prefix) !== 0) return "";
    const path = decodeURIComponent(u.pathname.slice(prefix.length));
    return /^[A-Za-z0-9._-]+$/.test(path) && path.indexOf("..") === -1 ? path : "";
  } catch(e){ return ""; }
}
async function deleteSelectedTestimoniPhotos(){
  if(TESTIMONI_DELETE_BUSY) return;
  const status = document.getElementById("testimoniUploadStatus");
  const checks = Array.from(document.querySelectorAll("#testimoniAdminList .testimoni-row-checkbox:checked"));
  const names = Array.from(new Set(checks.map(function(check){ return String(check.value || "").trim(); })))
    .filter(function(name){ return /^INFO_TESTIMONI_[A-Za-z0-9_-]+$/.test(name) && TESTIMONI_INFO_ROWS.some(function(row){ return String(row.name || "").trim() === name; }); });
  if(!names.length){ status.textContent = "Pilih satu atau beberapa foto dulu."; updateTestimoniSelection(); return; }
  if(!confirm("Hapus " + names.length + " foto testimoni yang dipilih beserta thumbnail-nya? Penghapusan permanen dan tidak bisa dibatalkan.")) return;

  const rows = names.map(function(name){ return TESTIMONI_INFO_ROWS.find(function(row){ return String(row.name || "").trim() === name; }); });
  const paths = [];
  for(const row of rows){
    const photoPath = fotoStoragePath(row && row.image);
    if(!photoPath){ status.textContent = "Ada foto dengan URL Storage tidak valid. Tidak ada yang dihapus."; return; }
    paths.push(photoPath, "thumb_" + photoPath);
  }
  const uniquePaths = Array.from(new Set(paths));
  if(uniquePaths.length > 1000){ status.textContent = "Pilihan terlalu banyak untuk satu kali hapus. Pilih maksimal 500 foto."; return; }

  TESTIMONI_DELETE_BUSY = true;
  updateTestimoniSelection();
  const deleteBtn = document.getElementById("testimoniDeleteBtn");
  deleteBtn.textContent = "Menghapus foto...";
  status.textContent = "Menghapus file foto dan thumbnail dari Supabase Storage...";
  try {
    const storageResponse = await fetch(SB_URL + "/storage/v1/object/foto", {
      method: "DELETE",
      headers: sbH(),
      body: JSON.stringify({ prefixes: uniquePaths })
    });
    if(!storageResponse.ok) throw new Error("Storage menolak penghapusan (HTTP " + storageResponse.status + "). Periksa izin delete pada bucket foto.");

    let deletedCount = 0;
    for(let i = 0; i < names.length; i += 100){
      const batch = names.slice(i, i + 100);
      status.textContent = "File foto terhapus. Menghapus data galeri " + Math.min(i + batch.length, names.length) + "/" + names.length + "...";
      const rowResponse = await fetch(SB_URL + "/rest/v1/info?name=in.(" + batch.join(",") + ")", {
        method: "DELETE",
        headers: sbH({ Prefer: "return=representation" })
      });
      if(!rowResponse.ok) throw new Error("File terhapus, tetapi data galeri gagal dihapus (HTTP " + rowResponse.status + "). Muat ulang lalu coba hapus lagi.");
      const deletedRows = await rowResponse.json().catch(function(){ return []; });
      deletedCount += Array.isArray(deletedRows) ? deletedRows.length : 0;
      if(!Array.isArray(deletedRows) || deletedRows.length !== batch.length){
        throw new Error("File terhapus, tetapi hanya " + deletedCount + "/" + names.length + " data galeri yang terhapus.");
      }
    }
    status.innerHTML = '<span class="ok">✅ ' + names.length + ' foto beserta thumbnail berhasil dihapus.</span>';
    await loadTestimoniAdmin();
  } catch(e){
    status.innerHTML = '<span class="err">Gagal menghapus: ' + String(e && e.message || "koneksi Supabase") + '</span>';
    await loadTestimoniAdmin();
  } finally {
    TESTIMONI_DELETE_BUSY = false;
    deleteBtn.textContent = "🗑️ Hapus yang dipilih";
    updateTestimoniSelection();
  }
}

async function uploadTestimoniPhotos(){
  const input = document.getElementById("testimoniFiles");
  const button = document.getElementById("testimoniUploadBtn");
  const status = document.getElementById("testimoniUploadStatus");
  const files = Array.from(input.files || []);
  if(!files.length){ status.textContent = "Pilih foto dulu."; return; }
  if(files.length > 100){ status.textContent = "Maksimal 100 foto per proses upload."; return; }
  const eligible = files.filter(function(file){ return file.size <= 8 * 1024 * 1024; });
  const skipped = files.length - eligible.length;
  if(!eligible.length){ status.textContent = "Semua foto melebihi batas 8 MB per file."; return; }
  button.disabled = true;
  let ok = 0, failed = 0;
  for(let i = 0; i < eligible.length; i++){
    const file = eligible[i];
    status.textContent = "Mengunggah " + (i + 1) + "/" + eligible.length + " — " + file.name;
    const itemName = "INFO_TESTIMONI_" + Date.now() + "_" + Math.floor(Math.random() * 1000000);
    try {
      const result = await sendUpload(file, { action: "upload", item_name: itemName, filename: file.name,
        mime: file.type || "image/jpeg", sheet: "Info", kategori: "INFO" });
      if(result && result.result === "success") ok++; else failed++;
    } catch(e){ failed++; }
  }
  input.value = "";
  button.disabled = false;
  status.textContent = "Selesai: " + ok + " foto berhasil" + (skipped ? ", " + skipped + " dilewati karena melebihi 8 MB" : "") + (failed ? ", " + failed + " gagal." : ".");
  await loadTestimoniAdmin();
}

function validRobloxServerUrl(value){
  try {
    const u = new URL(String(value || "").trim());
    return u.protocol === "https:" && (u.hostname === "roblox.com" || u.hostname === "www.roblox.com") &&
      u.pathname === "/share" && !!u.searchParams.get("code") && u.searchParams.get("type") === "Server";
  } catch(e){ return false; }
}
function loadServerSettings(){
  const status = document.getElementById("serverSettingsStatus");
  if(status) status.textContent = "Memuat daftar server...";
  return fetch(SB_URL + "/rest/v1/info?select=name,deskripsi&name=eq.INFO_SERVERS", { headers: sbH() })
    .then(function(r){ return r.json(); }).catch(function(){ return []; }).then(function(arr){
    const row = (arr || []).find(function(item){ return String(item.name || "").trim() === "INFO_SERVERS"; });
    SERVER_SETTING_EXISTS = !!row;
    if(row){
      try {
        const saved = JSON.parse(String(row.deskripsi || "[]"));
        SERVER_DRAFTS = Array.isArray(saved) ? saved.map(function(item){
          return { label: String(item.label || "").trim(), url: String(item.url || "").trim() };
        }).filter(function(item){ return item.label && validRobloxServerUrl(item.url); }) : [];
      } catch(e){ SERVER_DRAFTS = []; }
      if(status) status.textContent = "Memakai daftar yang tersimpan di Supabase.";
    } else {
      SERVER_DRAFTS = DEFAULT_ROCKSTAR_SERVERS.map(function(item){ return { label: item.label, url: item.url }; });
      if(status) status.textContent = "Menampilkan link bawaan. Klik Simpan untuk mulai mengaturnya dari panel.";
    }
    renderServerDrafts();
  });
}
function renderServerDrafts(){
  const box = document.getElementById("serverDraftList");
  if(!box) return;
  box.innerHTML = "";
  if(!SERVER_DRAFTS.length){ box.textContent = "Belum ada link server. Tambahkan link di bawah."; return; }
  SERVER_DRAFTS.forEach(function(item, i){
    const row = document.createElement("div"); row.className = "srow";
    const name = document.createElement("input"); name.type = "text"; name.maxLength = 60; name.placeholder = "Nama server"; name.value = item.label;
    name.style.flex = "1 1 190px"; name.oninput = function(){ SERVER_DRAFTS[i].label = name.value; };
    const url = document.createElement("input"); url.type = "url"; url.placeholder = "Link private server Roblox"; url.value = item.url;
    url.style.flex = "2 1 300px"; url.oninput = function(){ SERVER_DRAFTS[i].url = url.value; };
    const del = document.createElement("button"); del.type = "button"; del.className = "del"; del.textContent = "Hapus";
    del.onclick = function(){ SERVER_DRAFTS.splice(i, 1); renderServerDrafts(); };
    row.appendChild(name); row.appendChild(url); row.appendChild(del); box.appendChild(row);
  });
}
function addServerDraft(){
  const label = document.getElementById("serverNameInput").value.trim();
  const url = document.getElementById("serverUrlInput").value.trim();
  const status = document.getElementById("serverSettingsStatus");
  if(!label){ status.textContent = "Isi nama server dulu."; return; }
  if(!validRobloxServerUrl(url)){ status.textContent = "Masukkan link https://www.roblox.com/share?code=...&type=Server yang valid."; return; }
  if(SERVER_DRAFTS.length >= 50){ status.textContent = "Maksimal 50 link server."; return; }
  SERVER_DRAFTS.push({ label: label.slice(0, 60), url: url });
  document.getElementById("serverNameInput").value = "";
  document.getElementById("serverUrlInput").value = "";
  status.textContent = "Link ditambahkan ke daftar sementara. Klik Simpan Daftar Server untuk menerapkan.";
  renderServerDrafts();
}
async function saveServerSettings(){
  const status = document.getElementById("serverSettingsStatus");
  const button = document.getElementById("serverSaveBtn");
  const clean = SERVER_DRAFTS.map(function(item){ return { label: String(item.label || "").trim().slice(0, 60), url: String(item.url || "").trim() }; });
  if(clean.length > 50 || clean.some(function(item){ return !item.label || !validRobloxServerUrl(item.url); })){
    status.textContent = "Periksa nama dan URL Roblox di setiap baris sebelum menyimpan."; return;
  }
  button.disabled = true; status.textContent = "Menyimpan daftar server...";
  const body = { item_name: "INFO_SERVERS", kategori: "INFO", deskripsi: JSON.stringify(clean), sheet: "Info" };
  const result = SERVER_SETTING_EXISTS
    ? await postRetry({ action: "set", item_name: "INFO_SERVERS", col: "deskripsi", value: body.deskripsi, sheet: "Info" }, 2)
    : await postRetry(Object.assign({ action: "add" }, body), 2);
  button.disabled = false;
  if(result && result.result === "success"){
    SERVER_SETTING_EXISTS = true;
    status.textContent = "Daftar server tersimpan. Link baru tampil saat pengunjung membuka panel server.";
  } else status.textContent = "Gagal menyimpan: " + String(result && result.result || "koneksi Supabase");
}

function saveTeks(){
  const v = document.getElementById("teksInput").value.trim();
  const st = document.getElementById("statusTeks");
  const btn = document.getElementById("teksBtn");
  btn.disabled = true;
  st.textContent = "Menyimpan ke sheet Info...";
  postRetry({ action: "set", item_name: TEKS_NAME, col: "deskripsi", value: v, sheet: TEKS_SHEET }, 2).then(function(d){
    if(d.result === "success"){ st.innerHTML = '<span class="ok">✅ Tersimpan! Refresh web untuk lihat.</span>'; btn.disabled = false; return; }
    // Baris belum ada di sheet Info baru -> buat otomatis sekali
    if(String(d.result || "").indexOf("tidak ketemu") !== -1 || String(d.result || "").indexOf("barang tidak ketemu") !== -1){
      postRetry({ action: "add", item_name: TEKS_NAME, kategori: "INFO", deskripsi: v, sheet: TEKS_SHEET }, 2).then(function(d2){
        btn.disabled = false;
        if(d2.result === "success") st.innerHTML = '<span class="ok">✅ Tersimpan! Refresh web untuk lihat.</span>';
        else st.innerHTML = '<span class="err">Gagal: ' + (d2.result || "?") + '</span>';
      });
      return;
    }
    btn.disabled = false;
    st.innerHTML = '<span class="err">Gagal: ' + (d.result || "?") + '</span>';
  });
}

function defaultTeks(){
  const st = document.getElementById("statusTeks");
  const btn = document.getElementById("teksDefBtn");
  if(!confirm("Kembalikan teks berjalan ke bawaan?")) return;
  btn.disabled = true;
  st.textContent = "Menyimpan...";
  postRetry({ action: "set", item_name: TEKS_NAME, col: "deskripsi", value: "", sheet: TEKS_SHEET }, 2).then(function(d){
    btn.disabled = false;
    if(d.result === "success"){ document.getElementById("teksInput").value = ""; st.innerHTML = '<span class="ok">✅ Kembali default!</span>'; }
    else st.innerHTML = '<span class="err">Gagal: ' + (d.result || "?") + '</span>';
  });
}

function saveKurs(){
  const raw = String(document.getElementById("kursInput").value || "").replace(/[^0-9.]/g, "");
  const v = Number(raw);
  const st = document.getElementById("statusKurs");
  const btn = document.getElementById("kursBtn");
  if(!(v > 0)){ st.innerHTML = '<span class="err">Isi kurs dulu (misal 3600).</span>'; return; }
  btn.disabled = true;
  st.textContent = "Menyimpan kurs...";
  postRetry({ action: "set", item_name: "INFO_KURS", col: "deskripsi", value: String(v), sheet: TEKS_SHEET }, 2).then(function(d){
    if(d.result === "success"){ st.innerHTML = '<span class="ok">✅ Kurs tersimpan! Web convert otomatis.</span>'; btn.disabled = false; return; }
    if(String(d.result || "").indexOf("tidak ketemu") !== -1){
      postRetry({ action: "add", item_name: "INFO_KURS", kategori: "INFO", deskripsi: String(v), sheet: TEKS_SHEET }, 2).then(function(d2){
        btn.disabled = false;
        if(d2.result === "success") st.innerHTML = '<span class="ok">✅ Kurs tersimpan! Web convert otomatis.</span>';
        else st.innerHTML = '<span class="err">Gagal: ' + (d2.result || "?") + '</span>';
      });
      return;
    }
    btn.disabled = false;
    st.innerHTML = '<span class="err">Gagal: ' + (d.result || "?") + '</span>';
  });
}

function muatUlang(){
  const st = document.getElementById("statusReload");
  const btn = document.getElementById("reloadBtn");
  if(typeof window.resetAdminLazyCache === "function") window.resetAdminLazyCache();
  btn.disabled = true;
  st.textContent = "Memuat...";
  loadItems().then(() => {
    btn.disabled = false;
    st.textContent = "✅ " + document.getElementById("itemSel").options.length + " barang";
    let curTab = "produk";
    try { curTab = sessionStorage.getItem("rs_admin_active_tab_v1") || "produk"; } catch(_){}
    if(curTab !== "produk" && typeof window.openAdminTab === "function") window.openAdminTab(curTab);
  });
}

function loadItems(){
  return sbList(CURSHEET()).then(arr => {
    try {
      ALL_ITEMS = Array.isArray(arr) ? arr : [];
      document.getElementById("itemSearch").value = "";
      document.getElementById("catSearch").value = "";
      fillProductOptions("");
      fillCatOptions("");
      muatFotoBackground();
    } catch(e) {}
  });
}

// Data Supabase sudah lengkap (termasuk foto) — sinkron ulang diam-diam.
function muatFotoBackground(){
  try {
    prefill();
    renderSlides();
    const nm = document.getElementById("itemSel").value;
    const cur = ALL_ITEMS.find(x => String(x.name).trim() === nm);
    if(cur) renderPreview(nm, cur);
  } catch(e) {}
}

document.getElementById("catFileInput").addEventListener("change", e => {
  const f = e.target.files[0];
  if(!f) return;
  const img = document.getElementById("catPreview");
  img.src = URL.createObjectURL(f);
  img.style.display = "block";
});

function renderPreview(name, o){
  const img = document.getElementById("prevImg");
  document.getElementById("prevName").textContent = name || "-";
  if(!o){
    img.removeAttribute("src");
    document.getElementById("prevMeta").textContent = "-";
    document.getElementById("prevPrice").textContent = "-";
    return;
  }
  const first = imgRawOf(name).v.split("|").map(s => s.trim()).filter(Boolean)[0] || "";
  if(first) img.src = first; else img.removeAttribute("src");
  const n = v => (v === 0 || v) ? Number(v).toLocaleString("id-ID") : "-";
  document.getElementById("prevMeta").textContent =
    (String(o.kategori || "-").trim() || "-") + " • Stok: " + n(o.stock) + " • Terjual: " + n(o.sold) +
    (String(o.deskripsi || "").trim() ? " • " + String(o.deskripsi).trim().slice(0, 80) : "");
  document.getElementById("prevPrice").innerHTML = "Rp " + n(o.price) +
    ((Number(o.coret) > Number(o.price)) ? ' <span style="font-size:13px;color:var(--mut);text-decoration:line-through;">Rp ' + Number(o.coret).toLocaleString("id-ID") + '</span>' : '');
}

function imgRawOf(name){
  const o = ALL_ITEMS.find(x => String(x.name).trim() === name);
  if(!o) return { v: "", fb: false };
  const s = String(o.image || "").trim();
  if(s) return { v: s, fb: false };
  return { v: FALLBACK_IMG_MAP[name] || "", fb: true };
}

function curSlides(){
  const name = document.getElementById("itemSel").value;
  return imgRawOf(name).v.split("|").map(s => s.trim()).filter(Boolean).slice(0, 20);
}

function renderSlides(){
  const box = document.getElementById("slideList");
  const name = document.getElementById("itemSel").value;
  const src = imgRawOf(name);
  const arr = src.v.split("|").map(s => s.trim()).filter(Boolean).slice(0, 20);
  if(!arr.length){ box.innerHTML = '<p class="hint">Belum ada foto. Tambahkan di bawah (maks 20).</p>'; return; }
  box.innerHTML = (src.fb ? '<p class="hint">Foto bawaan kode (Sheet masih kosong) — ubah/tambah untuk menulis ke Sheet.</p>' : '') + arr.map((u, i) =>
    '<div class="srow">' +
    '<img class="sthumb" src="' + u.replace(/"/g, "&quot;") + '" onerror="this.style.display=\'none\'">' +
    '<div class="sinfo"><b>Slide ' + (i+1) + (i===0 ? ' (utama)' : '') + '</b><br><span>' + u.slice(0, 60) + (u.length > 60 ? '...' : '') + '</span></div>' +
    '<div class="sacts">' +
    '<button onclick="slideMove(' + i + ',-1)">⬆️</button>' +
    '<button onclick="slideMove(' + i + ',1)">⬇️</button>' +
    (i===0 ? '' : '<button onclick="slideMain(' + i + ')">⭐ Utama</button>') +
    '<button onclick="slideReplace(' + i + ')">🔄 Ganti</button>' +
    '<button class="del" onclick="slideDelete(' + i + ')">🗑️</button>' +
    '</div></div>'
  ).join("") + '<input type="file" id="slideReplaceInput" accept="image/*" style="display:none;">';
  document.getElementById("slideReplaceInput").addEventListener("change", e => {
    const f = e.target.files[0];
    if(f) slideUploadToSlot(parseInt(e.target.dataset.slot, 10), f);
  });
}

function saveSlides(arr, stMsg, onFail){
  const name = document.getElementById("itemSel").value;
  const st = document.getElementById("statusSlide");
  if(!name){ st.innerHTML = '<span class="err">Pilih barang dulu.</span>'; return; }
  st.textContent = "Menyimpan...";
  postOne({ action: "set", item_name: name, col: "image", value: arr.slice(0, 20).join("|"), sheet: CURSHEET() }).then(d => {
    if(d.result === "success"){
      st.innerHTML = '<span class="ok">' + (stMsg || '✅ Tersimpan!') + '</span>';
      updItem(name, { image: arr.slice(0, 20).join("|") });
      syncAfterProduct(name);
    } else {
      st.innerHTML = '<span class="err">Gagal: ' + (d.result || "?") + '</span>';
      if(onFail) onFail();
    }
  }).catch(() => {
    st.innerHTML = '<span class="err">Gagal kirim, cek koneksi.</span>';
    if(onFail) onFail();
  });
}

function slideUploadToSlot(i, f){
  const st = document.getElementById("statusSlide");
  if(f.size > 8 * 1024 * 1024){ st.innerHTML = '<span class="err">Foto maksimal 8 MB.</span>'; return; }
  st.textContent = "Memeriksa & mengupload...";
  const name = document.getElementById("itemSel").value;
  const backup = curSlides().join("|");
  sendUpload(f, { action: "upload", item_name: name, filename: f.name, mime: f.type || "image/jpeg", sheet: CURSHEET() }, backup).then(d => {
    if(d.result === "success" && d.url){
      const arr = curSlides();
      arr[i] = d.url;
      saveSlides(arr, '✅ Slide ' + (i+1) + ' diganti!', () => {
        // gabung gagal setelah timpa: kembalikan foto lama
        postOne({ action: "set", item_name: name, col: "image", value: backup, sheet: CURSHEET() });
      });
      document.getElementById("slideFileInput").value = "";
    } else if(String(d.result || "").indexOf("file rusak") !== -1){
      st.innerHTML = '<span class="err">File rusak / bukan gambar (pakai JPG/PNG). Ganti file.</span>';
    } else {
      st.innerHTML = '<span class="err">Gagal upload: ' + (d.result || "?") + '</span>';
    }
  });
}

function slideReplace(i){
  const inp = document.getElementById("slideReplaceInput");
  inp.dataset.slot = i;
  inp.click();
}

function slideDelete(i){
  const arr = curSlides();
  if(!confirm("Hapus slide " + (i+1) + " ?")) return;
  const removed = arr.splice(i, 1);
  saveSlides(arr, '✅ Slide dihapus!');
  const curName = (document.getElementById("itemSel") && document.getElementById("itemSel").value) || "";
  if(removed && removed.length && arr.indexOf(removed[0]) === -1){
    purgeSupabaseStorageUrls(removed, curName);
  }
}

function slideMove(i, d){
  const arr = curSlides();
  const j = i + d;
  if(j < 0 || j >= arr.length) return;
  const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  saveSlides(arr, '✅ Urutan dipindah!');
}

function slideMain(i){
  const arr = curSlides();
  const u = arr.splice(i, 1)[0];
  arr.unshift(u);
  saveSlides(arr, '✅ Slide ' + (i+1) + ' jadi foto utama!');
}

let stageQueue = [];
function addFilesToStage(rawFiles, sourceLabel){
  const files = Array.from(rawFiles || []).filter(f => f && (!f.type || f.type.indexOf("image/") === 0));
  if(!files.length) return 0;
  const st = document.getElementById("statusSlide");
  const room = 20 - curSlides().length - stageQueue.length;
  if(files.length > room){
    if(st) st.innerHTML = '<span class="err">Antrean penuh (sisa ' + Math.max(room, 0) + '). Upload dulu yang ada.</span>';
    notifyToast("Antrean foto penuh (sisa " + Math.max(room, 0) + " slot).", "warn");
    return 0;
  }
  let added = 0;
  files.forEach(f => {
    if(f.size > 8 * 1024 * 1024){ return; }
    stageQueue.push(f);
    added++;
  });
  renderStage();
  if(added){
    if(st) st.textContent = stageQueue.length + " foto di antrean — klik Upload Foto ke Produk.";
    notifyToast((sourceLabel || "📸") + " " + added + " foto masuk antrean upload!", "info");
  }
  return added;
}
window.addFilesToStage = addFilesToStage;

function stageFiles(){
  const inp = document.getElementById("slideFileInput");
  addFilesToStage(inp ? inp.files : [], "📸");
  if(inp) inp.value = "";
}
function renderStage(){
  const box = document.getElementById("stageList");
  if(!stageQueue.length){ box.innerHTML = ""; return; }
  box.innerHTML = '<p class="hint">Antrean upload (sesuai urutan pilih/klik):</p>' + stageQueue.map((f, i) =>
    '<div class="qrow">' +
    '<b style="color:var(--blue2);">#' + (i + 1) + '</b><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + String(f.name).replace(/</g, "&lt;").slice(0, 40) + '</span>' +
    '<button onclick="stageMove(' + i + ',-1)">⬆️</button>' +
    '<button onclick="stageMove(' + i + ',1)">⬇️</button>' +
    '<button onclick="stageDrop(' + i + ')">✖</button></div>'
  ).join("");
}
function stageMove(i, d){
  const j = i + d;
  if(j < 0 || j >= stageQueue.length) return;
  const t = stageQueue[i]; stageQueue[i] = stageQueue[j]; stageQueue[j] = t;
  renderStage();
}
function stageDrop(i){
  stageQueue.splice(i, 1);
  renderStage();
}
function slideAddFile(){
  const arr = curSlides();
  const st = document.getElementById("statusSlide");
  const name = document.getElementById("itemSel").value;
  if(!name){ st.innerHTML = '<span class="err">Pilih barang dulu.</span>'; return; }
  const todo = stageQueue.slice();
  if(!todo.length){ st.innerHTML = '<span class="err">Pilih foto dulu (bisa berkali-kali, masuk antrean).</span>'; return; }
  const room = 20 - arr.length;
  if(todo.length > room){ st.innerHTML = '<span class="err">Maksimal 20 slide (sisa ' + room + ').</span>'; return; }
  const btn = document.getElementById("slideAddBtn");
  if(btn.disabled) return;
  btn.disabled = true;
  let done = 0;
  st.textContent = "Mengupload 0/" + todo.length + " (paralel)...";
  const ups = todo.map(f => prepImage(f).then(p => {
    if(!p.ok) throw new Error("file rusak: " + f.name);
    const path = Date.now() + "_" + Math.floor(Math.random() * 1e6) + "_" + safeName(p.name);
    const blob = b64ToBlob(p.base64, p.mime);
    const putFull = fetch(SB_URL + "/storage/v1/object/foto/" + path, {
      method: "PUT",
      headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": p.mime, "cache-control": "31536000", "x-upsert": "true" },
      body: blob
    });
    const putThumb = makeThumb(blob).then(tblob => {
      if(!tblob) return;
      return fetch(SB_URL + "/storage/v1/object/foto/thumb_" + path, {
        method: "PUT",
        headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "image/webp", "cache-control": "31536000", "x-upsert": "true" },
        body: tblob
      }).catch(function(){});
    });
    const putTiny = makeTinyThumb(blob).then(tblob => {
      if(!tblob) return;
      return fetch(SB_URL + "/storage/v1/object/foto/tiny_" + path, {
        method: "PUT",
        headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "image/webp", "cache-control": "31536000", "x-upsert": "true" },
        body: tblob
      }).catch(function(){});
    });
    return Promise.all([putFull, putThumb, putTiny]).then(rs => {
      if(!rs[0].ok) throw new Error("upload gagal: " + f.name);
      done++;
      st.textContent = "Mengupload " + done + "/" + todo.length + " (paralel)...";
      return SB_URL + "/storage/v1/object/public/foto/" + path;
    });
  }));
  Promise.all(ups).then(urls => {
    const full = arr.concat(urls).join("|").split("|").map(s => s.trim()).filter(Boolean).slice(0, 20).join("|");
    return postOne({ action: "set", item_name: name, col: "image", value: full, sheet: CURSHEET() }).then(d => {
      if(d.result !== "success") throw new Error(d.result || "gagal simpan");
      updItem(name, { image: full });
      syncAfterProduct(name);
      stageQueue = [];
      renderStage();
      document.getElementById("slideAddBtn").disabled = false;
      st.innerHTML = '<span class="ok">✅ ' + urls.length + ' slide ditambah berurutan!</span>';
    });
  }).catch(err => {
    syncAfterProduct(name);
    document.getElementById("slideAddBtn").disabled = false;
    st.innerHTML = '<span class="err">Gagal: ' + (err.message || "?") + ' — terupload ' + done + '/' + todo.length + '.</span>';
  });
}

function slideAddUrl(){
  const arr = curSlides();
  if(arr.length >= 20){ document.getElementById("statusSlide").innerHTML = '<span class="err">Maksimal 20 slide.</span>'; return; }
  const u = document.getElementById("slideUrlInput").value.trim();
  if(!u){ document.getElementById("statusSlide").innerHTML = '<span class="err">Tempel link dulu.</span>'; return; }
  arr.push(u);
  saveSlides(arr, '✅ Link ditambah!');
  document.getElementById("slideUrlInput").value = "";
}

function uploadCat(){
  const kat = document.getElementById("catSel").value;
  const f = document.getElementById("catFileInput").files[0];
  const st = document.getElementById("statusCat");
  const btn = document.getElementById("catUpBtn");
  if(!kat){ st.innerHTML = '<span class="err">Pilih kategori dulu.</span>'; return; }
  if(!f){ st.innerHTML = '<span class="err">Pilih foto dulu.</span>'; return; }
  if(f.size > 8 * 1024 * 1024){ st.innerHTML = '<span class="err">Foto maksimal 8 MB.</span>'; return; }
  btn.disabled = true;
  st.textContent = "Memeriksa & mengupload foto kategori, tunggu...";
  sendUpload(f, { action: "upload", item_name: "CAT:" + kat, filename: f.name, mime: f.type || "image/jpeg", sheet: CURSHEET(), kategori: kat }, (ALL_ITEMS.find(x => String(x.name).trim() === "CAT:" + kat) || { image: "" }).image || "").then(d => {
    if(d.result === "success"){
      st.innerHTML = '<span class="ok">✅ Foto kategori terpasang!' + (d.verified ? ' (terverifikasi)' : '') + ' Refresh web utama untuk lihat.</span><br><a href="' + d.url + '" target="_blank" style="color:var(--blue2);">Lihat foto</a>';
      updItem("CAT:" + kat, { image: d.url });
      if(!ALL_ITEMS.some(x => String(x.name).trim() === "CAT:" + kat)){
        addLocalRow({ name: "CAT:" + kat, kategori: kat, price: 0, stock: 0, soldout: "YA", image: d.url, sold: 0 });
      }
      prefillCat();
      document.getElementById("catFileInput").value = "";
    } else if(String(d.result || "").indexOf("file rusak") !== -1){
      st.innerHTML = '<span class="err">File rusak / bukan gambar (pakai JPG/PNG). Ganti file.</span>';
    } else {
      st.innerHTML = '<span class="err">Gagal: ' + (d.result || d.error || "?") + '. Kalau baris CAT belum ada, tambah manual 1 baris di Sheet: name=CAT:' + kat + ', kategori=' + kat + ', lalu upload ulang.</span>';
    }
    btn.disabled = false;
  }).catch(err => {
    st.innerHTML = '<span class="err">Gagal kirim: periksa koneksi / deploy terbaru.</span>';
    btn.disabled = false;
  });
}

function needAdd_(d, st, btn){
  // backend lama belum kenal action=add -> minta deploy ulang
  if(d.result === "success") return false;
  if(String(d.result || "").indexOf("unknown action") !== -1){
    st.innerHTML = '<span class="err">Backend belum update. Deploy ulang Code.gs terbaru (New version), lalu coba lagi.</span>';
    btn.disabled = false;
    return true;
  }
  return false;
}

function addCategory(){
  const kat = document.getElementById("addCatName").value.trim();
  const f = document.getElementById("addCatFile").files[0];
  const st = document.getElementById("statusAddCat");
  const btn = document.getElementById("addCatBtn");
  if(!kat){ st.innerHTML = '<span class="err">Isi nama kategori dulu.</span>'; return; }
  btn.disabled = true;
  st.textContent = "Menambah kategori...";
  postOne({ action: "add", item_name: "CAT:" + kat, kategori: kat, price: 0, stock: 0, soldout: "YA", image: "", sold: 0, sheet: CURSHEET() }).then(d => {
    if(needAdd_(d, st, btn)) return;
    if(d.result !== "success"){
      st.textContent = "Memeriksa ke Sheet...";
      verifyExists("CAT:" + kat).then(ex => {
        btn.disabled = false;
        if(ex){ st.innerHTML = '<span class="ok">✅ Kategori ternyata sudah masuk! (terverifikasi)</span>'; addLocalRow({ name: "CAT:" + kat, kategori: kat, price: 0, stock: 0, soldout: "YA", image: "", sold: 0 }); document.getElementById("catSel").value = kat; prefillCat(); }
        else st.innerHTML = '<span class="err">Gagal: ' + (d.result || "?") + '</span>';
      });
      return;
    }
    if(!f){
      st.innerHTML = '<span class="ok">✅ Kategori ditambah! Refresh web untuk lihat.</span>';
      document.getElementById("addCatName").value = "";
      btn.disabled = false;
      addLocalRow({ name: "CAT:" + kat, kategori: kat, price: 0, stock: 0, soldout: "YA", image: "", sold: 0 });
      document.getElementById("catSel").value = kat;
      prefillCat();
      return;
    }
    if(f.size > 8 * 1024 * 1024){ st.innerHTML = '<span class="err">Maksimal 8 MB (kategori sudah ditambah).</span>'; btn.disabled = false; addLocalRow({ name: "CAT:" + kat, kategori: kat, price: 0, stock: 0, soldout: "YA", image: "", sold: 0 }); return; }
    st.textContent = "Kategori ok, memeriksa & mengupload foto...";
    sendUpload(f, { action: "upload", item_name: "CAT:" + kat, filename: f.name, mime: f.type || "image/jpeg", sheet: CURSHEET(), kategori: kat }).then(u => {
      if(u.result === "success"){ st.innerHTML = '<span class="ok">✅ Kategori + foto ditambah!</span>'; addLocalRow({ name: "CAT:" + kat, kategori: kat, price: 0, stock: 0, soldout: "YA", image: u.url, sold: 0 }); }
      else if(String(u.result || "").indexOf("file rusak") !== -1){ st.innerHTML = '<span class="err">Kategori ditambah, tapi file rusak / bukan gambar — upload ulang pakai JPG/PNG.</span>'; addLocalRow({ name: "CAT:" + kat, kategori: kat, price: 0, stock: 0, soldout: "YA", image: "", sold: 0 }); }
      else { st.innerHTML = '<span class="err">Kategori ditambah, foto gagal: ' + (u.result || "?") + '</span>'; addLocalRow({ name: "CAT:" + kat, kategori: kat, price: 0, stock: 0, soldout: "YA", image: "", sold: 0 }); }
      document.getElementById("addCatName").value = "";
      document.getElementById("addCatFile").value = "";
      btn.disabled = false;
      document.getElementById("catSel").value = kat;
      prefillCat();
    });
  });
}

function addProduct(){
  const nm = document.getElementById("addName").value.trim();
  const kat = document.getElementById("addCatSel").value;
  const price = Number(document.getElementById("addPrice").value);
  const stockRaw = document.getElementById("addStock").value;
  const coretRaw = document.getElementById("addCoret").value;
  const descVal = document.getElementById("addDesc").value.trim();
  const files = Array.from(document.getElementById("addFile").files || []).filter(x => x && x.size <= 8 * 1024 * 1024).slice(0, 20);
  const st = document.getElementById("statusAdd");
  const btn = document.getElementById("addBtn");
  if(!nm){ st.innerHTML = '<span class="err">Isi nama produk dulu.</span>'; notifyToast("Isi nama produk dulu.", "warn"); return; }
  if(!kat){ st.innerHTML = '<span class="err">Pilih kategorinya dulu.</span>'; notifyToast("Pilih kategori dulu.", "warn"); return; }
  if(!(price > 0)){ st.innerHTML = '<span class="err">Isi harga dulu.</span>'; notifyToast("Harga harus lebih dari 0.", "warn"); return; }
  if(stockRaw === "" || isNaN(Number(stockRaw))){ st.innerHTML = '<span class="err">Isi stok dulu.</span>'; notifyToast("Isi stok dulu.", "warn"); return; }
  btn.disabled = true;
  st.textContent = "Menambah produk...";
  const coretVal = (coretRaw !== "" && !isNaN(Number(coretRaw))) ? Number(coretRaw) : 0;
  postOne({ action: "add", item_name: nm, kategori: kat, price: price, coret: coretVal, deskripsi: descVal, stock: Number(stockRaw), soldout: Number(stockRaw) <= 0 ? "YA" : "", image: "", sold: 0, sheet: CURSHEET() }).then(async d => {
    if(needAdd_(d, st, btn)) return;
    if(d.result !== "success"){
      st.textContent = "Memeriksa ke database...";
      const ex = await verifyExists(nm);
      if(!ex){
        btn.disabled = false;
        st.innerHTML = '<span class="err">Gagal: ' + (d.result || "?") + '</span>';
        notifyToast("❌ Gagal tambah produk: " + (d.result || "?"), "err");
        return;
      }
    }
    if(!files.length){
      st.innerHTML = '<span class="ok">✅ Produk ditambah! Tambah fotonya via panel slide.</span>';
      notifyToast("✅ Produk baru tersimpan!", "ok");
      document.getElementById("addName").value = "";
      btn.disabled = false;
      addLocalRow({ name: nm, kategori: kat, price: price, coret: coretVal, deskripsi: descVal, stock: Number(stockRaw), soldout: Number(stockRaw) <= 0 ? "YA" : "", image: "", sold: 0 });
      document.getElementById("itemSel").value = nm;
      syncAfterProduct(nm);
      if(typeof window.refreshAdminKpis === "function") window.refreshAdminKpis();
      return;
    }
    let doneUp = 0;
    st.textContent = "Produk masuk! Mengupload 0/" + files.length + " foto (paralel)...";
    try {
      const urls = await Promise.all(files.map(f => prepImage(f).then(p => {
        if(!p.ok) throw new Error("file rusak: " + f.name);
        const path = Date.now() + "_" + Math.floor(Math.random() * 1e6) + "_" + safeName(p.name);
        const blob = b64ToBlob(p.base64, p.mime);
        const putFull = fetch(SB_URL + "/storage/v1/object/foto/" + path, {
          method: "PUT",
          headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": p.mime, "cache-control": "31536000", "x-upsert": "true" },
          body: blob
        });
        const putThumb = makeThumb(blob).then(tb => tb ? fetch(SB_URL + "/storage/v1/object/foto/thumb_" + path, {
          method: "PUT", headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "image/webp", "cache-control": "31536000", "x-upsert": "true" }, body: tb
        }).catch(() => {}) : null);
        const putTiny = makeTinyThumb(blob).then(tb => tb ? fetch(SB_URL + "/storage/v1/object/foto/tiny_" + path, {
          method: "PUT", headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "image/webp", "cache-control": "31536000", "x-upsert": "true" }, body: tb
        }).catch(() => {}) : null);
        return Promise.all([putFull, putThumb, putTiny]).then(rs => {
          if(!rs[0].ok) throw new Error("upload gagal: " + f.name);
          doneUp++;
          st.textContent = "Mengupload " + doneUp + "/" + files.length + " foto...";
          return SB_URL + "/storage/v1/object/public/foto/" + path;
        });
      })));
      const fullJoined = urls.join("|");
      await postRetry({ action: "set", item_name: nm, col: "image", value: fullJoined, sheet: CURSHEET() }, 2);
      st.innerHTML = '<span class="ok">✅ Produk + ' + urls.length + ' foto berhasil ditambah!</span>';
      notifyToast("✅ Produk + " + urls.length + " foto tersimpan!", "ok");
      document.getElementById("addName").value = "";
      document.getElementById("addFile").value = "";
      btn.disabled = false;
      addLocalRow({ name: nm, kategori: kat, price: price, coret: coretVal, deskripsi: descVal, stock: Number(stockRaw), soldout: Number(stockRaw) <= 0 ? "YA" : "", image: fullJoined, sold: 0 });
      document.getElementById("itemSel").value = nm;
      syncAfterProduct(nm);
      if(typeof window.refreshAdminKpis === "function") window.refreshAdminKpis();
    } catch(err){
      st.innerHTML = '<span class="err">Produk masuk, tapi foto gagal: ' + (err.message || "?") + '</span>';
      notifyToast("⚠️ Produk masuk, sebagian foto gagal upload.", "warn");
      btn.disabled = false;
      addLocalRow({ name: nm, kategori: kat, price: price, coret: coretVal, deskripsi: descVal, stock: Number(stockRaw), soldout: Number(stockRaw) <= 0 ? "YA" : "", image: "", sold: 0 });
      document.getElementById("itemSel").value = nm;
      syncAfterProduct(nm);
      if(typeof window.refreshAdminKpis === "function") window.refreshAdminKpis();
    }
  });
}

function catDisplayOf(kat){
  const row = ALL_ITEMS.find(x => String(x.name).trim() === "CAT:" + kat);
  if(row && String(row.image || "").trim()) return String(row.image).split("|").map(s => s.trim()).filter(Boolean)[0] || "";
  const p = ALL_ITEMS.find(x => String(x.kategori || "").trim() === kat && String(x.name).trim().indexOf("CAT:") !== 0 && String(x.image || "").trim());
  if(p) return String(p.image).split("|").map(s => s.trim()).filter(Boolean)[0] || "";
  return "";
}

function prefillCat(){
  const kat = document.getElementById("catSel").value;
  const u = kat ? catDisplayOf(kat) : "";
  const img = document.getElementById("catOld");
  if(u) img.src = u; else img.removeAttribute("src");
  document.getElementById("catOldCap").textContent = u || "Belum ada foto display.";
}

function infoMap(rows){
  const m = {};
  (rows || []).forEach((r, i) => {
    const k = String((r && r[0] !== undefined) ? r[0] : "").trim().toLowerCase();
    if(["teks", "mode", "open", "close"].indexOf(k) !== -1 && !(k in m)){
      m[k] = (i + 1 < rows.length && rows[i + 1][0] !== undefined) ? String(rows[i + 1][0]).trim() : "";
    }
  });
  return m;
}

let _bumpVerTimer = null;
function bumpCatalogVersion(cause){
  clearTimeout(_bumpVerTimer);
  _bumpVerTimer = setTimeout(async function(){
    const newVer = String(Date.now());
    try {
      ["rs_Brainrot","rs_Topup","rs_Akun","rs_Joki","rs_Info","rs_last_full_sync"].forEach(k => localStorage.removeItem(k));
      localStorage.setItem("rs_catalog_ver", newVer);
    } catch(_) {}
    try {
      if (typeof BroadcastChannel !== "undefined") {
        const bc = new BroadcastChannel("rockstar_catalog_sync_v1");
        bc.postMessage({ type: "CATALOG_UPDATED", version: newVer, cause: cause || "admin_edit", timestamp: Date.now() });
        bc.close();
      }
    } catch(_) {}
    try {
      const r = await fetch(SB_URL + "/rest/v1/info?name=eq.INFO_CATALOG_VERSION", {
        method: "PATCH",
        headers: sbH({ Prefer: "return=representation" }),
        body: JSON.stringify({ deskripsi: newVer })
      });
      const updated = r.ok ? await r.json() : [];
      if (!Array.isArray(updated) || updated.length === 0) {
        await fetch(SB_URL + "/rest/v1/info", {
          method: "POST",
          headers: sbH({ Prefer: "return=minimal" }),
          body: JSON.stringify({ name: "INFO_CATALOG_VERSION", kategori: "INFO", price: 0, coret: 0, deskripsi: newVer, stock: 0, soldout: "", image: "", sold: 0, dilihat: 0 })
        });
      }
    } catch(err) {
      console.warn("[Admin] bumpCatalogVersion error:", err);
    }
  }, 150);
}

async function sbAction(action, tbl, body, signal){
  var res = await _sbActionInner(action, tbl, body, signal);
  if(res && res.result === "success" && tbl !== "klik" && tbl !== "orders" && tbl !== "akun_data"){
    try { bumpCatalogVersion(action + ":" + tbl); } catch(_) {}
  }
  return res;
}

async function _sbActionInner(action, tbl, body, signal){
  if(action === "setmany"){
    var mName = String(body.item_name || body.name || "").trim();
    var rawPatch = body.patch || {};
    if(!mName) return { result: "error: item_name kosong" };
    var allowed = ["name","kategori","price","coret","deskripsi","stock","soldout","image","sold","dilihat"];
    var cleanPatch = {};
    Object.keys(rawPatch).forEach(function(k){
      if(allowed.indexOf(k) !== -1) cleanPatch[k] = rawPatch[k];
    });
    if(!Object.keys(cleanPatch).length) return { result: "success" };
    var rm = await fetch(SB_URL + "/rest/v1/" + tbl + "?name=eq." + encodeURIComponent(mName), {
      method: "PATCH", headers: sbH({ Prefer: "return=representation" }),
      body: JSON.stringify(cleanPatch), signal: signal
    });
    if(!rm.ok) return { result: "error: gagal simpan (" + rm.status + ")" };
    var am = await rm.json();
    if(Array.isArray(am) && am.length) return { result: "success" };
    return { result: "error: barang tidak ketemu: " + mName };
  }
  if(action === "set"){
    var name = String(body.item_name || body.name || "").trim();
    var col = sbCol(body.col);
    if(!name) return { result: "error: item_name kosong" };
    if(!col) return { result: "error: kolom tidak dikenal: " + body.col };
    var patch = {}; patch[col] = body.value;
    var r = await fetch(SB_URL + "/rest/v1/" + tbl + "?name=eq." + encodeURIComponent(name), {
      method: "PATCH", headers: sbH({ Prefer: "return=representation" }),
      body: JSON.stringify(patch), signal: signal
    });
    if(!r.ok) return { result: "error: gagal simpan (" + r.status + ")" };
    var a = await r.json();
    if(Array.isArray(a) && a.length) return { result: "success" };
    return { result: "error: barang tidak ketemu: " + name };
  }
  if(action === "add"){
    var nm = String(body.item_name || body.name || "").trim();
    if(!nm) return { result: "error: item_name kosong" };
    var kat = String(body.kategori || "").trim();
    if(!kat && nm.indexOf("CAT:") === 0) kat = nm.slice(4).trim();
    if(!kat) kat = "Lainnya";
    var maxU = 0;
    try {
      var mr = await fetch(SB_URL + "/rest/v1/" + tbl + "?select=urutan&order=urutan.desc&limit=1", { headers: sbH(), signal: signal });
      var ma = await mr.json();
      if(Array.isArray(ma) && ma[0] && isFinite(Number(ma[0].urutan))) maxU = Number(ma[0].urutan);
    } catch(e) {}
    var row = { name: nm, kategori: kat, price: Number(body.price) || 0, coret: Number(body.coret) || 0,
      deskripsi: String(body.deskripsi || ""), stock: Number(body.stock) || 0,
      soldout: String(body.soldout || (nm.indexOf("CAT:") === 0 ? "YA" : "")),
      image: String(body.image || ""), sold: Number(body.sold) || 0, dilihat: 0, urutan: maxU + 1 };
    var r2 = await fetch(SB_URL + "/rest/v1/" + tbl, {
      method: "POST", headers: sbH({ Prefer: "return=representation" }),
      body: JSON.stringify(row), signal: signal
    });
    if(r2.status === 409) return { result: "error: sudah ada: " + nm };
    if(!r2.ok) return { result: "error: gagal tambah (" + r2.status + ")" };
    return { result: "success" };
  }
  if(action === "delete"){
    var dn = String(body.item_name || body.name || "").trim();
    if(!dn) return { result: "error: item_name kosong" };
    var oldIt = (typeof ALL_ITEMS !== "undefined" && Array.isArray(ALL_ITEMS)) ? ALL_ITEMS.find(function(x){ return String(x.name || "").trim() === dn; }) : null;
    var r3 = await fetch(SB_URL + "/rest/v1/" + tbl + "?name=eq." + encodeURIComponent(dn), {
      method: "DELETE", headers: sbH(), signal: signal
    });
    if(!r3.ok) return { result: "error: gagal hapus (" + r3.status + ")" };
    if(oldIt && oldIt.image) purgeSupabaseStorageUrls(String(oldIt.image).split("|"), dn);
    return { result: "success" };
  }
  if(action === "delmany"){
    var names = body.names || body.items || [];
    var ok = 0;
    var toPurge = [];
    for(var i = 0; i < names.length; i++){
      var x = String(names[i]).trim();
      if(!x) continue;
      try {
        var oldM = (typeof ALL_ITEMS !== "undefined" && Array.isArray(ALL_ITEMS)) ? ALL_ITEMS.find(function(it){ return String(it.name || "").trim() === x; }) : null;
        var rd = await fetch(SB_URL + "/rest/v1/" + tbl + "?name=eq." + encodeURIComponent(x), {
          method: "DELETE", headers: sbH(), signal: signal
        });
        if(rd.ok){
          ok++;
          if(oldM && oldM.image) String(oldM.image).split("|").forEach(function(u){ if(u) toPurge.push(u); });
        }
      } catch(e) {}
    }
    if(toPurge.length) purgeSupabaseStorageUrls(toPurge, names);
    return { result: "success", deleted: ok, total: names.length };
  }
  if(action === "upload"){
    var un = String(body.item_name || "").trim();
    if(!un) return { result: "error: item_name kosong" };
    if(!body.file) return { result: "error: file kosong" };
    var blob = b64ToBlob(body.file, body.mime);
    var path = Date.now() + "_" + safeName(body.filename || (un + ".jpg"));
    var up = await fetch(SB_URL + "/storage/v1/object/foto/" + path, {
      method: "PUT",
      headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY,
        "Content-Type": body.mime || "application/octet-stream", "cache-control": "31536000", "x-upsert": "true" },
      body: blob, signal: signal
    });
    if(!up.ok) return { result: "error: upload foto gagal (" + up.status + ")" };
    // thumb hemat untuk katalog (best-effort: gagal = abaikan, full tetap jalan)
    try {
      const tblob = await makeThumb(blob);
      if(tblob){
        await fetch(SB_URL + "/storage/v1/object/foto/thumb_" + path, {
          method: "PUT",
          headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY,
            "Content-Type": "image/webp", "cache-control": "31536000", "x-upsert": "true" },
          body: tblob, signal: signal
        });
      }
      const tiny = await makeTinyThumb(blob);
      if(tiny){
        await fetch(SB_URL + "/storage/v1/object/foto/tiny_" + path, {
          method: "PUT",
          headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY,
            "Content-Type": "image/webp", "cache-control": "31536000", "x-upsert": "true" },
          body: tiny, signal: signal
        });
      }
    } catch(e) {}
    var url = SB_URL + "/storage/v1/object/public/foto/" + path;
    var cur = null;
    try {
      var gr = await fetch(SB_URL + "/rest/v1/" + tbl + "?select=image&name=eq." + encodeURIComponent(un), { headers: sbH(), signal: signal });
      var ga = await gr.json();
      cur = (Array.isArray(ga) && ga[0]) || null;
    } catch(e) {}
    if(cur){
      if(body.append){
        var parts = String(cur.image || "").split("|").map(function(s){ return s.trim(); }).filter(Boolean);
        parts.push(url);
        var full = parts.join("|");
        await fetch(SB_URL + "/rest/v1/" + tbl + "?name=eq." + encodeURIComponent(un), {
          method: "PATCH", headers: sbH(), body: JSON.stringify({ image: full }), signal: signal
        });
        return { result: "success", url: url, full: full };
      }
      await fetch(SB_URL + "/rest/v1/" + tbl + "?name=eq." + encodeURIComponent(un), {
        method: "PATCH", headers: sbH(), body: JSON.stringify({ image: url }), signal: signal
      });
    } else {
      var kc = String(body.kategori || "").trim();
      if(!kc && un.indexOf("CAT:") === 0) kc = un.slice(4).trim();
      if(!kc) kc = "Lainnya";
      await fetch(SB_URL + "/rest/v1/" + tbl, {
        method: "POST", headers: sbH(),
        body: JSON.stringify({ name: un, kategori: kc, price: 0, coret: 0, deskripsi: "", stock: 0,
          soldout: un.indexOf("CAT:") === 0 ? "YA" : "", image: url, sold: 0, dilihat: 0 }), signal: signal
      });
    }
    return { result: "success", url: url };
  }
  return { result: "error: unknown action (" + action + ")" };
}

async function postOne(body, ms){
  ms = ms || 45000;
  const ctl = new AbortController();
  const timer = setTimeout(() => { try { ctl.abort(); } catch(e) {} }, ms);
  try {
    var action = String((body && body.action) || "").toLowerCase();
    var tbl = sbTable(body && body.sheet);
    var out = await sbAction(action, tbl, body || {}, ctl.signal);
    clearTimeout(timer);
    return out;
  } catch(err) {
    clearTimeout(timer);
    return { result: "error: timeout/koneksi (> " + Math.round(ms/1000) + "s)" };
  }
}

// Cek file benar-benar gambar yang bisa dibuka browser (tolak file rusak/HEIC/tipe aneh).
function validImageFile(f){
  return new Promise(resolve => {
    if(!f){ resolve(false); return; }
    if(f.type && String(f.type).indexOf("image/") !== 0){ resolve(false); return; }
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); resolve(true); };
    im.onerror = () => { URL.revokeObjectURL(url); resolve(false); };
    im.src = url;
  });
}

// Upload file yang sudah lolos validasi. body = {action:"upload", item_name, ...} tanpa file.
// Foto dikompres dulu (maks 1600px) supaya upload jauh lebih cepat.
function sendUpload(f, body, oldFull){
  // Semua file lewat kompres WebP q82 (file kecil tetap cepat + kualitas utuh)
  return prepImage(f).then(p => {
    if(!p.ok) return { result: "error: file rusak / bukan gambar (pakai JPG/PNG)" };
    body.file = p.base64;
    body.mime = p.mime;
    body.filename = p.name;
    return postRetry(body, 3, 90000).then(d => {
      if(d.result === "success") return d;
      return verifyImg(body.item_name, oldFull || "").then(full => {
        if(full) return { result: "success", url: full.split("|").map(s => s.trim()).filter(Boolean)[0] || full, verified: true };
        return d;
      });
    });
  });
}

function prepImage(f){
  return validImageFile(f).then(ok => {
    if(!ok) return { ok: false };
    return new Promise(resolve => {
      const url = URL.createObjectURL(f);
      const im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(url);
        try {
          const MAX = 1280;
          const sc = Math.min(1, MAX / Math.max(im.naturalWidth, im.naturalHeight));
          const cv = document.createElement("canvas");
          cv.width = Math.max(1, Math.round(im.naturalWidth * sc));
          cv.height = Math.max(1, Math.round(im.naturalHeight * sc));
          const ctx = cv.getContext("2d");
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(im, 0, 0, cv.width, cv.height);
          // Optimasi gambar HD tajam & hemat ruang Supabase gratis (~40% lebih kecil vs 1600px q85): WebP 1280px q82
          let mime = "image/webp";
          let dataUrl = "";
          try { dataUrl = cv.toDataURL(mime, 0.82); } catch(e) { dataUrl = ""; }
          let nm = String(f.name || "foto").replace(/\.[^.]+$/, "");
          if(!dataUrl || dataUrl === "data:,"){
            mime = "image/jpeg";
            dataUrl = cv.toDataURL(mime, 0.82);
            nm = nm + ".jpg";
          } else {
            nm = nm + ".webp";
          }
          resolve({ ok: true, base64: dataUrl.split(",")[1], mime: mime, name: nm });
        } catch(e){ resolve({ ok: false }); }
      };
      im.onerror = () => { URL.revokeObjectURL(url); resolve({ ok: false }); };
      im.src = url;
    });
  });
}

function renameCat(){
  const oldKat = document.getElementById("catRenameSel").value;
  const newKat = document.getElementById("catNameInput").value.trim();
  const st = document.getElementById("statusCatRename");
  const btn = document.getElementById("renameCatBtn");
  if(!oldKat){ st.innerHTML = '<span class="err">Pilih kategori dulu.</span>'; return; }
  if(!newKat){ st.innerHTML = '<span class="err">Isi nama kategori baru dulu.</span>'; return; }
  if(!confirm("Ganti kategori:\n" + oldKat + "\nmenjadi:\n" + newKat + "\n?")) return;
  btn.disabled = true;
  st.textContent = "Menyimpan nama kategori...";
  const targets = ALL_ITEMS.filter(o => String(o.kategori || "").trim() === oldKat && String(o.name || "").trim().indexOf("CAT:") !== 0);
  let chain = Promise.resolve(true);
  targets.forEach(o => {
    const nm = String(o.name).trim();
    chain = chain.then(() => postOne({ action: "set", item_name: nm, col: "kategori", value: newKat, sheet: CURSHEET() }));
  });
  chain = chain.then(() => postOne({ action: "set", item_name: "CAT:" + oldKat, col: "kategori", value: newKat, sheet: CURSHEET() }));
  chain = chain.then(() => postOne({ action: "set", item_name: "CAT:" + oldKat, col: 1, value: "CAT:" + newKat, sheet: CURSHEET() }));
  chain.then(() => {
    st.innerHTML = '<span class="ok">✅ Nama kategori diganti! Refresh web utama.</span>';
    document.getElementById("catNameInput").value = "";
    btn.disabled = false;
    ALL_ITEMS.forEach(o => {
      if(String(o.kategori || "").trim() === oldKat) o.kategori = newKat;
      if(String(o.name).trim() === "CAT:" + oldKat) o.name = "CAT:" + newKat;
    });
    ["catSel","catRenameSel","addCatSel","editCatSel"].forEach(id => {
      const s = document.getElementById(id);
      if(!s) return;
      Array.from(s.options).forEach(p => { if(p.value === oldKat){ p.value = newKat; p.textContent = newKat.slice(0, 70); } });
      s.value = newKat;
    });
    document.getElementById("catRenameOldName").textContent = newKat;
    prefill();
    prefillCat();
  }).catch(() => { st.innerHTML = '<span class="err">Gagal kirim, cek koneksi.</span>'; btn.disabled = false; });
}


/* ===== LUCKY SPIN GRAND PRIZE ADMIN PANEL ===== */
const SPIN_STATE_KEY = "LUCKY_SPIN_STATE_V1";
const SPIN_LOCAL_KEY = "rockstar_lucky_spin_state_v1";
const SPIN_BC_NAME = "rockstar_lucky_spin_channel";
const SPIN_COLORS = [
  "#7C3AED", "#06B6D4", "#EC4899", "#F59E0B", "#10B981",
  "#2B4EFF", "#EF4444", "#A855F7", "#14B8A6", "#F97316"
];

let SPIN_CATALOG_PRODUCTS = [];

let SPIN_STATE = {
  prizeName: "Secret Brainrot",
  prizeProduct: null,
  participants: [
    { id: "p1", username: "BrainrotKing99", tickets: 10, color: SPIN_COLORS[0] },
    { id: "p2", username: "RbxSlayer_ID", tickets: 5, color: SPIN_COLORS[1] },
    { id: "p3", username: "NoobMaster69", tickets: 2, color: SPIN_COLORS[2] },
    { id: "p4", username: "SkibidiSigma", tickets: 8, color: SPIN_COLORS[3] },
    { id: "p5", username: "LuckyPlayer77", tickets: 1, color: SPIN_COLORS[4] },
    { id: "p6", username: "SepuhRoblox_X", tickets: 4, color: SPIN_COLORS[5] }
  ],
  lockedWinnerId: "FAIR_RANDOM",
  spinEvent: null
};

function broadcastSpinState(payload){
  try {
    localStorage.setItem(SPIN_LOCAL_KEY, JSON.stringify(payload));
  } catch(e){}
  if(typeof window !== "undefined" && "BroadcastChannel" in window){
    try {
      const bc = new BroadcastChannel(SPIN_BC_NAME);
      bc.postMessage(payload);
      bc.close();
    } catch(e){}
  }
}

async function persistSpinStateToSupabase(payload){
  payload.updatedAt = new Date().toISOString();
  broadcastSpinState(payload);
  try {
    const serialized = JSON.stringify(payload);
    const checkRes = await fetch(SB_URL + "/rest/v1/info?select=name&name=eq." + encodeURIComponent(SPIN_STATE_KEY), {
      headers: sbH()
    });
    const existing = await checkRes.json();
    if(Array.isArray(existing) && existing.length > 0){
      const patchRes = await fetch(SB_URL + "/rest/v1/info?name=eq." + encodeURIComponent(SPIN_STATE_KEY), {
        method: "PATCH",
        headers: sbH(),
        body: JSON.stringify({ deskripsi: serialized })
      });
      return patchRes.ok;
    } else {
      const postRes = await fetch(SB_URL + "/rest/v1/info", {
        method: "POST",
        headers: sbH(),
        body: JSON.stringify({
          name: SPIN_STATE_KEY,
          kategori: "INFO",
          price: 0,
          coret: 0,
          deskripsi: serialized,
          stock: 0,
          soldout: "",
          image: "",
          sold: 0,
          dilihat: 0
        })
      });
      return postRes.ok;
    }
  } catch(e){
    return false;
  }
}

function renderSpinPrizePreview(){
  const box = document.getElementById("spinPrizePreviewBox");
  const img = document.getElementById("spinPrizePreviewImg");
  const nm = document.getElementById("spinPrizePreviewName");
  const meta = document.getElementById("spinPrizePreviewMeta");
  if(!box) return;
  const prod = SPIN_STATE.prizeProduct;
  if(prod && prod.name){
    box.style.display = "flex";
    if(img){
      if(prod.image){
        img.src = prod.image;
        img.style.display = "block";
      } else {
        img.style.display = "none";
      }
    }
    if(nm) nm.textContent = prod.name;
    if(meta) meta.textContent = (prod.sheet ? "[" + String(prod.sheet).toUpperCase() + "] " : "") + (prod.kategori ? prod.kategori + " • " : "") + "Rp " + Number(prod.price || 0).toLocaleString("id-ID");
  } else {
    box.style.display = "none";
  }
}

function renderSpinPrizeSelector(q){
  const sel = document.getElementById("spinPrizeProductSel");
  if(!sel) return;
  const query = String(q || "").toLowerCase().trim();
  const filtered = SPIN_CATALOG_PRODUCTS.filter(p => {
    if(!query) return true;
    return (p.name + " " + p.kategori + " " + p.sheet).toLowerCase().indexOf(query) !== -1;
  });
  sel.innerHTML = '<option value="">-- Tanpa Produk Katalog / Pakai Nama Hadiah Manual (' + filtered.length + ' produk ready) --</option>';
  const curKey = SPIN_STATE.prizeProduct ? (SPIN_STATE.prizeProduct.sheet + "::" + SPIN_STATE.prizeProduct.name) : "";
  filtered.slice(0, 300).forEach(p => {
    const opt = document.createElement("option");
    const k = p.sheet + "::" + p.name;
    opt.value = k;
    opt.textContent = "[" + String(p.sheet).toUpperCase() + "] " + p.name + " — Rp " + Number(p.price || 0).toLocaleString("id-ID") + " (Stok: " + p.stock + ")";
    sel.appendChild(opt);
  });
  if(curKey && Array.from(sel.options).some(o => o.value === curKey)){
    sel.value = curKey;
  } else {
    sel.value = "";
  }
}

function clearSpinPrizeProduct(){
  SPIN_STATE.prizeProduct = null;
  const sel = document.getElementById("spinPrizeProductSel");
  if(sel) sel.value = "";
  renderSpinPrizePreview();
  const prizeInput = document.getElementById("spinPrizeInput");
  if(prizeInput) prizeInput.focus();
  const st = document.getElementById("statusSpinPrize");
  persistSpinStateToSupabase(SPIN_STATE).then(ok => {
    if(st) st.innerHTML = ok
      ? '<span class="ok">✅ Produk katalog dikosongkan! Anda bebas mengetik hadiah apa saja di kolom Nama Hadiah di bawah.</span>'
      : '<span class="ok">✅ Produk katalog dikosongkan.</span>';
  });
}

function onSelectSpinPrizeProduct(val){
  if(!val){
    clearSpinPrizeProduct();
    return;
  }
  const found = SPIN_CATALOG_PRODUCTS.find(p => (p.sheet + "::" + p.name) === val);
  if(!found) return;
  SPIN_STATE.prizeProduct = {
    name: found.name,
    kategori: found.kategori,
    price: found.price,
    image: found.image,
    sheet: found.sheet
  };
  SPIN_STATE.prizeName = found.name;
  const prizeInput = document.getElementById("spinPrizeInput");
  if(prizeInput) prizeInput.value = found.name;
  renderSpinPrizePreview();
  saveSpinPrize();
}

function renderSpinAdminUI(){
  const listEl = document.getElementById("spinParticipantList");
  const selEl = document.getElementById("spinTargetSel");
  const countEl = document.getElementById("spinTotalCount");
  const ticketsEl = document.getElementById("spinTotalTickets");
  const prizeInput = document.getElementById("spinPrizeInput");
  if(prizeInput && document.activeElement !== prizeInput){
    prizeInput.value = SPIN_STATE.prizeName || "Secret Brainrot";
  }
  renderSpinPrizePreview();
  if(!listEl || !selEl) return;

  const parts = Array.isArray(SPIN_STATE.participants) ? SPIN_STATE.participants : [];
  const totalTickets = parts.reduce((s, p) => s + (Number(p.tickets) || 0), 0);
  if(countEl) countEl.textContent = String(parts.length);
  if(ticketsEl) ticketsEl.textContent = String(totalTickets);

  selEl.innerHTML = '<option value="FAIR_RANDOM">🎲 Acak Murni (Fair Random sesuai Jumlah Tiket)</option>';
  parts.forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = "🔒 Kunci Pemenang: " + p.username + " (" + p.tickets + " Tiket)";
    selEl.appendChild(opt);
  });
  selEl.value = parts.some(p => p.id === SPIN_STATE.lockedWinnerId) ? SPIN_STATE.lockedWinnerId : "FAIR_RANDOM";

  if(!parts.length){
    listEl.innerHTML = '<p class="hint">Belum ada peserta di kloter ini. Tambahkan peserta di atas.</p>';
    return;
  }

  listEl.innerHTML = parts.map((p, idx) => {
    const pct = totalTickets > 0 ? ((Number(p.tickets) / totalTickets) * 100).toFixed(1) : "0.0";
    const col = p.color || SPIN_COLORS[idx % SPIN_COLORS.length];
    return '<div class="arow" style="margin-top:8px;">' +
      '<div class="ainfo" style="display:flex;align-items:center;gap:10px;">' +
        '<span style="width:14px;height:14px;border-radius:999px;background:' + col + ';display:inline-block;flex-shrink:0;border:1px solid rgba(255,255,255,.3);"></span>' +
        '<div><b>' + escAkun(p.username) + '</b> <span style="color:#c084fc;font-weight:700;">(' + p.tickets + ' Tiket)</span>' +
        '<div style="font-size:11.5px;color:var(--mut);">Peluang Menang: <b style="color:#38bdf8;">' + pct + '%</b></div></div>' +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        '<button type="button" class="ghost" style="width:auto;margin:0;padding:7px 12px;font-size:12px;" onclick="startSpinEdit(\'' + p.id + '\')">✏️ Edit</button>' +
        '<button type="button" class="danger" style="width:auto;margin:0;padding:7px 12px;font-size:12px;" onclick="deleteSpinParticipant(\'' + p.id + '\')">🗑️ Hapus</button>' +
      '</div>' +
    '</div>';
  }).join("");
}

function loadSpinAdmin(){
  try {
    const raw = localStorage.getItem(SPIN_LOCAL_KEY);
    if(raw){
      const parsed = JSON.parse(raw);
      if(typeof parsed.prizeName === "string" && parsed.prizeName.trim()) SPIN_STATE.prizeName = parsed.prizeName.trim();
      SPIN_STATE.prizeProduct = (parsed.prizeProduct && typeof parsed.prizeProduct === "object" && parsed.prizeProduct.name) ? parsed.prizeProduct : null;
      if(Array.isArray(parsed.participants)) SPIN_STATE.participants = parsed.participants;
      if(parsed.lockedWinnerId) SPIN_STATE.lockedWinnerId = parsed.lockedWinnerId;
      if(parsed.spinEvent) SPIN_STATE.spinEvent = parsed.spinEvent;
    }
  } catch(e){}
  renderSpinAdminUI();

  fetch(SB_URL + "/rest/v1/info?select=deskripsi&name=eq." + encodeURIComponent(SPIN_STATE_KEY), {
    headers: sbH(),
    cache: "no-store"
  }).then(r => r.json()).then(rows => {
    if(Array.isArray(rows) && rows[0] && rows[0].deskripsi){
      const remote = JSON.parse(rows[0].deskripsi);
      if(typeof remote.prizeName === "string" && remote.prizeName.trim()) SPIN_STATE.prizeName = remote.prizeName.trim();
      SPIN_STATE.prizeProduct = (remote.prizeProduct && typeof remote.prizeProduct === "object" && remote.prizeProduct.name) ? remote.prizeProduct : null;
      if(Array.isArray(remote.participants)) SPIN_STATE.participants = remote.participants;
      if(remote.lockedWinnerId) SPIN_STATE.lockedWinnerId = remote.lockedWinnerId;
      if(remote.spinEvent) SPIN_STATE.spinEvent = remote.spinEvent;
      renderSpinAdminUI();
      renderSpinPrizeSelector(document.getElementById("spinPrizeSearch") ? document.getElementById("spinPrizeSearch").value : "");
    }
  }).catch(() => {});

  // Muat daftar produk READY (tidak sold out & stok > 0) dari katalog (Brainrot, Akun, Topup, Joki) untuk dipilih sebagai hadiah Spin
  Promise.all(["brainrot", "akun", "topup", "joki"].map(tbl =>
    fetch(SB_URL + "/rest/v1/" + tbl + "?select=name,kategori,price,stock,soldout,image,urutan&order=urutan.asc", { headers: sbH() })
      .then(r => r.json())
      .then(rows => {
        const list = Array.isArray(rows) ? rows : [];
        const catMap = {};
        list.forEach(x => {
          if(x && String(x.name || "").indexOf("CAT:") === 0 && x.image){
            const k = String(x.kategori || String(x.name).slice(4)).trim();
            catMap[k] = String(x.image).split("|").map(s => s.trim()).filter(Boolean)[0] || "";
          }
        });
        return list.filter(x => {
          if(!x || !x.name) return false;
          const nm = String(x.name).trim();
          if(nm.indexOf("CAT:") === 0 || nm === "INFO_TEKS") return false;
          const isSoldOut = /^(ya|y|yes|habis|sold)/i.test(String(x.soldout || "").trim());
          const st = Number(x.stock);
          return !isSoldOut && isFinite(st) && st > 0;
        }).map(x => {
          const kat = String(x.kategori || "").trim();
          const firstImg = String(x.image || "").split("|").map(s => s.trim()).filter(Boolean)[0] || catMap[kat] || "";
          return {
            name: String(x.name).trim(),
            kategori: kat,
            price: Number(x.price) || 0,
            stock: Number(x.stock) || 0,
            image: firstImg,
            sheet: tbl
          };
        });
      })
      .catch(() => [])
  )).then(lists => {
    SPIN_CATALOG_PRODUCTS = [].concat.apply([], lists);
    renderSpinPrizeSelector(document.getElementById("spinPrizeSearch") ? document.getElementById("spinPrizeSearch").value : "");
  });
}

function saveSpinPrize(){
  const input = document.getElementById("spinPrizeInput");
  const sel = document.getElementById("spinPrizeProductSel");
  const st = document.getElementById("statusSpinPrize");
  const btn = document.getElementById("spinSavePrizeBtn");
  const val = (input ? input.value : "").trim();
  if(!val){
    if(st) st.innerHTML = '<span class="err">Pilih produk atau isi nama hadiah terlebih dahulu!</span>';
    return;
  }
  SPIN_STATE.prizeName = val;
  if(!sel || !sel.value){
    const matched = SPIN_CATALOG_PRODUCTS.find(p => p.name.toLowerCase() === val.toLowerCase());
    if(matched){
      SPIN_STATE.prizeProduct = {
        name: matched.name,
        kategori: matched.kategori,
        price: matched.price,
        image: matched.image,
        sheet: matched.sheet
      };
    } else {
      SPIN_STATE.prizeProduct = null;
    }
  } else if(SPIN_STATE.prizeProduct && SPIN_STATE.prizeProduct.name !== val){
    const matched = SPIN_CATALOG_PRODUCTS.find(p => p.name.toLowerCase() === val.toLowerCase());
    if(matched){
      SPIN_STATE.prizeProduct = {
        name: matched.name,
        kategori: matched.kategori,
        price: matched.price,
        image: matched.image,
        sheet: matched.sheet
      };
    } else {
      SPIN_STATE.prizeProduct = null;
      if(sel) sel.value = "";
    }
  }
  renderSpinPrizePreview();
  if(btn) btn.disabled = true;
  if(st) st.textContent = "Menyimpan hadiah ke halaman /spin...";
  persistSpinStateToSupabase(SPIN_STATE).then(ok => {
    if(btn) btn.disabled = false;
    if(st) st.innerHTML = ok
      ? '<span class="ok">✅ Hadiah berhasil diatur menjadi: <b>' + escAkun(val) + '</b>!</span>'
      : '<span class="ok">✅ Hadiah tersimpan lokal.</span>';
  });
}

function startSpinEdit(id){
  const p = (SPIN_STATE.participants || []).find(x => x.id === id);
  if(!p) return;
  document.getElementById("spinEditId").value = p.id;
  document.getElementById("spinUserInput").value = p.username;
  document.getElementById("spinTicketInput").value = p.tickets;
  document.getElementById("spinFormTitle").textContent = "✏️ Edit Peserta: " + p.username;
  document.getElementById("spinSaveUserBtn").textContent = "💾 Simpan Perubahan";
  document.getElementById("spinCancelEditBtn").style.display = "inline-block";
  document.getElementById("spinUserInput").focus();
}

function cancelSpinEdit(){
  document.getElementById("spinEditId").value = "";
  document.getElementById("spinUserInput").value = "";
  document.getElementById("spinTicketInput").value = "1";
  document.getElementById("spinFormTitle").textContent = "➕ Tambah / Edit Peserta Spin";
  document.getElementById("spinSaveUserBtn").textContent = "➕ Tambah / Simpan Peserta";
  document.getElementById("spinCancelEditBtn").style.display = "none";
}

function saveSpinParticipant(){
  const editId = document.getElementById("spinEditId").value.trim();
  const username = document.getElementById("spinUserInput").value.trim();
  const tickets = Math.max(1, parseInt(document.getElementById("spinTicketInput").value, 10) || 1);
  const st = document.getElementById("statusSpinUser");
  const btn = document.getElementById("spinSaveUserBtn");

  if(!username){
    st.innerHTML = '<span class="err">Isi Username Roblox peserta terlebih dahulu!</span>';
    return;
  }

  let parts = Array.isArray(SPIN_STATE.participants) ? SPIN_STATE.participants.slice() : [];
  if(editId){
    parts = parts.map(p => p.id === editId ? Object.assign({}, p, { username: username, tickets: tickets }) : p);
  } else {
    const existIdx = parts.findIndex(p => String(p.username).toLowerCase() === username.toLowerCase());
    if(existIdx !== -1){
      parts[existIdx] = Object.assign({}, parts[existIdx], { tickets: (Number(parts[existIdx].tickets) || 0) + tickets });
    } else {
      const col = SPIN_COLORS[parts.length % SPIN_COLORS.length];
      parts.push({ id: "p_" + Date.now(), username: username, tickets: tickets, color: col });
    }
  }

  SPIN_STATE.participants = parts;
  cancelSpinEdit();
  renderSpinAdminUI();

  btn.disabled = true;
  st.textContent = "Menyimpan ke halaman /spin...";
  persistSpinStateToSupabase(SPIN_STATE).then(ok => {
    btn.disabled = false;
    st.innerHTML = ok
      ? '<span class="ok">✅ Peserta tersimpan & langsung tampil di halaman /spin!</span>'
      : '<span class="ok">✅ Tersimpan lokal.</span>';
  });
}

function deleteSpinParticipant(id){
  const p = (SPIN_STATE.participants || []).find(x => x.id === id);
  if(!p) return;
  if(!confirm("Hapus peserta \"" + p.username + "\" dari roda spin?")) return;

  SPIN_STATE.participants = (SPIN_STATE.participants || []).filter(x => x.id !== id);
  if(SPIN_STATE.lockedWinnerId === id) SPIN_STATE.lockedWinnerId = "FAIR_RANDOM";
  renderSpinAdminUI();
  persistSpinStateToSupabase(SPIN_STATE);
}

function resetSpinKloterAdmin(){
  if(!confirm("Reset Kloter? Semua daftar peserta Lucky Spin saat ini akan dikosongkan.")) return;
  SPIN_STATE.participants = [];
  SPIN_STATE.lockedWinnerId = "FAIR_RANDOM";
  SPIN_STATE.spinEvent = null;
  renderSpinAdminUI();
  persistSpinStateToSupabase(SPIN_STATE).then(() => {
    const st = document.getElementById("statusSpinTrigger");
    if(st) st.innerHTML = '<span class="ok">✅ Kloter berhasil di-reset (kosong)!</span>';
  });
}

function changeSpinTarget(val){
  SPIN_STATE.lockedWinnerId = val || "FAIR_RANDOM";
  persistSpinStateToSupabase(SPIN_STATE);
}

function triggerLiveSpinFromAdmin(){
  const parts = Array.isArray(SPIN_STATE.participants) ? SPIN_STATE.participants : [];
  const st = document.getElementById("statusSpinTrigger");
  const btn = document.getElementById("spinTriggerBtn");

  if(!parts.length){
    st.innerHTML = '<span class="err">Belum ada peserta! Tambahkan peserta terlebih dahulu.</span>';
    return;
  }

  const totalTickets = parts.reduce((s, p) => s + (Number(p.tickets) || 0), 0);
  if(totalTickets <= 0) return;

  let currentAngle = 0;
  const slices = parts.map((p, idx) => {
    const t = Number(p.tickets) || 1;
    const deg = (t / totalTickets) * 360;
    const item = {
      participant: Object.assign({}, p, { color: p.color || SPIN_COLORS[idx % SPIN_COLORS.length] }),
      startAngle: currentAngle,
      endAngle: currentAngle + deg
    };
    currentAngle += deg;
    return item;
  });

  const lockedId = document.getElementById("spinTargetSel").value || SPIN_STATE.lockedWinnerId || "FAIR_RANDOM";
  SPIN_STATE.lockedWinnerId = lockedId;

  let targetSlice = null;
  if(lockedId !== "FAIR_RANDOM"){
    targetSlice = slices.find(s => s.participant.id === lockedId) || null;
  }
  if(!targetSlice){
    const rand = Math.random() * totalTickets;
    let cum = 0;
    for(let i = 0; i < slices.length; i++){
      cum += Number(slices[i].participant.tickets) || 1;
      if(rand <= cum){
        targetSlice = slices[i];
        break;
      }
    }
    if(!targetSlice) targetSlice = slices[slices.length - 1];
  }

  const span = targetSlice.endAngle - targetSlice.startAngle;
  const targetLocalAngle = targetSlice.startAngle + span * (0.2 + Math.random() * 0.6);

  const spinEvent = {
    spinId: Date.now(),
    targetLocalAngle: targetLocalAngle,
    winner: targetSlice.participant,
    triggeredAt: Date.now()
  };

  SPIN_STATE.spinEvent = spinEvent;
  btn.disabled = true;
  st.innerHTML = '<span class="ok">🎡 Sinyal terkirim! Roda sedang berputar di halaman /spin selama 6 detik...</span>';

  persistSpinStateToSupabase(SPIN_STATE).then(() => {
    setTimeout(() => {
      btn.disabled = false;
      st.innerHTML = '<span class="ok">🏆 Roda berhenti! Pemenang: <b>' + escAkun(targetSlice.participant.username) + '</b> (' + targetSlice.participant.tickets + ' Tiket)</span>';
    }, 6200);
  });
}

(function autoRestoreAdminSession(){
  try {
    const saved = sessionStorage.getItem(ADMIN_SESSION_PIN_KEY);
    if(saved){
      const pinEl = document.getElementById("pinInput");
      if(pinEl){ pinEl.value = saved; unlock(true); }
    }
  } catch(_){}
})();
