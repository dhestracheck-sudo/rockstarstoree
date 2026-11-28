

let cart = [];

let currentPage = 'home';

let carouselState = {};



const IMG = "";

const FALLBACK_IMG = IMG + "Screenshot 2026-04-14 004434.webp";

function fixImg(f){
  if(!f) return FALLBACK_IMG;
  f = String(f).trim();
  if(!f) return FALLBACK_IMG;
  if(f.indexOf('http') === 0) return f;
  if(/\.png$/i.test(f)) f = f.replace(/\.png$/i, '.webp');
  return IMG + f;
}

/* Thumbnail hemat: sisipkan thumb_ untuk file Storage (fallback ke full bila belum ada) */

function thumbOf(u){
  u = String(u || "");
  if(!u || u.indexOf("/thumb_") !== -1) return u;
  if(u.indexOf("/storage/v1/object/") === -1) return u;
  const i = u.lastIndexOf("/");
  return u.slice(0, i + 1) + "thumb_" + u.slice(i + 1);
}
function tinyOf(u){
  u = String(u || "");
  const match = u.match(/^(.*\/storage\/v1\/object\/public\/foto\/)(?:thumb_|tiny_)?([^/?#]+)([?#].*)?$/i);
  if(!match) return thumbOf(u);
  return match[1] + "tiny_" + match[2] + (match[3] || "");
}
function thumbTag(full, attrs){
  full = fixImg(full);
  const t = thumbOf(full);
  const dimensions = 'width="480" height="480"';
  if(t === full) return `<img ${dimensions} src="${full}" decoding="async" ${attrs} onerror="imgErr(this)">`;
  return `<img ${dimensions} src="${t}" data-full="${full}" decoding="async" ${attrs} onerror="thumbErr(this)">`;
}

function thumbErr(el){

  try {

    const full = el.getAttribute("data-full");

    if(full && el.src !== full){ el.setAttribute("data-full", ""); el.src = full; return; }

  } catch(e) {}

  imgErr(el);

}

/* Emoji cadangan tiap kategori (tampil di atas background biru bila foto kosong/gagal) */

function catEmoji(nm){

  const n = String(nm || "").toLowerCase();

  if(n.includes("robux")) return "💰";

  if(n.includes("bundle")) return "🎁";

  if(n.includes("gamepass") || n.includes("game pass")) return "🎫";

  if(n.includes("akun")) return "👤";

  if(n.includes("joki")) return "🎮";

  if(n.includes("telur") || n.includes("egg")) return "🥚";

  if(n.includes("garden") || n.includes("tanam") || n.includes("seed")) return "🌱";

  if(n.includes("fish") || n.includes("pancing") || n.includes("dadu")) return "🎣";

  if(n.includes("ayam") || n.includes("curi")) return "🐔";

  if(n.includes("koin") || n.includes("coin")) return "🪙";

  if(n.includes("kupon") || n.includes("roll") || n.includes("gulung")) return "🎟️";

  return "🧠";

}

// Gambar gagal load (umumnya thumbnail Drive kena throttle sesaat): coba sekali lagi

// dengan cache-bust, baru fallback. Mencegah gambar hilang-timbul tiap refresh.

function imgErr(el){

  if(!el.dataset.retry){

    el.dataset.retry = "1";

    const s = el.src;

    el.src = s + (s.indexOf("?") === -1 ? "?" : "&") + "r=" + Date.now();

  } else {

    el.onerror = null;

    el.src = FALLBACK_IMG;

  }

}

// Pecah daftar file dipisah "|", buang spasi & koma nyasar (misal "foto.png,").

function splitFiles(v){

  return String(v || "").split("|").map(s => s.trim().replace(/,+$/, "").trim()).filter(Boolean);

}



const brainrotCategories = []; // data dari Google Sheet (lihat loadLiveStock);

const topupCategories = []; // data dari Google Sheet (lihat loadLiveStock);



const akunCategories = []; // data dari Google Sheet (lihat loadLiveStock)



const jokiCategories = [];



const PAGES = { brainrot: () => brainrotCategories, topup: () => topupCategories, akun: () => akunCategories, joki: () => jokiCategories };



function catsOf(page){ return (PAGES[page] || (() => []))(); }



function getCurrentCategories(){

  return catsOf(currentPage);

}



/* ===== rating & bar stok (dari angka Terjual/Sisa) ===== */

function starsOf(item){

  return "★★★★★";

}



function stockBarHTML(item){

  const sold = Number(item.sold) || 0, st = Number(item.stock);

  if(sold > 0 && st > 0){

    const pct = Math.min(100, Math.round(sold / (sold + st) * 100));

    const low = st < 5 ? `<div class="stocklow">⚠️ ${tr("low_a")} ${st} ${tr("low_b")}</div>` : ``;

    return `<div class="stockbar"><i style="width:${pct}%"></i></div><div class="stocktxt">✅ ${tr("sold_done")}: ${sold} • 📦 ${tr("rest_stock")}: ${st}</div>${low}`;

  }

  if(sold > 0) return `<div class="stocktxt">✅ ${tr("sold_done")}: ${sold}</div>`;

  if(st > 0) return `<div class="stocktxt">📦 ${tr("avail_stock")}: ${st}</div>`;

  return "";

}



/* ===== flash sale (diskon dari kolom coret) ===== */

function flashItems(){

  const out = [];

  ['brainrot', 'akun', 'joki'].forEach(page => {

    catsOf(page).forEach((c, i) => {

      c.items.forEach((item, j) => {

        if(item.originalPrice && item.originalPrice > item.price && item.stock !== 0){

          out.push({ page, i, j, item, off: Math.round((1 - item.price / item.originalPrice) * 100) });

        }

      });

    });

  });

  out.sort((a, b) => b.off - a.off);

  return out;
}



function flashAdd(page, i, j){

  const item = catsOf(page)[i].items[j];

  if(item.stock === 0){ alert(tr("habis_alert")); return; }

  cart.push({...item, page});

  logAksi("keranjang", item.name, catsOf(page)[i].name, item.price, page);

  trackClick("tambah_keranjang", item.name, catsOf(page)[i].name);

  if(typeof gtag === "function"){

    trackGaEcommerce("add_to_cart", item, catsOf(page)[i].name, catsOf(page)[i].name, j); if (window.RS_Pixels) RS_Pixels.mapEvent("tambah_keranjang", { nama_produk: item.name, price: item.price, currency: "IDR", kategori: catsOf(page)[i].name });
  }

  syncCart();
  try { if (window.triggerCartFly) window.triggerCartFly(); } catch(e){}

}



function flashTick(){

  const el = document.getElementById("flashtime");

  if(!el) return;

  const now = new Date();

  const end = new Date(now);

  end.setHours(23, 59, 59, 999);

  let s = Math.floor((end - now) / 1000);

  if (s <= 0) s = 24 * 3600 - 1; // tidak pernah mati: langsung mulai lagi 23:59:59

  const h = String(Math.floor(s / 3600)).padStart(2, "0");

  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");

  const ss = String(s % 60).padStart(2, "0");

  el.textContent = h + ":" + m + ":" + ss;

}



function flashHTML(){

  const items = flashItems();

  if(!items.length) return "";

  const cards = items.map(r => {

    const it = r.item;

    const simpleF = (r.page !== "brainrot");

    return `

    <div class="item" data-viewname="${it.name}" data-page="${r.page}" onclick="openDetail('${r.page}',${r.i},${r.j})">

      <div class="thumb">

        <span class="badge-off">-${r.off}%</span>

        <span class="catemoji">${catEmoji(it.name)}</span>

        <span class="viewpill">👁 ${Number(it.dilihat || 0).toLocaleString("id-ID")}</span>

        ${thumbTag(it.img || (it.images && it.images[0]), `alt="${it.name}" loading="lazy"`)}

      </div>

      <div class="ibody">

        <h3>${it.name}</h3>

        <div class="stars">${starsOf(it)}</div>

        ${simpleF ? `<div class="statrow">STATUS&nbsp;<b class="${it.stock === 0 ? "st-no" : "st-ok"}">${it.stock === 0 ? tr("habis") : tr("avail")}</b></div>` : `

        ${stockBarHTML(it)}`}

        <div class="price"><span class="now">${formatCurrency(it.price)}</span><span class="was">Rp ${it.originalPrice.toLocaleString()}</span>${rmFmt(it.price) ? `<div class="rm">${rmFmt(it.price)}</div>` : ``}</div>

        <div class="kilat"><span>${tr("kilat")}</span><span>${tr("safe")}</span><span class="vbadge"><i>✓</i>${tr("verified")}</span></div>

        <button class="btn" onclick="event.stopPropagation();flashAdd('${r.page}',${r.i},${r.j})">${cardAddLabel()}</button>

      </div>

    </div>`;

  }).join("");

  return `

  <div class="flashsec">

    <div class="flashhead" onclick="toggleFlash()"><h3>${tr("flash_t")}</h3><span class="arrow" id="flasharrow">▲</span><span>${tr("flash_click")}</span><span class="fomo">${tr("flash_fomo")}</span><span class="timer" id="flashtime">--:--:--</span></div>

    <div class="flashbody" id="flashbody"><button class="fnav fl" aria-label="Geser kiri" onclick="this.parentElement.querySelector('.flashrow').scrollBy({left:-350,behavior:'smooth'})">&#10094;</button><div class="itemgrid flashrow">${cards}</div><button class="fnav fr" aria-label="Geser kanan" onclick="this.parentElement.querySelector('.flashrow').scrollBy({left:350,behavior:'smooth'})">&#10095;</button></div>

  </div>`;

}



function toggleFlash(){

  const b = document.getElementById("flashbody");

  const a = document.getElementById("flasharrow");

  const open = b.style.display === "none";

  b.style.display = open ? "" : "none";

  if(a) a.textContent = open ? "▲" : "▼";

}



/* Shortcut Flash Sale dari tombol header: buka dulu bagiannya, lalu scroll ke sana */

function goFlash(){

  const jump = function(){

    const sec = document.querySelector(".flashsec");

    if(!sec) return;

    const body = document.getElementById("flashbody");

    if(body && body.style.display === "none") toggleFlash();

    const y = sec.getBoundingClientRect().top + window.pageYOffset - 84;

    window.scrollTo({ top: y, behavior: "smooth" });

  };

  if(document.querySelector(".flashsec")){ jump(); return; }

  if(typeof goHome === "function"){ try { goHome(); } catch(e){} setTimeout(jump, 500); }

}



function startFlashTick(){

  if(window.__flashT) clearInterval(window.__flashT);

  flashTick();

  window.__flashT = setInterval(flashTick, 1000);

}



function discountOf(item){

  if(!item.originalPrice || !item.price || item.originalPrice <= item.price) return 0;

  return Math.round((1 - item.price / item.originalPrice) * 100);

}



function syncCta(){

  const cta = document.getElementById("serverCta");

  if(cta) cta.style.display = (currentPage === 'home') ? "" : "none";

}



/* ===== bottom nav (menu bawah) ===== */

function bnGo(page){

  if(page === 'home') goHome();

  else if(page === 'brainrot') goToBrainrot();

  else if(page === 'akun') goToAkun();

  else if(page === 'topup') goToTopUp();

  else if(page === 'joki') goToJoki();

  else if(page === 'faq') window.location.assign('/faq');
}

function bnSync(){

  document.querySelectorAll('#botnav .bnitem').forEach(function(b){

    b.classList.toggle('active', b.getAttribute('data-page') === currentPage);

  });

}



/* ===== panel menu atas (gaya exstore: ☰ buka/tutup, pindah pencarian ke menu di HP) ===== */
let mnavSavedScrollY = 0;
let mnavSavedBodyStyles = null;
let mnavSavedTopWrapStyles = null;
function lockPageScrollForMnav(){
  const body = document.body;
  if(body.classList.contains("mnav-scroll-locked")) return;
  mnavSavedScrollY = window.scrollY || window.pageYOffset || 0;
  const topWrap = document.querySelector(".topwrap");
  mnavSavedBodyStyles = {
    position: body.style.position,
    top: body.style.top,
    left: body.style.left,
    right: body.style.right,
    width: body.style.width,
    overflow: body.style.overflow
  };
  if(topWrap){
    mnavSavedTopWrapStyles = {
      position: topWrap.style.position,
      top: topWrap.style.top,
      left: topWrap.style.left,
      right: topWrap.style.right,
      width: topWrap.style.width,
      zIndex: topWrap.style.zIndex
    };
    topWrap.style.position = "fixed";
    topWrap.style.top = "0";
    topWrap.style.left = "0";
    topWrap.style.right = "0";
    topWrap.style.width = "100%";
    topWrap.style.zIndex = "101";
  }
  document.documentElement.classList.add("mnav-scroll-locked");
  body.classList.add("mnav-scroll-locked");
  body.style.position = "fixed";
  body.style.top = "-" + mnavSavedScrollY + "px";
  body.style.left = "0";
  body.style.right = "0";
  body.style.width = "100%";
  body.style.overflow = "hidden";
}
function unlockPageScrollForMnav(){
  const body = document.body;
  if(!body.classList.contains("mnav-scroll-locked")) return;
  document.documentElement.classList.remove("mnav-scroll-locked");
  body.classList.remove("mnav-scroll-locked");
  const saved = mnavSavedBodyStyles || {};
  body.style.position = saved.position || "";
  body.style.top = saved.top || "";
  body.style.left = saved.left || "";
  body.style.right = saved.right || "";
  body.style.width = saved.width || "";
  body.style.overflow = saved.overflow || "";
  const topWrap = document.querySelector(".topwrap");
  const savedTopWrap = mnavSavedTopWrapStyles || {};
  if(topWrap){
    topWrap.style.position = savedTopWrap.position || "";
    topWrap.style.top = savedTopWrap.top || "";
    topWrap.style.left = savedTopWrap.left || "";
    topWrap.style.right = savedTopWrap.right || "";
    topWrap.style.width = savedTopWrap.width || "";
    topWrap.style.zIndex = savedTopWrap.zIndex || "";
  }
  window.scrollTo(0, mnavSavedScrollY);
  mnavSavedBodyStyles = null;
  mnavSavedTopWrapStyles = null;
}
function positionMnavPanel(){
  const menu = document.getElementById("mnav");
  const topWrap = document.querySelector(".topwrap");
  if(!menu || !topWrap) return;
  const top = Math.max(0, Math.round(topWrap.getBoundingClientRect().bottom));
  menu.style.setProperty("--mnav-top", top + "px");
}
function toggleMnav(){
  const m = document.getElementById("mnav");
  if(!m) return;
  const open = !m.classList.contains("open");
  m.classList.toggle("open", open);
  if(open){
    positionMnavPanel();
    lockPageScrollForMnav();
  }
  else unlockPageScrollForMnav();
  const b = document.getElementById("burgerBtn");

  if(b) b.textContent = open ? "✕" : "☰";

  placeSearch();
  if(!open){ try { document.getElementById("searchSug").style.display = "none"; } catch(e) {} }

}

function closeMnav(){

  const m = document.getElementById("mnav");

  if(m && m.classList.contains("open")) toggleMnav();

}

function mnavGo(fn){

  closeMnav();

  setTimeout(function(){ try { fn(); } catch(e) {} }, 60);

}

/* Pencarian selalu tampil di baris kedua header (HP) — tidak dipindah ke menu lagi */

function placeSearch(){}

try { placeSearch(); } catch(e) {}

window.addEventListener("resize", function(){
  clearTimeout(window.__psT);
  window.__psT = setTimeout(placeSearch, 150);
  const menu = document.getElementById("mnav");
  if(menu && menu.classList.contains("open")) positionMnavPanel();
});
window.addEventListener("orientationchange", function(){ setTimeout(positionMnavPanel, 200); });
/* bubble "Chat Min Rock" — dihapus */


/* Bahasa + mata uang pindah ke home-08-lang.js (dimuat sebelum file ini). */
function render(){

  try { syncHeroCta(); } catch(e) {}

  const el = document.getElementById("products");

  const title = document.getElementById("pageTitle");

  syncCta();

  try { bnSync(); } catch(e) {}

  if(currentPage === 'home'){

    title.innerHTML = `<h2>${tr("mulai")}</h2><p>${tr("pilih_sub")}</p>`;

    const promoLbl = (typeof lang === "function" && lang() === "en") ? "CHEAPER" : "LEBIH<br>MURAH";
    const promoAria = (typeof lang === "function" && lang() === "en") ? "Cheaper 42%" : "Lebih Murah 42%";

    el.innerHTML = `

      <div class="banners">

        <div class="banner banner-winter banner-has-promo" onclick="goToBrainrot()">

          <span class="banner-frost" aria-hidden="true"></span>

          <span class="banner-promo-ticket" aria-label="${promoAria}">
            <span class="bpt-shell">
              <span class="bpt-inner">
                <span class="bpt-label">${promoLbl}</span>
                <strong class="bpt-pct">42%</strong>
              </span>
            </span>
          </span>

          <small>BRAINROT • PET • TOKEN • TANAMAN</small>

          <h3>${tr("b_brain_t")}</h3>

          <p>${tr("b_brain_d")}</p>

        </div>

        <div class="banner banner-winter" onclick="goToTopUp()">

          <span class="banner-frost" aria-hidden="true"></span>

          <small>ROBUX • GAMEPASS</small>

          <h3>${tr("b_top_t")}</h3>

          <p>${tr("b_top_d")}</p>

        </div>

        <div class="banner banner-winter banner-has-promo" onclick="goToAkun()">

          <span class="banner-frost" aria-hidden="true"></span>

          <span class="banner-promo-ticket" aria-label="${promoAria}">
            <span class="bpt-shell">
              <span class="bpt-inner">
                <span class="bpt-label">${promoLbl}</span>
                <strong class="bpt-pct">42%</strong>
              </span>
            </span>
          </span>

          <small>AKUN SEPUH ROBLOX BERBAGAI MAP</small>

          <h3>${tr("b_akun_t")}</h3>

          <p>${tr("b_akun_d")}</p>

        </div>

        <div class="banner banner-winter" onclick="goToJoki()">

          <span class="banner-frost" aria-hidden="true"></span>

          <small>JOKI SEPUH BERBAGAI MAP</small>

          <h3>${tr("b_joki_t")}</h3>

          <p>${tr("b_joki_d")}</p>

        </div>

      </div>

      <div id="rsRecentWrap"></div>
      <div id="flashwrap"></div>`;

    document.getElementById("flashwrap").outerHTML = flashHTML();
    try { paintRecentViewed(); } catch(e){}

    if(document.getElementById("flashtime")) startFlashTick();

    watchViews();
    return;

  }

  if (currentPage === 'topup') {
    renderRobuxOrderStudio(title, el);
    return;
  }

  const categories = getCurrentCategories();

  if(!categories.length){

    title.innerHTML = `<button class="backbtn" onclick="goHome()">${tr("back_home")}</button>

      <h2>${tr("cat_empty")}</h2><p>${tr("cat_empty_x")}</p>`;

    el.innerHTML = `<div style="text-align:center;padding:30px 10px;">

      <p style="color:var(--mut);">${tr("cat_empty_msg")}</p>

      <button class="btn-primary" onclick="location.reload()">${tr("reload")}</button>

    </div>`;

    return;

  }

  const isJoki = currentPage === 'joki';

  const isAkun = currentPage === 'akun';

  const isBrainrot = currentPage === 'brainrot';

  const heroFn = isJoki ? jokiHeroHTML : (isAkun ? akunHeroHTML : (isBrainrot ? brainrotHeroHTML : null));

  const catHeroHTML = (typeof heroFn === "function") ? heroFn() : ``;

  title.innerHTML = `<button class="backbtn" onclick="goHome()">${tr("back_home")}</button>` + catHeroHTML + `

    <div class="cattitle"><i class="cattitle-spark s1"></i><i class="cattitle-spark s2"></i><i class="cattitle-spark s3"></i><h2>${currentPage === 'brainrot' ? tr("cat_brainrot") : (currentPage === 'akun' ? tr("cat_akun") : (currentPage === 'joki' ? tr("cat_joki") : tr("cat_topup")))}</h2>

    <p>${categories.length} ${tr("cat_sub")}</p></div>`;

  el.innerHTML = `<div class="catgrid">` + categories.map((c,i)=>`

    <div class="catcard" onclick="showItems(${i})">

      <div class="catimgwrap"><span class="catemoji">${catEmoji(c.name)}</span>${thumbTag(c.img, `alt="${c.name}" loading="lazy"`)}</div>

      <div class="catbody"><h3>${c.name}</h3><span class="go">→</span></div>

    </div>`).join("") + `</div>`;

  if (typeof heroFn === "function" && typeof jokiStarsFill === "function") jokiStarsFill();

  watchViews();

}




function isItemAvailable(item){
  if(!item || !item.name) return false;
  var nm = String(item.name || "").trim();
  if(nm.indexOf("CAT:") === 0) return false;
  if(item.soldout && /^(ya|y|yes|habis|sold)/i.test(String(item.soldout).trim())) return false;
  if(typeof item.stock !== "undefined"){
    var s = Number(item.stock);
    if(!Number.isFinite(s) || s <= 0) return false;
  }
  return true;
}

function syncSearchClearBtn(){
  try {
    const inp = document.getElementById("searchInput");
    const btn = document.getElementById("searchClearBtn");
    if(!inp || !btn) return;
    btn.style.display = inp.value.trim().length > 0 ? "inline-flex" : "none";
  } catch(e){}
}

function clearSearchInput(){
  try {
    const inp = document.getElementById("searchInput");
    if(inp) inp.value = "";
    syncSearchClearBtn();
    sugHide();
    render();
    updateUrl();
    if(inp) inp.focus();
  } catch(e){}
}
window.clearSearchInput = clearSearchInput;

function searchCatalog(){

  syncSearchClearBtn();
  const q = document.getElementById("searchInput").value.toLowerCase().trim();

  const el = document.getElementById("products");

  const title = document.getElementById("pageTitle");

  if(q === ""){ render(); sugHide(); return; }

  trackSearch(q);

  const out = [];

  ['brainrot', 'akun', 'joki'].forEach(page => {

    const cats = catsOf(page);

    cats.forEach((c, i) => {

      c.items.forEach((item, j) => {

        if(!isItemAvailable(item)) return;
        if((c.name + " " + item.name).toLowerCase().includes(q)) out.push({page, i, j, cname: c.name, item});

      });

    });

  });

  sugShow(q, out.slice(0, 6));

  if(out.length === 0){

    title.innerHTML = `<h2>${tr("hasil")}</h2><p>${tr("none_a")} "${q}"</p>`;

    el.innerHTML = "";

    return;

  }

  currentPage = out[0].page;

  syncCta();

  title.innerHTML = `<button class="backbtn" onclick="render()">${tr("back")}</button>

    <h2>${tr("hasil")}</h2><p>${out.length} ${tr("cocok_a")} "${q}"</p>`;

  searchOut = out;

  searchN = 10;

  paintSearch();

}



let searchOut = [], searchN = 10000;

function paintSearch(){

  const y = window.scrollY;

  const el = document.getElementById("products");

  el.innerHTML = `<div class="itemgrid">` + searchOut.slice(0, searchN).map(r => itemCard(catsOf(r.page), r.i, r.j)).join("") + `</div>` +

    (searchOut.length > searchN ? `<div style="text-align:center;margin:22px 0;"><button class="btn-ghost" onclick="searchN+=10;paintSearch();">${tr("more_a")} (${searchOut.length - searchN} ${tr("more_b")})</button></div>` : ``);

  scrollToPositionInstant(y);

  watchViews();

}



/* ===== saran cari: muncul saat mengetik, klik = buka detail ===== */

function sugHide(){ const s = document.getElementById("searchSug"); if(s) s.style.display = "none"; }

function sugShow(q, rows){

  const box = document.getElementById("searchSug");

  if(!box || !rows || !rows.length){ sugHide(); return; }

  // Filter ketat: jangan tampilkan produk habis di saran pencarian
  const availableRows = rows.filter(r => r && r.item && isItemAvailable(r.item));
  if(!availableRows.length){ sugHide(); return; }

  box.innerHTML = availableRows.map(r => {

    const cats = catsOf(r.page);

    const im = r.item.img || (r.item.images && r.item.images[0]) || (cats[r.i] && cats[r.i].img) || "";

    const pr = "Rp " + Number(r.item.price || 0).toLocaleString("id-ID");

    const nm = String(r.item.name || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const imgAlt = nm.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    return `<div class="sug" onclick="sugPick('${r.page}',${r.i},${r.j})">` +

      thumbTag(im, `alt="${imgAlt}" loading="lazy" style="width:44px;height:44px;object-fit:cover;border-radius:8px;flex-shrink:0;background:#05080f;"`) +
      `<div><b>${nm}</b><span>${String(r.cname || "").replace(/</g, "&lt;")}</span></div>` +

      `<div class="pr">${pr}</div></div>`;

  }).join("");

  box.style.display = "block";

}

function sugPick(page, i, j){

  sugHide();

  try { closeMnav(); } catch(e) {}

  try { document.getElementById("searchInput").blur(); } catch(e) {}

  openDetail(page, i, j);

}

document.addEventListener("click", e => {

  const w = document.querySelector(".searchwrap");

  if(w && !w.contains(e.target)) sugHide();

});

document.addEventListener("keydown", e => { if(e.key === "Escape") sugHide(); });



function itemCard(categories, i, j){

  const item = categories[i].items[j];

  const category = categories[i];

  const page = (categories === brainrotCategories) ? 'brainrot' : ((categories === akunCategories) ? 'akun' : ((categories === jokiCategories) ? 'joki' : 'topup'));

  const uid = `${page}-${i}-${j}`;

  const hidePrice = item.name.toLowerCase().includes("admin brainrot") && !item.name.toLowerCase().includes("be a lucky block") && !item.name.toLowerCase().includes("be flash");

  const hasCarousel = item.images && item.images.length > 1;

  const itemImg = item.img || (item.images && item.images[0]) || category.img;

  const off = discountOf(item);
  const scarcityBadge = (item.stock > 0 && item.stock <= 5) ? `<span class="badge-scarcity">🔥 Sisa ${item.stock}!</span>` : (item.sold && Number(item.sold) >= 100 ? `<span class="badge-hot">🔥 TERLARIS</span>` : ``);

  const simpleCard = (page !== "brainrot");

  const thumb = hasCarousel ? `

    <div class="thumb mthumb">

      ${off ? `<span class="badge-off">-${off}%</span>` : ``}
      ${scarcityBadge}

      ${item.stock === 0 ? `<div class="soldstamp"><b>SOLD</b></div>` : ``}

      <span class="catemoji">${catEmoji(category.name)}</span>

      <span class="viewpill">👁 ${Number(item.dilihat || 0).toLocaleString("id-ID")}</span>

      <button class="wishbtn${isWished(item.name) ? " on" : ""}" data-wish="${encodeURIComponent(item.name)}" onclick="event.stopPropagation();toggleWish('${page}',${i},${j})">${isWished(item.name) ? "❤️" : "🤍"}</button>

      ${item.images.length > 1 ? `<span class="photo-cnt-pill" aria-label="${item.images.length} foto">📷 ${item.images.length}</span>` : ``}

      ${thumbTag(item.images[0], `id="carousel-${i}-${j}" alt="${item.name}" loading="lazy"`)}

      <button class="mnav l" onclick="event.stopPropagation();carouselPrev(${i},${j})">❮</button>

      <button class="mnav r" onclick="event.stopPropagation();carouselNext(${i},${j})">❯</button>

      <div class="mdots" id="dots-${i}-${j}">

        ${item.images.map((_, idx) => `<i class="${idx === 0 ? 'on' : ''}" onclick="event.stopPropagation();carouselGoto(${i},${j},${idx})"></i>`).join('')}

      </div>

    </div>` : `

      <div class="thumb">

      ${off ? `<span class="badge-off">-${off}%</span>` : ``}
      ${scarcityBadge}

      ${item.stock === 0 ? `<div class="soldstamp"><b>SOLD</b></div>` : ``}

      <span class="catemoji">${catEmoji(category.name)}</span>

      <span class="viewpill">👁 ${Number(item.dilihat || 0).toLocaleString("id-ID")}</span>

      <button class="wishbtn${isWished(item.name) ? " on" : ""}" data-wish="${encodeURIComponent(item.name)}" onclick="event.stopPropagation();toggleWish('${page}',${i},${j})">${isWished(item.name) ? "❤️" : "🤍"}</button>

      ${thumbTag(itemImg, `alt="${item.name}" loading="lazy"`)}

    </div>`;

  return `

  <div class="item" data-viewname="${item.name}" data-page="${page}" onclick="openDetail('${page}',${i},${j})">

    ${thumb}

    <div class="ibody">

      <h3>${item.name}</h3>

      <div class="stars">${starsOf(item)}</div>

      ${simpleCard ? `<div class="statrow">STATUS&nbsp;<b class="${item.stock === 0 ? "st-no" : "st-ok"}">${item.stock === 0 ? tr("habis") : tr("avail")}</b></div>${(page === 'joki' && item.sold) ? `<div class="statrow">TERJUAL&nbsp;<b>🔥 ${item.sold} ${tr("sold_w")}</b></div>` : ``}` : `

      <div class="meta">

        ${item.sold ? `<span class="sold">🔥 ${item.sold} ${tr("sold_w")}</span>` : ``}

        ${item.stock === 0 ? `<span id="stock-${uid}" style="color:var(--red);font-weight:600;">${tr("habis_txt")}</span>` : (item.stock ? `<span class="stock" id="stock-${uid}">${tr("stock")} ${item.stock}</span>` : `<span class="stock" id="stock-${uid}">${tr("stock_na")}</span>`)}

      </div>

      ${stockBarHTML(item)}`}

      <div class="price">

        ${hidePrice

          ? `<span style="color:var(--red);font-weight:600;font-size:14px;">${tr("hubungi")}</span>`

          : `<span class="now">${formatCurrency(item.price)}</span>${item.originalPrice ? `<span class="was">${formatCurrency(item.originalPrice)}</span>` : ``}${rmFmt(item.price) ? `<div class="rm">${rmFmt(item.price)}</div>` : ``}`}

      </div>

      <div class="kilat"><span>${tr("kilat")}</span><span>${tr("safe")}</span><span class="vbadge"><i>✓</i>${tr("verified")}</span></div>

      <button class="btn" ${item.stock === 0 ? 'style="background:#232c44;color:var(--mut);cursor:not-allowed;"' : ''} onclick="event.stopPropagation();${item.stock === 0 ? `alert(tr('habis_alert'))` : `addItem(${i},${j})`}">${item.stock === 0 ? tr("sold_out_btn") : cardAddLabel()}</button>

    </div>

  </div>`;

}



const PAGE_N = 10000;

let shownCat = -1, shownN = PAGE_N;
let currentSortMode = 'default';

function setCatalogSort(mode){
  currentSortMode = mode || 'default';
  paintItems(true);
}
window.setCatalogSort = setCatalogSort;

function showItems(i){

  if (currentPage === 'topup') {
    const tEl = document.getElementById("pageTitle");
    const pEl = document.getElementById("products");
    if (tEl && pEl) renderRobuxOrderStudio(tEl, pEl);
    return;
  }

  const categories = getCurrentCategories();

  const category = categories[i];

  trackClick("buka_kategori", category.name, "");

  if(typeof gtag === "function"){

    trackGaItemList(category, currentPage);
    if (window.RS_Pixels) RS_Pixels.mapEvent("buka_kategori", { nama_kategori: category.name, content_category: category.name });
  }

  shownCat = i;

  shownN = 10;

  paintItems();

  updateUrl();

}

function paintItems(preserveScrollPosition){

  if (currentPage === 'topup') {
    const tEl = document.getElementById("pageTitle");
    const pEl = document.getElementById("products");
    if (tEl && pEl) renderRobuxOrderStudio(tEl, pEl);
    return;
  }

  const categories = getCurrentCategories();

  const category = categories[shownCat];

  if(!category) return;

  const y = window.scrollY;

  const akunCls = (categories === akunCategories) ? " akun" : "";

  syncCta();

  const isJokiCat = (categories === jokiCategories);

  const isAkunCat = (categories === akunCategories);

  const isBrainrotCat = (categories === brainrotCategories);

  const catHero = isJokiCat ? (typeof jokiHeroHTML === "function" ? jokiHeroHTML() : ``) : (isAkunCat ? (typeof akunHeroHTML === "function" ? akunHeroHTML() : ``) : (isBrainrotCat && typeof brainrotHeroHTML === "function" ? brainrotHeroHTML() : ``));

  const quickCatPillsHTML = categories.length > 1
    ? `<div class="rs-cat-pills-wrap" id="rsCatPillsWrap">` + categories.map((c, idx) => {
        const safeCatName = String(c.name || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        return `<button type="button" class="rs-cat-pill${idx === shownCat ? ' active' : ''}" onclick="showItems(${idx})"><span>${catEmoji(c.name)} ${safeCatName}</span><span class="pill-cnt">${(c.items || []).length}</span></button>`;
      }).join("") + `</div>`
    : ``;

  const sortBarHTML = category.items.length > 1
    ? `<div class="rs-sort-bar">
        <button type="button" class="rs-sort-pill${currentSortMode === 'default' ? ' active' : ''}" onclick="setCatalogSort('default')">✨ Semua</button>
        <button type="button" class="rs-sort-pill${currentSortMode === 'popular' ? ' active' : ''}" onclick="setCatalogSort('popular')">🔥 Terpopuler</button>
        <button type="button" class="rs-sort-pill${currentSortMode === 'cheap' ? ' active' : ''}" onclick="setCatalogSort('cheap')">💰 Termurah</button>
        <button type="button" class="rs-sort-pill${currentSortMode === 'expensive' ? ' active' : ''}" onclick="setCatalogSort('expensive')">👑 Sultan</button>
      </div>`
    : ``;

  const readyTotal = category.items.filter(it => (Number(it.stock) || 0) > 0).length;
  const countSub = (readyTotal > 0 && readyTotal < category.items.length)
    ? `${readyTotal} ready • ${category.items.length} total`
    : `${category.items.length} item`;

  document.getElementById("pageTitle").innerHTML = `<button class="backbtn" onclick="render()">${tr("back")}</button>` + catHero + `

    <h2>${category.name}</h2><p>${countSub}</p>` + quickCatPillsHTML + sortBarHTML;

  const sortedIndices = category.items.map((_, idx) => idx);
  // Selalu prioritaskan stok READY di paling atas (SOLD otomatis turun ke bawah)
  sortedIndices.sort((idxA, idxB) => {
    const a = category.items[idxA];
    const b = category.items[idxB];
    const availA = (Number(a.stock) || 0) > 0 ? 1 : 0;
    const availB = (Number(b.stock) || 0) > 0 ? 1 : 0;
    if (availB !== availA) return availB - availA;
    if (currentSortMode === 'popular') {
      const soldDiff = (Number(b.sold) || 0) - (Number(a.sold) || 0);
      if (soldDiff !== 0) return soldDiff;
      return (Number(b.dilihat) || 0) - (Number(a.dilihat) || 0);
    }
    if (currentSortMode === 'cheap') {
      return (Number(a.price) || 0) - (Number(b.price) || 0);
    }
    if (currentSortMode === 'expensive') {
      return (Number(b.price) || 0) - (Number(a.price) || 0);
    }
    return idxA - idxB;
  });

  document.getElementById("products").innerHTML =

    `<div class="itemgrid${akunCls}">` + sortedIndices.slice(0, shownN).map(origJ => itemCard(categories, shownCat, origJ)).join("") + `</div>` +

    (category.items.length > shownN ? `<div style="text-align:center;margin:22px 0;"><button id="moreItemsBtn" class="btn-ghost" onclick="moreItems()">${tr("more_a")} (${category.items.length - shownN} ${tr("more_b")})</button></div>` : ``);

  if ((isJokiCat || isAkunCat || isBrainrotCat) && typeof jokiStarsFill === "function") jokiStarsFill();

  try {
    requestAnimationFrame(function(){
      const wrap = document.getElementById("rsCatPillsWrap");
      const activePill = wrap ? wrap.querySelector(".rs-cat-pill.active") : null;
      if(wrap && activePill){
        const targetScrollLeft = activePill.offsetLeft - (wrap.clientWidth / 2) + (activePill.offsetWidth / 2);
        wrap.scrollTo({ left: Math.max(0, targetScrollLeft), behavior: "smooth" });
      }
    });
  } catch(e){}

  if(preserveScrollPosition) scrollToPositionInstant(y);

  else scrollToCatalog("instant");

  watchViews();
  watchMoreItemsBtn();

}

let moreItemsObs = null;
function watchMoreItemsBtn(){
  try {
    if(moreItemsObs) moreItemsObs.disconnect();
    const btn = document.getElementById("moreItemsBtn");
    if(!btn || typeof IntersectionObserver === "undefined") return;
    moreItemsObs = new IntersectionObserver(function(entries){
      if(entries[0] && entries[0].isIntersecting){ moreItemsObs.disconnect(); moreItems(); }
    }, { rootMargin: "400px" });
    moreItemsObs.observe(btn);
  } catch(e){}
}

function moreItems(){

  shownN += 10;

  paintItems(true);

}



function chatAdmin(){

  window.open("https://wa.me/6289664299571?text=Halo%20admin%2C%20mau%20tanya%20harga%20FISH%20IT!");

}



/* ===== popup detail produk (klik gambar jadi besar) ===== */

let detailCur = null;

function openDetail(page, i, j){
  try { if (window.playClickSound) window.playClickSound(); } catch(e){}

  detailCur = { page: page, i: i, j: j, k: 0, descOpen: false };
  try {
    const _db = document.getElementById("detailBox");
    if (_db) _db.classList.remove("desc-open");
  } catch(e) {}

  try {

    var _c = catsOf(page), _it = _c[i].items[j];

    bumpViewOnce(page, _it);
    logAksi("klik", _it.name, _c[i].name, _it.price, page);

    if (typeof gtag === "function"){
      trackGaEcommerce("select_item", _it, _c[i].name, _c[i].name, j);
      trackGaEcommerce("view_item", _it, _c[i].name, _c[i].name, j);
      if (window.RS_Pixels) RS_Pixels.mapEvent("lihat_produk", { nama_produk: _it.name, price: _it.price, currency: "IDR", kategori: _c[i].name });
    }
  } catch(e) {}

  try {
    let rc = JSON.parse(localStorage.getItem("rs_recent") || "[]");
    if(!Array.isArray(rc)) rc = [];
    rc = [_it.name].concat(rc.filter(x => x !== _it.name)).slice(0, 12);
    localStorage.setItem("rs_recent", JSON.stringify(rc));
    paintRecentViewed();
  } catch(e) {}
  try { renderDetail(); } catch(e) {

    document.getElementById("detailBox").innerHTML = `<h2>😢 Gagal buka produk</h2><p style="color:var(--mut);">Coba tutup lalu buka lagi, atau muat ulang halaman.</p><div class="mactions"><button class="ghost" onclick="closeDetail()">${tr("tutup")}</button></div>`;

  }

  document.getElementById("detailModal").style.display = "block";

}

function closeDetail(){

  document.getElementById("detailModal").style.display = "none";
  try {
    const db = document.getElementById("detailBox");
    if (db) db.classList.remove("desc-open");
  } catch(e) {}

  detailCur = null;

}

function escDetailText(s){
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function countDescWords(s){
  const clean = String(s || "").trim();
  if(!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

function toggleDetailDescSheet(force){
  const db = document.getElementById("detailBox");
  if(!db) return;
  const next = (typeof force === "boolean") ? force : !db.classList.contains("desc-open");
  db.classList.toggle("desc-open", next);
  if(detailCur) detailCur.descOpen = next;
  const btn = document.getElementById("detailDescToggleBtn");
  if(btn){
    const txt = btn.querySelector(".ddob-txt");
    const arr = btn.querySelector(".ddob-arrow");
    if(txt) txt.textContent = next ? "Tutup Kertas Deskripsi" : "Baca Deskripsi Lengkap";
    if(arr) arr.textContent = next ? "✕" : "⤢";
    btn.setAttribute("aria-expanded", String(next));
  }
  if(next){
    const body = db.querySelector(".detail-paper-body");
    if(body){
      body.scrollTop = 0;
      requestAnimationFrame(function(){
        const hint = db.querySelector(".dpf-scroll-hint");
        if(hint){
          hint.style.display = (body.scrollHeight > body.clientHeight + 8) ? "inline" : "none";
        }
      });
    }
  }
}
window.toggleDetailDescSheet = toggleDetailDescSheet;
function closeDetailPaperBtn(){
  if(window.innerWidth < 720){
    closeDetail();
  } else {
    toggleDetailDescSheet(false);
  }
}
window.closeDetailPaperBtn = closeDetailPaperBtn;

function openDetailLightbox(idx){
  if(!detailCur) return;
  try {
    const cats = catsOf(detailCur.page);
    const category = cats[detailCur.i];
    const item = category.items[detailCur.j];
    const files = (item.images && item.images.length) ? item.images : [(item.img || category.img)];
    const k = Math.max(0, Math.min(typeof idx === "number" ? idx : (detailCur.k || 0), files.length - 1));
    let lb = document.getElementById("detailLightbox");
    if(!lb){
      lb = document.createElement("div");
      lb.id = "detailLightbox";
      lb.className = "detail-lb-overlay";
      lb.setAttribute("role", "dialog");
      lb.setAttribute("aria-modal", "true");
      lb.setAttribute("aria-label", "Preview Foto Full HD");
      lb.addEventListener("click", function(ev){ if(ev.target === lb) closeDetailLightbox(); });
      document.body.appendChild(lb);
    }
    lb.dataset.idx = String(k);
    const navHtml = files.length > 1
      ? `<button type="button" class="dlb-nav l" onclick="stepDetailLightbox(-1)" aria-label="Foto sebelumnya">❮</button>
         <button type="button" class="dlb-nav r" onclick="stepDetailLightbox(1)" aria-label="Foto berikutnya">❯</button>`
      : ``;
    lb.innerHTML = `
      <div class="dlb-top">
        <span class="dlb-cap">${escDetailText(item.name)}${files.length > 1 ? ` · ${k + 1}/${files.length}` : ``}</span>
        <button type="button" class="dlb-close" onclick="closeDetailLightbox()" aria-label="Tutup zoom">✕</button>
      </div>
      <div class="dlb-stage">
        ${navHtml}
        <img class="dlb-img" src="${fixImg(files[k])}" alt="${escDetailText(item.name)}" decoding="async" onerror="imgErr(this)">
      </div>`;
    lb.style.display = "flex";
  } catch(e){}
}
function stepDetailLightbox(delta){
  if(!detailCur) return;
  const cats = catsOf(detailCur.page);
  const category = cats[detailCur.i];
  const item = category.items[detailCur.j];
  const files = (item.images && item.images.length) ? item.images : [(item.img || category.img)];
  const lb = document.getElementById("detailLightbox");
  const cur = lb ? Number(lb.dataset.idx || 0) : (detailCur.k || 0);
  const next = (cur + delta + files.length) % files.length;
  detailCur.k = next;
  openDetailLightbox(next);
}
function closeDetailLightbox(){
  const lb = document.getElementById("detailLightbox");
  if(lb) lb.style.display = "none";
}
window.openDetailLightbox = openDetailLightbox;
window.stepDetailLightbox = stepDetailLightbox;
window.closeDetailLightbox = closeDetailLightbox;
document.addEventListener("keydown", function(ev){
  if(ev.key === "Escape"){
    const lb = document.getElementById("detailLightbox");
    if(lb && lb.style.display === "flex"){ closeDetailLightbox(); }
  }
});

/* ===== Per-item Product Schema Injection (Rich Snippets) ===== */

function injectProductSchema(item, category, page, mainImage){

  try {

    const url = `https://rockstarstore.id/?tab=${page}&cat=${encodeURIComponent(category.name)}&item=${encodeURIComponent(item.name)}`;

    const schema = {

      "@context": "https://schema.org",

      "@type": "Product",

      "@id": `https://rockstarstore.id/#product-${page}-${item.name.replace(/[^a-z0-9]/gi,'-').toLowerCase()}`,

      "name": item.name,

      "image": mainImage ? fixImg(mainImage) : `https://rockstarstore.id/ROCKSTARLOGO.png`,

      "description": item.deskripsi || `${category.name} • ${item.stock === 0 ? "Habis" : "Stok " + (item.stock || "-")} • Proses kilat, SAFE 100%`,

      "brand": { "@type": "Brand", "name": "Rockstar.Store" },

      "aggregateRating": {

        "@type": "AggregateRating",

        "ratingValue": "4.9",

        "reviewCount": String(item.dilihat || "1000"),

        "bestRating": "5"

      },

      "offers": {

        "@type": "Offer",

        "priceCurrency": "IDR",

        "price": String(item.price || 0),

        "availability": item.stock === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",

        "url": url,

        "seller": { "@type": "Organization", "name": "Rockstar.Store" }

      }

    };

    // Remove any existing per-item schema

    document.querySelectorAll('script[type="application/ld+json"][data-product-schema]').forEach(el => el.remove());

    const s = document.createElement('script');

    s.type = 'application/ld+json';

    s.setAttribute('data-product-schema', 'true');

    s.textContent = JSON.stringify(schema);

    document.head.appendChild(s);

  } catch(e) {}

}



function renderDetail(){

  if(!detailCur) return;

  const cats = catsOf(detailCur.page);

  const item = cats[detailCur.i].items[detailCur.j];

  const category = cats[detailCur.i];

  const files = (item.images && item.images.length) ? item.images : [(item.img || category.img)];

  const k = Math.min(detailCur.k, files.length - 1);

  detailCur.k = k;

  const off = discountOf(item);



  // Inject per-item Product schema for rich snippets

  injectProductSchema(item, category, detailCur.page, files[k]);



  const rawDesc = String(item.deskripsi || "").trim();
  const fallbackDesc = `${category.name} • ${item.stock === 0 ? tr("habis_txt") : tr("stock") + " " + (item.stock || "-")}${item.sold ? " • 🔥 " + item.sold + " " + tr("sold_w") : ""} • ${tr("kilat")}`;
  const displayDesc = rawDesc || fallbackDesc;
  const descEsc = escDetailText(displayDesc);
  const nameEsc = escDetailText(item.name);
  const wordCount = countDescWords(displayDesc);
  const descOpen = Boolean(detailCur && detailCur.descOpen);
  const detailBoxEl = document.getElementById("detailBox");
  if(detailBoxEl) detailBoxEl.classList.toggle("desc-open", descOpen);

  detailBoxEl.innerHTML = `

    <div class="detail-grid">

      <div class="detail-product-col">

        <button type="button" class="detail-close-x" onclick="closeDetail()" aria-label="Tutup detail produk">✕</button>

        <div class="detail-scroll">

          <div style="position:relative;">

            <img class="detailimg" src="${fixImg(files[k])}" width="480" height="480" alt="${nameEsc}" loading="lazy" decoding="async" onclick="openDetailLightbox(${k})" title="Klik untuk Zoom Full HD" onerror="imgErr(this)">

            <span class="viewpill">👁 ${Number(item.dilihat || 0).toLocaleString("id-ID")}</span>

            <button type="button" class="detail-zoom-pill" onclick="openDetailLightbox(${k})" aria-label="Perbesar foto Full HD">🔍 Zoom HD</button>

            ${item.stock === 0 ? `<div class="soldstamp"><b>SOLD</b></div>` : ``}

            ${files.length > 1 ? `

            <button class="mnav l" onclick="detailGoto(${(k - 1 + files.length) % files.length})">❮</button>

            <button class="mnav r" onclick="detailGoto(${(k + 1) % files.length})">❯</button>` : ``}

          </div>

          ${files.length > 1 ? `<div class="dthumbs">` + files.map((f, idx) =>

            thumbTag(f, `class="${idx === k ? 'on' : ''}" onclick="detailGoto(${idx})" loading="lazy"`)

          ).join("") + `</div>` : ``}

          <h2 class="detail-title">${nameEsc}</h2>

          <div class="stars" style="margin-top:4px;">${starsOf(item)}</div>

          ${(item.stock > 0 && item.stock <= 5) ? `<div class="detail-scarcity-alert"><span>🔥 <b>STOK MENIPIS:</b> Tersisa <b>${item.stock} item</b> lagi — buruan checkout sebelum habis!</span></div>` : ``}

          <div class="detail-desc-preview-card">

            <div class="detail-desc-preview-head">

              <span class="ddp-label">📋 Deskripsi Produk</span>

              <span class="ddp-count">${wordCount.toLocaleString("id-ID")} kata</span>

            </div>

            <p class="detaildesc detaildesc-clamp">${descEsc}</p>

            <button type="button" class="detail-desc-open-btn" id="detailDescToggleBtn" aria-expanded="${descOpen ? "true" : "false"}" onclick="toggleDetailDescSheet()">

              <span class="ddob-ico" aria-hidden="true">📄</span>

              <span class="ddob-txt">${descOpen ? "Tutup Kertas Deskripsi" : "Baca Deskripsi Lengkap"}</span>

              <span class="ddob-arrow" aria-hidden="true">${descOpen ? "✕" : "⤢"}</span>

            </button>

          </div>

          <div class="detailmeta">

            ${item.sold ? `<span class="sold">🔥 ${item.sold} ${tr("sold_w")}</span>` : ``}

            ${item.stock === 0 ? `<span style="color:var(--red);font-weight:600;">${tr("habis_txt")}</span>` : (item.stock ? `<span class="stock">${tr("stock")} ${item.stock}</span>` : ``)}

          </div>

          ${stockBarHTML(item)}

          <div class="kilat" style="margin-top:10px;"><span>${tr("kilat")}</span><span>${tr("safe")}</span><span class="vbadge"><i>✓</i>${tr("verified")}</span></div>

          <div id="togetherBox" style="margin-top:12px;"></div>

        </div>

        <div class="detail-sticky-foot">

          <div class="detail-foot-price">

            <div class="detailprice" style="margin:0;">

              <span class="now">${formatCurrency(item.price)}</span>${item.originalPrice ? `<span class="was">${formatCurrency(item.originalPrice)}</span>` : ``}

              ${rmFmt(item.price) ? `<div class="rm" style="font-size:12px;margin-top:1px;">${rmFmt(item.price)}</div>` : ``}

            </div>

            ${off ? `<span class="badge-off" style="position:static;flex-shrink:0;">-${off}%</span>` : ``}

          </div>

          <div class="mactions" style="margin-top:10px;">

            <button class="ghost detail-ico-btn" title="Wishlist" aria-label="Simpan ke wishlist" onclick="toggleWish(detailCur.page,detailCur.i,detailCur.j,this)">${isWished(item.name) ? "❤️" : "🤍"}</button>

            <button class="ghost detail-ico-btn" title="Salin Link Produk" aria-label="Salin link produk" onclick="shareDetailProduct(this)">🔗</button>

            <button class="go detail-buy-btn" ${item.stock === 0 ? 'style="opacity:.5;"' : ''} onclick="detailAdd()">${item.stock === 0 ? tr("sold_out_btn") : cardAddLabel()}</button>

          </div>

        </div>

      </div>

      <aside class="detail-paper-col" id="detailPaperCol" aria-label="Deskripsi Lengkap Produk">

        <div class="detail-paper-head">

          <button type="button" class="dph-back-mob" onclick="toggleDetailDescSheet(false)" aria-label="Kembali ke produk">← Produk</button>

          <div class="dph-meta">

            <span class="dph-kicker">📄 KERTAS DESKRIPSI LENGKAP</span>

            <strong class="dph-title">${nameEsc}</strong>

          </div>

          <button type="button" class="dph-close" onclick="closeDetailPaperBtn()" aria-label="Tutup">✕</button>

        </div>

        <div class="detail-paper-body">

          <div class="detail-paper-sheet">${descEsc}</div>

        </div>

        <div class="detail-paper-foot">

          <span class="dpf-info">${wordCount.toLocaleString("id-ID")} kata • ${displayDesc.length.toLocaleString("id-ID")} karakter<span class="dpf-scroll-hint" style="display:none;"> • Scroll ke bawah ↓</span></span>

          <button type="button" class="dpf-back-btn" onclick="toggleDetailDescSheet(false)">Tutup Kertas ✕</button>

        </div>

      </aside>

    </div>`;

  paintTogether();

}

function shareDetailProduct(btnEl){
  if(!detailCur) return;
  try {
    const cats = catsOf(detailCur.page);
    const category = cats[detailCur.i];
    const item = category.items[detailCur.j];
    const shareUrl = `https://rockstarstore.id/?tab=${encodeURIComponent(detailCur.page)}&cat=${encodeURIComponent(category.name)}&item=${encodeURIComponent(item.name)}`;
    const onCopied = function(){
      if(btnEl){
        btnEl.innerHTML = "✅";
        setTimeout(function(){ if(btnEl) btnEl.innerHTML = "🔗"; }, 1500);
      }
      if(typeof showCatalogToast === "function"){
        showCatalogToast("🔗 Link produk berhasil disalin! Siap dikirim ke WA.");
      }
    };
    const fallbackCopy = function(){
      const ta = document.createElement("textarea");
      ta.value = shareUrl;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch(e){}
      ta.remove();
      onCopied();
    };
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(shareUrl).then(onCopied).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  } catch(e){}
}

function detailGoto(k){

  if(!detailCur) return;

  detailCur.k = k;

  renderDetail();

}

function detailAdd(){

  if(!detailCur) return;

  const cats = catsOf(detailCur.page);

  const item = cats[detailCur.i].items[detailCur.j];

    if(item.stock === 0){ alert(tr("habis_alert")); return; }

    cart.push({...item, categoryImg: cats[detailCur.i].img, category: cats[detailCur.i].name, page: detailCur.page});

  logAksi("keranjang", item.name, cats[detailCur.i].name, item.price, detailCur.page);

  if(typeof gtag === "function"){

    trackGaEcommerce("add_to_cart", item, cats[detailCur.i].name, cats[detailCur.i].name, detailCur.j); if (window.RS_Pixels) RS_Pixels.mapEvent("tambah_keranjang", { nama_produk: item.name, price: item.price, currency: "IDR", kategori: cats[detailCur.i].name });
  }

  trackClick("tambah_keranjang", item.name, cats[detailCur.i].name);

  syncCart();

  closeDetail();

  openCartModal();

}



function carouselNext(i, j){

  const categories = getCurrentCategories();

  const item = categories[i].items[j];

  const key = `${i}-${j}`;

  carouselState[key] = ((carouselState[key] || 0) + 1) % item.images.length;

  updateCarousel(i, j, carouselState[key]);

}

function carouselPrev(i, j){

  const categories = getCurrentCategories();

  const item = categories[i].items[j];

  const key = `${i}-${j}`;

  carouselState[key] = ((carouselState[key] || 0) - 1 + item.images.length) % item.images.length;

  updateCarousel(i, j, carouselState[key]);

}

function carouselGoto(i, j, index){

  carouselState[`${i}-${j}`] = index;

  updateCarousel(i, j, index);

}

function updateCarousel(i, j, index){

  const categories = getCurrentCategories();

  const item = categories[i].items[j];

  const imgEl = document.getElementById(`carousel-${i}-${j}`);

  const dotsContainer = document.getElementById(`dots-${i}-${j}`);

  if(imgEl){

    delete imgEl.dataset.retry;

    const full0 = fixImg(item.images[index]);

    const t0 = thumbOf(full0);

    if(t0 === full0){ imgEl.onerror = function(){ imgErr(imgEl); }; imgEl.src = full0; }

    else { imgEl.setAttribute("data-full", full0); imgEl.onerror = function(){ thumbErr(imgEl); }; imgEl.src = t0; }

    // preload slide tetangga biar pindah slide instan

    [index + 1, index - 1].forEach(k => {

      const n = (k + item.images.length) % item.images.length;

      const pre = new Image();

      pre.src = fixImg(item.images[n]);

    });

  }

  if(dotsContainer){

    dotsContainer.querySelectorAll('i').forEach((d, idx) => d.classList.toggle('on', idx === index));

  }

}



function goHome(){ currentPage = 'home'; shownCat = -1; render(); updateUrl(); }



function toggleWaPop(){

  const p = document.getElementById("waPop");

  const open = (p.style.display === "none" || !p.style.display);

  p.style.display = open ? "flex" : "none";

  const rb = document.getElementById("rcBubble");  if(rb && rb.style.display !== "none") rb.style.visibility = open ? "hidden" : "";

  if(open && !document.getElementById("waBody").children.length) waBot();

  if(open){

    const inp = document.getElementById("waChatInput");

    if(inp && !inp.value) inp.value = "Halo admin rockstar";

  }

}

function waBot(){

  appendWaMsg(tr("wa_greet"), false);

}

function appendWaMsg(t, me){

  const box = document.getElementById("waBody");

  const d = document.createElement("div");

  d.className = "bm " + (me ? "me" : "bot");

  d.textContent = t;

  box.appendChild(d);

  box.scrollTop = box.scrollHeight;

}

function waQuick(t){

  document.getElementById("waChatInput").value = t;

  waSend();

}

function waSend(){

  const inp = document.getElementById("waChatInput");

  const v = (inp.value || "").trim() || "Halo admin Rockstar.Store!";

  appendWaMsg(v, true);

  inp.value = "";

  setTimeout(function(){ window.open("https://wa.me/6289664299571?text=" + encodeURIComponent(v), "_blank"); }, 450);

}



/* Chat WA Min Rock — tombol foto MIN ROCK & bubble & menu langsung ke WhatsApp */

function openWaChat(msg){

  const t = msg || "Halo Min Rock, saya butuh bantuan 🙏";

  try { window.open("https://wa.me/6289664299571?text=" + encodeURIComponent(t), "_blank"); } catch(e) {}

}

function toggleTestiPop(){

  const p = document.getElementById("testiPop");

  p.style.display = (p.style.display === "none" || !p.style.display) ? "flex" : "none";

  const rc = document.getElementById("rockchat");

  if(rc) rc.style.visibility = (p.style.display === "flex") ? "hidden" : "";

}

/* Biru mengikuti katalog yang dibuka */

function syncHeroCta(){

  var m = { brainrot: "ctaBrainrot", topup: "ctaTopup", akun: "ctaAkun", joki: "ctaJoki" };

  Object.keys(m).forEach(function(k){

    var b = document.getElementById(m[k]);

    if(b) b.className = (currentPage === k) ? "btn-primary" : "btn-ghost";

  });

}

/* Pengumuman selalu tampil (lipat otomatis dimatikan) */

function scrollToPositionInstant(top){

  try { window.scrollTo(window.scrollX || 0, Math.max(0, Number(top) || 0)); } catch(e) {}

}

function scrollToCatalog(behavior){

  try {

    requestAnimationFrame(function(){

      const section = document.querySelector("main.section");

      if(!section) return;

      const sticky = document.querySelector(".topwrap");

      const offset = sticky ? Math.ceil(sticky.getBoundingClientRect().height) : 0;

      const top = section.getBoundingClientRect().top + window.pageYOffset - offset - 10;

      if(behavior === "instant") scrollToPositionInstant(top);

      else window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });

    });

  } catch(e) {}

}

function goToCatalogPage(page){

  currentPage = page;

  shownCat = -1;

  render();

  updateUrl();

  scrollToCatalog("instant");

}

function goToBrainrot(){ goToCatalogPage('brainrot'); }

function goToTopUp(){ goToCatalogPage('topup'); }

function goToAkun(){ goToCatalogPage('akun'); }

function goToJoki(){ goToCatalogPage('joki'); }



/* ===== deep links + page-specific SEO metadata =====

   URL shareable: /?tab=brainrot&cat=Grow%20A%20Garden%202  |  /?q=kata+kunci */

const SEO_PAGES = {

  home: { title: "Rockstar.Store | Solusi Sepuh Roblox", description: "Rockstar.Store — Solusi sepuh Roblox Indonesia & Malaysia! Jual item & pet Brainrot, akun sepuh data polos, top up Robux & jasa joki aman, proses kilat." },

  brainrot: { title: "Item Brainrot Roblox | Rockstar.Store", description: "Jelajahi item Brainrot Roblox dari berbagai map. Lihat kategori, detail produk, dan harga di katalog Rockstar.Store." },

  topup: { title: "Top Up Robux Roblox | Rockstar.Store", description: "Pilih paket top up Robux Roblox di Rockstar.Store. Cek pilihan nominal, metode pembayaran, dan cara pemesanan." },

  akun: { title: "Akun Roblox Sepuh | Rockstar.Store", description: "Cari akun Roblox sepuh untuk berbagai map di Rockstar.Store. Lihat detail akun, harga, dan ketersediaannya sebelum memesan." },

  joki: { title: "Jasa Joki Roblox Aman & Cepat | Rockstar.Store", description: "Cari jasa joki Roblox untuk map favoritmu. Lihat pilihan layanan, harga, dan cara pemesanan di Rockstar.Store." }

};

function setMetaName(name, content){

  let tag = document.head.querySelector('meta[name="' + name + '"]');

  if(!tag){ tag = document.createElement("meta"); tag.setAttribute("name", name); document.head.appendChild(tag); }

  tag.setAttribute("content", content);

}

function setMetaProperty(property, content){

  let tag = document.head.querySelector('meta[property="' + property + '"]');

  if(!tag){ tag = document.createElement("meta"); tag.setAttribute("property", property); document.head.appendChild(tag); }

  tag.setAttribute("content", content);

}

function syncSeoMetadata(){

  try {

    const page = SEO_PAGES[currentPage] || SEO_PAGES.home;

    const cat = (currentPage !== "home" && shownCat >= 0) ? getCurrentCategories()[shownCat] : null;

    const params = new URLSearchParams(location.search);

    const isSearchPage = !!(params.get("q") || "").trim();

    const title = cat ? (cat.name + " | Rockstar.Store") : page.title;

    const description = cat

      ? ("Jelajahi " + cat.name + " di Rockstar.Store. Periksa detail produk, harga, dan ketersediaan sebelum memesan.")

      : page.description;

    const cleanTabPaths = {

      brainrot: "/brainrot",

      akun: "/akun-sepuh",

      joki: "/joki-roblox",

      topup: "/topup-robux"

    };

    const canonicalUrl = (!isSearchPage && currentPage !== "home" && !cat && cleanTabPaths[currentPage])

      ? new URL(cleanTabPaths[currentPage], location.origin)

      : (() => {

          const canonicalParams = new URLSearchParams();

          if(!isSearchPage && currentPage !== "home"){

            canonicalParams.set("tab", currentPage);

            if(cat) canonicalParams.set("cat", cat.name);

          }

          const u = new URL(location.pathname, location.origin);

          u.search = canonicalParams.toString();

          return u;

        })();

    let canonical = document.head.querySelector('link[rel="canonical"]');

    if(!canonical){ canonical = document.createElement("link"); canonical.setAttribute("rel", "canonical"); document.head.appendChild(canonical); }

    canonical.setAttribute("href", canonicalUrl.href);

    document.title = title;

    setMetaName("description", description);

    setMetaName("robots", isSearchPage ? "noindex, follow" : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1");

    setMetaProperty("og:title", title);

    setMetaProperty("og:description", description);

    setMetaProperty("og:url", canonicalUrl.href);

    setMetaName("twitter:title", title);

    setMetaName("twitter:description", description);

    if (window.gtag){

      if (window.__rockGaStarted){ window.gtag("event", "page_view", { page_title: title, page_location: canonicalUrl.href }); if (window.RS_Pixels) RS_Pixels.mapEvent("page_view", { page_title: title, page_location: canonicalUrl.href }); }

      window.__rockGaStarted = true;

    }

  } catch(e){}

}

function updateUrl(){

  try {

    const p = new URLSearchParams();

    if(currentPage !== "home") p.set("tab", currentPage);

    if(currentPage !== "home" && shownCat >= 0){

      const c = getCurrentCategories()[shownCat];

      if(c) p.set("cat", c.name);

    }

    const qs = p.toString();

    history.replaceState({ rs: 1 }, "", location.pathname + (qs ? "?" + qs : ""));

  } catch(e){}

  syncSeoMetadata();

}

function applyDeepLink(preserveScrollPosition){

  try {

    const p = new URLSearchParams(location.search);

    const q = (p.get("q") || "").trim();

    if(q){

      syncSeoMetadata();

      const inp = document.getElementById("searchInput");

      if(inp){ inp.value = q; searchCatalog(); }

      return true;

    }

    const tab = (p.get("tab") || "").toLowerCase();

    const cat = (p.get("cat") || "").trim();

    const itemParam = (p.get("item") || "").trim();

    if(tab && catsOf(tab).length){

      currentPage = tab;

      render();

      const cats = getCurrentCategories();

      if(cat){

        const idx = cats.findIndex(c => c.name.toLowerCase() === cat.toLowerCase());

        if(idx >= 0){ shownCat = idx; shownN = 10; paintItems(!!preserveScrollPosition); }

      }

      if(itemParam && !window.__deepLinkItemOpened){
        const targetLower = itemParam.toLowerCase();
        let foundCat = -1, foundItem = -1;
        if(shownCat >= 0 && cats[shownCat]){
          const jIdx = cats[shownCat].items.findIndex(it => (it.name || "").toLowerCase() === targetLower);
          if(jIdx >= 0){ foundCat = shownCat; foundItem = jIdx; }
        }
        if(foundCat < 0){
          for(let ci = 0; ci < cats.length; ci++){
            const ji = cats[ci].items.findIndex(it => (it.name || "").toLowerCase() === targetLower);
            if(ji >= 0){ foundCat = ci; foundItem = ji; break; }
          }
        }
        if(foundCat >= 0 && foundItem >= 0){
          window.__deepLinkItemOpened = true;
          if(shownCat !== foundCat){
            shownCat = foundCat;
            shownN = 10;
            paintItems(!!preserveScrollPosition);
          }
          setTimeout(function(){ openDetail(currentPage, foundCat, foundItem); }, 60);
        }
      }

      updateUrl();

      return true;

    }

  } catch(e){}

  return false;

}



function syncCart(){

  const n = cart.length;
  const cc = document.getElementById("cartCount");
  const nStr = String(n);
  if(cc){ cc.textContent = nStr; cc.setAttribute("data-count", nStr); }
  const tot = document.getElementById("total");
  if(tot){ tot.textContent = nStr; tot.setAttribute("data-count", nStr); }
  const mc = document.getElementById("mnavCartCount");
  if(mc) mc.textContent = nStr;

}



function addItem(i,j){

  const categories = getCurrentCategories();

  const item = categories[i].items[j];

  if(item.stock === 0){ alert(tr("habis_alert")); return; }

  cart.push({...item, categoryImg: categories[i].img, category: categories[i].name, page: currentPage});

  logAksi("keranjang", item.name, categories[i].name, item.price, currentPage);

  trackClick("tambah_keranjang", item.name, categories[i].name);

  if(typeof gtag === "function"){

    trackGaEcommerce("add_to_cart", item, categories[i].name, categories[i].name, j); if (window.RS_Pixels) RS_Pixels.mapEvent("tambah_keranjang", { nama_produk: item.name, price: item.price, currency: "IDR", kategori: categories[i].name });
  }

  syncCart();
  try { if (window.triggerCartFly) window.triggerCartFly(); } catch(e){}

}



function trackSearch(q){

  if(typeof gtag === "function"){

    gtag("event", "cari_barang", { kata_cari: q }); if (window.RS_Pixels) RS_Pixels.mapEvent("cari_barang", { kata_cari: q, search_string: q });

  }

  trackClick("cari_barang", q, "");

}



// Hitung dilihat hemat kuota Supabase & ramah HP kentang:
// Hanya kirim PATCH ke Supabase saat produk benar-benar dibuka/diklik (1x per sesi), bukan saat sekadar lewat di scroll.
const viewedInSession = (function(){
  try {
    const raw = sessionStorage.getItem("rs_viewed_v1");
    return new Set(raw ? JSON.parse(raw) : []);
  } catch(e){ return new Set(); }
})();

function markViewedInSession(key){
  try {
    viewedInSession.add(key);
    if(viewedInSession.size <= 300){
      sessionStorage.setItem("rs_viewed_v1", JSON.stringify(Array.from(viewedInSession)));
    }
  } catch(e){}
}

function bumpViewOnce(pg, item){
  try {
    if(!item || !item.name || pg === "topup") return;
    const nm = String(item.name).trim();
    const sessionKey = pg + ":" + nm;
    if(viewedInSession.has(sessionKey)) return;
    markViewedInSession(sessionKey);

    const cur = Number(item.dilihat) || 0;
    const nextV = cur + 1;
    item.dilihat = nextV;

    document.querySelectorAll('.item[data-viewname]').forEach(function(el){
      if(el.dataset.viewname === nm && el.dataset.page === pg){
        const vp = el.querySelector(".viewpill");
        if(vp) vp.textContent = "👁 " + Number(nextV).toLocaleString("id-ID");
      }
    });

    const tbl = sbTableOf(pg);
    const H = { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json", Prefer: "return=minimal" };
    fetch(SB_URL + "/rest/v1/" + tbl + "?name=eq." + encodeURIComponent(nm), {
      method: "PATCH", headers: H, body: JSON.stringify({ dilihat: nextV }), keepalive: true
    }).catch(function(){});
  } catch(e){}
}

function watchViews(){
  // Dinonaktifkan pada scroll untuk menghemat 95% request PATCH Supabase & menjaga scroll 60 FPS di HP kentang.
}



// Statistik sendiri ke Sheet tab "Statistik" (ringan, tidak menunggu respon).
// trackClick dinonaktifkan (hemat kuota) — tinggal gtag Analytics saja.
function trackClick(ev, nama, kat){ return; }

function gaPrice(value){
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const raw = String(value == null ? "" : value).trim().replace(/[^\d.,-]/g, "");
  if (!raw) return null;
  let normalized = raw;
  if (raw.includes(".") && raw.includes(",")) {
    normalized = raw.lastIndexOf(",") > raw.lastIndexOf(".")
      ? raw.replace(/\./g, "").replace(",", ".")
      : raw.replace(/,/g, "");
  } else if (raw.includes(",")) {
    normalized = /,\d{3}$/.test(raw) ? raw.replace(/,/g, "") : raw.replace(",", ".");
  } else if (raw.includes(".")) {
    normalized = /\.\d{3}$/.test(raw) ? raw.replace(/\./g, "") : raw;
  }
  const price = Number(normalized);
  return Number.isFinite(price) ? price : null;
}

function gaItem(item, categoryName, index){
  const name = String(item && item.name || "").trim().slice(0, 100);
  if (!name) return null;
  const source = item || {};
  const category = String(categoryName || "").trim().slice(0, 100);
  const product = {
    item_id: String(source.id || source.sku || `${category || "lainnya"}|${name}`).slice(0, 100),
    item_name: name,
    item_brand: "Rockstar.Store",
    quantity: 1,
  };
  if (category) product.item_category = category;
  const price = gaPrice(item.price);
  if (price !== null) product.price = price;
  if (Number.isInteger(index) && index >= 0) product.index = index;
  return product;
}

function trackGaEcommerce(eventName, item, categoryName, listName, index){
  if (typeof window.gtag !== "function") return;
  const product = gaItem(item, categoryName, index);
  if (!product) return;
  const params = { currency: "IDR", items: [product] };
  if (listName) {
    params.item_list_id = `${currentPage || "katalog"}:${String(listName)}`.slice(0, 100);
    params.item_list_name = String(listName).slice(0, 100);
  }
  if ((eventName === "view_item" || eventName === "add_to_cart") && product.price !== undefined) {
    params.value = product.price * product.quantity;
  }
  window.gtag("event", eventName, params);
}

function trackGaItemList(category, pageName){
  if (typeof window.gtag !== "function" || !category || !Array.isArray(category.items)) return;
  const items = category.items.slice(0, 10)
    .map((item, index) => gaItem(item, category.name, index))
    .filter(Boolean);
  if (!items.length) return;
  const listName = String(category.name || "Kategori").slice(0, 100);
  window.gtag("event", "view_item_list", {
    currency: "IDR",
    item_list_id: `${pageName || "katalog"}:${listName}`.slice(0, 100),
    item_list_name: listName,
    items,
  });
}

const SHEET_URL = "https://script.google.com/macros/s/AKfycbxFQEIeLqMYXC6tN7SG8i5Un7FDM_QgEJ7-Y78uihxjHBfC01TvyEk082nKzG5y5aip/exec";


function openServerModal(){ document.getElementById("serverModal").style.display = "block"; }

function closeServerModal(){ document.getElementById("serverModal").style.display = "none"; }

document.getElementById("serverModal").addEventListener('click', e => {

  if(e.target.id === "serverModal") closeServerModal();

});



function cardAddLabel(){
  try {
    const l = typeof lang === "function" ? lang() : "id";
    if(l === "en") return "+ Cart";
    if(l === "id") return "+ Keranjang";
  } catch(_) {}
  return tr("add_cart");
}

function groupCartItems(){
  const map = new Map();
  cart.forEach((item, idx) => {
    const key = String(item.page || "") + "|" + String(item.name || "") + "|" + String(item.price || 0);
    if(!map.has(key)){
      map.set(key, { key, item, qty: 0, indices: [] });
    }
    const g = map.get(key);
    g.qty += 1;
    g.indices.push(idx);
  });
  return Array.from(map.values());
}

function checkout(){

  if(cart.length==0){ alert(tr("kosong")); return; }

  let previewHTML = `<h2>${tr("preview")}</h2>`;

  let totalPrice = 0;

  const groups = groupCartItems();

  groups.forEach((g, index) => {

    const item = g.item;

    const sub = (Number(item.price) || 0) * g.qty;

    totalPrice += sub;

    let itemImage = fixImg(item.img || (item.images && item.images[0]) || item.categoryImg);
    let itemThumb = thumbOf(itemImage);

    const qtyTag = g.qty > 1 ? ` <span style="color:#f3d27a;">(${g.qty}×)</span>` : "";

    previewHTML += `

      <div class="mrow">

        <img src="${itemThumb}" data-full="${itemImage}" alt="${escDetailText(item.name)}" width="56" height="56" loading="lazy" decoding="async" onerror="thumbErr(this)">

        <div class="grow"><strong>${index+1}. ${escDetailText(item.name)}${qtyTag}</strong><br>${formatCurrency(sub)}${rmFmt(sub) ? `<br><small class="rm">${rmFmt(sub)}</small>` : ``}</div>
      </div>`;

  });

  const isAccountOnly = cart.length > 0 && cart.every(p => String(p.page || "") === "akun");
  const inputLabel = isAccountOnly
    ? "📝 Nama / Catatan Pembeli (Opsional untuk Beli Akun):"
    : "🎮 Username Roblox (Untuk Pengiriman Item / Topup):";
  const inputPlaceholder = isAccountOnly
    ? "Boleh kosong atau tulis catatan untuk admin"
    : "Contoh: BREAKxBooy (tanpa @)";

  let savedRbxUser = "";
  if(!isAccountOnly){
    try { savedRbxUser = String(localStorage.getItem("rs_rbx_user") || "").replace(/^@+/, "").replace(/"/g, "&quot;"); } catch(e){}
  }
  previewHTML += `<div class="mtotal">💰 TOTAL: Rp ${totalPrice.toLocaleString("id-ID")}<br><span>📦 ${cart.length} item</span></div>
    <div style="margin:10px 0 4px;text-align:left;background:rgba(16,28,56,0.75);border:1px solid rgba(114,151,255,0.3);border-radius:10px;padding:10px 12px;">
      <label for="checkoutRbxUser" style="display:block;font-size:12px;font-weight:700;color:#9bb5ff;margin-bottom:6px;">${inputLabel}</label>
      <input id="checkoutRbxUser" type="text" value="${savedRbxUser}" placeholder="${inputPlaceholder}" autocomplete="off" style="width:100%;min-height:42px;padding:9px 11px;border-radius:9px;border:1px solid rgba(153,178,255,0.32);background:#081020;color:#fff;font-size:14px;outline:none;box-sizing:border-box;">
    </div>`;
  previewHTML += `<div style="margin:10px 0;padding:10px 12px;border-radius:11px;background:rgba(37,99,235,0.14);border:1px solid rgba(96,165,250,0.32);font-size:12px;color:#cbd5e1;line-height:1.5;text-align:left;">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;flex-wrap:wrap;gap:4px;">
      <span style="font-weight:800;color:#60a5fa;font-size:12px;display:inline-flex;align-items:center;gap:5px;">
        💡 <b>Panduan Cara Order:</b>
      </span>
      <a href="/faq" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:700;color:#38bdf8;text-decoration:none;display:inline-flex;align-items:center;gap:4px;background:rgba(56,189,248,0.14);padding:2px 8px;border-radius:6px;border:1px solid rgba(56,189,248,0.3);">
        📖 Baca FAQ Order ↗
      </a>
    </div>
    <div style="font-size:11.5px;color:#cbd5e1;">
      Tekan tombol <b>"✓ Kirim ke Admin"</b> untuk mengirim detail pesanan ke WhatsApp. Admin akan langsung memproses dan mengirim nomor rekening / QRIS pembayaran resmi.
    </div>
  </div>`;

  const m = document.createElement('div');
  m.id = 'checkoutModal';
  m.className = 'overlay';
  m.style.display = 'block';
  m.innerHTML = `<div class="modal" style="max-height:90vh;overflow-y:auto;">${previewHTML}
    <div class="mactions">
      <button class="danger" onclick="closeCheckoutPreview()">${tr("batal")}</button>
      <button class="wa" onclick="sendToAdmin()">${tr("kirim")}</button>
    </div></div>`;
  const appContainer = document.querySelector('div[class*="poppins"]') || document.body;
  appContainer.appendChild(m);
  m.addEventListener('click', e => { if(e.target === m) closeCheckoutPreview(); });
}

function closeCheckoutPreview(){ const m = document.getElementById('checkoutModal'); if(m) m.remove(); }

function sendToAdmin(){
  if(cart.length==0){ alert(tr("kosong")); return; }
  const rbxInp = document.getElementById("checkoutRbxUser");
  const isAccountOnly = cart.length > 0 && cart.every(p => String(p.page || "") === "akun");
  const rbxUser = rbxInp ? String(rbxInp.value || "").trim().replace(/^@+/, "") : "";
  try { if(rbxUser && !isAccountOnly) localStorage.setItem("rs_rbx_user", rbxUser); } catch(e){}
  if(typeof gtag === "function"){
    const totalValue = cart.reduce((s, p) => s + (p.price || 0), 0);
    gtag("event", "kirim_ke_admin", { jumlah_item: cart.length, value: totalValue, currency: "IDR" }); if (window.RS_Pixels) RS_Pixels.mapEvent("kirim_ke_admin", { jumlah_item: cart.length, value: totalValue, currency: "IDR" });
  }
  logAksi("checkout", cart.length + " item", "", cart.reduce((s, p) => s + (p.price || 0), 0), "");
  let text = "Halo saya mau beli:%0A";
  groupCartItems().forEach(g => {
    const sub = (Number(g.item.price) || 0) * g.qty;
    const qtySuffix = g.qty > 1 ? " x" + g.qty : "";
    text += "- " + g.item.name + qtySuffix + " (Rp " + sub.toLocaleString("id-ID") + ")%0A";
  });
  if(rbxUser){ text += (isAccountOnly ? "Catatan / Nama: " : "Username Roblox: ") + encodeURIComponent(rbxUser) + "%0A"; }
  if(cart.length > 3){ catatOrder(rbxUser); closeCheckoutPreview(); window.open("https://wa.me/6289664299571?text="+text); return; }
  // Aturan nomor khusus hanya untuk item non-akun (nama akun mengandung "steal" tapi tetap ke admin utama).
  // Keranjang lama tanpa info halaman tetap pakai aturan lama.
  const tagged = cart.some(p => p.page);
  const scope = tagged ? cart.filter(p => String(p.page || "") !== "akun") : cart;
  const hasFishIt = scope.some(item => item.name.toLowerCase().includes("fish it"));
  const hasSab = scope.some(item => item.name.toLowerCase().includes("sab"));
  const hasTopUp = scope.some(item => item.name.toLowerCase().includes("robux") || item.name.toLowerCase().includes("premium") || item.name.toLowerCase().includes("bundle"));
  const hasGamepass = scope.some(item => item.name.toLowerCase().includes("gamepass"));
  const hasSteal = scope.some(item => item.name.toLowerCase().includes("steal"));
  const hasGrowAGarden = scope.some(item => item.name.toLowerCase().includes("grow a garden"));
  const hasIceGolem = scope.some(item => item.name.toLowerCase().includes("ice golem titan(prismatic)"));
  const hasToken = scope.some(item => item.name.toLowerCase().includes("token"));
  let adminNumber = "6289664299571";
  if(scope.length && (hasFishIt || hasSab || hasTopUp || hasGamepass || hasSteal)) adminNumber = "6283114900053";
  if(hasGrowAGarden) adminNumber = "6289664299571";
  if(hasIceGolem) adminNumber = "6289664299571";
  if(hasToken) adminNumber = "6283114900053";
  catatOrder(rbxUser);
  closeCheckoutPreview();
  window.open("https://wa.me/"+adminNumber+"?text="+text);
}

/* Catat order saat checkout. Stok & terjual berubah saat admin tekan Lunas. */
function catatOrder(rbxUser){
  try {
    if(!cart.length) return;
    const cnt = {};
    cart.forEach(p => {
      const k = String(p.name || "");
      if(!k) return;
      if(!cnt[k]) cnt[k] = { q: 0, page: p.page || "" };
      cnt[k].q++;
    });
    const det = Object.keys(cnt).map(nm => ({ n: nm, q: cnt[nm].q, p: cnt[nm].page, ...(rbxUser ? { u: rbxUser } : {}) }));

    const total = cart.reduce((s, p) => s + (p.price || 0), 0);

    const H = { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" };

    fetch(SB_URL + "/rest/v1/orders", { method: "POST", headers: H,

      body: JSON.stringify({ items: JSON.stringify(det), total: total, status: "baru" }), keepalive: true })

    .catch(function(){});

  } catch(e) {}

}



function openCartModal(){

  if(cart.length==0){ alert(tr("kosong")); return; }

  let html = '';

  let totalPrice = 0;

  const groups = groupCartItems();

  groups.forEach((g, gi) => {

    const item = g.item;

    const sub = (Number(item.price) || 0) * g.qty;

    totalPrice += sub;

    const maxStock = Number(item.stock);
    const atMax = Number.isFinite(maxStock) && maxStock > 0 && g.qty >= maxStock;
    const unitHint = g.qty > 1 ? `<small style="color:#94a3b8;font-weight:600;margin-left:5px;">(${g.qty}× ${formatCurrency(item.price)})</small>` : "";
    const cartFullImg = fixImg(item.img || (item.images && item.images[0]) || item.categoryImg);
    const cartThumbImg = thumbOf(cartFullImg);

    html += `

      <div class="mrow">

        <img class="cart-thumb" src="${cartThumbImg}" data-full="${cartFullImg}" alt="${escDetailText(item.name)}" width="48" height="48" loading="lazy" decoding="async" onerror="thumbErr(this)">

        <div class="grow"><strong>${gi+1}. ${escDetailText(item.name)}</strong><br><span style="color:var(--blue2);font-weight:600;">${formatCurrency(sub)}</span>${unitHint}${rmFmt(sub) ? `<br><small class="rm">${rmFmt(sub)}</small>` : ``}</div>

        <div class="cart-row-acts">
          <div class="cqty-wrap" aria-label="Atur jumlah">
            <button type="button" class="cqty-btn" onclick="changeCartQty(${gi}, -1)" aria-label="Kurangi jumlah">−</button>
            <span class="cqty-val">${g.qty}</span>
            <button type="button" class="cqty-btn" ${atMax ? 'disabled' : ''} onclick="changeCartQty(${gi}, 1)" aria-label="Tambah jumlah">+</button>
          </div>
          <button class="del" onclick="removeCartGroup(${gi})">${tr("hapus")}</button>
        </div>

      </div>`;

  });

  html += `<div class="mtotal">💰 TOTAL: Rp ${totalPrice.toLocaleString("id-ID")}<br><span>📦 ${cart.length} item</span></div>`;

  document.getElementById("cartList").innerHTML = html;

  document.getElementById("cartModal").style.display = "block";

}

function changeCartQty(groupIndex, delta){
  const groups = groupCartItems();
  const g = groups[groupIndex];
  if(!g) return;
  if(delta > 0){
    const maxStock = Number(g.item.stock);
    if(Number.isFinite(maxStock) && maxStock > 0 && g.qty >= maxStock){
      alert("Stok maksimal hanya " + maxStock + " item!");
      return;
    }
    cart.push({...g.item});
  } else if(delta < 0){
    const removeAt = g.indices[g.indices.length - 1];
    if(removeAt >= 0) cart.splice(removeAt, 1);
  }
  syncCart();
  if(cart.length === 0){ closeCartModal(); return; }
  openCartModal();
}
window.changeCartQty = changeCartQty;

function removeCartGroup(groupIndex){
  const groups = groupCartItems();
  const g = groups[groupIndex];
  if(!g) return;
  for(let k = g.indices.length - 1; k >= 0; k--){
    cart.splice(g.indices[k], 1);
  }
  syncCart();
  if(cart.length === 0){ closeCartModal(); return; }
  openCartModal();
}
window.removeCartGroup = removeCartGroup;

function removeFromCart(index){

  cart.splice(index, 1);

  syncCart();

  if(cart.length === 0){ closeCartModal(); return; }

  openCartModal();

}

function closeCartModal(){ document.getElementById("cartModal").style.display = "none"; }

document.getElementById("cartModal").addEventListener('click', e => {

  if(e.target.id === "cartModal") closeCartModal();

});

document.getElementById("wishModal").addEventListener('click', e => {

  if(e.target.id === "wishModal") closeWishModal();

});

function cancelCheckout(){

  if(cart.length==0){ alert("Keranjang sudah kosong!"); return; }

  if(confirm(tr("cancel_q"))){

    cart = [];

    syncCart();

  }

}



const SB_URL = "https://mvzlmjgfctdxnjxveuoo.supabase.co";

const SB_KEY = "sb_publishable_ZJIbLAyJKztU0Z14ZyQpGA_9_QooXth";

function sbTableOf(sheet){

  sheet = String(sheet || "").toLowerCase();

  if(sheet === "akun") return "akun";

  if(sheet === "info") return "info";

  if(sheet === "topup") return "topup";

  if(sheet === "joki") return "joki";

  return "brainrot";

}

function sbGet(path){
  return fetch(SB_URL + '/rest/v1/' + path, {
    headers: {
      apikey: SB_KEY,
      Authorization: 'Bearer ' + SB_KEY
    },
    cache: 'no-store'
  }).then(r => r.json()).then(a => Array.isArray(a) ? a : []).catch(() => []);
}

function fetchSheet(sheet, cbName){
  const tbl = sbTableOf(sheet);
  // Untuk tabel info di homepage, ambil HANYA INFO_TEKS dan INFO_KURS (jangan unduh ratusan foto testimoni / state spin)
  if(tbl === "info"){
    return sbGet("info?select=name,deskripsi&name=in.(INFO_TEKS,INFO_KURS,INFO_TEKS_SPEED,INFO_CATALOG_VERSION)");
  }
  return sbGet(tbl + "?select=name,kategori,price,coret,deskripsi,stock,soldout,image,sold,dilihat,urutan&order=urutan");
}

/* ===== catat aktivitas pengunjung (klik / keranjang / checkout) — tanpa data pribadi ===== */

const loggedClicksInSession = new Set();
function logAksi(aksi, name, kat, price, page){

  try {
    // Jangan kirim log ke Supabase untuk klik wishlist lokal agar hemat kuota Log Ingestion
    if(aksi === "wishlist+" || aksi === "wishlist-") return;

    if(aksi === "klik" || aksi === "keranjang"){
      const k = aksi + ":" + String(page || "") + ":" + String(name || "");
      if(loggedClicksInSession.has(k)) return;
      loggedClicksInSession.add(k);
    }

    fetch(SB_URL + "/rest/v1/klik", {

      method: "POST",

      headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },

      body: JSON.stringify({ aksi: aksi, name: String(name || "").slice(0, 200),

        kategori: String(kat || "").slice(0, 100), tab: String(page || ""), price: Number(price) || 0 }),

      keepalive: true

    }).catch(function(){});

  } catch(e) {}

}



/* ===== wishlist (tersimpan di HP, tanpa login) ===== */

function wishList(){ try { const a = JSON.parse(localStorage.getItem("rs_wish") || "[]"); return Array.isArray(a) ? a : []; } catch(e){ return []; } }

function saveWish(a){ try { localStorage.setItem("rs_wish", JSON.stringify(a)); } catch(e){} }

function isWished(nm){ return wishList().indexOf(nm) !== -1; }

function resolveWish(nm){
  const pages = ["brainrot", "topup", "akun", "joki"];
  for(let p = 0; p < pages.length; p++){

    const cats = catsOf(pages[p]);

    for(let i = 0; i < cats.length; i++)

      for(let j = 0; j < cats[i].items.length; j++)

        if(cats[i].items[j].name === nm) return { page: pages[p], i: i, j: j, item: cats[i].items[j], cat: cats[i] };

  }

  return null;

}

function syncWishCount(){

  const n = wishList().length;

  const a = document.getElementById("wishCount");

  if(a) a.textContent = n;

  const a2 = document.getElementById("mnavWishCount");

  if(a2) a2.textContent = n;

}

function clearRecentViewed(){
  try { localStorage.removeItem("rs_recent"); } catch(e){}
  paintRecentViewed();
}

function paintRecentViewed(){
  const wrap = document.getElementById("rsRecentWrap");
  if(!wrap) return;
  let names = [];
  try {
    names = JSON.parse(localStorage.getItem("rs_recent") || "[]");
    if(!Array.isArray(names)) names = [];
  } catch(e){ names = []; }
  const entries = [];
  for(let k = 0; k < names.length && entries.length < 10; k++){
    const r = resolveWish(names[k]);
    if(r && r.item && isItemAvailable(r.item)) entries.push(r);
  }
  if(!entries.length){
    wrap.innerHTML = "";
    return;
  }
  wrap.innerHTML = `<section class="rs-recent-sec" aria-label="Terakhir Kamu Lihat">
    <div class="rs-recent-head">
      <span class="rs-recent-title">👀 Terakhir Kamu Lihat</span>
      <button type="button" class="rs-recent-clear" onclick="clearRecentViewed()">Hapus Riwayat</button>
    </div>
    <div class="rs-recent-track">
      ${entries.map(function(r){
        const img = firstImg(r.item, r.cat.img);
        return `<div class="rs-recent-card" onclick="openDetail('${r.page}',${r.i},${r.j})">
          ${thumbTag(img, `class="rs-recent-img" alt="${String(r.item.name || "Produk Rockstar.Store").replace(/"/g, "&quot;")}" loading="lazy" decoding="async"`)}
          <div class="rs-recent-info">
            <div class="rs-recent-name">${r.item.name}</div>
            <div class="rs-recent-price">${formatCurrency(r.item.price)}</div>
          </div>
        </div>`;
      }).join("")}
    </div>
  </section>`;
}

function paintHot(){
  const track = document.getElementById("hotProductTrack");
  if(!track) return;
  if(paintHot.controller) paintHot.controller.abort();
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  paintHot.controller = controller;
  const requestId = (paintHot.requestId || 0) + 1;
  paintHot.requestId = requestId;
  const hasExistingCards = Boolean(track.querySelector(".hot-product-group"));
  if(!hasExistingCards) track.innerHTML = '<div class="hot-product-message">Memuat produk pilihan…</div>';
  let hasRendered = hasExistingCards;
  const fallbackTimer = window.setTimeout(function(){
    if(!hasRendered) renderProducts(catalogFallback());
  }, 2500);

  function isAvailable(item){
    if(!item || !item.name) return false;
    const markedSoldOut = /^(ya|y|yes|habis|sold)/i.test(String(item.soldout || "").trim());
    const stock = Number(item.stock);
    return Number.isFinite(stock) && stock > 0 && !markedSoldOut;
  }

  function renderProducts(products, finished){
    if(requestId !== paintHot.requestId || !track.isConnected) return;
    products = Array.isArray(products) ? products.filter(function(entry){
      return entry && entry.r && isAvailable(entry.r.item);
    }) : [];
    if(!products.length){
      if(finished){
        track.innerHTML = '<div class="hot-product-message">Belum ada produk tersedia saat ini.</div>';
        hasRendered = true;
      }
      return;
    }
    hasRendered = true;
    window.clearTimeout(fallbackTimer);
    track.replaceChildren();
    function makeGroup(isClone){
      const group = document.createElement("div");
      group.className = "hot-product-group";
      if(isClone) group.setAttribute("aria-hidden", "true");
      products.forEach(function(entry){
        const r = entry.r;
        const item = r.item;
        const card = document.createElement("button");
        card.type = "button";
        card.className = "hot-product-card";
        card.tabIndex = isClone ? -1 : 0;
        card.setAttribute("aria-label", String(item.name || "Produk") + ", Rp " + Number(item.price || 0).toLocaleString("id-ID"));
        card.addEventListener("click", function(){ openDetail(r.page, r.i, r.j); });
        const image = document.createElement("img");
        const fullImage = fixImg(item.img || (item.images && item.images[0]) || r.cat.img);
        image.src = tinyOf(fullImage);
        image.dataset.thumb = thumbOf(fullImage);
        image.dataset.full = fullImage;
        image.alt = String(item.name || "Produk Rockstar.Store");
        image.width = 68;
        image.height = 68;
        image.loading = "lazy";
        image.decoding = "async";
        image.onerror = function(){
          const sameUrl = function(url){
            try { return image.src === new URL(url, location.href).href; }
            catch(e){ return image.src === url; }
          };
          let fallback = image.dataset.thumb;
          image.dataset.thumb = "";
          if(fallback && !sameUrl(fallback)){ image.src = fallback; return; }
          fallback = image.dataset.full;
          image.dataset.full = "";
          if(fallback && !sameUrl(fallback)){ image.src = fallback; return; }
          image.onerror = null;
          image.src = FALLBACK_IMG;
        };
        const info = document.createElement("span");
        info.className = "hot-product-info";
        const name = document.createElement("span");
        name.className = "hot-product-name";
        name.textContent = String(item.name || "Produk Rockstar.Store");
        const meta = document.createElement("span");
        meta.className = "hot-product-meta";
        const clickText = Number(entry.clicks) > 0 ? "🔥 " + Number(entry.clicks) + "x · " : "🔥 Hot product · ";
        meta.textContent = clickText + "Rp " + Number(item.price || 0).toLocaleString("id-ID");
        info.append(name, meta);
        card.append(image, info);
        group.appendChild(card);
      });
      return group;
    }
    track.append(makeGroup(false), makeGroup(true));
  }

  function catalogFallback(){
    const candidates = [];
    ["brainrot", "akun", "topup", "joki"].forEach(function(page){
      catsOf(page).forEach(function(cat, i){
        (cat.items || []).forEach(function(item, j){
          if(!isAvailable(item)) return;
          candidates.push({
            r: { page: page, i: i, j: j, item: item, cat: cat },
            clicks: 0,
            views: Number(item.dilihat) || 0,
            stock: Number(item.stock) || 0
          });
        });
      });
    });
    candidates.sort(function(a, b){ return b.views - a.views || b.stock - a.stock; });
    return candidates.slice(0, 8);
  }

  function buildPopularFromAgg(rows){
    const popular = (Array.isArray(rows) ? rows : []).map(function(row){
      const name = String(row && row.name || "").trim();
      const total = Number(row && row.total) || 0;
      if(!name || total <= 0) return null;
      const r = resolveWish(name);
      return r ? { r: r, clicks: total } : null;
    }).filter(function(entry){
      return entry && isAvailable(entry.r.item);
    }).sort(function(a, b){ return b.clicks - a.clicks; }).slice(0, 8);
    return popular;
  }

  try {
    const cachedRaw = localStorage.getItem("rs_hot_agg_v1");
    if(cachedRaw){
      const cachedObj = JSON.parse(cachedRaw);
      if(cachedObj && cachedObj.t && (Date.now() - cachedObj.t) < 10 * 60 * 1000 && Array.isArray(cachedObj.data)){
        const cachedPopular = buildPopularFromAgg(cachedObj.data);
        if(cachedPopular.length){
          renderProducts(cachedPopular, true);
          window.clearTimeout(fallbackTimer);
          return;
        }
      }
    }
  } catch(e){}

  const requestTimeout = window.setTimeout(function(){
    if(controller) controller.abort();
  }, 4000);
  fetch(SB_URL + "/rest/v1/klik_agregat?select=name,total&order=total.desc&limit=32", {
    headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY },
    ...(controller ? { signal: controller.signal } : {})
  }).then(function(response){
    if(!response.ok) throw new Error("Gagal mengambil data produk populer");
    return response.json();
  }).then(function(rows){
    if(Array.isArray(rows) && rows.length){
      try { localStorage.setItem("rs_hot_agg_v1", JSON.stringify({ t: Date.now(), data: rows })); } catch(e){}
    }
    const popular = buildPopularFromAgg(rows);
    renderProducts(popular.length ? popular : catalogFallback(), true);
  }).catch(function(){
    renderProducts(catalogFallback(), true);
  }).finally(function(){
    window.clearTimeout(requestTimeout);
    window.clearTimeout(fallbackTimer);
  });
}

let TESTIMONI_GALLERY_ITEMS = [];
let TESTIMONI_GALLERY_SHOWN = 0;
let TESTIMONI_GALLERY_LOADING = false;
let TESTIMONI_GALLERY_LOADED_AT = 0;
let TESTIMONI_GALLERY_REQUEST = 0;

function renderTestimoniGallery(){
  const status = document.getElementById("testimoniGalleryStatus");
  const grid = document.getElementById("testimoniGalleryGrid");
  const more = document.getElementById("testimoniGalleryMore");
  if(!status || !grid || !more) return;
  grid.replaceChildren();
  const visible = TESTIMONI_GALLERY_ITEMS.slice(0, TESTIMONI_GALLERY_SHOWN);
  visible.forEach(function(row, index){
    const button = document.createElement("button");
    button.type = "button";
    button.className = "testimoni-photo-link";
    button.setAttribute("aria-label", "Lihat foto testimoni " + (index + 1));
    const image = document.createElement("img");
    image.className = "testimoni-photo";
    image.src = thumbOf(row.image);
    image.dataset.full = row.image;
    image.alt = "Foto testimoni " + (index + 1);
    image.loading = "lazy";
    image.decoding = "async";
    image.onerror = function(){
      if(image.dataset.full && image.src !== image.dataset.full){
        const full = image.dataset.full;
        image.dataset.full = "";
        image.src = full;
      }
    };
    button.appendChild(image);
    button.addEventListener("click", function(){ openTestimoniPhoto(row.image); });
    grid.appendChild(button);
  });
  status.textContent = visible.length
    ? "Menampilkan " + visible.length + " dari " + TESTIMONI_GALLERY_ITEMS.length + " foto testimoni."
    : "Belum ada foto testimoni yang tersimpan.";
  more.style.display = visible.length < TESTIMONI_GALLERY_ITEMS.length ? "block" : "none";
}

function openTestimoniGallery(){
  const modal = document.getElementById("testimoniModal");
  if(!modal) return;
  modal.style.display = "block";
  document.body.style.overflow = "hidden";
  const content = document.getElementById("testimoniGalleryContent");
  const viewer = document.getElementById("testimoniPhotoViewer");
  if(content) content.style.display = "block";
  if(viewer) viewer.style.display = "none";
  if(TESTIMONI_GALLERY_ITEMS.length && Date.now() - TESTIMONI_GALLERY_LOADED_AT < 60000){
    TESTIMONI_GALLERY_SHOWN = Math.min(12, TESTIMONI_GALLERY_ITEMS.length);
    renderTestimoniGallery();
    return;
  }
  if(TESTIMONI_GALLERY_LOADING) return;
  const status = document.getElementById("testimoniGalleryStatus");
  const grid = document.getElementById("testimoniGalleryGrid");
  const more = document.getElementById("testimoniGalleryMore");
  if(status) status.textContent = "Memuat foto testimoni…";
  if(grid) grid.replaceChildren();
  if(more) more.style.display = "none";
  TESTIMONI_GALLERY_LOADING = true;
  const requestId = ++TESTIMONI_GALLERY_REQUEST;
  fetch(SB_URL + "/rest/v1/info?select=name,image,urutan&name=like.INFO_TESTIMONI_*&order=urutan.asc,name.asc&limit=500", {
    headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }
  }).then(function(response){
    if(!response.ok) throw new Error("Gagal mengambil galeri testimoni");
    return response.json();
  }).then(function(rows){
    if(requestId !== TESTIMONI_GALLERY_REQUEST) return;
    const allowedPrefix = SB_URL + "/storage/v1/object/public/foto/";
    TESTIMONI_GALLERY_ITEMS = (Array.isArray(rows) ? rows : []).filter(function(row){
      const name = String(row.name || "").trim();
      const image = String(row.image || "").trim();
      return name.indexOf("INFO_TESTIMONI_") === 0 && image.indexOf(allowedPrefix) === 0;
    }).sort(function(a, b){
      return (Number(a.urutan) || 0) - (Number(b.urutan) || 0) || String(a.name).localeCompare(String(b.name));
    });
    TESTIMONI_GALLERY_LOADED_AT = Date.now();
    TESTIMONI_GALLERY_SHOWN = Math.min(12, TESTIMONI_GALLERY_ITEMS.length);
    renderTestimoniGallery();
  }).catch(function(){
    if(requestId === TESTIMONI_GALLERY_REQUEST && status){
      status.textContent = TESTIMONI_GALLERY_ITEMS.length
        ? "Koneksi galeri terganggu. Foto yang tersimpan sebelumnya tetap bisa dilihat."
        : "Foto testimoni belum dapat dimuat. Coba muat ulang halaman.";
    }
    if(TESTIMONI_GALLERY_ITEMS.length) renderTestimoniGallery();
  }).then(function(){
    if(requestId === TESTIMONI_GALLERY_REQUEST) TESTIMONI_GALLERY_LOADING = false;
  });
}

function loadMoreTestimoni(){
  TESTIMONI_GALLERY_SHOWN = Math.min(TESTIMONI_GALLERY_ITEMS.length, TESTIMONI_GALLERY_SHOWN + 12);
  renderTestimoniGallery();
}

function openTestimoniPhoto(url){
  const content = document.getElementById("testimoniGalleryContent");
  const viewer = document.getElementById("testimoniPhotoViewer");
  const image = document.getElementById("testimoniPhotoViewerImage");
  if(!content || !viewer || !image) return;
  image.src = url;
  content.style.display = "none";
  viewer.style.display = "block";
}

function returnToTestimoniGallery(){
  const content = document.getElementById("testimoniGalleryContent");
  const viewer = document.getElementById("testimoniPhotoViewer");
  if(content) content.style.display = "block";
  if(viewer) viewer.style.display = "none";
}

function closeTestimoniGallery(){
  const modal = document.getElementById("testimoniModal");
  if(modal) modal.style.display = "none";
  document.body.style.overflow = "";
}

window.openTestimoniGallery = openTestimoniGallery;
window.closeTestimoniGallery = closeTestimoniGallery;
window.loadMoreTestimoni = loadMoreTestimoni;
window.returnToTestimoniGallery = returnToTestimoniGallery;
document.addEventListener("keydown", function(event){
  const modal = document.getElementById("testimoniModal");
  if(event.key === "Escape" && modal && modal.style.display === "block") closeTestimoniGallery();
});

function syncWishBtns(nm){
  const on = isWished(nm);

  document.querySelectorAll('[data-wish="' + encodeURIComponent(nm) + '"]').forEach(el => {

    el.textContent = on ? "❤️" : "🤍";

    el.classList.toggle("on", on);

  });

}

function toggleWish(page, i, j, el){

  try {

    const it = catsOf(page)[i].items[j];

    let w = wishList();

    const k = w.indexOf(it.name);

    if(k === -1){ w.push(it.name); logAksi("wishlist+", it.name, catsOf(page)[i].name, it.price, page); }

    else { w.splice(k, 1); logAksi("wishlist-", it.name, catsOf(page)[i].name, it.price, page); }

    saveWish(w);

    syncWishCount();

    if(el && el.classList && el.classList.contains("wishbtn")){

      el.textContent = k === -1 ? "❤️" : "🤍";

      el.classList.toggle("on", k === -1);

    } else {

      syncWishBtns(it.name);

      if(el){ el.textContent = k === -1 ? "❤️" : "🤍"; }

    }

    if(document.getElementById("wishModal").style.display === "block") openWishModal();

  } catch(e) {}

}

function openWishModal(){

  const w = wishList();

  let html = "";

  let shown = 0;

  w.forEach((nm, idx) => {

    const r = resolveWish(nm);

    if(!r) return;

    shown++;

    const pr = (r.item.stock === 0) ? "HABIS" : ("Rp " + Number(r.item.price || 0).toLocaleString("id-ID"));

    html += `<div class="mrow">

      <div class="grow"><strong>${escWish(nm)}</strong><br><span style="color:var(--blue2);font-weight:600;">${pr}</span></div>

      <button class="del" style="background:var(--blue);" onclick="wishAdd('${r.page}',${r.i},${r.j})">🛒</button>

      <button class="del" onclick="wishRemoveAt(${idx})">${tr("hapus")}</button>

    </div>`;

  });

  document.getElementById("wishList").innerHTML = shown ? html : `<p style="color:var(--mut);text-align:center;padding:16px 0;">${tr("wish_empty")}</p>`;

  document.getElementById("wishModal").style.display = "block";

}

function escWish(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

function closeWishModal(){ document.getElementById("wishModal").style.display = "none"; }

let orderCache = null;

function getOrdersOnce(){

  if(orderCache) return Promise.resolve(orderCache);
  try {
    const raw = sessionStorage.getItem("rs_orders_together_v1");
    if(raw){
      const parsed = JSON.parse(raw);
      if(Array.isArray(parsed)){ orderCache = parsed; return Promise.resolve(orderCache); }
    }
  } catch(e){}

  return fetch(SB_URL + "/rest/v1/orders?select=items&order=waktu.desc&limit=120", {

    headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY }

  }).then(r => r.json()).then(a => {

    orderCache = Array.isArray(a) ? a : [];
    try { sessionStorage.setItem("rs_orders_together_v1", JSON.stringify(orderCache)); } catch(e){}

    return orderCache;

  }).catch(() => []);

}

function paintTogether(){

  const box = document.getElementById("togetherBox");

  if(!box || !detailCur) return;

  const cats = catsOf(detailCur.page);

  const cur = cats[detailCur.i].items[detailCur.j];

  getOrdersOnce().then(orders => {

    if(!detailCur || !document.getElementById("togetherBox")) return;

    try {

      const freq = {};

      orders.forEach(o => {

        let det = [];

        try { det = JSON.parse(o.items) || []; } catch(e) {}

        if(!Array.isArray(det)) return;

        const names = det.map(d => String(d.n || ""));

        if(names.indexOf(cur.name) === -1) return;

        names.forEach(nm => { if(nm && nm !== cur.name) freq[nm] = (freq[nm] || 0) + 1; });

      });

      const top = Object.keys(freq).map(k => ({ k: k, v: freq[k] }))

        .sort((a, b) => b.v - a.v).slice(0, 3)

        .map(o => ({ k: o.k, v: o.v, r: resolveWish(o.k) }))

        .filter(o => o.r);

      if(!top.length){ box.style.display = "none"; return; }

      box.style.display = "";

      box.innerHTML = `<b>${tr("together")}</b>` + top.map(o =>

        `<div class="mrow"><div class="grow"><strong>${escWish(o.k).slice(0, 50)}</strong><br>` +

        `<span style="color:var(--blue2);font-weight:600;">Rp ${Number(o.r.item.price || 0).toLocaleString("id-ID")}</span> ` +

        `<span style="color:var(--mut);font-size:12px;">• ${o.v}x ${tr("bought_with")}</span></div>` +

        `<button class="del" style="background:var(--blue);" onclick="togetherAdd('${o.r.page}',${o.r.i},${o.r.j})">🛒</button></div>`

      ).join("");

    } catch(e) {}

  });

}

function togetherAdd(page, i, j){

  try {

    const cats = catsOf(page);

    const item = cats[i].items[j];

    if(item.stock === 0){ alert(tr("habis_alert")); return; }

    cart.push({...item, categoryImg: cats[i].img, category: cats[i].name, page: page});

    logAksi("keranjang", item.name, cats[i].name, item.price, page);

    trackClick("tambah_keranjang", item.name, cats[i].name);

    if(typeof gtag === "function"){

      trackGaEcommerce("add_to_cart", item, cats[i].name, cats[i].name, j);
      if (window.RS_Pixels) RS_Pixels.mapEvent("tambah_keranjang", { nama_produk: item.name, price: item.price, currency: "IDR", kategori: cats[i].name });

    }

    syncCart();

    closeDetail();

    openCartModal();

  } catch(e) {}

}

function wishRemove(nm){

  saveWish(wishList().filter(x => x !== nm));

  syncWishCount();

  syncWishBtns(nm);

  openWishModal();

}

function wishRemoveAt(idx){

  const w = wishList();

  const nm = w[idx];

  w.splice(idx, 1);

  saveWish(w);

  syncWishCount();

  if(nm) syncWishBtns(nm);

  openWishModal();

}

function wishAdd(page, i, j){

  try {

    const cats = catsOf(page);

    const item = cats[i].items[j];

    if(item.stock === 0){ alert(tr("habis_alert")); return; }

    cart.push({...item, categoryImg: cats[i].img, category: cats[i].name, page: page});

    logAksi("keranjang", item.name, cats[i].name, item.price, page);

    trackClick("tambah_keranjang", item.name, cats[i].name);

    if(typeof gtag === "function"){

      trackGaEcommerce("add_to_cart", item, cats[i].name, cats[i].name, j);
      if (window.RS_Pixels) RS_Pixels.mapEvent("tambah_keranjang", { nama_produk: item.name, price: item.price, currency: "IDR", kategori: cats[i].name });

    }

    syncCart();

    closeWishModal();

    openCartModal();

  } catch(e) {}

}



// Cache data Sheet terakhir di browser: kalau fetch lambat/gagal, tampilkan cache

// (bukan data kode lama) supaya kategori baru tidak hilang-timbul.

function loadCached(sheet){

  try {
    if (localStorage.getItem("rs_cache_schema") !== "v20261114_fix_pgrst") {
      ["rs_Brainrot","rs_Topup","rs_Akun","rs_Joki","rs_Info","rs_last_full_sync","rs_catalog_ver"].forEach(function(k){ localStorage.removeItem(k); });
      localStorage.setItem("rs_cache_schema", "v20261114_fix_pgrst");
    }

    const raw = localStorage.getItem("rs_" + sheet);

    if(!raw) return [];

    const o = JSON.parse(raw);

    if(!o || !o.t || (Date.now() - o.t) > 7 * 24 * 60 * 60 * 1000) return [];

    return Array.isArray(o.data) ? o.data : [];

  } catch(e){ return []; }

}



function saveCached(sheet, data){

  try { localStorage.setItem("rs_" + sheet, JSON.stringify({ t: Date.now(), data: data })); } catch(e){}

}



function hasKatArr(arr){

  return arr.length > 0 && arr.some(o => String(o.kategori || "").trim() !== "");

}



let infoTeksValue = "";
let infoTeksSpeed = 22;

let kursRM = 3600;

function rmFmt(rp){
  rp = Number(rp) || 0;
  if(rp <= 0) return "";
  const selected = currency();
  const code = selected === "IDR" || !RS_CURRENCY_INFO[selected] ? "MYR" : selected;
  const info = RS_CURRENCY_INFO[code];
  const rate = code === "MYR" ? (kursRM > 0 ? 1 / kursRM : 0) : (RS_CURRENCIES[code] || 0);
  if(!(rate > 0)) return "";
  const value = rp * rate;
  return "≈ " + info.sym + " " + value.toLocaleString(info.loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function applySpeed(speed){
  var n = Number(speed);
  if(!n || isNaN(n) || n < 1) n = 22;
  n = Math.max(1, Math.min(60, n));
  infoTeksSpeed = n;
  try {
    localStorage.setItem("rs_teks_speed", String(n));
    document.documentElement.style.setProperty("--announce-speed", n + "s");

    const animEls = document.querySelectorAll(".announce .run, .announce .customrun > span");
    animEls.forEach(function(el){
      el.style.paddingLeft = "0";
      el.style.animation = "run " + n + "s linear infinite";
      var anims = el.getAnimations ? el.getAnimations() : [];
      if(anims && anims.length){
        anims.forEach(function(a){
          try {
            if(a.effect && a.effect.updateTiming){
              a.effect.updateTiming({ duration: n * 1000 });
            }
          } catch(_){}
        });
      }
    });
  } catch(e){}
}
window.applySpeed = applySpeed;

try {
  var cachedSp = localStorage.getItem("rs_teks_speed");
  var cNum = Number(cachedSp);
  if(cNum && cNum >= 1 && cNum <= 60) applySpeed(cNum);
  else applySpeed(22);
} catch(e){}

function applyInfoTeks(){
  const el = document.getElementById("customrun");
  const hd = document.querySelector("header");
  applySpeed(infoTeksSpeed);
  if(!el) return;
  if(infoTeksValue){
    const u = infoTeksValue.trim() + " • ";
    const expectedText = u + u + u + u;
    const existingSpan = el.querySelector("span");
    if(!existingSpan || existingSpan.textContent !== expectedText){
      el.innerHTML = "<span>" + expectedText + "</span>";
      applySpeed(infoTeksSpeed);
    }
    el.style.display = "";
    if(hd) hd.style.top = "74px";
  } else {
    el.style.display = "none";
    if(hd) hd.style.top = "37px";
  }
}
function applySnap(b, t, a, j, info){

  infoTeksValue = "";

  if (hasKatArr(b)) rebuildFromSheet(b, brainrotCategories);

  else if (b.length) mergeFromSheet(b);

  if (Array.isArray(t) && t.length) rebuildFromSheet(t, topupCategories);

  if (hasKatArr(a)) rebuildFromSheet(a, akunCategories);

  else if (a.length) mergeFromSheet(a);

  if (Array.isArray(j) && j.length) rebuildFromSheet(j, jokiCategories);

  // Prioritas: sheet Info baru (tab "Info", baris INFO_TEKS). Kalau ada, timpa fallback Brainrot.

  if (Array.isArray(info)) {

    for (var i = 0; i < info.length; i++) {

      var io = info[i];

      if (String(io.name || "").trim() === "INFO_TEKS") { infoTeksValue = String(io.deskripsi || "").trim(); }

      if (String(io.name || "").trim() === "INFO_KURS") { const k = Number(String(io.deskripsi || "").replace(/[^0-9.]/g, "")); if(k > 0) kursRM = k; }
      if (String(io.name || "").trim() === "INFO_TEKS_SPEED") { const sp = Number(String(io.deskripsi || "").replace(/[^0-9.]/g, "")); if(sp > 0) infoTeksSpeed = sp; }
      if (String(io.name || "").trim() === "INFO_CATALOG_VERSION") { const cv = String(io.deskripsi || "").trim(); if(cv) window.__lastRemoteCatalogVer = cv; }

    }

    // Kalau tab Info belum punya baris INFO_TEKS, biarkan fallback dari Brainrot (masa migrasi).

  }

  applyInfoTeks();

}



function buildCodeImg(){

  const codeImg = {};

  [brainrotCategories, topupCategories, akunCategories, jokiCategories].forEach(cats =>

    cats.forEach(c => {

      const ck = "CAT:" + String(c.name).trim();

      if (c.img && !codeImg[ck]) codeImg[ck] = c.img;

      c.items.forEach(it => {

        const k = String(it.name).trim();

        if (!(k in codeImg)) {

          codeImg[k] = (it.images && it.images[0]) || it.img || "";

          if (it.images && it.images.length > 1) codeImg[k + "||IMAGES"] = it.images;

        }

      });

    }));

  return codeImg;

}



// Bangun ulang 1 halaman katalog dari 1 tab Sheet (sistem sama untuk Brainrot & Akun).

// Tab Sheet: name | kategori | price | stock | soldout | image | sold

// Baris name = "CAT:<nama kategori>" = foto display kategori (tidak tampil sebagai produk).

function rebuildFromSheet(arr, targetCats){

  const codeImg = buildCodeImg();

  const groups = {};

  const order = [];

  const catImgSheet = {};

  arr.forEach(o => {

    const nm = String(o.name || "").trim();

    if (!nm || nm.indexOf("CAT:") !== 0) return;

    const targetKat = String(o.kategori || nm.slice(4)).trim() || nm.slice(4).trim();

    const f = splitFiles(o.image)[0] || "";

    if (targetKat && f) catImgSheet[targetKat] = f;

  });

          arr.forEach(o => {

            const name = String(o.name || "").trim();

            if (!name) return;

            if (name === "INFO_TEKS") { infoTeksValue = String(o.deskripsi || "").trim(); return; }

            if (name.indexOf("CAT:") === 0) {
              const categoryName = String(o.kategori || name.slice(4)).trim() || name.slice(4).trim();
              if (categoryName && !groups[categoryName]) {
                groups[categoryName] = { name: categoryName, img: catImgSheet[categoryName] || codeImg["CAT:" + categoryName] || "", items: [] };
                order.push(categoryName);
              }
              return;
            }
    const kat = String(o.kategori || "Lainnya").trim() || "Lainnya";

    if (!groups[kat]) { groups[kat] = { name: kat, img: catImgSheet[kat] || codeImg["CAT:" + kat] || "", items: [] }; order.push(kat); }

    let files = splitFiles(o.image);

    if (!files.length && codeImg[name + "||IMAGES"]) files = codeImg[name + "||IMAGES"];

    if (!files.length && codeImg[name]) files = [codeImg[name]];

    const flagged = /^(ya|y|yes|habis|sold)/i.test(String(o.soldout || "").trim());

            const it = { name: name, price: Number(o.price) || 0, stock: flagged ? 0 : (Number(o.stock) || 0), img: files[0] || "" };

            if (Number(o.sold) > 0) it.sold = Number(o.sold);

            it.dilihat = Number(o.dilihat) || 0;

            if (String(o.deskripsi || "").trim()) it.deskripsi = String(o.deskripsi).trim();

            if (Number(o.coret) > it.price) it.originalPrice = Number(o.coret);

    if (files.length > 1) it.images = files;

    const g = groups[kat];

    it._ord = g.items.length;

    g.items.push(it);

    if (!g.img && files[0]) g.img = files[0];

  });

  Object.keys(catImgSheet).forEach(k => { if (groups[k]) groups[k].img = catImgSheet[k]; });

  // Stok tersedia selalu di atas, habis tenggelam (urutan asli terjaga di dalamnya)

  Object.keys(groups).forEach(k => {

    groups[k].items.sort((a, b) => (((b.stock || 0) > 0) - ((a.stock || 0) > 0)) || (a._ord - b._ord));

    groups[k].items.forEach(it => { delete it._ord; });

  });

  targetCats.length = 0;

  order.forEach(k => targetCats.push(groups[k]));

}



function mergeFromSheet(arr){

  const map = {};

        arr.forEach(o => { map[String(o.name).trim()] = { stock: Number(o.stock), price: Number(o.price), coret: Number(o.coret) || 0, deskripsi: String(o.deskripsi || ""), dilihat: Number(o.dilihat) || 0, soldout: String(o.soldout || "").trim().toUpperCase(), image: String(o.image || "").trim(), sold: Number(o.sold) }; });

  [brainrotCategories, topupCategories, akunCategories, jokiCategories].forEach(cats =>

    cats.forEach(c => {

      const catKey = "CAT:" + String(c.name).trim();

      if (catKey in map && map[catKey].image) {

        const cf = splitFiles(map[catKey].image);

        if (cf.length) c.img = cf[0];

      }

      c.items.forEach(it => {

      const k = String(it.name).trim();

      if (k in map) {

        const v = map[k];

        const flagged = /^(ya|y|yes|habis|sold)/i.test(v.soldout);

              it.stock = flagged ? 0 : v.stock;

              if (v.price > 0) it.price = v.price;

              if (v.sold > 0) it.sold = v.sold;

              it.dilihat = v.dilihat;

              it.deskripsi = String(v.deskripsi || "").trim() || null;

              if (v.coret > it.price) it.originalPrice = v.coret;

              else if (!(v.coret > 0)) it.originalPrice = null;

        if (v.image) {

          const files = splitFiles(v.image);

          if (files.length > 1) { it.img = files[0]; it.images = files; }

          else if (files.length === 1) { it.img = files[0]; it.images = null; }

        }

      }

      });

    })

  );

}



function hideLoader(){ const l = document.getElementById("loader"); if(l) l.classList.add("hide"); }




function updateCatalogUI(preserveScroll){
  var scrollY = preserveScroll && userMoved ? (window.scrollY || document.documentElement.scrollTop || 0) : 0;
  try { applyLang(); } catch(_) {}
  try {
    if(typeof shownCat !== "undefined" && shownCat !== -1){
      if(typeof paintItems === "function") paintItems(true);
    } else {
      if(typeof render === "function") render();
      if(scrollY > 0){
        window.scrollTo({ top: scrollY, behavior: "instant" });
      }
    }
  } catch(_) {}
  /* Pecah tugas UI sekunder ke frame berikutnya agar main thread tidak freeze (cegah long task TBT & jaga kelancaran HP kentang) */
  var deferUI = typeof requestAnimationFrame === "function" ? requestAnimationFrame : function(fn){ setTimeout(fn, 0); };
  deferUI(function(){
    try { if(typeof paintHot === "function") paintHot(); } catch(_) {}
    try { if(typeof paintRecentViewed === "function") paintRecentViewed(); } catch(_) {}
    try { if(typeof syncWishCount === "function") syncWishCount(); } catch(_) {}
  });
}

function showCatalogToast(msg){
  try {
    var old = document.getElementById("catalogSyncToast");
    if(old) old.remove();
    var t = document.createElement("div");
    t.id = "catalogSyncToast";
    t.innerHTML = msg || "✨ Ada produk baru! Katalog otomatis diperbarui.";
    t.style.cssText = "position:fixed;bottom:84px;left:50%;transform:translateX(-50%);z-index:99999;background:linear-gradient(135deg,rgba(11,25,65,0.96),rgba(20,50,130,0.96));border:1px solid rgba(111,139,255,0.6);color:#fff;padding:10px 20px;border-radius:999px;font-size:13px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,0.5),0 0 16px rgba(43,78,255,0.4);pointer-events:none;transition:opacity 0.35s ease,transform 0.35s ease;animation:toastIn 0.35s ease forwards;";
    document.body.appendChild(t);
    setTimeout(function(){
      t.style.opacity = "0";
      t.style.transform = "translateX(-50%) translateY(12px)";
      setTimeout(function(){ if(t && t.parentNode) t.remove(); }, 350);
    }, 3800);
  } catch(_) {}
}

function loadLiveStock(forceNetwork){
  let hasWarmCache = false;
  try {
    const bCache = loadCached("Brainrot");
    try { localStorage.removeItem("rs_Topup"); } catch(_) {}
    const tCache = [];
    const aCache = loadCached("Akun");
    const jCache = loadCached("Joki");
    const iCache = loadCached("Info");
    hasWarmCache = bCache.length > 0 && aCache.length > 0;
    if (hasWarmCache && !forceNetwork) {
      applySnap(bCache, tCache, aCache, jCache, iCache);
      applyLang();
      render();
      try { paintHot(); } catch(e) {}
      try { if(!applyDeepLink(false)) updateUrl(); } catch(e) {}
      hideLoader();
    } else if (!forceNetwork) {
      applyLang();
    }
  } catch(e) {}

  const once = () => Promise.all([fetchSheet("Brainrot", "__stockCb"), Promise.resolve([]), fetchSheet("Akun", "__akunCb"), fetchSheet("Joki", "__jokiCb"), fetchSheet("Info", "__infoCb")]);

  return once().then(res => {

    if (!res[0] || !res[0].length) return once(); // timeout/gagal pada katalog utama: coba sekali lagi

    return res;

  }).then(res => {

    const b = res[0] || [], t = res[1] || [], a = res[2] || [], jk = res[3] || [], info = res[4] || [];

    try {
      var prevVer = "";
      try { prevVer = localStorage.getItem("rs_catalog_ver") || ""; } catch(_) {}
      applySnap(b, t, a, jk, info);
      if (b.length) saveCached("Brainrot", b);
      if (t.length) saveCached("Topup", t);
      if (a.length) saveCached("Akun", a);
      if (jk.length) saveCached("Joki", jk);
      if (info.length) saveCached("Info", info);
      if (b.length && a.length) {
        try { localStorage.setItem("rs_last_full_sync", String(Date.now())); } catch(e){}
      }
      var newVer = window.__lastRemoteCatalogVer || "";
      if (newVer) {
        try { localStorage.setItem("rs_catalog_ver", newVer); } catch(_) {}
      }
      updateCatalogUI(true);
      hideLoader();
      if (prevVer && newVer && prevVer !== newVer) {
        showCatalogToast("✨ Ada produk baru! Katalog otomatis diperbarui.");
      }
    } catch(e) { hideLoader(); }
    return true;
  });

}



// Pengaman: loader tidak boleh nyangkut apapun yang terjadi.

window.addEventListener("error", function(){ hideLoader(); });

setTimeout(function(){ hideLoader(); }, 6000);



/* Hindari memaksa pemulihan posisi setelah katalog selesai dirender ulang. */

var userMoved = false;

try {

  ["touchmove", "wheel", "pointerdown", "keydown"].forEach(function(ev){

    window.addEventListener(ev, function(){ userMoved = true; }, { passive: true });

  });

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

} catch(e) {}



/* Tulisan berjalan TETAP ikut saat scroll (permintaan owner): seluruh bar atas

   (marquee + header) selalu menempel (sticky) dan tidak pernah disembunyikan. */



loadLiveStock().then((didRefetch) => {
  if(didRefetch !== false){
    /* updateCatalogUI() di dalam loadLiveStock() sudah me-render katalog & UI secara bertahap */
    try { if(!applyDeepLink(false)) updateUrl(); } catch(e) {}
  }
  try { syncWishCount(); } catch(e) {}
  try { let searchTimer = null;
/* Saran instan (ringan, maks 6) — render penuh ditunda biar ketikan tidak nyendat */

function searchSuggestNow(){

  const inp = document.getElementById("searchInput");

  const q = inp.value.toLowerCase().trim();

  if(q === ""){ sugHide(); return; }

  const out = [];

  const pages = ["brainrot", "akun", "topup", "joki"];

  for(let p = 0; p < pages.length && out.length < 6; p++){

    const cats = catsOf(pages[p]);

    for(let i = 0; i < cats.length && out.length < 6; i++)

      for(let j = 0; j < cats[i].items.length && out.length < 6; j++){

        const it = cats[i].items[j];

        // Jangan tampilkan produk yang stoknya habis di pencarian
        if(!isItemAvailable(it)) continue;

        if((cats[i].name + " " + it.name).toLowerCase().includes(q))

          out.push({ page: pages[p], i: i, j: j, cname: cats[i].name, item: it });

      }

  }

  sugShow(q, out);

}

function searchType(){

  syncSearchClearBtn();
  searchSuggestNow();

  if(searchTimer) clearTimeout(searchTimer);

  searchTimer = setTimeout(searchCatalog, 200);

}

document.getElementById("searchInput").addEventListener("input", searchType); } catch(e) {}

  hideLoader();

});

// Sinkronisasi instan real-time saat produk/kategori baru diupload di admin
try {
  if (typeof BroadcastChannel !== "undefined") {
    var _catBc = new BroadcastChannel("rockstar_catalog_sync_v1");
    _catBc.onmessage = function(ev){
      if(ev && ev.data && ev.data.type === "CATALOG_UPDATED"){
        loadLiveStock(true);
      }
    };
  }
  window.addEventListener("storage", function(ev){
    if(ev && ev.key === "rs_catalog_ver" && ev.newValue && ev.newValue !== ev.oldValue){
      loadLiveStock(true);
    }
  });
} catch(_) {}

var _lastQuickCheck = Date.now();
async function checkCatalogVersionQuick(){
  if(document.visibilityState !== "visible") return;
  var now = Date.now();
  // Batasi pengecekan ke Supabase minimal jeda 60 detik agar kuota Log Ingestion & Egress hemat 95%
  if(now - _lastQuickCheck < 60000) return;
  _lastQuickCheck = now;
  try {
    var curLocal = localStorage.getItem("rs_catalog_ver") || "";
    var res = await fetch(SB_URL + "/rest/v1/info?select=deskripsi&name=eq.INFO_CATALOG_VERSION", {
      headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY },
      cache: "no-store"
    });
    if(!res.ok) return;
    var rows = await res.json();
    if(Array.isArray(rows) && rows[0]){
      var remoteVer = String(rows[0].deskripsi || "").trim();
      if(remoteVer && remoteVer !== curLocal){
        localStorage.setItem("rs_catalog_ver", remoteVer);
        loadLiveStock(true);
      }
    }
  } catch(_) {}
}

document.addEventListener("visibilitychange", function(){
  if(document.visibilityState === "visible"){
    checkCatalogVersionQuick();
  }
});
window.addEventListener("focus", checkCatalogVersionQuick);

// Cek berkala setiap 3 menit (180 detik) saat tab aktif dibuka (hemat 95% dibanding 8 detik)
setInterval(function(){
  if(document.visibilityState === "visible"){
    checkCatalogVersionQuick();
  }
}, 180000);

/* ===== Welcome Popup Saluran WhatsApp Rockstar.Store (#SOLUSISEPUHROBLOX) ===== */
(function initWaChannelPopup(){
  var FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
  var LEGACY_HIDE_KEY = "rs_wa_channel_hide_v1";
  var HIDE_UNTIL_KEY = "rs_wa_channel_hide_until_v1";
  var SEEN_KEY = "rs_wa_channel_seen_v1";
  var modal = document.getElementById("waChannelModal");
  if(!modal) return;
  var closeBtn = document.getElementById("wacCloseBtn");
  var dontShowCb = document.getElementById("wacDontShow");
  var bannerLink = document.getElementById("wacBannerLink");
  var ctaLink = document.getElementById("wacCtaLink");
  var titleEl = document.getElementById("wacModalTitle");
  var dontShowTxt = document.getElementById("wacDontShowText");

  // Bersihkan flag permanen lama agar aturan muncul kembali setiap 5 jam langsung berlaku
  try { localStorage.removeItem(LEGACY_HIDE_KEY); } catch(_) {}

  function isWaPopupSnoozed(){
    try {
      var now = Date.now();
      var hideUntil = Number(localStorage.getItem(HIDE_UNTIL_KEY) || 0);
      if(hideUntil > 0){
        if(now < hideUntil) return true;
        localStorage.removeItem(HIDE_UNTIL_KEY);
        sessionStorage.removeItem(SEEN_KEY);
      }
      var seenUntil = Number(sessionStorage.getItem(SEEN_KEY) || 0);
      if(seenUntil > 0){
        if(now < seenUntil) return true;
        sessionStorage.removeItem(SEEN_KEY);
      }
    } catch(_) {}
    return false;
  }

  function syncWaPopupLang(){
    try {
      var curLang = (typeof lang === "function" ? lang() : (localStorage.getItem("rs_lang") || "id"));
      if(curLang === "en"){
        if(titleEl) titleEl.innerHTML = "Want Daily Roblox Promos & Stock Drops?<br>Join Our WhatsApp Channel Now!";
        if(ctaLink) ctaLink.textContent = "JOIN WHATSAPP CHANNEL NOW";
        if(dontShowTxt) dontShowTxt.textContent = "Don't Show Again";
      } else {
        if(titleEl) titleEl.innerHTML = "Mau Info Promo & Stok Roblox Terbaru?<br>Join Ke Saluran WhatsApp Sekarang!";
        if(ctaLink) ctaLink.textContent = "JOIN SALURAN WHATSAPP SEKARANG";
        if(dontShowTxt) dontShowTxt.textContent = "Jangan Tampilkan Lagi";
      }
    } catch(_) {}
  }

  function closeWaChannelModal(){
    try {
      var now = Date.now();
      if(dontShowCb && dontShowCb.checked){
        localStorage.setItem(HIDE_UNTIL_KEY, String(now + FIVE_HOURS_MS));
      }
      sessionStorage.setItem(SEEN_KEY, String(now + FIVE_HOURS_MS));
    } catch(_) {}
    modal.classList.remove("wac-open");
    modal.style.display = "none";
    document.body.style.overflow = "";
  }
  window.closeWaChannelModal = closeWaChannelModal;

  function openWaChannelModal(){
    syncWaPopupLang();
    modal.style.display = "flex";
    requestAnimationFrame(function(){ modal.classList.add("wac-open"); });
    document.body.style.overflow = "hidden";
  }

  if(dontShowCb){
    dontShowCb.addEventListener("change", function(){
      try {
        if(dontShowCb.checked) localStorage.setItem(HIDE_UNTIL_KEY, String(Date.now() + FIVE_HOURS_MS));
        else localStorage.removeItem(HIDE_UNTIL_KEY);
      } catch(_) {}
    });
  }
  if(closeBtn) closeBtn.addEventListener("click", closeWaChannelModal);
  modal.addEventListener("click", function(ev){
    if(ev.target === modal) closeWaChannelModal();
  });
  document.addEventListener("keydown", function(ev){
    if(ev.key === "Escape" && modal.style.display === "flex"){
      closeWaChannelModal();
    }
  });
  if(bannerLink) bannerLink.addEventListener("click", function(){ setTimeout(closeWaChannelModal, 120); });
  if(ctaLink) ctaLink.addEventListener("click", function(){ setTimeout(closeWaChannelModal, 120); });

  if(!isWaPopupSnoozed()){
    var wacOpened = false;
    var wacFallbackTimer = null;
    function detachWacTriggers(){
      window.removeEventListener("scroll", triggerWacPopup);
      window.removeEventListener("pointerdown", triggerWacPopup);
      window.removeEventListener("touchstart", triggerWacPopup);
      window.removeEventListener("mousemove", triggerWacPopup);
      window.removeEventListener("keydown", triggerWacPopup);
      if(wacFallbackTimer){ clearTimeout(wacFallbackTimer); wacFallbackTimer = null; }
    }
    function triggerWacPopup(){
      if(wacOpened) return;
      var jaM = document.getElementById("jualAkunModal");
      if(jaM && jaM.style.display === "flex"){ detachWacTriggers(); wacOpened = true; return; }
      detachWacTriggers();
      if(isWaPopupSnoozed()) return;
      wacOpened = true;
      openWaChannelModal();
    }
    window.__cancelWacAutoPopup = function(){ wacOpened = true; detachWacTriggers(); };
    // Tampilkan saat pengunjung mulai berinteraksi (scroll/sentuh/gerak) atau fallback setelah halaman selesai tenang
    // agar First Paint & LCP halaman utama tetap secepat kilat di HP kentang
    function armWacPopup(){
      if(isWaPopupSnoozed()) return;
      window.addEventListener("scroll", triggerWacPopup, { passive: true, once: true });
      window.addEventListener("pointerdown", triggerWacPopup, { passive: true, once: true });
      window.addEventListener("touchstart", triggerWacPopup, { passive: true, once: true });
      window.addEventListener("mousemove", triggerWacPopup, { passive: true, once: true });
      window.addEventListener("keydown", triggerWacPopup, { passive: true, once: true });
      wacFallbackTimer = setTimeout(triggerWacPopup, 8500);
    }
    if(document.readyState === "complete"){
      setTimeout(armWacPopup, 250);
    } else {
      window.addEventListener("load", function(){ setTimeout(armWacPopup, 250); }, { once: true });
    }
  }
})();

/* ===== Pop-Up Jual Akun Ringan (Pengganti Lucky Spin, 0 KB Supabase, HP Kentang Safe) ===== */
(function initJualAkunModal(){
  var modal = document.getElementById("jualAkunModal");
  if(!modal) return;
  function closeJualAkunModal(){
    modal.classList.remove("jap-open");
    modal.style.display = "none";
    document.body.style.overflow = "";
  }
  function openJualAkunModal(){
    // Pastikan popup WA tidak bentrok atau muncul belakangan saat Pop-Up Jual Akun dibuka
    try { if(typeof window.__cancelWacAutoPopup === "function") window.__cancelWacAutoPopup(); } catch(_) {}
    try { if(typeof window.closeWaChannelModal === "function") window.closeWaChannelModal(); } catch(_) {}
    modal.style.display = "flex";
    requestAnimationFrame(function(){ modal.classList.add("jap-open"); });
    document.body.style.overflow = "hidden";
  }
  window.openJualAkunModal = openJualAkunModal;
  window.closeJualAkunModal = closeJualAkunModal;
  modal.addEventListener("click", function(ev){
    if(ev.target === modal) closeJualAkunModal();
  });
  document.addEventListener("keydown", function(ev){
    if(ev.key === "Escape" && modal.style.display === "flex") closeJualAkunModal();
  });
})();

/* ===== ROMBAK TOTAL TOP UP ROBUX — SOLID NON-TRANSPARAN + CEK USERNAME ROBLOX LIVE ===== */
const ROBUX_ADMIN_WA = "6283114900053";
const ROBUX_ADMIN_DISPLAY = "0831-1490-0053";
const ROBUX_PRESETS = [
  { qty: 50, sub: "Rp 10rb" },
  { qty: 100, sub: "Rp 20rb" },
  { qty: 200, sub: "Rp 40rb" },
  { qty: 300, sub: "Rp 60rb" },
  { qty: 500, sub: "Rp 100rb" },
  { qty: 1000, sub: "Rp 180rb", hot: true }
];
const ROBUX_GAMEPASS_WA_TEXT =
  "Halo Admin Robux Rockstar.Store, saya mau beli Gamepass Roblox:\n• Nama Map: \n• Harga Gamepass: ... Robux (R$)\n• Username Roblox: \n\nMohon info total pembayaran & prosesnya ya min!";
const ROBUX_GUIDE_FAQS = [
  {
    q: "Apa bedanya Username dan Display Name di Roblox?",
    a: "Buka aplikasi Roblox → klik Profil kamu. Di bawah nama besar ada tulisan kecil yang diawali tanda @ (contoh: @SuperFuryyy). Tulis kata setelah @ itu (tanpa tanda @-nya) di kolom Username Roblox!"
  },
  {
    q: "Kenapa muncul tulisan 'Username tidak ditemukan'?",
    a: "Biasanya karena kamu mengisi Display Name (nama tampilan) atau ada salah huruf / spasi. Cek lagi tulisan yang diawali @ di profil Roblox kamu ya, nanti foto avatar kamu otomatis muncul dengan centang hijau ✓."
  },
  {
    q: "Apakah Top Up Robux di sini aman untuk akun utama?",
    a: "100% aman dan legal! Rockstar.Store tidak memakai generator palsu atau jalur ilegal, sehingga akun utama kamu tetap aman dari banned."
  },
  {
    q: "Bagaimana cara beli Gamepass ALL MAP?",
    a: "Gampang banget! Klik tab '🎮 Gamepass ALL MAP' di paling atas, pilih map (misal Blox Fruits, Steal a Brainrot, Grow a Garden, Fisch), isi Harga Gamepass (dalam Robux) dan Username Roblox kamu, lalu klik tombol kirim ke WA Admin Robux."
  },
  {
    q: "Kalau masih bingung cara bayar atau cara order gimana?",
    a: "Tenang! Langsung chat WA Admin Robux di 0831-1490-0053 — Mimin siap bantu pelan-pelan sampai Robux atau Gamepass masuk ke akunmu."
  }
];
let ROBUX_QTY = 50;
let ROBUX_ACTIVE_TAB = "robux"; // "robux" | "gamepass"
let ROBUX_GP_MAP = "Blox Fruits";
let ROBUX_LOOKUP_TIMER = null;
let ROBUX_LOOKUP_SEQ = 0;
let ROBUX_VERIFIED_USER = null;
const ROBUX_USER_CACHE = {};
const ROBUX_GP_MAPS = [
  { id: "Blox Fruits", label: "🍍 Blox Fruits" },
  { id: "Steal a Brainrot", label: "🧠 Steal a Brainrot" },
  { id: "Grow a Garden", label: "🌱 Grow a Garden" },
  { id: "Fisch", label: "🎣 Fisch" },
  { id: "Brookhaven", label: "🏠 Brookhaven" },
  { id: "Anime Vanguards", label: "⚔️ Anime Vanguards" },
  { id: "Map Lainnya", label: "✨ Map Lainnya" }
];

function getRobuxRate(qty){
  return Number(qty) >= 1000 ? 180 : 200;
}

function calcRobuxPricing(rawQty){
  const qty = Math.max(50, Math.min(10000, Math.round(Number(rawQty) || 50)));
  const rate = getRobuxRate(qty);
  const total = qty * rate;
  const normalTotal = qty * 200;
  const hemat = Math.max(0, normalTotal - total);
  return { qty, rate, total, normalTotal, hemat, isGrosir: qty >= 1000 };
}

function escRbxHtml(v){
  return String(v || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function renderRobuxOrderStudio(titleEl, bodyEl){
  let savedUser = "";
  try { savedUser = String(localStorage.getItem("rs_rbx_user") || "").trim(); } catch(_) {}
  ROBUX_VERIFIED_USER = null;

  titleEl.innerHTML =
    `<button class="backbtn" onclick="goHome()">${tr("back_home")}</button>` +
    `<div class="cattitle rbx-head-solid">` +
    `<h2>💎 Top Up Robux</h2>` +
    `<p>Pilih nominal Robux, cek akun otomatis, proses kilat &amp; aman</p>` +
    `</div>`;

  bodyEl.innerHTML = `
    <div class="rbx-studio-wrap">
      <div class="rbx-tabs" role="tablist" aria-label="Pilih Layanan Top Up Roblox">
        <button type="button" role="tab" id="rbxTabBtnRobux" class="rbx-tab-btn is-robux${ROBUX_ACTIVE_TAB === "robux" ? " active" : ""}" aria-selected="${ROBUX_ACTIVE_TAB === "robux"}" onclick="switchRobuxStudioTab('robux')">
          <span class="rbx-tab-ico">💎</span>
          <span class="rbx-tab-txt"><b>Robux Username</b><small>Tanpa login</small></span>
        </button>
        <button type="button" role="tab" id="rbxTabBtnGp" class="rbx-tab-btn is-gp${ROBUX_ACTIVE_TAB === "gamepass" ? " active" : ""}" aria-selected="${ROBUX_ACTIVE_TAB === "gamepass"}" onclick="switchRobuxStudioTab('gamepass')">
          <span class="rbx-tab-ico">🎮</span>
          <span class="rbx-tab-txt"><b>Gamepass ALL MAP</b><small>All Map via Admin</small></span>
        </button>
      </div>

      <div id="rbxPanelRobux" class="rbx-tab-panel" style="display:${ROBUX_ACTIVE_TAB === "robux" ? "grid" : "none"};">
        <section class="rbx-intro-card" aria-label="Info Robux Username Rockstar.Store">
          <div class="rbx-intro-head">
            <img src="/ROBUX.webp" alt="Robux" width="42" height="42" loading="eager" decoding="async">
            <div>
              <h3>Robux <span>Username</span></h3>
              <div class="rbx-intro-tags">
                <span>⚡ Tanpa Login &amp; Password</span>
                <span>🔥 Hemat Beli &ge;1.000 R$</span>
              </div>
            </div>
          </div>
          <p class="rbx-intro-desc">
            Robux dikirim langsung ke username Roblox-mu lewat fitur Send Robux resmi Rockstar.Store. <b>Tanpa gamepass, tanpa login, tanpa password.</b>
          </p>
          <ol class="rbx-intro-steps">
            <li><span>1.</span> Pilih jumlah Robux (mulai 50 R$ sampai 10.000 R$ — beli 1.000 R$ ke atas otomatis lebih hemat)</li>
            <li><span>2.</span> Masukkan username Roblox kamu (bukan display name) hingga muncul foto avatar &amp; centang hijau ✓</li>
            <li><span>3.</span> Klik Order via WA Admin Robux, bayar (QRIS / DANA / GoPay / Bank / MYR) — admin langsung kirim ke akunmu!</li>
          </ol>
        </section>

        <section class="rbx-age-notice rbx-age-standalone" role="note" aria-label="Himbauan penerimaan Robux">
          <div class="rbx-age-head">
            <span class="rbx-age-shield" aria-hidden="true">🛡️</span>
            <strong>Akunmu harus bisa menerima Robux</strong>
          </div>
          <p>Akun wajib verifikasi usia 18+. Kalau usia akun di bawah 18, wajib tertaut email parental.</p>
        </section>

        <section class="rbx-card" aria-label="Kalkulator dan Order Top Up Robux">
          <div class="rbx-step-head">
            <span class="rbx-step-num">1</span>
            <span class="rbx-sec-label" style="margin:0;">Pilih Jumlah Robux</span>
          </div>
          <div class="rbx-preset-grid" id="rbxPresetGrid" role="group" aria-label="Pilihan cepat jumlah Robux">
            ${ROBUX_PRESETS.map(p => `
              <button type="button" class="rbx-preset-btn${p.qty === ROBUX_QTY ? " active" : ""}${p.hot ? " is-hot" : ""}" data-rbx="${p.qty}" onclick="setRobuxQty(${p.qty})">
                ${p.hot ? `<span class="rbx-preset-tag">HEMAT 🔥</span>` : ""}
                <span class="rbx-preset-rs">R$</span>
                <strong>${p.qty.toLocaleString("id-ID")}</strong>
                <span class="rbx-preset-sub">${p.sub}</span>
              </button>
            `).join("")}
          </div>

          <div class="rbx-dual-row">
            <label class="rbx-box-field" for="rbxQtyInput">
              <span class="rbx-box-prefix">R$</span>
              <input id="rbxQtyInput" type="number" inputmode="numeric" min="50" max="10000" step="10" value="${ROBUX_QTY}" oninput="onRobuxInput(this.value)" onblur="normalizeRobuxInput()" aria-label="Jumlah Robux">
            </label>
            <div class="rbx-box-field rbx-box-total" aria-live="polite">
              <span class="rbx-box-prefix rbx-prefix-rp">Total</span>
              <strong id="rbxPriceDisplay">Rp 10.000</strong>
            </div>
          </div>

          <div class="rbx-rate-live" id="rbxRateLive" style="display:none;"></div>

          <div class="rbx-slider-wrap">
            <input id="rbxRangeSlider" class="rbx-slider" type="range" min="50" max="2000" step="50" value="${Math.min(2000, ROBUX_QTY)}" oninput="setRobuxQty(this.value, true)" aria-label="Geser jumlah Robux">
            <div class="rbx-slider-marks">
              <span>50 R$</span>
              <span class="rbx-mark-mid">1.000 R$ (Hemat 🔥)</span>
              <span>2.000 R$</span>
            </div>
            <p class="rbx-small-note">*Minimal 50 R$, bisa ketik manual hingga 10.000 R$. Beli 1.000 R$ ke atas otomatis lebih hemat.</p>
          </div>

          <div class="rbx-user-sec">
            <div class="rbx-step-head">
              <span class="rbx-step-num">2</span>
              <label class="rbx-sec-label" for="rbxUsernameInput" style="margin:0;">Masukkan Username Roblox <span class="rbx-req">*</span></label>
            </div>
            <input id="rbxUsernameInput" class="rbx-text-input" type="text" maxlength="25" autocomplete="username" placeholder="Contoh: SuperFuryyy" value="${escRbxHtml(savedUser)}" oninput="onRobuxUsernameChange(this.value)">
            <p class="rbx-small-note">Catatan: tulis <b>username</b> (yang ada tanda @ di profil Roblox), bukan display name — tanpa tanda @.</p>
            <div id="rbxUserStatus" class="rbx-user-status-wrap" aria-live="polite"></div>
          </div>

          <div class="rbx-warn-box">
            ⚠️ Cek limit maksimal penerimaan Robux di akun kamu: buka <b>Settings → Account Info</b> → pastikan batas penerimaan cukup untuk jumlah yang dibeli.
          </div>

          <div class="rbx-help-box">
            <div class="rbx-help-info">
              <strong>💬 Bingung cara order atau mau tanya stok Robux?</strong>
              <span>Hubungi langsung <b>WA Admin Robux: ${ROBUX_ADMIN_DISPLAY} (+62 831-1490-0053)</b></span>
            </div>
            <a class="rbx-help-wa" href="https://wa.me/${ROBUX_ADMIN_WA}?text=${encodeURIComponent("Halo Admin Robux Rockstar.Store, saya masih bingung & mau tanya seputar Top Up Robux.")}" target="_blank" rel="noopener noreferrer">
              💬 Chat Admin Robux
            </a>
          </div>

          <div id="rbxErrorBox" class="rbx-err-box" style="display:none;" role="alert"></div>

          <div class="rbx-footer-pay">
            <div class="rbx-step-head" style="margin-bottom:10px;">
              <span class="rbx-step-num">3</span>
              <span class="rbx-sec-label" style="margin:0;">Cek Total &amp; Klik Order</span>
            </div>
            <div class="rbx-pay-summary">
              <div class="rbx-pay-left">
                <span class="rbx-pay-lbl">Total Pembayaran</span>
                <small id="rbxPayBreakdown">50 Robux (R$)</small>
              </div>
              <div class="rbx-pay-right">
                <s id="rbxPayCoret" class="rbx-pay-coret" style="display:none;"></s>
                <strong id="rbxPayTotal" class="rbx-pay-total">Rp 10.000</strong>
              </div>
            </div>
            <div class="rbx-pay-acts">
              <button type="button" class="rbx-btn-order" onclick="submitRobuxOrderWa()">
                ⚡ Lanjutkan Order via WA Admin
              </button>
              <button type="button" class="rbx-btn-cart" onclick="addRobuxToCart()">
                🛒 + Keranjang
              </button>
            </div>
            <div class="rbx-trust-strip">
              <span>🔒 Legal &amp; Aman</span>
              <span>⚡ Proses Kilat</span>
              <span>💳 QRIS / DANA / GoPay / Bank / MYR</span>
            </div>
          </div>
        </section>
      </div>

      <div id="rbxPanelGamepass" class="rbx-tab-panel" style="display:${ROBUX_ACTIVE_TAB === "gamepass" ? "grid" : "none"};">
        <section class="rbx-gp-card" aria-label="Beli Gamepass All Map Roblox">
          <div class="rbx-gp-head">
            <span class="rbx-gp-badge">🎮 GAMEPASS ALL MAP ROBLOX</span>
            <h3>Beli Gamepass Map Favoritmu!</h3>
            <p>Terima order Gamepass untuk <b>SEMUA MAP ROBLOX</b>! Pilih map, isi harga Gamepass (Robux) &amp; username kamu — Admin Robux langsung bantu cek total &amp; proses.</p>
          </div>

          <div class="rbx-gp-field">
            <div class="rbx-step-head">
              <span class="rbx-step-num">1</span>
              <span class="rbx-sec-label" style="margin:0;">Pilih Map Roblox</span>
            </div>
            <div class="rbx-gp-map-grid" id="rbxGpMapGrid">
              ${ROBUX_GP_MAPS.map(m => `
                <button type="button" class="rbx-gp-map-btn${m.id === ROBUX_GP_MAP ? " active" : ""}" data-gpmap="${escRbxHtml(m.id)}" onclick="pickRobuxGpMap('${escRbxHtml(m.id)}')">
                  ${m.label}
                </button>
              `).join("")}
            </div>
            <input id="rbxGpCustomMap" class="rbx-text-input" type="text" maxlength="50" placeholder="Tulis nama map Roblox kamu..." style="display:${ROBUX_GP_MAP === "Map Lainnya" ? "block" : "none"};margin-top:9px;" oninput="clearRobuxGpError()">
          </div>

          <div class="rbx-gp-field">
            <div class="rbx-step-head">
              <span class="rbx-step-num">2</span>
              <label class="rbx-sec-label" for="rbxGpRobuxInput" style="margin:0;">Harga Gamepass yang Mau Dibeli (Robux) <span class="rbx-req">*</span></label>
            </div>
            <label class="rbx-box-field" for="rbxGpRobuxInput">
              <span class="rbx-box-prefix">R$</span>
              <input id="rbxGpRobuxInput" type="number" inputmode="numeric" min="1" max="100000" placeholder="Contoh: 450, 800, 1200" oninput="clearRobuxGpError()" aria-label="Harga Gamepass dalam Robux">
              <span class="rbx-box-suffix">Robux</span>
            </label>
            <p class="rbx-small-note">Cek harga Gamepass di dalam map Roblox kamu (dalam Robux / R$), lalu ketik angkanya di sini.</p>
          </div>

          <div class="rbx-gp-field">
            <div class="rbx-step-head">
              <span class="rbx-step-num">3</span>
              <label class="rbx-sec-label" for="rbxGpUserInput" style="margin:0;">Username Roblox <span class="rbx-req">*</span></label>
            </div>
            <input id="rbxGpUserInput" class="rbx-text-input" type="text" maxlength="25" autocomplete="username" placeholder="Contoh: SuperFuryyy" value="${escRbxHtml(savedUser)}" oninput="onRobuxUsernameChange(this.value)">
            <p class="rbx-small-note">Tulis <b>username</b> (bukan display name) — avatar otomatis terverifikasi ✓.</p>
            <div id="rbxGpUserStatus" class="rbx-user-status-wrap" aria-live="polite"></div>
          </div>

          <div id="rbxGpErrorBox" class="rbx-err-box" style="display:none;" role="alert"></div>

          <div class="rbx-gp-foot">
            <div class="rbx-gp-num">📱 WA Admin Robux: <b>${ROBUX_ADMIN_DISPLAY} (+62 831-1490-0053)</b></div>
            <button type="button" class="rbx-gp-btn" onclick="submitRobuxGamepassWa()">
              💬 Order Gamepass via WA Admin Robux →
            </button>
            <div class="rbx-trust-strip" style="border-top-color:#2c3278;">
              <span>🔒 Legal &amp; Aman</span>
              <span>⚡ Fast Respon</span>
              <span>💳 QRIS / DANA / GoPay / Bank / MYR</span>
            </div>
          </div>
        </section>
      </div>

      <section class="rbx-guide-card" aria-label="FAQ Cara Order Robux dan Gamepass">
        <h3 class="rbx-guide-title">❓ FAQ Cara Order (Biar Makin Paham)</h3>
        <div class="rbx-faq-list">
          ${ROBUX_GUIDE_FAQS.map(f => `
            <details class="rbx-faq-item">
              <summary>${escRbxHtml(f.q)}</summary>
              <div class="rbx-faq-ans">${escRbxHtml(f.a)}</div>
            </details>
          `).join("")}
        </div>
      </section>
    </div>`;

  syncRobuxStudioUI();
  if (savedUser.length >= 3) onRobuxUsernameChange(savedUser);
  watchViews();
}

function paintRobuxUserStatus(state, data){
  let html = "";
  if (state === "loading") {
    html =
      `<div class="rbx-user-card is-loading">` +
      `<span class="rbx-user-spin" aria-hidden="true">⏳</span>` +
      `<div class="rbx-user-meta"><strong>Mencari akun Roblox...</strong><span>Mohon tunggu sebentar</span></div>` +
      `</div>`;
  } else if (state === "found" && data) {
    const av = data.avatarUrl
      ? `<img class="rbx-user-ava" src="${escRbxHtml(data.avatarUrl)}" alt="${escRbxHtml(data.username)}" width="46" height="46" decoding="async">`
      : `<div class="rbx-user-ava rbx-user-ava-fb">👤</div>`;
    html =
      `<div class="rbx-user-card is-found">` +
      av +
      `<div class="rbx-user-meta">` +
      `<strong>${escRbxHtml(data.username)}</strong>` +
      `<span class="rbx-user-ok-txt">Username ditemukan</span>` +
      `</div>` +
      `<span class="rbx-user-check" aria-hidden="true">✓</span>` +
      `</div>`;
  } else if (state === "notfound") {
    html =
      `<div class="rbx-user-card is-notfound">` +
      `<span class="rbx-user-spin" aria-hidden="true">❌</span>` +
      `<div class="rbx-user-meta"><strong>Username tidak ditemukan</strong><span>Pastikan pakai username (diawali @), bukan display name.</span></div>` +
      `</div>`;
  }
  ["rbxUserStatus", "rbxGpUserStatus"].forEach(function(id){
    const box = document.getElementById(id);
    if (box) box.innerHTML = html;
  });
}

function onRobuxUsernameChange(raw){
  clearRobuxError();
  clearRobuxGpError();
  // Sinkronkan input username antara Tab Robux & Tab Gamepass
  const rInp = document.getElementById("rbxUsernameInput");
  const gInp = document.getElementById("rbxGpUserInput");
  if (rInp && rInp.value !== raw) rInp.value = raw;
  if (gInp && gInp.value !== raw) gInp.value = raw;

  if (ROBUX_LOOKUP_TIMER) clearTimeout(ROBUX_LOOKUP_TIMER);
  const clean = String(raw || "").trim().replace(/^@+/, "");
  ROBUX_VERIFIED_USER = null;
  if (clean.length < 3) {
    paintRobuxUserStatus("idle");
    return;
  }
  if (!/^[A-Za-z0-9_]{3,20}$/.test(clean)) {
    paintRobuxUserStatus("notfound");
    return;
  }
  const cacheKey = clean.toLowerCase();
  if (ROBUX_USER_CACHE[cacheKey]) {
    const cached = ROBUX_USER_CACHE[cacheKey];
    if (cached.found) {
      ROBUX_VERIFIED_USER = cached;
      paintRobuxUserStatus("found", cached);
    } else {
      paintRobuxUserStatus("notfound");
    }
    return;
  }
  paintRobuxUserStatus("loading");
  const seq = ++ROBUX_LOOKUP_SEQ;
  ROBUX_LOOKUP_TIMER = setTimeout(function(){
    fetch("/api/roblox-user?username=" + encodeURIComponent(clean))
      .then(function(r){ return r.json(); })
      .then(function(d){
        if (seq !== ROBUX_LOOKUP_SEQ) return;
        if (d && d.ok && d.found) {
          ROBUX_USER_CACHE[cacheKey] = d;
          ROBUX_VERIFIED_USER = d;
          paintRobuxUserStatus("found", d);
        } else if (d && d.ok && !d.found) {
          ROBUX_USER_CACHE[cacheKey] = { found: false };
          ROBUX_VERIFIED_USER = null;
          paintRobuxUserStatus("notfound");
        } else {
          paintRobuxUserStatus("idle");
        }
      })
      .catch(function(){
        if (seq === ROBUX_LOOKUP_SEQ) paintRobuxUserStatus("idle");
      });
  }, 420);
}

function syncRobuxStudioUI(){
  const info = calcRobuxPricing(ROBUX_QTY);
  const priceText = "Rp " + info.total.toLocaleString("id-ID");
  const elPrice = document.getElementById("rbxPriceDisplay");
  const elPayTotal = document.getElementById("rbxPayTotal");
  const elPayBreak = document.getElementById("rbxPayBreakdown");
  const elPayCoret = document.getElementById("rbxPayCoret");
  const elRateLive = document.getElementById("rbxRateLive");
  const elSlider = document.getElementById("rbxRangeSlider");

  if (elPrice) elPrice.textContent = priceText;
  if (elPayTotal) elPayTotal.textContent = priceText;
  if (elPayBreak) {
    elPayBreak.textContent =
      info.qty.toLocaleString("id-ID") + " Robux (R$)" + (info.isGrosir ? " • Paket Hemat 🔥" : "");
  }
  if (elPayCoret) {
    if (info.hemat > 0) {
      elPayCoret.textContent = "Rp " + info.normalTotal.toLocaleString("id-ID");
      elPayCoret.style.display = "block";
    } else {
      elPayCoret.style.display = "none";
    }
  }
  if (elRateLive) {
    if (info.isGrosir) {
      elRateLive.style.display = "block";
      elRateLive.className = "rbx-rate-live is-grosir";
      elRateLive.innerHTML =
        `🔥 <b>Paket Hemat Aktif!</b> Kamu langsung hemat <b>Rp ${info.hemat.toLocaleString("id-ID")}</b> untuk pembelian &ge;1.000 R$.`;
    } else {
      elRateLive.style.display = "none";
      elRateLive.innerHTML = "";
    }
  }
  if (elSlider) {
    const slVal = Math.max(50, Math.min(2000, info.qty));
    elSlider.value = String(slVal);
    const pct = ((slVal - 50) / (2000 - 50)) * 100;
    elSlider.style.setProperty("--rbx-pct", pct.toFixed(1) + "%");
  }
  document.querySelectorAll("#rbxPresetGrid .rbx-preset-btn").forEach(function(btn){
    btn.classList.toggle("active", Number(btn.getAttribute("data-rbx")) === info.qty);
  });
}

function setRobuxQty(val, fromSlider){
  const n = Math.max(50, Math.min(10000, Math.round(Number(val) || 50)));
  ROBUX_QTY = n;
  const inp = document.getElementById("rbxQtyInput");
  if (inp) inp.value = String(n);
  clearRobuxError();
  syncRobuxStudioUI();
}

function onRobuxInput(raw){
  const clean = String(raw || "").replace(/\D/g, "");
  if (!clean) return;
  const n = Math.min(10000, Number(clean));
  if (Number.isFinite(n) && n > 0) {
    ROBUX_QTY = n;
    clearRobuxError();
    syncRobuxStudioUI();
  }
}

function normalizeRobuxInput(){
  const inp = document.getElementById("rbxQtyInput");
  if (!inp) return;
  const n = Math.max(50, Math.min(10000, Math.round(Number(inp.value) || 50)));
  ROBUX_QTY = n;
  inp.value = String(n);
  syncRobuxStudioUI();
}

function clearRobuxError(){
  const err = document.getElementById("rbxErrorBox");
  if (err) { err.style.display = "none"; err.textContent = ""; }
}

function showRobuxError(msg){
  const err = document.getElementById("rbxErrorBox");
  if (err) { err.textContent = "⚠️ " + msg; err.style.display = "block"; }
}

function submitRobuxOrderWa(){
  normalizeRobuxInput();
  const info = calcRobuxPricing(ROBUX_QTY);
  const uInp = document.getElementById("rbxUsernameInput");
  const rawUser = uInp ? String(uInp.value || "").trim().replace(/^@+/, "") : "";
  if (rawUser.length < 3) {
    showRobuxError("Masukkan Username Roblox kamu terlebih dahulu (minimal 3 karakter, tanpa tanda @).");
    if (uInp) uInp.focus();
    return;
  }
  const finalUser = (ROBUX_VERIFIED_USER && ROBUX_VERIFIED_USER.username) ? ROBUX_VERIFIED_USER.username : rawUser;
  try { localStorage.setItem("rs_rbx_user", finalUser); } catch(_) {}
  try { logAksi("checkout", "Top Up Robux " + info.qty + " R$", "Robux", info.total, "topup"); } catch(_) {}
  try {
    if (typeof gtag === "function") {
      gtag("event", "kirim_ke_admin", { jumlah_item: 1, value: info.total, currency: "IDR" });
    }
  } catch(_) {}

  const lines = [
    "Halo Admin Robux Rockstar.Store, saya mau Top Up Robux:",
    "• Jumlah: " + info.qty.toLocaleString("id-ID") + " Robux (R$)",
    "• Total Pembayaran: Rp " + info.total.toLocaleString("id-ID"),
    "• Username Roblox: " + finalUser,
    "",
    "Mohon info metode pembayaran & prosesnya ya min!"
  ];
  window.open("https://wa.me/" + ROBUX_ADMIN_WA + "?text=" + encodeURIComponent(lines.join("\n")), "_blank");
}

function addRobuxToCart(){
  normalizeRobuxInput();
  const info = calcRobuxPricing(ROBUX_QTY);
  const uInp = document.getElementById("rbxUsernameInput");
  const rawUser = uInp ? String(uInp.value || "").trim().replace(/^@+/, "") : "";
  const finalUser = (ROBUX_VERIFIED_USER && ROBUX_VERIFIED_USER.username) ? ROBUX_VERIFIED_USER.username : rawUser;
  if (finalUser) {
    try { localStorage.setItem("rs_rbx_user", finalUser); } catch(_) {}
  }
  const itemName = "Top Up Robux " + info.qty.toLocaleString("id-ID") + " R$";
  cart.push({
    name: itemName,
    price: info.total,
    stock: 999,
    img: "/ROBUX.webp",
    category: "Robux",
    categoryImg: "/ROBUX.webp",
    page: "topup"
  });
  try { logAksi("keranjang", itemName, "Robux", info.total, "topup"); } catch(_) {}
  syncCart();
  if (typeof showToast === "function") {
    showToast("✅ " + itemName + " masuk keranjang!");
  } else {
    openCartModal();
  }
}

function switchRobuxStudioTab(tab){
  ROBUX_ACTIVE_TAB = tab === "gamepass" ? "gamepass" : "robux";
  const pR = document.getElementById("rbxPanelRobux");
  const pG = document.getElementById("rbxPanelGamepass");
  const bR = document.getElementById("rbxTabBtnRobux");
  const bG = document.getElementById("rbxTabBtnGp");
  if (pR) pR.style.display = ROBUX_ACTIVE_TAB === "robux" ? "grid" : "none";
  if (pG) pG.style.display = ROBUX_ACTIVE_TAB === "gamepass" ? "grid" : "none";
  if (bR) { bR.classList.toggle("active", ROBUX_ACTIVE_TAB === "robux"); bR.setAttribute("aria-selected", String(ROBUX_ACTIVE_TAB === "robux")); }
  if (bG) { bG.classList.toggle("active", ROBUX_ACTIVE_TAB === "gamepass"); bG.setAttribute("aria-selected", String(ROBUX_ACTIVE_TAB === "gamepass")); }
}

function pickRobuxGpMap(mapName){
  ROBUX_GP_MAP = mapName || "Blox Fruits";
  clearRobuxGpError();
  document.querySelectorAll("#rbxGpMapGrid .rbx-gp-map-btn").forEach(function(btn){
    btn.classList.toggle("active", btn.getAttribute("data-gpmap") === ROBUX_GP_MAP);
  });
  const customInp = document.getElementById("rbxGpCustomMap");
  if (customInp) {
    customInp.style.display = ROBUX_GP_MAP === "Map Lainnya" ? "block" : "none";
    if (ROBUX_GP_MAP === "Map Lainnya") customInp.focus();
  }
}

function clearRobuxGpError(){
  const err = document.getElementById("rbxGpErrorBox");
  if (err) { err.style.display = "none"; err.textContent = ""; }
}

function submitRobuxGamepassWa(){
  clearRobuxGpError();
  const customMapInp = document.getElementById("rbxGpCustomMap");
  const mapFinal = ROBUX_GP_MAP === "Map Lainnya"
    ? String((customMapInp && customMapInp.value) || "").trim()
    : ROBUX_GP_MAP;
  const gpInp = document.getElementById("rbxGpRobuxInput");
  const gpRobuxRaw = gpInp ? String(gpInp.value || "").replace(/\D/g, "") : "";
  const gpRobuxNum = Number(gpRobuxRaw);
  const uInp = document.getElementById("rbxGpUserInput");
  const rawUser = uInp ? String(uInp.value || "").trim().replace(/^@+/, "") : "";

  const errBox = document.getElementById("rbxGpErrorBox");
  if (!mapFinal) {
    if (errBox) { errBox.textContent = "⚠️ Tulis dulu nama map Roblox yang mau dibelikan Gamepass."; errBox.style.display = "block"; }
    if (customMapInp) customMapInp.focus();
    return;
  }
  if (!Number.isFinite(gpRobuxNum) || gpRobuxNum < 1) {
    if (errBox) { errBox.textContent = "⚠️ Masukkan harga Gamepass dalam Robux yang mau kamu beli (contoh: 450 atau 1200)."; errBox.style.display = "block"; }
    if (gpInp) gpInp.focus();
    return;
  }
  if (rawUser.length < 3) {
    if (errBox) { errBox.textContent = "⚠️ Masukkan Username Roblox kamu terlebih dahulu (minimal 3 karakter)."; errBox.style.display = "block"; }
    if (uInp) uInp.focus();
    return;
  }
  const finalUser = (ROBUX_VERIFIED_USER && ROBUX_VERIFIED_USER.username) ? ROBUX_VERIFIED_USER.username : rawUser;
  try { localStorage.setItem("rs_rbx_user", finalUser); } catch(_) {}
  try { logAksi("checkout", "Gamepass " + mapFinal + " - " + gpRobuxNum + " R$", "Gamepass", 0, "topup"); } catch(_) {}
  const lines = [
    "Halo Admin Robux Rockstar.Store, saya mau beli Gamepass Roblox:",
    "• Nama Map: " + mapFinal,
    "• Harga Gamepass: " + gpRobuxNum.toLocaleString("id-ID") + " Robux (R$)",
    "• Username Roblox: " + finalUser,
    "",
    "Mohon info total pembayaran & prosesnya ya min!"
  ];
  window.open("https://wa.me/" + ROBUX_ADMIN_WA + "?text=" + encodeURIComponent(lines.join("\n")), "_blank");
}

window.setRobuxQty = setRobuxQty;
window.onRobuxInput = onRobuxInput;
window.normalizeRobuxInput = normalizeRobuxInput;
window.onRobuxUsernameChange = onRobuxUsernameChange;
window.clearRobuxError = clearRobuxError;
window.submitRobuxOrderWa = submitRobuxOrderWa;
window.addRobuxToCart = addRobuxToCart;
window.switchRobuxStudioTab = switchRobuxStudioTab;
window.pickRobuxGpMap = pickRobuxGpMap;
window.clearRobuxGpError = clearRobuxGpError;
window.submitRobuxGamepassWa = submitRobuxGamepassWa;
