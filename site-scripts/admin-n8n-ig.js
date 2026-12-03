(function initAdminN8nInstagram() {
  const CFG_KEY = "rs_n8n_ig_cfg_v1";
  const HIST_KEY = "rs_n8n_ig_hist_v1";
  const NEWS_JOB_KEY = "rs_n8n_news_last_job_v1";
  const DEFAULT_TAGS = "#rockstarstore #robloxindonesia #jualakunroblox #brainrotroblox #stealabrainrot #robloxindo";
  const DEFAULT_N8N_ORIGIN = "https://n8n.rockstarstore.id";
  const SAMPLE_NEWS_JOBS = [
    { id: "latest", label: "Berita Terbaru (Otomatis)" },
    { id: "20261203_221605_0388d", label: "Event Natal Roblox (Live RSS + Gemini)" },
    { id: "20261203_220000_433af", label: "Game Roblox Paling Rusuh (Sampel 5 Slide)" },
  ];

  function getN8nOrigin() {
    const cfg = readCfg();
    if (cfg.webhookUrl) {
      try {
        return new URL(cfg.webhookUrl).origin;
      } catch (_) {}
    }
    return DEFAULT_N8N_ORIGIN;
  }

  function getSavedNewsJobId() {
    try {
      const saved = String(localStorage.getItem(NEWS_JOB_KEY) || "").trim();
      return saved || "latest";
    } catch (_) {
      return "latest";
    }
  }

  function saveNewsJobId(raw) {
    const clean = extractJobId(raw);
    if (!clean) return "";
    try {
      localStorage.setItem(NEWS_JOB_KEY, clean);
    } catch (_) {}
    return clean;
  }

  function extractJobId(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    if (s.toLowerCase() === "latest") return "latest";
    const m = s.match(/[?&]job=([a-zA-Z0-9_-]+)/);
    if (m) return m[1];
    return /^[a-zA-Z0-9_-]{6,64}$/.test(s) ? s : "";
  }

  function buildNewsPreviewUrl(jobId) {
    const cleanJob = extractJobId(jobId) || "latest";
    const pin = getAdminPin();
    const qs = new URLSearchParams();
    qs.set("job", cleanJob);
    if (pin) qs.set("pin", pin);
    return getN8nOrigin() + "/webhook/rockstar-news-preview?" + qs.toString();
  }

  let serverEnvStatus = { checked: false, hasServerWebhook: false, hasServerSecret: false };
  let activeModalData = null;

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getAdminPin() {
    const inp = document.getElementById("pinInput");
    if (inp && String(inp.value || "").trim()) return String(inp.value).trim();
    try {
      return String(sessionStorage.getItem("rs_admin_unlocked_pin_v1") || "").trim();
    } catch (_) {
      return "";
    }
  }

  function readCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(CFG_KEY) || "{}");
      return {
        webhookUrl: String(raw.webhookUrl || "").trim(),
        webhookSecret: String(raw.webhookSecret || "").trim(),
        hashtags: String(raw.hashtags || DEFAULT_TAGS).trim() || DEFAULT_TAGS,
      };
    } catch (_) {
      return { webhookUrl: "", webhookSecret: "", hashtags: DEFAULT_TAGS };
    }
  }

  function writeCfg(cfg) {
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify({
        webhookUrl: String(cfg.webhookUrl || "").trim(),
        webhookSecret: String(cfg.webhookSecret || "").trim(),
        hashtags: String(cfg.hashtags || DEFAULT_TAGS).trim() || DEFAULT_TAGS,
      }));
    } catch (_) {}
  }

  function readHist() {
    try {
      const h = JSON.parse(localStorage.getItem(HIST_KEY) || "{}");
      return h && typeof h === "object" ? h : {};
    } catch (_) {
      return {};
    }
  }

  function markPostedLocal(prodName, mediaId, mode, permalink, soldMarked, commentId) {
    try {
      const hist = readHist();
      const key = String(prodName || "").trim();
      const prev = hist[key] && typeof hist[key] === "object" ? hist[key] : {};
      hist[key] = {
        at: prev.at || new Date().toISOString(),
        mediaId: String(mediaId || prev.mediaId || ""),
        permalink: String(permalink || prev.permalink || ""),
        mode: String(mode || prev.mode || "feed"),
        soldMarked: typeof soldMarked === "boolean" ? soldMarked : Boolean(prev.soldMarked),
        commentId: commentId !== undefined ? String(commentId || "") : String(prev.commentId || ""),
      };
      // Simpan maks 200 riwayat terbaru agar localStorage tetap super ringan
      const keys = Object.keys(hist);
      if (keys.length > 200) {
        keys
          .sort((a, b) => String(hist[a].at || "").localeCompare(String(hist[b].at || "")))
          .slice(0, keys.length - 200)
          .forEach((k) => delete hist[k]);
      }
      localStorage.setItem(HIST_KEY, JSON.stringify(hist));
    } catch (_) {}
  }

  function toast(msg, type) {
    if (typeof window.showAdminToast === "function") window.showAdminToast(msg, type);
  }

  function getCurrentProductSnapshot() {
    const selectedName = document.getElementById("itemSel")?.value || "";
    const cur = (typeof ALL_ITEMS !== "undefined" && Array.isArray(ALL_ITEMS))
      ? ALL_ITEMS.find((x) => String(x.name || "").trim() === selectedName)
      : null;
    if (!cur) return null;

    const sheet = typeof CURSHEET === "function" ? CURSHEET() : "Brainrot";
    const sheetTabMap = { Brainrot: "brainrot", Akun: "akun", Topup: "topup", Joki: "joki" };
    const tab = sheetTabMap[sheet] || "brainrot";

    const name = (document.getElementById("nameInput")?.value || "").trim() || String(cur.name || "").trim();
    const category = (document.getElementById("editCatSel")?.value || "").trim() || String(cur.kategori || "").trim();
    const price = Number(document.getElementById("priceInput")?.value || cur.price || 0) || 0;
    const coret = Number(document.getElementById("coretInput")?.value || cur.coret || 0) || 0;
    const stockRaw = document.getElementById("stockInput")?.value;
    const stock = stockRaw !== undefined && stockRaw !== "" ? Number(stockRaw) : Number(cur.stock || 0);
    const description = (document.getElementById("descInput")?.value || cur.deskripsi || "").trim();

    let rawImgStr = String(cur.image || "").trim();
    if (!rawImgStr && typeof FALLBACK_IMG_MAP !== "undefined" && FALLBACK_IMG_MAP[cur.name]) {
      rawImgStr = String(FALLBACK_IMG_MAP[cur.name] || "").trim();
    }
    const images = rawImgStr
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    const params = new URLSearchParams();
    params.set("tab", tab);
    if (category && category !== "-") params.set("cat", category);
    params.set("item", name);
    const url = "https://rockstarstore.id/?" + params.toString();

    return { sheet, tab, name, category, price, original_price: coret, stock, description, images, url };
  }

  function buildDefaultCaption(prod) {
    const cfg = readCfg();
    const priceTxt = prod.price > 0 ? "Rp " + prod.price.toLocaleString("id-ID") : "Chat Admin";
    const discTxt = prod.original_price > prod.price
      ? " (Diskon dari Rp " + prod.original_price.toLocaleString("id-ID") + "!)"
      : "";
    const shortDesc = prod.description
      ? prod.description.replace(/\r\n/g, "\n").trim().slice(0, 360) + (prod.description.length > 360 ? "..." : "")
      : "";
    const lines = [
      "🔥 READY STOCK — " + prod.name,
      "",
      "💰 Harga: " + priceTxt + discTxt,
      prod.category ? "🗂️ Kategori: " + prod.category : "",
      "✅ Proses Kilat • 100% Aman & Legal • Full Garansi",
      shortDesc ? "\n📋 Detail:\n" + shortDesc : "",
      "",
      "🛒 Order langsung di web resmi: rockstarstore.id",
      "💬 Atau langsung chat Admin WA di bio / website!",
      "",
      cfg.hashtags || DEFAULT_TAGS,
    ];
    return lines.filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n").trim();
  }

  function thumbForPreview(rawUrl) {
    if (typeof adminThumbImg === "function" && /^https?:\/\//i.test(rawUrl)) {
      return adminThumbImg(rawUrl);
    }
    if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
    return "/" + String(rawUrl || "").replace(/^\/+/, "");
  }

  async function fetchServerEnvStatus(force) {
    if (serverEnvStatus.checked && !force) return serverEnvStatus;
    const pin = getAdminPin();
    if (!pin) return serverEnvStatus;
    try {
      const resp = await fetch("/api/admin/post-ig", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, action: "status" }),
        cache: "no-store",
      });
      const d = await resp.json().catch(() => null);
      if (resp.ok && d && d.ok) {
        serverEnvStatus = {
          checked: true,
          hasServerWebhook: Boolean(d.hasServerWebhook),
          hasServerSecret: Boolean(d.hasServerSecret),
        };
      }
    } catch (_) {}
    syncN8nConfigBadge();
    return serverEnvStatus;
  }

  function syncN8nConfigBadge() {
    const cfg = readCfg();
    const ready = Boolean(cfg.webhookUrl || serverEnvStatus.hasServerWebhook);
    const badge = document.getElementById("n8nIgStatusBadge");
    if (badge) {
      if (serverEnvStatus.hasServerWebhook && !cfg.webhookUrl) {
        badge.className = "ig-conn-pill is-ok";
        badge.textContent = "🟢 Terhubung via Env Cloudflare Workers";
      } else if (cfg.webhookUrl) {
        badge.className = "ig-conn-pill is-ok";
        badge.textContent = "🟢 Webhook n8n Siap (" + cfg.webhookUrl.replace(/^https?:\/\//, "").slice(0, 34) + ")";
      } else {
        badge.className = "ig-conn-pill is-warn";
        badge.textContent = "⚠️ Webhook n8n belum diisi — atur di Tab ⚙️ Toko";
      }
    }
    const envNote = document.getElementById("n8nServerEnvHint");
    if (envNote) {
      envNote.textContent = serverEnvStatus.hasServerWebhook
        ? "✅ N8N_IG_WEBHOOK_URL sudah aktif di server Cloudflare Workers (kolom di bawah opsional jika ingin override)."
        : "💡 Simpan URL Webhook HTTPS n8n kamu di sini (tersimpan lokal di browser admin, 0 beban Supabase) atau pasang di env Cloudflare Workers (N8N_IG_WEBHOOK_URL).";
    }
    const sendBtn = document.getElementById("igModalSendBtn");
    if (sendBtn && !sendBtn.dataset.sending) {
      sendBtn.disabled = !ready;
    }
  }

  function syncQuickIgButton() {
    const btn = document.getElementById("quickIgPostBtn");
    if (!btn) return;
    const selectedName = document.getElementById("itemSel")?.value || "";
    const hist = readHist();
    const entry = selectedName ? hist[selectedName] : null;
    if (entry) {
      btn.textContent = entry.soldMarked ? "📸 IG: SOLD ✓" : "📸 Post ke IG ✓";
      btn.classList.add("is-posted");
      btn.title = entry.soldMarked
        ? "Postingan IG sudah dikomentari ❌ SOLD OUT"
        : "Pernah dikirim ke n8n IG pada " + new Date(entry.at).toLocaleString("id-ID");
    } else {
      btn.textContent = "📸 Post ke IG";
      btn.classList.remove("is-posted");
      btn.title = "Kirim produk ini ke Instagram lewat n8n (0 beban Supabase)";
    }
    let openLink = document.getElementById("quickIgOpenLink");
    if (entry && entry.permalink) {
      if (!openLink && btn.parentNode) {
        openLink = document.createElement("a");
        openLink.id = "quickIgOpenLink";
        openLink.className = "admin-qbtn";
        openLink.target = "_blank";
        openLink.rel = "noopener noreferrer";
        openLink.textContent = "↗️ Buka Post IG";
        btn.parentNode.insertBefore(openLink, btn.nextSibling);
      }
      if (openLink) {
        openLink.href = entry.permalink;
        openLink.style.display = "inline-flex";
      }
    } else if (openLink) {
      openLink.style.display = "none";
    }
  }

  async function triggerMarkSoldOnIg(prodName, isManual) {
    const cleanName = String(prodName || "").trim();
    if (!cleanName) return { ok: false, error: "Produk tidak valid." };
    const pin = getAdminPin();
    if (!pin) return { ok: false, error: "PIN admin tidak tersedia." };
    await fetchServerEnvStatus(false);
    const cfg = readCfg();
    if (!cfg.webhookUrl && !serverEnvStatus.hasServerWebhook) {
      return { ok: false, skipped: true };
    }
    const hist = readHist();
    const entry = hist[cleanName] || null;
    if (!isManual && entry && entry.soldMarked) {
      return { ok: true, already: true };
    }
    try {
      const resp = await fetch("/api/admin/post-ig", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin,
          action: "mark_sold",
          webhookUrl: cfg.webhookUrl,
          webhookSecret: cfg.webhookSecret,
          mediaId: entry && entry.mediaId ? entry.mediaId : "",
          productName: cleanName,
        }),
        cache: "no-store",
      });
      const data = await resp.json().catch(() => null);
      const n8n = data && data.n8n_response ? data.n8n_response : null;
      if (resp.ok && data && data.ok && n8n && n8n.found) {
        markPostedLocal(cleanName, n8n.ig_media_id || (entry && entry.mediaId) || "", "feed", n8n.ig_permalink || "", true, n8n.comment_id || "");
        syncQuickIgButton();
        toast("📸 IG otomatis dikomentari ❌ SOLD OUT!", "ok");
        return { ok: true, found: true, permalink: n8n.ig_permalink || "" };
      }
      if (isManual) {
        const msg = (n8n && n8n.message) || (data && data.error) || "Postingan IG untuk produk ini tidak ditemukan di 50 post terbaru.";
        toast("ℹ️ " + msg, "warn");
      }
      return { ok: Boolean(resp.ok && data && data.ok), found: false, message: n8n && n8n.message };
    } catch (_) {
      if (isManual) toast("❌ Gagal menghubungi n8n untuk komentar SOLD di IG.", "err");
      return { ok: false };
    }
  }

  async function triggerUnmarkSoldOnIg(prodName) {
    const cleanName = String(prodName || "").trim();
    if (!cleanName) return { ok: false };
    const pin = getAdminPin();
    if (!pin) return { ok: false };
    await fetchServerEnvStatus(false);
    const cfg = readCfg();
    if (!cfg.webhookUrl && !serverEnvStatus.hasServerWebhook) {
      return { ok: false, skipped: true };
    }
    const hist = readHist();
    const entry = hist[cleanName] || null;
    try {
      const resp = await fetch("/api/admin/post-ig", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin,
          action: "unmark_sold",
          webhookUrl: cfg.webhookUrl,
          webhookSecret: cfg.webhookSecret,
          mediaId: entry && entry.mediaId ? entry.mediaId : "",
          commentId: entry && entry.commentId ? entry.commentId : "",
          productName: cleanName,
        }),
        cache: "no-store",
      });
      const data = await resp.json().catch(() => null);
      const n8n = data && data.n8n_response ? data.n8n_response : null;
      if (resp.ok && data && data.ok && n8n && n8n.deleted) {
        markPostedLocal(cleanName, n8n.ig_media_id || (entry && entry.mediaId) || "", "feed", n8n.ig_permalink || "", false, "");
        syncQuickIgButton();
        toast("🟢 Komentar ❌ SOLD OUT di IG otomatis dihapus!", "ok");
        return { ok: true, deleted: true };
      }
      if (entry && entry.soldMarked) {
        markPostedLocal(cleanName, entry.mediaId, entry.mode, entry.permalink, false, "");
        syncQuickIgButton();
      }
      return { ok: Boolean(resp.ok && data && data.ok), deleted: false };
    } catch (_) {
      return { ok: false };
    }
  }
  window.onProductMarkedSoldForIg = function (prodName) {
    triggerMarkSoldOnIg(prodName, false);
  };
  window.onProductRestoredReadyForIg = function (prodName) {
    triggerUnmarkSoldOnIg(prodName);
  };

  function ensureIgModal() {
    let ov = document.getElementById("adminIgModal");
    if (ov) return ov;
    ov = document.createElement("div");
    ov.id = "adminIgModal";
    ov.className = "ig-modal-overlay";
    ov.innerHTML = `
      <div class="ig-modal-box" role="dialog" aria-modal="true" aria-label="Upload Produk ke Instagram via n8n">
        <div class="ig-modal-head">
          <div>
            <small>🤖 AUTO-UPLOAD INSTAGRAM VIA N8N • 0 BEBAN SUPABASE</small>
            <strong id="igModalProdTitle">Upload ke Instagram</strong>
          </div>
          <button type="button" class="ig-modal-close" id="igModalCloseBtn" aria-label="Tutup">✕</button>
        </div>

        <div class="ig-modal-body">
          <div class="ig-conn-row">
            <span id="n8nIgStatusBadge" class="ig-conn-pill is-warn">Memeriksa koneksi...</span>
            <button type="button" class="ig-link-cfg" id="igJumpCfgBtn">⚙️ Pengaturan n8n</button>
          </div>

          <div class="ig-mode-row" role="group" aria-label="Jenis postingan Instagram">
            <button type="button" class="ig-mode-btn active" data-igmode="feed">🖼️ Feed / Carousel (1:1)</button>
            <button type="button" class="ig-mode-btn" data-igmode="story">📱 IG Story (9:16)</button>
          </div>

          <div class="ig-sec-head">
            <span>📸 Pilih Foto Produk (Otomatis Convert .webp → .jpg 1080px)</span>
            <b id="igSlideCountBadge">0 foto</b>
          </div>
          <div id="igPhotoGrid" class="ig-photo-grid"></div>

          <div id="igCaptionSection">
            <div class="ig-sec-head" style="margin-top:12px;">
              <span>✍️ Caption Instagram</span>
              <div style="display:flex;align-items:center;gap:8px;">
                <span id="igCaptionCount" style="font-size:11.5px;color:#94a3b8;">0 / 2.200</span>
                <button type="button" class="ig-mini-btn" id="igResetCaptionBtn">↺ Reset</button>
              </div>
            </div>
            <textarea id="igCaptionInput" class="ig-caption-ta" rows="7" maxlength="2200" placeholder="Caption otomatis..."></textarea>
          </div>
          <div id="igStoryNoCapNote" class="ig-story-note" style="display:none;">
            ℹ️ Instagram Story via API resmi Meta tidak memakai caption — foto otomatis dibuat rasio 9:16 (1080×1920) dengan background Midnight Navy Rockstar.
          </div>

          <div id="igModalResult" class="ig-result-box" style="display:none;"></div>
        </div>

        <div class="ig-modal-foot">
          <button type="button" class="ig-btn-cancel" id="igModalCancelBtn">Batal</button>
          <button type="button" class="ig-btn-cancel" id="igModalMarkSoldBtn" title="Kirim komentar ❌ SOLD OUT di postingan IG produk ini">🔴 Komentar SOLD di IG</button>
          <button type="button" class="ig-btn-send" id="igModalSendBtn">🚀 Kirim ke n8n → Instagram</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);

    const closeModal = () => {
      ov.classList.remove("open");
      activeModalData = null;
    };
    ov.addEventListener("click", (ev) => {
      if (ev.target === ov) closeModal();
    });
    ov.querySelector("#igModalCloseBtn").addEventListener("click", closeModal);
    ov.querySelector("#igModalCancelBtn").addEventListener("click", closeModal);
    ov.querySelector("#igJumpCfgBtn").addEventListener("click", () => {
      closeModal();
      if (typeof window.openAdminTab === "function") window.openAdminTab("toko");
      const acc = document.getElementById("accN8nIg");
      if (acc) {
        acc.open = true;
        setTimeout(() => acc.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
      }
    });

    ov.querySelectorAll(".ig-mode-btn").forEach((b) => {
      b.addEventListener("click", () => {
        if (!activeModalData) return;
        activeModalData.postType = b.dataset.igmode === "story" ? "story" : "feed";
        ov.querySelectorAll(".ig-mode-btn").forEach((x) => x.classList.toggle("active", x === b));
        if (activeModalData.postType === "story" && activeModalData.selected.length > 1) {
          activeModalData.selected = activeModalData.selected.slice(0, 1);
        }
        renderModalPhotos();
        syncModalModeUI();
      });
    });

    const capTa = ov.querySelector("#igCaptionInput");
    capTa.addEventListener("input", () => {
      const cnt = document.getElementById("igCaptionCount");
      if (cnt) cnt.textContent = (capTa.value || "").length.toLocaleString("id-ID") + " / 2.200";
    });
    ov.querySelector("#igResetCaptionBtn").addEventListener("click", () => {
      if (!activeModalData) return;
      capTa.value = buildDefaultCaption(activeModalData.product);
      capTa.dispatchEvent(new Event("input"));
    });

    ov.querySelector("#igModalSendBtn").addEventListener("click", submitIgPublish);
    ov.querySelector("#igModalMarkSoldBtn").addEventListener("click", async () => {
      if (!activeModalData) return;
      const sBtn = ov.querySelector("#igModalMarkSoldBtn");
      const resBox = document.getElementById("igModalResult");
      sBtn.disabled = true;
      sBtn.textContent = "⏳ Mengirim SOLD...";
      const out = await triggerMarkSoldOnIg(activeModalData.product.name, true);
      sBtn.disabled = false;
      sBtn.textContent = "🔴 Komentar SOLD di IG";
      if (resBox) {
        resBox.style.display = "block";
        if (out && out.found) {
          resBox.className = "ig-result-box is-ok";
          resBox.innerHTML =
            "✅ Komentar <b>❌ SOLD OUT</b> sudah terkirim ke IG!" +
            (out.permalink ? ' — <a href="' + esc(out.permalink) + '" target="_blank" rel="noopener noreferrer" style="color:#fde047;text-decoration:underline;font-weight:800;">↗️ Buka Post IG</a>' : "");
        } else {
          resBox.className = "ig-result-box is-err";
          resBox.textContent = "ℹ️ " + ((out && out.message) || "Postingan IG produk ini tidak ditemukan di 50 post terbaru.");
        }
      }
    });
    return ov;
  }

  function syncModalModeUI() {
    if (!activeModalData) return;
    const isStory = activeModalData.postType === "story";
    const capSec = document.getElementById("igCaptionSection");
    const storyNote = document.getElementById("igStoryNoCapNote");
    if (capSec) capSec.style.display = isStory ? "none" : "block";
    if (storyNote) storyNote.style.display = isStory ? "block" : "none";

    const cntBadge = document.getElementById("igSlideCountBadge");
    const n = activeModalData.selected.length;
    if (cntBadge) {
      if (isStory) cntBadge.textContent = n ? "IG Story (1 foto)" : "Pilih 1 foto";
      else if (n >= 2) cntBadge.textContent = "Auto-Carousel (" + n + " slide)";
      else if (n === 1) cntBadge.textContent = "Single Feed (1 foto)";
      else cntBadge.textContent = "Belum ada foto dipilih";
    }
  }

  function renderModalPhotos() {
    const grid = document.getElementById("igPhotoGrid");
    if (!grid || !activeModalData) return;
    const imgs = activeModalData.product.images;
    if (!imgs.length) {
      grid.innerHTML = '<div class="ig-empty-photo">⚠️ Produk ini belum punya foto. Upload foto dulu di panel Foto Produk.</div>';
      syncModalModeUI();
      return;
    }
    grid.innerHTML = imgs
      .map((rawUrl, idx) => {
        const orderPos = activeModalData.selected.indexOf(rawUrl);
        const isSel = orderPos !== -1;
        return `
          <button type="button" class="ig-photo-tile${isSel ? " is-sel" : ""}" data-idx="${idx}">
            <img src="${esc(thumbForPreview(rawUrl))}" alt="Slide ${idx + 1}" loading="lazy" decoding="async">
            <span class="ig-photo-ord">${isSel ? "#" + (orderPos + 1) : "+"}</span>
          </button>`;
      })
      .join("");

    grid.querySelectorAll(".ig-photo-tile").forEach((tile) => {
      tile.addEventListener("click", () => {
        if (!activeModalData) return;
        const url = activeModalData.product.images[Number(tile.dataset.idx)];
        if (!url) return;
        const idx = activeModalData.selected.indexOf(url);
        if (activeModalData.postType === "story") {
          activeModalData.selected = [url];
        } else if (idx !== -1) {
          activeModalData.selected.splice(idx, 1);
        } else if (activeModalData.selected.length < 10) {
          activeModalData.selected.push(url);
        } else {
          toast("Maksimal 10 slide untuk Carousel Instagram.", "warn");
        }
        renderModalPhotos();
      });
    });
    syncModalModeUI();
  }

  async function openIgPostModal() {
    const prod = getCurrentProductSnapshot();
    if (!prod) {
      toast("Pilih produk dulu sebelum upload ke Instagram.", "warn");
      return;
    }
    const ov = ensureIgModal();
    activeModalData = {
      product: prod,
      postType: "feed",
      selected: prod.images.slice(0, 10),
    };
    const titleEl = document.getElementById("igModalProdTitle");
    if (titleEl) titleEl.textContent = prod.name;
    ov.querySelectorAll(".ig-mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.igmode === "feed"));

    const capTa = document.getElementById("igCaptionInput");
    if (capTa) {
      capTa.value = buildDefaultCaption(prod);
      capTa.dispatchEvent(new Event("input"));
    }
    const resBox = document.getElementById("igModalResult");
    if (resBox) {
      resBox.style.display = "none";
      resBox.textContent = "";
    }

    renderModalPhotos();
    ov.classList.add("open");
    await fetchServerEnvStatus(false);
    syncN8nConfigBadge();
  }
  window.openIgPostModal = openIgPostModal;

  async function submitIgPublish() {
    if (!activeModalData) return;
    const pin = getAdminPin();
    const cfg = readCfg();
    const resBox = document.getElementById("igModalResult");
    const btn = document.getElementById("igModalSendBtn");

    if (!activeModalData.selected.length) {
      toast("Pilih minimal 1 foto produk dulu.", "warn");
      return;
    }
    if (!cfg.webhookUrl && !serverEnvStatus.hasServerWebhook) {
      toast("Isi Webhook URL n8n dulu di Tab ⚙️ Toko.", "warn");
      return;
    }

    btn.disabled = true;
    btn.dataset.sending = "1";
    btn.textContent = "⏳ Mengirim ke n8n → Instagram...";
    if (resBox) {
      resBox.style.display = "block";
      resBox.className = "ig-result-box is-loading";
      resBox.textContent = "⏳ Mengirim " + activeModalData.selected.length + " foto (.webp → .jpg 1080px) ke workflow n8n...";
    }

    try {
      const caption = activeModalData.postType === "story"
        ? ""
        : (document.getElementById("igCaptionInput")?.value || "").trim();
      const resp = await fetch("/api/admin/post-ig", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin,
          action: "publish",
          webhookUrl: cfg.webhookUrl,
          webhookSecret: cfg.webhookSecret,
          postType: activeModalData.postType,
          images: activeModalData.selected,
          caption,
          product: activeModalData.product,
        }),
        cache: "no-store",
      });
      const data = await resp.json().catch(() => ({ ok: false, error: "Respon server tidak valid." }));
      if (!resp.ok || !data.ok) {
        const msg = (data && data.error) || "Gagal kirim ke n8n.";
        if (resBox) {
          resBox.className = "ig-result-box is-err";
          resBox.textContent = "❌ " + msg;
        }
        toast("❌ " + msg, "err");
      } else {
        const mediaId = data.n8n_response && data.n8n_response.ig_media_id ? data.n8n_response.ig_media_id : "";
        const permalink = data.n8n_response && data.n8n_response.ig_permalink ? data.n8n_response.ig_permalink : "";
        const n8nMsg = (data.n8n_response && data.n8n_response.message) || "Berhasil dikirim ke n8n → Instagram!";
        markPostedLocal(activeModalData.product.name, mediaId, data.mode, permalink, false);
        syncQuickIgButton();
        if (resBox) {
          resBox.className = "ig-result-box is-ok";
          resBox.innerHTML =
            "✅ " + esc(n8nMsg) +
            (mediaId ? " <small>(ID: " + esc(mediaId) + ")</small>" : "") +
            (permalink
              ? ' — <a href="' + esc(permalink) + '" target="_blank" rel="noopener noreferrer" style="color:#fde047;text-decoration:underline;font-weight:800;">↗️ Buka Post IG</a>'
              : "");
        }
        toast("✅ Sukses kirim ke Instagram via n8n!", "ok");
      }
    } catch (_) {
      if (resBox) {
        resBox.className = "ig-result-box is-err";
        resBox.textContent = "❌ Gagal menghubungi API server. Cek koneksi internet.";
      }
    } finally {
      delete btn.dataset.sending;
      btn.disabled = false;
      btn.textContent = "🚀 Kirim ke n8n → Instagram";
    }
  }

  function ensureContentStudioModal() {
    let ov = document.getElementById("adminStudioModal");
    if (ov) return ov;
    const origin = getN8nOrigin();
    ov = document.createElement("div");
    ov.id = "adminStudioModal";
    ov.className = "ig-modal-overlay";
    ov.innerHTML = `
      <div class="ig-modal-box studio-modal-box" role="dialog" aria-modal="true" aria-label="Studio Konten IG &amp; Berita Roblox">
        <div class="ig-modal-head studio-modal-head">
          <div>
            <small>⚡ ROCKSTAR CONTENT STUDIO • N8N DRIVE E (0 BEBAN SUPABASE)</small>
            <strong>📰 Berita Roblox &amp; Auto-Konten IG</strong>
          </div>
          <button type="button" class="ig-modal-close" id="studioModalCloseBtn" aria-label="Tutup">✕</button>
        </div>

        <div class="ig-modal-body">
          <div class="studio-hero-banner">
            <strong>🚀 Semua alat konten IG @rockblox_store ada di sini — 1 klik dari HP / PC!</strong>
            <span>Form berita otomatis bikin 5 slide Carousel + preview dulu sebelum tayang. Video HP &amp; Reels AI juga langsung siap posting.</span>
          </div>

          <div class="studio-cards-grid">
            <a class="studio-action-card is-primary" id="studioLinkBeritaForm" href="${esc(origin + "/form/berita-roblox")}" target="_blank" rel="noopener noreferrer">
              <div class="studio-card-ico">📰</div>
              <div class="studio-card-copy">
                <strong>Form Buat Berita Roblox Baru</strong>
                <small>Auto ambil RSS Roblox + AI Gemini → 5 Slide Carousel 4:5 (Preview dulu sebelum publish)</small>
              </div>
              <span class="studio-card-arrow">↗</span>
            </a>

            <a class="studio-action-card is-gold" id="studioLinkBeritaPreview" href="#" target="_blank" rel="noopener noreferrer">
              <div class="studio-card-ico">👁️</div>
              <div class="studio-card-copy">
                <strong>Preview Live 5 Slide Berita</strong>
                <small id="studioPreviewSub">Buka galeri 5 slide + edit caption + tombol 1-klik Publish ke @rockblox_store</small>
              </div>
              <span class="studio-card-arrow">↗</span>
            </a>

            <a class="studio-action-card" id="studioLinkUploadReels" href="${esc(origin + "/form/upload-reels")}" target="_blank" rel="noopener noreferrer">
              <div class="studio-card-ico">🎬</div>
              <div class="studio-card-copy">
                <strong>Upload Video HP → IG Reels (HD)</strong>
                <small>Upload video dari galeri iPhone/Android → auto convert H.264 + publish Reels</small>
              </div>
              <span class="studio-card-arrow">↗</span>
            </a>

            <a class="studio-action-card" id="studioLinkReelsAi" href="${esc(origin + "/form/buat-reels-roblox")}" target="_blank" rel="noopener noreferrer">
              <div class="studio-card-ico">🤖</div>
              <div class="studio-card-copy">
                <strong>Studio Reels Animasi Roblox AI</strong>
                <small>Buat video Reels Roblox otomatis + narasi suara Indonesia + subtitle</small>
              </div>
              <span class="studio-card-arrow">↗</span>
            </a>
          </div>

          <div class="studio-preview-picker">
            <label for="studioJobIdInput" style="margin-top:0;">🔎 Buka Preview Draft Berita (Kosongkan = otomatis berita terbaru)</label>
            <div class="studio-job-row">
              <input type="text" id="studioJobIdInput" placeholder="latest (otomatis berita paling baru) atau tempel Job ID" autocomplete="off">
              <button type="button" class="succ" id="studioOpenJobBtn">👁️ Buka Preview</button>
            </div>
            <div class="studio-sample-chips">
              <span>Pilih cepat:</span>
              <button type="button" class="studio-chip-btn" data-job="latest">⚡ Berita Terbaru (Otomatis)</button>
              <button type="button" class="studio-chip-btn" data-job="${esc(SAMPLE_NEWS_JOBS[1].id)}">🎄 Event Natal Roblox</button>
              <button type="button" class="studio-chip-btn" data-job="${esc(SAMPLE_NEWS_JOBS[2].id)}">🔥 Game Roblox Rusuh</button>
            </div>
          </div>

          <div class="studio-copy-row">
            <button type="button" class="ghost" id="studioCopyBeritaBtn">📋 Salin Link Form Berita</button>
            <button type="button" class="ghost" id="studioCopyReelsBtn">📋 Salin Link Upload Reels</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(ov);

    const closeModal = () => {
      ov.classList.remove("open", "is-open");
      document.body.style.overflow = "";
    };
    ov.querySelector("#studioModalCloseBtn").addEventListener("click", closeModal);
    ov.addEventListener("click", (e) => {
      if (e.target === ov) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && ov.classList.contains("open")) closeModal();
    });

    const jobInput = ov.querySelector("#studioJobIdInput");
    const previewLink = ov.querySelector("#studioLinkBeritaPreview");
    const previewSub = ov.querySelector("#studioPreviewSub");

    const syncPreviewHref = () => {
      const typed = extractJobId(jobInput.value);
      const cleanId = typed || "latest";
      if (previewLink) previewLink.href = buildNewsPreviewUrl(cleanId);
      if (previewSub) {
        previewSub.textContent = cleanId === "latest"
          ? "Otomatis buka berita PALING BARU yang baru kamu buat + daftar draft terbaru!"
          : "Draft dipilih: " + cleanId + " — geser 5 slide, edit caption, lalu 1-klik Publish IG";
      }
    };

    jobInput.addEventListener("input", syncPreviewHref);
    ov.querySelector("#studioOpenJobBtn").addEventListener("click", () => {
      const cleanId = extractJobId(jobInput.value) || "latest";
      saveNewsJobId(cleanId);
      syncPreviewHref();
      window.open(buildNewsPreviewUrl(cleanId), "_blank", "noopener,noreferrer");
    });

    ov.querySelectorAll(".studio-chip-btn").forEach((chip) => {
      chip.addEventListener("click", () => {
        const jid = chip.getAttribute("data-job") || "latest";
        saveNewsJobId(jid);
        jobInput.value = jid === "latest" ? "" : jid;
        syncPreviewHref();
        window.open(buildNewsPreviewUrl(jid), "_blank", "noopener,noreferrer");
      });
    });

    const copyText = async (txt, label) => {
      try {
        await navigator.clipboard.writeText(txt);
        toast("📋 " + label + " disalin!", "ok");
      } catch (_) {
        window.prompt("Salin link berikut:", txt);
      }
    };
    ov.querySelector("#studioCopyBeritaBtn").addEventListener("click", () => {
      copyText(getN8nOrigin() + "/form/berita-roblox", "Link Form Berita Roblox");
    });
    ov.querySelector("#studioCopyReelsBtn").addEventListener("click", () => {
      copyText(getN8nOrigin() + "/form/upload-reels", "Link Form Upload Reels HP");
    });

    ov._syncStudioLinks = () => {
      const curOrigin = getN8nOrigin();
      const f1 = ov.querySelector("#studioLinkBeritaForm");
      const f2 = ov.querySelector("#studioLinkUploadReels");
      const f3 = ov.querySelector("#studioLinkReelsAi");
      if (f1) f1.href = curOrigin + "/form/berita-roblox";
      if (f2) f2.href = curOrigin + "/form/upload-reels";
      if (f3) f3.href = curOrigin + "/form/buat-reels-roblox";
      jobInput.value = "";
      syncPreviewHref();
    };
    return ov;
  }

  function openContentStudioModal() {
    const ov = ensureContentStudioModal();
    if (typeof ov._syncStudioLinks === "function") ov._syncStudioLinks();
    ov.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  window.openContentStudioModal = openContentStudioModal;

  function mountTopbarStudioButton() {
    const bar = document.querySelector(".admin-topbar-links");
    if (!bar || document.getElementById("newsStudioTopBtn")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "newsStudioTopBtn";
    btn.className = "admin-link-pill studio-top-btn";
    btn.style.display = "none";
    btn.textContent = "📰 Berita Roblox";
    btn.title = "Buka Studio Konten IG & Berita Roblox (n8n)";
    btn.addEventListener("click", openContentStudioModal);

    const lockBtn = document.getElementById("lockAdminBtn");
    if (lockBtn && lockBtn.parentNode === bar) bar.insertBefore(btn, lockBtn);
    else bar.appendChild(btn);

    const syncVisibility = () => {
      const ws = document.getElementById("adminWorkspace");
      const unlocked = Boolean(ws && ws.style.display !== "none" && getComputedStyle(ws).display !== "none");
      btn.style.display = unlocked ? "inline-flex" : "none";
    };
    syncVisibility();
    const ws = document.getElementById("adminWorkspace");
    if (ws && typeof MutationObserver !== "undefined") {
      new MutationObserver(syncVisibility).observe(ws, { attributes: true, attributeFilter: ["style", "class"] });
    }
  }

  function mountN8nSettingsAccordion() {
    const tabToko = document.getElementById("tab-toko");
    if (!tabToko || document.getElementById("accN8nIg")) return;

    const cfg = readCfg();
    const origin = getN8nOrigin();
    const acc = document.createElement("details");
    acc.className = "admin-acc";
    acc.id = "accN8nIg";
    acc.innerHTML = `
      <summary>📸 Studio Berita Roblox &amp; Auto-Upload Instagram (n8n)</summary>
      <div class="admin-acc-body">
        <div class="card" id="n8nIgCard">
          <div class="studio-inline-box">
            <div class="studio-inline-head">
              <strong>📰 Studio Konten IG &amp; Berita Roblox (1-Klik)</strong>
              <span>Terhubung ke <code>n8n.rockstarstore.id</code> (PC lokal Drive E)</span>
            </div>
            <div class="studio-inline-acts">
              <a class="studio-inline-btn is-primary" href="${esc(origin + "/form/berita-roblox")}" target="_blank" rel="noopener noreferrer">📰 Buat Berita Roblox</a>
              <button type="button" class="studio-inline-btn is-gold" id="n8nOpenPreviewQuickBtn">👁️ Preview 5 Slide</button>
              <a class="studio-inline-btn" href="${esc(origin + "/form/upload-reels")}" target="_blank" rel="noopener noreferrer">🎬 Upload Reels HP</a>
              <button type="button" class="studio-inline-btn" id="n8nOpenStudioModalBtn">⚡ Semua Alat Studio</button>
            </div>
          </div>

          <div class="ig-cfg-banner" style="margin-top:14px;">
            <strong>🚀 Integrasi Resmi Meta Instagram API (System User Permanen)</strong>
            <span id="n8nServerEnvHint">Tersimpan ringan di browser admin / env Cloudflare Workers — 0 tabel &amp; 0 query Supabase tambahan!</span>
          </div>

          <label for="n8nWebhookUrlInput" style="margin-top:10px;">Webhook URL n8n (Production HTTPS)</label>
          <input id="n8nWebhookUrlInput" type="url" placeholder="https://n8n.domainkamu.com/webhook/rockstar-ig-post" value="${esc(cfg.webhookUrl)}">

          <div class="form-grid-2">
            <div>
              <label for="n8nWebhookSecretInput">Secret Key Header (x-n8n-secret, opsional)</label>
              <input id="n8nWebhookSecretInput" type="password" autocomplete="off" placeholder="Samakan dengan node Config di n8n" value="${esc(cfg.webhookSecret)}">
            </div>
            <div>
              <label for="n8nDefaultHashtagsInput">Hashtag Default Caption IG</label>
              <input id="n8nDefaultHashtagsInput" type="text" placeholder="#rockstarstore #robloxindonesia ..." value="${esc(cfg.hashtags)}">
            </div>
          </div>

          <div class="ig-cfg-acts">
            <button type="button" class="succ" id="n8nSaveCfgBtn">💾 Simpan Pengaturan</button>
            <button type="button" id="n8nTestBtn">🔌 Tes Koneksi n8n</button>
            <button type="button" class="ghost" id="n8nDownloadJsonBtn">⬇️ Download Workflow n8n (.json)</button>
          </div>
          <div id="statusN8nIg"></div>

          <div class="ig-setup-guide">
            <b>📋 Cara Cepat Sambungkan n8n ke Instagram (Tanpa Facebook Page):</b>
            <ol>
              <li>Ubah akun IG toko ke <b>Professional (Business / Creator)</b> di Pengaturan IG.</li>
              <li>Buka <b>developers.facebook.com</b> → Create App → tambah <b>Instagram</b> → pilih <b>API Setup with Instagram Login</b> → tambah akun IG sebagai <b>Instagram Tester</b> → Accept di <code>instagram.com</code> (Settings → Website permissions → Tester Invites) → klik <b>Generate Token</b>.</li>
              <li>Import file <b>rockstar-instagram-workflow.json</b> (klik tombol Download di atas) ke n8n kamu → isi <code>ig_user_id</code> &amp; <code>ig_access_token</code> di node <b>Config Instagram &amp; Secret</b> → aktifkan <b>Active</b>.</li>
              <li>Salin <b>Production Webhook URL</b> dari n8n → tempel di atas → klik <b>Tes Koneksi n8n</b>. Setelah aktif, cukup klik tombol <b>📸 Post ke IG</b> di Tab Produk!</li>
            </ol>
          </div>
        </div>
      </div>
    `;
    tabToko.appendChild(acc);

    acc.addEventListener("toggle", () => {
      if (acc.open) fetchServerEnvStatus(false);
    });

    const prevQuickBtn = acc.querySelector("#n8nOpenPreviewQuickBtn");
    if (prevQuickBtn) {
      prevQuickBtn.addEventListener("click", () => {
        window.open(buildNewsPreviewUrl("latest"), "_blank", "noopener,noreferrer");
      });
    }
    const studioModalBtn = acc.querySelector("#n8nOpenStudioModalBtn");
    if (studioModalBtn) {
      studioModalBtn.addEventListener("click", openContentStudioModal);
    }

    const stEl = acc.querySelector("#statusN8nIg");
    const setStatus = (ok, text) => {
      if (stEl) stEl.innerHTML = '<span class="' + (ok ? "ok" : "err") + '">' + esc(text) + "</span>";
    };

    acc.querySelector("#n8nSaveCfgBtn").addEventListener("click", () => {
      const url = (document.getElementById("n8nWebhookUrlInput")?.value || "").trim();
      const secret = (document.getElementById("n8nWebhookSecretInput")?.value || "").trim();
      const hashtags = (document.getElementById("n8nDefaultHashtagsInput")?.value || "").trim() || DEFAULT_TAGS;
      if (url && !/^https:\/\//i.test(url)) {
        setStatus(false, "Webhook URL n8n wajib diawali https://");
        return;
      }
      writeCfg({ webhookUrl: url, webhookSecret: secret, hashtags });
      syncN8nConfigBadge();
      setStatus(true, "Pengaturan n8n Instagram tersimpan (0 beban Supabase).");
      toast("💾 Pengaturan n8n tersimpan!", "ok");
    });

    acc.querySelector("#n8nTestBtn").addEventListener("click", async () => {
      const btn = acc.querySelector("#n8nTestBtn");
      const url = (document.getElementById("n8nWebhookUrlInput")?.value || "").trim();
      const secret = (document.getElementById("n8nWebhookSecretInput")?.value || "").trim();
      const hashtags = (document.getElementById("n8nDefaultHashtagsInput")?.value || "").trim() || DEFAULT_TAGS;
      writeCfg({ webhookUrl: url, webhookSecret: secret, hashtags });
      syncN8nConfigBadge();

      btn.disabled = true;
      btn.textContent = "⏳ Menguji koneksi...";
      if (stEl) stEl.textContent = "Menghubungi Webhook n8n...";
      try {
        const resp = await fetch("/api/admin/post-ig", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pin: getAdminPin(),
            action: "test",
            webhookUrl: url,
            webhookSecret: secret,
          }),
          cache: "no-store",
        });
        const data = await resp.json().catch(() => ({ ok: false, error: "Respon tidak valid." }));
        if (!resp.ok || !data.ok) {
          setStatus(false, (data && data.error) || "Gagal terhubung ke n8n.");
        } else {
          const msg = (data.n8n_response && data.n8n_response.message) || "Koneksi ke n8n sukses (HTTP " + data.n8n_status + ")!";
          setStatus(true, msg);
          toast("✅ " + msg, "ok");
        }
      } catch (_) {
        setStatus(false, "Gagal menghubungi server. Cek koneksi internet.");
      } finally {
        btn.disabled = false;
        btn.textContent = "🔌 Tes Koneksi n8n";
      }
    });

    acc.querySelector("#n8nDownloadJsonBtn").addEventListener("click", async () => {
      const btn = acc.querySelector("#n8nDownloadJsonBtn");
      btn.disabled = true;
      try {
        const resp = await fetch("/api/admin/post-ig", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: getAdminPin(), action: "workflow" }),
          cache: "no-store",
        });
        const data = await resp.json().catch(() => null);
        if (!resp.ok || !data || !data.ok || !data.workflow) {
          setStatus(false, (data && data.error) || "Gagal mengunduh file workflow n8n.");
          return;
        }
        const blob = new Blob([JSON.stringify(data.workflow, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = data.filename || "rockstar-instagram-workflow.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus(true, "File rockstar-instagram-workflow.json berhasil diunduh — siap import ke n8n!");
      } catch (_) {
        setStatus(false, "Gagal mengunduh workflow JSON.");
      } finally {
        btn.disabled = false;
      }
    });
  }

  function mountQuickButton() {
    const qbar = document.getElementById("adminQuickBar");
    if (!qbar || document.getElementById("quickIgPostBtn")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "quickIgPostBtn";
    btn.className = "admin-qbtn q-ig";
    btn.textContent = "📸 Post ke IG";
    btn.addEventListener("click", openIgPostModal);
    qbar.appendChild(btn);
    syncQuickIgButton();
  }

  function boot() {
    mountTopbarStudioButton();
    mountQuickButton();
    mountN8nSettingsAccordion();
    // Jika admin-02.js memasang #adminQuickBar sedikit setelahnya, pantau sebentar
    if (!document.getElementById("quickIgPostBtn")) {
      setTimeout(mountQuickButton, 180);
      setTimeout(mountQuickButton, 700);
    }
    const sel = document.getElementById("itemSel");
    if (sel) sel.addEventListener("change", () => setTimeout(syncQuickIgButton, 80));
    const origUpd = window.updateLivePreview;
    if (typeof origUpd === "function" && !origUpd.__igWrapped) {
      const wrapped = function () {
        const out = origUpd.apply(this, arguments);
        syncQuickIgButton();
        return out;
      };
      wrapped.__igWrapped = true;
      window.updateLivePreview = wrapped;
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
