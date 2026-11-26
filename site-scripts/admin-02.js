(function initAdminWorkspaceHelpers() {
  const TAB_KEY = "rs_admin_active_tab_v1";
  const VALID_TABS = ["produk", "kategori", "akun", "toko"];
  const lazyLoaded = { akun: false, teks: false, spin: false, testimoni: false, server: false };

  function loadTabSectionOnce(tab) {
    const ws = document.getElementById("adminWorkspace");
    if (!ws || ws.style.display === "none") return;
    if (tab === "akun" && !lazyLoaded.akun) {
      lazyLoaded.akun = true;
      try { if (typeof loadAkunProds === "function") loadAkunProds(); } catch (_) {}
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
    } catch (_) {}
  }
  window.updateLivePreview = updateLivePreview;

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
    setTimeout(updateDescCounters, 600);

    let savedTab = "produk";
    try { savedTab = sessionStorage.getItem(TAB_KEY) || "produk"; } catch (_) {}
    openAdminTab(savedTab);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
