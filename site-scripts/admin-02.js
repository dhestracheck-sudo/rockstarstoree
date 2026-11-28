(function initAdminWorkspaceHelpers() {
  const TAB_KEY = "rs_admin_active_tab_v1";
  const VALID_TABS = ["produk", "kategori", "akun", "jualakun", "toko"];
  const lazyLoaded = { akun: false, jualakun: false, jualakunBadge: false, teks: false, spin: false, testimoni: false, server: false };

  function loadTabSectionOnce(tab) {
    const ws = document.getElementById("adminWorkspace");
    if (!ws || ws.style.display === "none") return;
    if (!lazyLoaded.jualakunBadge && tab !== "jualakun") {
      lazyLoaded.jualakunBadge = true;
      try { if (typeof window.loadJualAkunAdmin === "function") window.loadJualAkunAdmin(true); } catch (_) {}
    }
    if (tab === "akun" && !lazyLoaded.akun) {
      lazyLoaded.akun = true;
      try { if (typeof loadAkunProds === "function") loadAkunProds(); } catch (_) {}
    } else if (tab === "jualakun" && !lazyLoaded.jualakun) {
      lazyLoaded.jualakun = true;
      lazyLoaded.jualakunBadge = true;
      try { if (typeof window.loadJualAkunAdmin === "function") window.loadJualAkunAdmin(false); } catch (_) {}
    } else if (tab === "toko") {
      if (!lazyLoaded.teks) {
        lazyLoaded.teks = true;
        try { if (typeof loadTeks === "function") loadTeks(); } catch (_) {}
      }
      const accSpin = document.getElementById("accSpin");
      const accTesti = document.getElementById("accTestimoni");
      const accServer = document.getElementById("accServer");
      if (accSpin && accSpin.open && !lazyLoaded.spin) {
        lazyLoaded.spin = true;
        try { if (typeof loadSpinAdmin === "function") loadSpinAdmin(); } catch (_) {}
      }
      if (accTesti && accTesti.open && !lazyLoaded.testimoni) {
        lazyLoaded.testimoni = true;
        try { if (typeof loadTestimoniAdmin === "function") loadTestimoniAdmin(); } catch (_) {}
      }
      if (accServer && accServer.open && !lazyLoaded.server) {
        lazyLoaded.server = true;
        try { if (typeof loadServerSettings === "function") loadServerSettings(); } catch (_) {}
      }
    }
  }

  function resetAdminLazyCache() {
    lazyLoaded.akun = false;
    lazyLoaded.jualakun = false;
    lazyLoaded.jualakunBadge = false;
    lazyLoaded.teks = false;
    lazyLoaded.spin = false;
    lazyLoaded.testimoni = false;
    lazyLoaded.server = false;
  }
  window.resetAdminLazyCache = resetAdminLazyCache;

  function openAdminTab(tabName) {
    const next = VALID_TABS.includes(tabName) ? tabName : "produk";
    document.querySelectorAll(".admin-tab-btn").forEach((btn) => {
      const isCurrent = btn.dataset.tab === next;
      btn.classList.toggle("active", isCurrent);
      btn.setAttribute("aria-selected", String(isCurrent));
    });
    document.querySelectorAll(".admin-tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === "tab-" + next);
    });
    try { sessionStorage.setItem(TAB_KEY, next); } catch (_) {}
    loadTabSectionOnce(next);
  }
  window.openAdminTab = openAdminTab;

  function toggleAddProdDrawer(forceOpen) {
    const box = document.getElementById("addCard");
    if (!box) return;
    const isVisible = box.style.display !== "none" && box.style.display !== "";
    const show = (typeof forceOpen === "boolean") ? forceOpen : !isVisible;
    box.style.display = show ? "block" : "none";
    if (show) {
      const nm = document.getElementById("addName");
      if (nm) setTimeout(() => nm.focus(), 40);
    }
  }
  window.toggleAddProdDrawer = toggleAddProdDrawer;

  function setProductFilter(mode) {
    window.ADMIN_STOCK_FILTER = (mode === "ready" || mode === "sold") ? mode : "all";
    document.querySelectorAll(".filter-pill-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.filter === window.ADMIN_STOCK_FILTER);
    });
    try {
      if (typeof renderProductCatalog === "function") {
        renderProductCatalog(document.getElementById("itemSearch")?.value || "");
      }
    } catch (_) {}
  }
  window.setProductFilter = setProductFilter;

  function updateLivePreview() {
    try {
      const selectedName = document.getElementById("itemSel")?.value || "";
      const product = (typeof ALL_ITEMS !== "undefined" && Array.isArray(ALL_ITEMS))
        ? ALL_ITEMS.find((item) => String(item.name || "").trim() === selectedName)
        : null;
      if (!product) return;

      const readValue = (id, fallback) => {
        const value = document.getElementById(id)?.value ?? "";
        return value === "" ? fallback : Number(value);
      };

      const editedName = document.getElementById("nameInput")?.value.trim();
      const editedCat = document.getElementById("editCatSel")?.value || String(product.kategori || "-").trim() || "-";
      const price = readValue("priceInput", Number(product.price) || 0);
      const stock = readValue("stockInput", Number(product.stock) || 0);
      const sold = readValue("soldInput", Number(product.sold) || 0);
      const originalPrice = readValue("coretInput", Number(product.coret) || 0);
      const description = (document.getElementById("descInput")?.value || "").trim();
      const isSold = (Number.isFinite(stock) && stock <= 0) || /^(ya|y|yes|habis|sold)/i.test(String(product.soldout || "").trim());

      const soldBadge = document.getElementById("prevSoldBadge");
      const imgSold = document.getElementById("prevImgSold");
      if (soldBadge) soldBadge.style.display = isSold ? "inline-block" : "none";
      if (imgSold) imgSold.style.display = isSold ? "flex" : "none";

      const prevNameEl = document.getElementById("prevName");
      if (prevNameEl) prevNameEl.textContent = editedName || selectedName;

      const prevMetaEl = document.getElementById("prevMeta");
      if (prevMetaEl) {
        prevMetaEl.innerHTML =
          editedCat + " • Stok: " +
          (isSold ? '<b style="color:#ff5d5d;">' + stock.toLocaleString("id-ID") + " (HABIS)</b>" : stock.toLocaleString("id-ID")) +
          " • Terjual: " + sold.toLocaleString("id-ID") + (description ? " • " + description.slice(0, 70) : "");
      }

      const pricePreview = document.getElementById("prevPrice");
      if (pricePreview) {
        pricePreview.innerHTML = "Rp " + price.toLocaleString("id-ID") +
          (originalPrice > price
            ? ' <span style="font-size:13px;color:var(--mut);text-decoration:line-through;margin-left:8px;">Rp ' + originalPrice.toLocaleString("id-ID") + "</span>"
            : "");
      }
      updateDescCounters();
      syncQuickSoldButton(isSold, selectedName, editedCat);
      syncAdminDirtyState();
      refreshAdminKpis();
    } catch (_) {}
  }
  window.updateLivePreview = updateLivePreview;

  /* ===== Modern Toast Notification Stack ===== */
  function showAdminToast(message, type) {
    try {
      let stack = document.getElementById("adminToastStack");
      if (!stack) {
        stack = document.createElement("div");
        stack.id = "adminToastStack";
        stack.className = "admin-toast-stack";
        stack.setAttribute("aria-live", "polite");
        document.body.appendChild(stack);
      }
      const el = document.createElement("div");
      el.className = "admin-toast " + (type || "info");
      el.textContent = String(message || "");
      el.addEventListener("click", () => el.remove());
      stack.appendChild(el);
      setTimeout(() => {
        el.style.opacity = "0";
        el.style.transition = "opacity 0.2s ease";
        setTimeout(() => el.remove(), 220);
      }, 3400);
    } catch (_) {}
  }
  window.showAdminToast = showAdminToast;

  /* ===== KPI Summary Strip + Category Filter inside Picker ===== */
  function refreshAdminKpis() {
    try {
      if (typeof ALL_ITEMS === "undefined" || !Array.isArray(ALL_ITEMS)) return;
      const prods = ALL_ITEMS.filter((o) => {
        const nm = String(o.name || "").trim();
        return nm && nm.indexOf("CAT:") !== 0 && nm.indexOf("INFO_") !== 0;
      });
      let ready = 0;
      let sold = 0;
      const cats = new Set();
      prods.forEach((o) => {
        const stk = Number(o.stock);
        const isSold = (Number.isFinite(stk) && stk <= 0) || /^(ya|y|yes|habis|sold)/i.test(String(o.soldout || "").trim());
        if (isSold) sold++;
        else ready++;
        const k = String(o.kategori || "").trim();
        if (k) cats.add(k);
      });
      const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
      setT("kpiTotal", prods.length.toLocaleString("id-ID"));
      setT("kpiReady", ready.toLocaleString("id-ID"));
      setT("kpiSold", sold.toLocaleString("id-ID"));
      setT("kpiCats", cats.size.toLocaleString("id-ID"));

      const catSel = document.getElementById("adminCatFilterSel");
      if (catSel) {
        const curVal = window.ADMIN_CAT_FILTER || "";
        const sortedCats = Array.from(cats).sort((a, b) => a.localeCompare(b));
        const sig = sortedCats.join("|");
        if (catSel.dataset.sig !== sig) {
          catSel.dataset.sig = sig;
          catSel.innerHTML = '<option value="">Semua Kategori (' + sortedCats.length + ')</option>' +
            sortedCats.map((c) => '<option value="' + c.replace(/"/g, "&quot;") + '">' + c.replace(/</g, "&lt;") + "</option>").join("");
          catSel.value = sortedCats.includes(curVal) ? curVal : "";
          if (!sortedCats.includes(curVal)) window.ADMIN_CAT_FILTER = "";
        }
      }
    } catch (_) {}
  }
  window.refreshAdminKpis = refreshAdminKpis;

  function syncQuickSoldButton(isSold, prodName, catName) {
    const qBtn = document.getElementById("quickSoldBtn");
    if (qBtn) {
      qBtn.className = "admin-qbtn " + (isSold ? "q-ready" : "q-sold");
      qBtn.textContent = isSold ? "🟢 Set Ready (Stok 1)" : "🔴 Tandai SOLD";
    }
    const viewLink = document.getElementById("quickViewStoreLink");
    if (viewLink && prodName) {
      const sheetMap = { Brainrot: "brainrot", Akun: "akun", Topup: "topup", Joki: "joki" };
      const curSheet = (typeof CURSHEET === "function" ? CURSHEET() : "Brainrot");
      const tab = sheetMap[curSheet] || "brainrot";
      const params = new URLSearchParams();
      params.set("tab", tab);
      if (catName && catName !== "-") params.set("cat", catName);
      params.set("item", prodName);
      viewLink.href = "/?" + params.toString();
    }
  }

  /* ===== Dirty State Detection & Sticky Unsaved Save Bar ===== */
  function hasAdminUnsavedChanges() {
    try {
      const ws = document.getElementById("adminWorkspace");
      if (!ws || ws.style.display === "none") return false;
      const selectedName = document.getElementById("itemSel")?.value || "";
      if (!selectedName || typeof ALL_ITEMS === "undefined" || !Array.isArray(ALL_ITEMS)) return false;
      const cur = ALL_ITEMS.find((item) => String(item.name || "").trim() === selectedName);
      if (!cur) return false;

      const nameVal = (document.getElementById("nameInput")?.value || "").trim();
      const catVal = (document.getElementById("editCatSel")?.value || "").trim();
      const priceVal = document.getElementById("priceInput")?.value ?? "";
      const coretVal = document.getElementById("coretInput")?.value ?? "";
      const stockVal = document.getElementById("stockInput")?.value ?? "";
      const soldVal = document.getElementById("soldInput")?.value ?? "";
      const descVal = (document.getElementById("descInput")?.value || "").trim();

      if (nameVal && nameVal !== selectedName) return true;
      if (catVal && catVal !== String(cur.kategori || "").trim()) return true;
      if (priceVal !== "" && Number(priceVal) !== Number(cur.price || 0)) return true;
      const curCoret = Number(cur.coret) > 0 ? Number(cur.coret) : 0;
      const nextCoret = coretVal === "" ? 0 : Number(coretVal);
      if (nextCoret !== curCoret) return true;
      if (stockVal !== "" && Number(stockVal) !== Number(cur.stock || 0)) return true;
      if (soldVal !== "" && Number(soldVal) !== Number(cur.sold || 0)) return true;
      if (descVal !== String(cur.deskripsi || "").trim()) return true;
      return false;
    } catch (_) {
      return false;
    }
  }
  window.hasAdminUnsavedChanges = hasAdminUnsavedChanges;

  function syncAdminDirtyState() {
    const bar = document.getElementById("adminDirtyBar");
    if (!bar) return;
    const isTabProduk = document.getElementById("tab-produk")?.classList.contains("active");
    bar.classList.toggle("show", Boolean(isTabProduk && hasAdminUnsavedChanges()));
  }
  window.syncAdminDirtyState = syncAdminDirtyState;

  function mountProDashboardUI() {
    // 1. KPI Strip di atas Tab Produk
    const tabProduk = document.getElementById("tab-produk");
    const mainCard = document.getElementById("mainCard");
    if (tabProduk && mainCard && !document.getElementById("adminKpiBar")) {
      const kpi = document.createElement("div");
      kpi.id = "adminKpiBar";
      kpi.className = "admin-kpi-bar";
      kpi.innerHTML = `
        <button type="button" class="admin-kpi-card" id="kpiCardAll"><small>📦 Total Produk</small><strong id="kpiTotal">-</strong></button>
        <button type="button" class="admin-kpi-card is-ready" id="kpiCardReady"><small>🟢 Ready Stok</small><strong id="kpiReady">-</strong></button>
        <button type="button" class="admin-kpi-card is-sold" id="kpiCardSold"><small>🔴 Habis / SOLD</small><strong id="kpiSold">-</strong></button>
        <button type="button" class="admin-kpi-card is-cat" id="kpiCardCats"><small>🗂️ Kategori</small><strong id="kpiCats">-</strong></button>
      `;
      tabProduk.insertBefore(kpi, mainCard);
      kpi.querySelector("#kpiCardAll").addEventListener("click", () => { setProductFilter("all"); if (typeof setProductCatalogOpen === "function") setProductCatalogOpen(true); });
      kpi.querySelector("#kpiCardReady").addEventListener("click", () => { setProductFilter("ready"); if (typeof setProductCatalogOpen === "function") setProductCatalogOpen(true); });
      kpi.querySelector("#kpiCardSold").addEventListener("click", () => { setProductFilter("sold"); if (typeof setProductCatalogOpen === "function") setProductCatalogOpen(true); });
      kpi.querySelector("#kpiCardCats").addEventListener("click", () => { openAdminTab("kategori"); });
    }

    // 2. Category filter dropdown inside #productCatalogPopover
    const filterRow = document.querySelector("#productCatalogPopover .product-filter-row");
    if (filterRow && !document.getElementById("adminCatFilterSel")) {
      const sel = document.createElement("select");
      sel.id = "adminCatFilterSel";
      sel.className = "admin-cat-filter-sel";
      sel.setAttribute("aria-label", "Filter kategori produk");
      sel.innerHTML = '<option value="">Semua Kategori</option>';
      sel.addEventListener("change", () => {
        window.ADMIN_CAT_FILTER = sel.value || "";
        if (typeof renderProductCatalog === "function") {
          renderProductCatalog(document.getElementById("itemSearch")?.value || "");
        }
      });
      filterRow.insertBefore(sel, filterRow.querySelector("#productCatalogCount"));
    }

    // 3. Quick Actions Bar tepat di bawah Preview Produk
    const prevCard = document.getElementById("prevCard");
    if (prevCard && !document.getElementById("adminQuickBar")) {
      const qbar = document.createElement("div");
      qbar.id = "adminQuickBar";
      qbar.className = "admin-quick-bar";
      qbar.innerHTML = `
        <button type="button" class="admin-qbtn" onclick="stepCatalogProduct(-1)" title="Produk sebelumnya">◀ Prev</button>
        <button type="button" class="admin-qbtn" onclick="stepCatalogProduct(1)" title="Produk berikutnya">Next ▶</button>
        <button type="button" class="admin-qbtn q-sold" id="quickSoldBtn" onclick="quickToggleSold()">🔴 Tandai SOLD</button>
        <button type="button" class="admin-qbtn q-dup" onclick="duplicateCurrentProduct()">📋 Duplikat</button>
        <a id="quickViewStoreLink" class="admin-qbtn" href="/" target="_blank" rel="noopener">🔗 Lihat di Toko ↗</a>
      `;
      prevCard.parentNode.insertBefore(qbar, prevCard.nextSibling);
    }

    // 4. Quick Helper Chips untuk Stok (-1 / +1 / 0) & Harga Coret (-20% / -30% / -50%)
    const stockIn = document.getElementById("stockInput");
    if (stockIn && !stockIn.dataset.qChips) {
      stockIn.dataset.qChips = "1";
      const wrap = document.createElement("div");
      wrap.className = "quick-helper-chips";
      wrap.innerHTML = `
        <button type="button" class="qchip-btn" data-st="-1">−1</button>
        <button type="button" class="qchip-btn" data-st="1">+1</button>
        <button type="button" class="qchip-btn" data-st="5">+5</button>
        <button type="button" class="qchip-btn" data-st="set0">Set 0</button>
      `;
      stockIn.parentNode.appendChild(wrap);
      wrap.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          const act = b.dataset.st;
          const cur = Math.max(0, Number(stockIn.value) || 0);
          stockIn.value = act === "set0" ? 0 : Math.max(0, cur + Number(act));
          stockIn.dispatchEvent(new Event("input", { bubbles: true }));
        });
      });
    }

    const coretIn = document.getElementById("coretInput");
    if (coretIn && !coretIn.dataset.qChips) {
      coretIn.dataset.qChips = "1";
      const wrap = document.createElement("div");
      wrap.className = "quick-helper-chips";
      wrap.innerHTML = `
        <button type="button" class="qchip-btn" data-disc="0.2">-20%</button>
        <button type="button" class="qchip-btn" data-disc="0.3">-30%</button>
        <button type="button" class="qchip-btn" data-disc="0.5">-50%</button>
        <button type="button" class="qchip-btn" data-disc="0">× Hapus</button>
      `;
      coretIn.parentNode.appendChild(wrap);
      wrap.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          const disc = Number(b.dataset.disc);
          if (!disc) {
            coretIn.value = "";
          } else {
            const p = Number(document.getElementById("priceInput")?.value) || 0;
            if (p <= 0) { showAdminToast("Isi Harga dulu sebelum hitung diskon.", "warn"); return; }
            const raw = p / (1 - disc);
            coretIn.value = Math.max(p + 1000, Math.round(raw / 1000) * 1000);
          }
          coretIn.dispatchEvent(new Event("input", { bubbles: true }));
        });
      });
    }

    // 5. Multi-foto di Tambah Produk Baru + Drag-Drop & Ctrl+V Paste Dropzone di #slideCard
    const addFile = document.getElementById("addFile");
    if (addFile && !addFile.multiple) {
      addFile.multiple = true;
      const lbl = document.querySelector('label[for="addFile"]');
      if (lbl) lbl.textContent = "Foto produk (bisa pilih banyak, maks 20)";
    }

    const slideInp = document.getElementById("slideFileInput");
    if (slideInp && !document.getElementById("slideDropZone")) {
      const dz = document.createElement("div");
      dz.id = "slideDropZone";
      dz.className = "slide-dropzone";
      dz.innerHTML = '<span>📸 Tarik foto ke sini atau tekan <b>Ctrl+V</b> paste screenshot</span><small>Atau klik kotak ini untuk pilih beberapa foto sekaligus</small>';
      dz.addEventListener("click", () => slideInp.click());
      ["dragenter", "dragover"].forEach((evName) => {
        dz.addEventListener(evName, (ev) => { ev.preventDefault(); ev.stopPropagation(); dz.classList.add("is-over"); });
      });
      ["dragleave", "drop"].forEach((evName) => {
        dz.addEventListener(evName, (ev) => { ev.preventDefault(); ev.stopPropagation(); dz.classList.remove("is-over"); });
      });
      dz.addEventListener("drop", (ev) => {
        const dtFiles = ev.dataTransfer && ev.dataTransfer.files;
        if (dtFiles && dtFiles.length && typeof window.addFilesToStage === "function") {
          window.addFilesToStage(dtFiles, "📥 Drop:");
        }
      });
      slideInp.parentNode.insertBefore(dz, slideInp);
    }

    // 6. Floating Sticky Unsaved Changes Bar
    if (!document.getElementById("adminDirtyBar")) {
      const dbar = document.createElement("div");
      dbar.id = "adminDirtyBar";
      dbar.className = "admin-dirty-bar";
      dbar.innerHTML = `
        <span class="admin-dirty-msg">⚠️ Ada perubahan belum disimpan</span>
        <div class="admin-dirty-acts">
          <button type="button" class="admin-dirty-reset" id="dirtyResetBtn">↺ Batal</button>
          <button type="button" class="admin-dirty-save" id="dirtySaveBtn">💾 Simpan (Ctrl+S)</button>
        </div>
      `;
      document.body.appendChild(dbar);
      dbar.querySelector("#dirtySaveBtn").addEventListener("click", () => {
        if (typeof saveAll === "function") saveAll();
      });
      dbar.querySelector("#dirtyResetBtn").addEventListener("click", () => {
        if (typeof prefill === "function") prefill();
        syncAdminDirtyState();
        showAdminToast("↺ Perubahan dibatalkan.", "info");
      });
    }

    // 7. Global Ctrl+S Shortcut + Ctrl+V Screenshot Paste + BeforeUnload Guard
    if (!window.__adminProGlobalBound) {
      window.__adminProGlobalBound = true;
      document.addEventListener("keydown", (ev) => {
        if ((ev.ctrlKey || ev.metaKey) && String(ev.key || "").toLowerCase() === "s") {
          const ws = document.getElementById("adminWorkspace");
          const tabP = document.getElementById("tab-produk");
          if (ws && ws.style.display !== "none" && tabP && tabP.classList.contains("active")) {
            ev.preventDefault();
            if (typeof saveAll === "function") saveAll();
          }
        }
      });
      document.addEventListener("paste", (ev) => {
        const ws = document.getElementById("adminWorkspace");
        const tabP = document.getElementById("tab-produk");
        if (!ws || ws.style.display === "none" || !tabP || !tabP.classList.contains("active")) return;
        const items = ev.clipboardData && ev.clipboardData.items;
        if (!items) return;
        const pastedImgs = [];
        for (let i = 0; i < items.length; i++) {
          if (items[i].type && items[i].type.indexOf("image/") === 0) {
            const f = items[i].getAsFile();
            if (f) {
              const ext = (f.type.split("/")[1] || "png").replace(/[^a-z0-9]/gi, "");
              try {
                pastedImgs.push(new File([f], "screenshot_" + Date.now() + "." + ext, { type: f.type }));
              } catch (_) {
                pastedImgs.push(f);
              }
            }
          }
        }
        if (pastedImgs.length && typeof window.addFilesToStage === "function") {
          ev.preventDefault();
          window.addFilesToStage(pastedImgs, "📋 Paste:");
        }
      });
      window.addEventListener("beforeunload", (ev) => {
        if (hasAdminUnsavedChanges()) {
          ev.preventDefault();
          ev.returnValue = "";
        }
      });
    }
  }

  function countWords(text) {
    const clean = String(text || "").trim();
    return clean ? clean.split(/\s+/).filter(Boolean).length : 0;
  }

  function updateDescCounters() {
    [["descInput", "descStatEdit"], ["addDesc", "descStatAdd"]].forEach(([inputId, statId]) => {
      const inp = document.getElementById(inputId);
      const stat = document.getElementById(statId);
      if (!inp || !stat) return;
      const val = inp.value || "";
      const words = countWords(val);
      stat.textContent = words.toLocaleString("id-ID") + " kata • " + val.length.toLocaleString("id-ID") + " karakter";
    });
  }

  let activePaperTargetId = null;

  function ensureAdminDescPaperModal() {
    let overlay = document.getElementById("adminDescPaperModal");
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.id = "adminDescPaperModal";
    overlay.className = "adp-overlay";
    overlay.innerHTML = `
      <div class="adp-modal" id="adpModalBox" role="dialog" aria-modal="true" aria-label="Kertas Deskripsi Produk">
        <div class="adp-head">
          <div class="adp-head-title">
            <small>📄 KERTAS TULIS DESKRIPSI (MENURUN KE BAWAH)</small>
            <strong id="adpProdTitle">Deskripsi Produk</strong>
          </div>
          <button type="button" class="adp-close-x" id="adpCloseBtn" aria-label="Tutup kertas">✕</button>
        </div>
        <div class="adp-tools">
          <button type="button" class="adp-tool-btn" data-insert="• ">• Poin</button>
          <button type="button" class="adp-tool-btn" data-insert="✅ ">✅ Ceklis</button>
          <button type="button" class="adp-tool-btn" data-insert="⚡ ">⚡ Highlight</button>
          <button type="button" class="adp-tool-btn" data-insert="━━━━━━━━━━━━━━━━━━\n">━━ Pemisah</button>
          <button type="button" class="adp-tool-btn" id="adpTogglePreviewBtn">👁️ Preview Pembeli</button>
        </div>
        <div class="adp-grid">
          <div class="adp-pane write-pane">
            <div class="adp-pane-lbl">✍️ Tulis Deskripsi (Bebas 2000+ Kata, Tekan Enter untuk Baris Baru)</div>
            <textarea id="adpTextarea" class="adp-textarea" placeholder="Tulis spesifikasi lengkap produk menurun ke bawah...\n\nContoh:\n✅ Level Max\n✅ Data Polos Anti-Hackback\n✅ Proses Kilat 1-5 Menit"></textarea>
          </div>
          <div class="adp-pane preview-pane">
            <div class="adp-pane-lbl">👁️ Preview Kertas di Web Pembeli</div>
            <div id="adpPreviewSheet" class="adp-preview-sheet"></div>
          </div>
        </div>
        <div class="adp-foot">
          <span class="adp-foot-stat" id="adpFootStat">0 kata • 0 karakter • 1 baris</span>
          <div class="adp-foot-acts">
            <button type="button" class="adp-btn-cancel" id="adpCancelBtn">Batal</button>
            <button type="button" class="adp-btn-apply" id="adpApplyBtn">✓ Pakai Deskripsi Ini</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const ta = overlay.querySelector("#adpTextarea");
    const preview = overlay.querySelector("#adpPreviewSheet");
    const footStat = overlay.querySelector("#adpFootStat");
    const box = overlay.querySelector("#adpModalBox");
    const togglePrevBtn = overlay.querySelector("#adpTogglePreviewBtn");

    function syncPaperPreview() {
      const val = ta.value || "";
      const words = countWords(val);
      const lines = val ? val.split(/\r?\n/).length : 1;
      preview.textContent = val.trim() || "(Belum ada teks deskripsi — mulai ketik di kolom kiri)";
      footStat.textContent = words.toLocaleString("id-ID") + " kata • " + val.length.toLocaleString("id-ID") + " karakter • " + lines.toLocaleString("id-ID") + " baris";
    }

    ta.addEventListener("input", syncPaperPreview);

    overlay.querySelectorAll(".adp-tool-btn[data-insert]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const snippet = btn.getAttribute("data-insert").replace(/\\n/g, "\n");
        const start = ta.selectionStart || 0;
        const end = ta.selectionEnd || 0;
        const before = ta.value.slice(0, start);
        const after = ta.value.slice(end);
        const needNewline = before.length > 0 && !before.endsWith("\n") ? "\n" : "";
        const ins = needNewline + snippet;
        ta.value = before + ins + after;
        const pos = before.length + ins.length;
        ta.focus();
        ta.setSelectionRange(pos, pos);
        syncPaperPreview();
      });
    });

    togglePrevBtn.addEventListener("click", () => {
      const isPrev = box.classList.toggle("show-preview");
      togglePrevBtn.textContent = isPrev ? "✍️ Kembali Menulis" : "👁️ Preview Pembeli";
    });

    function closePaper() {
      overlay.classList.remove("open");
      box.classList.remove("show-preview");
      togglePrevBtn.textContent = "👁️ Preview Pembeli";
      activePaperTargetId = null;
    }

    overlay.addEventListener("click", (ev) => {
      if (ev.target === overlay) closePaper();
    });
    overlay.querySelector("#adpCloseBtn").addEventListener("click", closePaper);
    overlay.querySelector("#adpCancelBtn").addEventListener("click", closePaper);
    overlay.querySelector("#adpApplyBtn").addEventListener("click", () => {
      if (activePaperTargetId) {
        const target = document.getElementById(activePaperTargetId);
        if (target) {
          target.value = ta.value;
          target.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
      updateDescCounters();
      closePaper();
    });

    overlay._syncPaperPreview = syncPaperPreview;
    return overlay;
  }

  function openAdminDescPaper(targetId) {
    const target = document.getElementById(targetId);
    if (!target) return;
    const overlay = ensureAdminDescPaperModal();
    activePaperTargetId = targetId;
    const ta = overlay.querySelector("#adpTextarea");
    const titleEl = overlay.querySelector("#adpProdTitle");
    const prodName = targetId === "addDesc"
      ? (document.getElementById("addName")?.value.trim() || "Produk Baru")
      : (document.getElementById("nameInput")?.value.trim() || document.getElementById("itemSel")?.value || "Edit Produk");
    if (titleEl) titleEl.textContent = prodName;
    ta.value = target.value || "";
    overlay._syncPaperPreview();
    overlay.classList.add("open");
    setTimeout(() => ta.focus(), 40);
  }
  window.openAdminDescPaper = openAdminDescPaper;

  function enhanceDescFields() {
    [
      { id: "descInput", statId: "descStatEdit" },
      { id: "addDesc", statId: "descStatAdd" },
    ].forEach(({ id, statId }) => {
      const ta = document.getElementById(id);
      if (!ta || ta.dataset.paperEnhanced) return;
      ta.dataset.paperEnhanced = "1";
      ta.setAttribute("rows", "5");
      ta.setAttribute("wrap", "soft");
      const bar = document.createElement("div");
      bar.className = "admin-desc-bar";
      bar.innerHTML =
        '<div class="admin-desc-bar-left"><span class="admin-desc-stat" id="' + statId + '">0 kata • 0 karakter</span></div>' +
        '<button type="button" class="admin-desc-paper-trigger" onclick="openAdminDescPaper(\'' + id + '\')">📄 Buka Kertas Tulis (2000+ Kata)</button>';
      ta.parentNode.insertBefore(bar, ta);
      ta.addEventListener("input", updateDescCounters);
    });
    updateDescCounters();
  }

  function mount() {
    ["accSpin", "accTestimoni", "accServer"].forEach((id) => {
      const det = document.getElementById(id);
      if (!det || det.dataset.bound) return;
      det.dataset.bound = "1";
      det.addEventListener("toggle", () => {
        if (!det.open) return;
        loadTabSectionOnce("toko");
      });
    });

    ["nameInput", "editCatSel", "priceInput", "stockInput", "soldInput", "coretInput", "descInput"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", updateLivePreview);
      if (el.tagName === "SELECT") el.addEventListener("change", updateLivePreview);
    });

    const productSelect = document.getElementById("itemSel");
    if (productSelect) productSelect.addEventListener("change", () => setTimeout(updateLivePreview, 60));

    enhanceDescFields();
    mountProDashboardUI();
    setTimeout(() => { updateDescCounters(); refreshAdminKpis(); syncAdminDirtyState(); }, 600);

    let savedTab = "produk";
    try { savedTab = sessionStorage.getItem(TAB_KEY) || "produk"; } catch (_) {}
    openAdminTab(savedTab);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
