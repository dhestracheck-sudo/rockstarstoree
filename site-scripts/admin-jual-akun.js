(function initAdminJualAkunInbox() {
  const PREVIEW_PHOTO_LIMIT = 3; // Pengaman 3: tampilkan maks 3 foto dulu agar kuota Egress 5 GB Supabase super irit
  const PAGE_STEP = 20;

  let JUAL_AKUN_ROWS = [];
  let JUAL_AKUN_FILTER = "all";
  let JUAL_AKUN_BUSY = false;
  let JUAL_AKUN_VISIBLE_LIMIT = PAGE_STEP;
  const EXPANDED_PHOTO_IDS = new Set();

  function escHtml(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeWaTo62(raw) {
    let d = String(raw || "").replace(/\D/g, "");
    if (!d) return "";
    if (d.startsWith("0")) d = "62" + d.slice(1);
    else if (d.startsWith("8")) d = "62" + d;
    return d;
  }

  function formatWib(iso) {
    try {
      const dt = new Date(iso);
      if (isNaN(dt.getTime())) return "-";
      return dt.toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (_) {
      return "-";
    }
  }

  function extractFotoPaths(urls) {
    const out = [];
    const list = Array.isArray(urls) ? urls : [];
    const prefix = "/storage/v1/object/public/foto/";
    list.forEach((raw) => {
      try {
        const u = new URL(String(raw || "").trim());
        if (u.origin !== new URL(SB_URL).origin) return;
        if (u.pathname.indexOf(prefix) !== 0) return;
        const p = decodeURIComponent(u.pathname.slice(prefix.length)).replace(/^\/+/, "");
        if (p && p.indexOf("..") === -1) {
          out.push(p);
        }
      } catch (_) {}
    });
    return Array.from(new Set(out));
  }

  // Penghapusan fisik terverifikasi dari Supabase Storage bucket `foto` (batch + fallback per-file)
  async function purgeJualAkunStorage(urls) {
    const paths = extractFotoPaths(urls);
    if (!paths.length) return { ok: true, deletedCount: 0, requestedCount: 0, failedPaths: [] };

    const deletedSet = new Set();
    const CHUNK = 40;

    for (let i = 0; i < paths.length; i += CHUNK) {
      const slice = paths.slice(i, i + CHUNK);
      try {
        const res = await fetch(SB_URL + "/storage/v1/object/foto", {
          method: "DELETE",
          headers: sbH(),
          body: JSON.stringify({ prefixes: slice }),
        });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (Array.isArray(data)) {
            data.forEach((item) => {
              const nm = String(item?.name || "").replace(/^\/+/, "");
              if (nm) deletedSet.add(nm);
            });
          } else {
            slice.forEach((p) => deletedSet.add(p));
          }
        }
      } catch (_) {}
    }

    // Fallback per-file jika masih ada yang belum terhapus oleh batch DELETE
    const remaining = paths.filter((p) => !deletedSet.has(p));
    const failedPaths = [];
    for (let j = 0; j < remaining.length; j++) {
      const p = remaining[j];
      try {
        const encoded = p.split("/").map(encodeURIComponent).join("/");
        const r = await fetch(SB_URL + "/storage/v1/object/foto/" + encoded, {
          method: "DELETE",
          headers: sbH(),
        });
        if (r.ok || r.status === 404) {
          deletedSet.add(p);
        } else {
          failedPaths.push(p);
        }
      } catch (_) {
        failedPaths.push(p);
      }
    }

    return {
      ok: failedPaths.length === 0,
      deletedCount: deletedSet.size,
      requestedCount: paths.length,
      failedPaths,
    };
  }

  function updateJualAkunBadges() {
    const baruCount = JUAL_AKUN_ROWS.filter((r) => String(r.status) === "baru").length;
    const hubCount = JUAL_AKUN_ROWS.filter((r) => String(r.status) === "dihubungi").length;
    const tolakCount = JUAL_AKUN_ROWS.filter((r) => String(r.status) === "ditolak").length;

    const tabBadge = document.getElementById("jualAkunBadge");
    if (tabBadge) {
      if (baruCount > 0) {
        tabBadge.textContent = String(baruCount);
        tabBadge.style.display = "inline-flex";
      } else {
        tabBadge.style.display = "none";
      }
    }

    const setT = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setT("jaStatBaru", baruCount);
    setT("jaStatHub", hubCount);
    setT("jaStatTolak", tolakCount);
    setT("jaStatTotal", JUAL_AKUN_ROWS.length);

    // Tampilkan jumlah di tombol filter "❌ Ditolak" agar langsung terlihat bila ada yang siap dihapus permanen
    const tolakBtn = document.querySelector('.ja-filter-btn[data-jafilter="ditolak"]');
    if (tolakBtn) {
      tolakBtn.textContent = tolakCount > 0 ? "❌ Ditolak (" + tolakCount + ")" : "❌ Ditolak";
    }
  }

  function renderJualAkunList() {
    const box = document.getElementById("jualAkunList");
    if (!box) return;
    updateJualAkunBadges();

    const isDitolakTab = JUAL_AKUN_FILTER === "ditolak";

    // Filter "all" menampilkan semua pengajuan aktif (non-ditolak) agar yang sudah ditolak rapi terpisah di menu "❌ Ditolak"
    const filtered = JUAL_AKUN_ROWS.filter((r) => {
      const st = String(r.status || "baru");
      if (JUAL_AKUN_FILTER === "all") return st !== "ditolak";
      return st === JUAL_AKUN_FILTER;
    });

    const totalRejectedFotos = isDitolakTab
      ? filtered.reduce(
          (acc, r) => acc + (Array.isArray(r.foto_urls) ? r.foto_urls.filter(Boolean).length : 0),
          0
        )
      : 0;

    const trashHeaderHtml =
      isDitolakTab && filtered.length
        ? '<div class="ja-trash-bar">' +
          '<div class="ja-trash-info">' +
          "<strong>🗑️ Menu Pengajuan Ditolak (" +
          filtered.length +
          " akun • " +
          totalRejectedFotos +
          " file foto)</strong>" +
          "<span>Foto masih tersimpan di Supabase Storage sampai kamu klik <b>Hapus Permanen</b>.</span>" +
          "</div>" +
          '<button type="button" class="danger ja-trash-purge-all" onclick="purgeRejectedJualAkun()">🗑️ Hapus Permanen Semua Ditolak (+ ' +
          totalRejectedFotos +
          " Foto)</button>" +
          "</div>"
        : "";

    if (!filtered.length) {
      const emptyMsg = isDitolakTab
        ? "Belum ada pengajuan di menu Ditolak. Klik tombol ❌ Tolak pada pengajuan yang tidak diminati terlebih dahulu."
        : JUAL_AKUN_ROWS.length
          ? "Tidak ada pengajuan aktif pada filter ini."
          : "Belum ada pengajuan jual akun masuk.";
      box.innerHTML = '<p class="hint" style="text-align:center;padding:24px 12px;">' + emptyMsg + "</p>";
      return;
    }

    const visibleRows = filtered.slice(0, JUAL_AKUN_VISIBLE_LIMIT);
    const hiddenRowsCount = Math.max(0, filtered.length - visibleRows.length);

    const cardsHtml = visibleRows
      .map((row) => {
        const isPolos = String(row.status_akun) === "data_polos";
        const typeBadge = isPolos
          ? '<span class="ja-badge polos">🛡️ DATA POLOS</span>'
          : '<span class="ja-badge email">📧 TERKAIT EMAIL' +
            (row.ingat_email ? " • Ingat Email ✓" : "") +
            "</span>";

        const st = String(row.status || "baru");
        const stLabelMap = {
          baru: '<span class="ja-badge st-baru">🆕 BARU</span>',
          dihubungi: '<span class="ja-badge st-hub">💬 DIHUBUNGI</span>',
          selesai: '<span class="ja-badge st-done">✅ SELESAI</span>',
          ditolak: '<span class="ja-badge st-rej">❌ DITOLAK</span>',
        };
        const stBadge = stLabelMap[st] || stLabelMap.baru;

        const hargaFmt = "Rp " + (Number(row.harga) || 0).toLocaleString("id-ID");
        const waRaw = String(row.no_wa || "").trim();
        const wa62 = normalizeWaTo62(waRaw);
        const waMsg =
          "Halo kak, kami dari Admin Rockstar.Store berminat dengan penawaran akun Roblox kamu (" +
          (isPolos ? "Data Polos" : "Terkait Email") +
          ") seharga " +
          hargaFmt +
          ". Boleh lanjut cek akunnya?";
        const waHref = wa62
          ? "https://wa.me/" + wa62 + "?text=" + encodeURIComponent(waMsg)
          : "#";

        // Pengaman 3: hanya render 3 foto pertama di kartu; klik foto mana saja langsung buka Galeri Geser (1..10 foto)
        const photos = Array.isArray(row.foto_urls) ? row.foto_urls.filter(Boolean) : [];
        const isExpanded = EXPANDED_PHOTO_IDS.has(Number(row.id));
        const shownPhotos = isExpanded ? photos : photos.slice(0, PREVIEW_PHOTO_LIMIT);
        const hiddenPhotoCount = Math.max(0, photos.length - shownPhotos.length);

        const photosHtml = photos.length
          ? '<div class="ja-photos-row">' +
            shownPhotos
              .map(
                (u, i) =>
                  '<button type="button" class="ja-photo-thumb" onclick="openJualAkunGallery(' +
                  row.id +
                  ", " +
                  i +
                  ')" title="Klik untuk buka & geser foto #' +
                  (i + 1) +
                  "/" +
                  photos.length +
                  '"><img src="' +
                  escHtml(u) +
                  '" alt="Spek #' +
                  (i + 1) +
                  '" loading="lazy" decoding="async"><span class="ja-thumb-idx">' +
                  (i + 1) +
                  "</span></button>"
              )
              .join("") +
            (hiddenPhotoCount > 0
              ? '<button type="button" class="ja-more-photos-btn" onclick="openJualAkunGallery(' +
                row.id +
                ", " +
                PREVIEW_PHOTO_LIMIT +
                ')" title="Buka galeri geser mulai foto #' +
                (PREVIEW_PHOTO_LIMIT + 1) +
                ' (hemat kuota)"><strong>+' +
                hiddenPhotoCount +
                " foto</strong><span>Geser semua</span></button>"
              : "") +
            "</div>"
          : '<div class="hint" style="margin:6px 0 0;">Tidak ada foto terlampir.</div>';

        // Alur aman 2 tahap:
        // - Pengajuan aktif -> hanya ada tombol "❌ Tolak" (TIDAK ada hapus permanen langsung)
        // - Di menu "❌ Ditolak" -> tersedia "↩️ Pulihkan" & "🗑️ Hapus Permanen (+ Foto)"
        const rightActionHtml =
          isDitolakTab && st === "ditolak"
            ? '<button type="button" class="ja-restore-btn" title="Kembalikan ke daftar Baru" onclick="restoreJualAkunRow(' +
              row.id +
              ')">↩️ Pulihkan</button>' +
              '<button type="button" class="danger ja-del-btn" title="Hapus permanen data & seluruh file foto di Supabase Storage" onclick="deleteJualAkunRow(' +
              row.id +
              ')">🗑️ Hapus Permanen + Foto</button>'
            : '<button type="button" class="ja-reject-btn" title="Pindahkan ke menu Ditolak (belum dihapus permanen)" onclick="rejectJualAkunRow(' +
              row.id +
              ')">❌ Tolak</button>';

        return (
          '<article class="ja-inbox-card is-' +
          escHtml(st) +
          '">' +
          '<div class="ja-card-head">' +
          '<div class="ja-card-badges">' +
          "<b>#" +
          row.id +
          "</b> " +
          typeBadge +
          " " +
          stBadge +
          "</div>" +
          '<div class="ja-card-price">' +
          hargaFmt +
          "</div>" +
          "</div>" +
          '<div class="ja-card-meta">🕒 ' +
          escHtml(formatWib(row.created_at)) +
          " • 📱 WA: <b>" +
          escHtml(waRaw || "-") +
          "</b> • 📸 " +
          photos.length +
          " foto</div>" +
          '<div class="ja-spek-box">' +
          escHtml(row.spesifikasi || "-") +
          "</div>" +
          photosHtml +
          '<div class="ja-card-acts">' +
          (wa62
            ? '<a class="ja-wa-btn" href="' +
              escHtml(waHref) +
              '" target="_blank" rel="noopener noreferrer" onclick="markJualAkunContacted(' +
              row.id +
              ')">💬 Hubungi Penjual via WA</a>'
            : "") +
          (!isDitolakTab
            ? '<select class="ja-status-sel" aria-label="Ubah status pengajuan #' +
              row.id +
              '" onchange="updateJualAkunStatus(' +
              row.id +
              ', this.value)">' +
              '<option value="baru"' +
              (st === "baru" ? " selected" : "") +
              ">🆕 Baru</option>" +
              '<option value="dihubungi"' +
              (st === "dihubungi" ? " selected" : "") +
              ">💬 Dihubungi</option>" +
              '<option value="selesai"' +
              (st === "selesai" ? " selected" : "") +
              ">✅ Selesai</option>" +
              '<option value="ditolak"' +
              (st === "ditolak" ? " selected" : "") +
              ">❌ Ditolak</option>" +
              "</select>"
            : "") +
          rightActionHtml +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    const loadMoreHtml =
      hiddenRowsCount > 0
        ? '<button type="button" class="ja-loadmore-btn" onclick="loadMoreJualAkunRows()">⬇️ Tampilkan ' +
          Math.min(PAGE_STEP, hiddenRowsCount) +
          " pengajuan lagi (tersisa " +
          hiddenRowsCount +
          ")</button>"
        : "";

    box.innerHTML = trashHeaderHtml + cardsHtml + loadMoreHtml;
  }

  function expandJualAkunPhotos(id) {
    EXPANDED_PHOTO_IDS.add(Number(id));
    renderJualAkunList();
  }

  /* ===== Galeri Lightbox Geser (Swipe HP / Panah / Keyboard — 0% Blur, Hemat Kuota) ===== */
  let LB_PHOTOS = [];
  let LB_IDX = 0;
  let LB_ROW_ID = 0;
  let LB_OPEN = false;

  function ensureLightboxDom() {
    let el = document.getElementById("jaLightbox");
    if (el) return el;
    el = document.createElement("div");
    el.id = "jaLightbox";
    el.className = "ja-lb-overlay";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Galeri Foto Spek Akun");
    el.innerHTML =
      '<div class="ja-lb-top">' +
      '<div class="ja-lb-counter" id="jaLbCounter">📸 Foto 1 / 1</div>' +
      '<div class="ja-lb-top-acts">' +
      '<a id="jaLbRawLink" class="ja-lb-raw" href="#" target="_blank" rel="noopener noreferrer">↗️ Asli</a>' +
      '<button type="button" class="ja-lb-close" id="jaLbClose" aria-label="Tutup galeri">✕ Tutup</button>' +
      "</div>" +
      "</div>" +
      '<div class="ja-lb-stage" id="jaLbStage">' +
      '<button type="button" class="ja-lb-nav prev" id="jaLbPrev" aria-label="Foto sebelumnya">❮</button>' +
      '<div class="ja-lb-img-wrap" id="jaLbImgWrap">' +
      '<img id="jaLbImg" src="" alt="Foto spek akun" decoding="async" draggable="false">' +
      "</div>" +
      '<button type="button" class="ja-lb-nav next" id="jaLbNext" aria-label="Foto berikutnya">❯</button>' +
      "</div>" +
      '<div class="ja-lb-bottom">' +
      '<div class="ja-lb-pills" id="jaLbPills"></div>' +
      '<div class="ja-lb-hint">👈 Geser kiri/kanan di foto atau klik panah / angka untuk pindah foto</div>' +
      "</div>";
    document.body.appendChild(el);

    document.getElementById("jaLbClose").addEventListener("click", closeJualAkunGallery);
    document.getElementById("jaLbPrev").addEventListener("click", function (ev) {
      ev.stopPropagation();
      stepJualAkunGallery(-1);
    });
    document.getElementById("jaLbNext").addEventListener("click", function (ev) {
      ev.stopPropagation();
      stepJualAkunGallery(1);
    });
    document.getElementById("jaLbStage").addEventListener("click", function (ev) {
      if (ev.target && (ev.target.id === "jaLbStage" || ev.target.id === "jaLbImgWrap")) {
        closeJualAkunGallery();
      }
    });

    // Touch swipe halus di HP / iPad
    const stage = document.getElementById("jaLbStage");
    const imgWrap = document.getElementById("jaLbImgWrap");
    let sx = 0;
    let sy = 0;
    let dx = 0;
    let swiping = false;
    stage.addEventListener(
      "touchstart",
      function (ev) {
        if (!ev.touches || ev.touches.length !== 1) return;
        sx = ev.touches[0].clientX;
        sy = ev.touches[0].clientY;
        dx = 0;
        swiping = true;
        imgWrap.style.transition = "none";
      },
      { passive: true }
    );
    stage.addEventListener(
      "touchmove",
      function (ev) {
        if (!swiping || !ev.touches || ev.touches.length !== 1) return;
        const mx = ev.touches[0].clientX - sx;
        const my = ev.touches[0].clientY - sy;
        if (Math.abs(mx) > Math.abs(my) && Math.abs(mx) > 8) {
          dx = mx;
          const clamped = Math.max(-90, Math.min(90, mx * 0.55));
          imgWrap.style.transform = "translateX(" + clamped + "px)";
        }
      },
      { passive: true }
    );
    stage.addEventListener(
      "touchend",
      function () {
        if (!swiping) return;
        swiping = false;
        imgWrap.style.transition = "transform 0.18s ease";
        imgWrap.style.transform = "translateX(0)";
        if (dx <= -36) stepJualAkunGallery(1);
        else if (dx >= 36) stepJualAkunGallery(-1);
        dx = 0;
      },
      { passive: true }
    );

    // Keyboard ← → ESC di PC/Laptop
    document.addEventListener("keydown", function (ev) {
      if (!LB_OPEN) return;
      if (ev.key === "Escape") closeJualAkunGallery();
      else if (ev.key === "ArrowRight") stepJualAkunGallery(1);
      else if (ev.key === "ArrowLeft") stepJualAkunGallery(-1);
    });

    return el;
  }

  function paintLightbox() {
    if (!LB_PHOTOS.length) return;
    const total = LB_PHOTOS.length;
    LB_IDX = ((LB_IDX % total) + total) % total;
    const url = LB_PHOTOS[LB_IDX];

    const img = document.getElementById("jaLbImg");
    const counter = document.getElementById("jaLbCounter");
    const rawLink = document.getElementById("jaLbRawLink");
    const pills = document.getElementById("jaLbPills");
    const prevBtn = document.getElementById("jaLbPrev");
    const nextBtn = document.getElementById("jaLbNext");

    if (img) {
      img.src = url;
      img.alt = "Foto spek #" + (LB_IDX + 1) + " dari " + total;
    }
    if (counter) {
      counter.textContent = "📸 Foto " + (LB_IDX + 1) + " / " + total + " • Pengajuan #" + LB_ROW_ID;
    }
    if (rawLink) rawLink.href = url;
    if (prevBtn) prevBtn.style.display = total > 1 ? "flex" : "none";
    if (nextBtn) nextBtn.style.display = total > 1 ? "flex" : "none";

    // Pill angka 1..N (0 KB beban gambar ekstra!) untuk lompat cepat ke foto mana saja
    if (pills) {
      pills.innerHTML = LB_PHOTOS.map(function (_, idx) {
        return (
          '<button type="button" class="ja-lb-pill' +
          (idx === LB_IDX ? " active" : "") +
          '" onclick="jumpJualAkunGallery(' +
          idx +
          ')" aria-label="Buka foto ' +
          (idx + 1) +
          '">' +
          (idx + 1) +
          "</button>"
        );
      }).join("");
    }

    // Preload halus HANYA 1 foto berikutnya agar geser terasa instan 0ms tapi tetap hemat kuota
    if (total > 1) {
      const nextUrl = LB_PHOTOS[(LB_IDX + 1) % total];
      try {
        const pre = new Image();
        pre.decoding = "async";
        pre.src = nextUrl;
      } catch (_) {}
    }
  }

  function openJualAkunGallery(rowId, startIndex) {
    const row = JUAL_AKUN_ROWS.find((r) => Number(r.id) === Number(rowId));
    const photos = row && Array.isArray(row.foto_urls) ? row.foto_urls.filter(Boolean) : [];
    if (!photos.length) return;
    LB_ROW_ID = Number(rowId);
    LB_PHOTOS = photos;
    LB_IDX = Math.max(0, Math.min(photos.length - 1, Number(startIndex) || 0));
    LB_OPEN = true;
    const el = ensureLightboxDom();
    paintLightbox();
    el.style.display = "flex";
    document.body.style.overflow = "hidden";
  }

  function stepJualAkunGallery(delta) {
    if (!LB_OPEN || LB_PHOTOS.length <= 1) return;
    LB_IDX += Number(delta) || 0;
    paintLightbox();
  }

  function jumpJualAkunGallery(index) {
    if (!LB_OPEN || !LB_PHOTOS.length) return;
    LB_IDX = Number(index) || 0;
    paintLightbox();
  }

  function closeJualAkunGallery() {
    LB_OPEN = false;
    const el = document.getElementById("jaLightbox");
    if (el) el.style.display = "none";
    document.body.style.overflow = "";
  }

  function loadMoreJualAkunRows() {
    JUAL_AKUN_VISIBLE_LIMIT += PAGE_STEP;
    renderJualAkunList();
  }

  async function loadJualAkunAdmin(silentBadgeOnly) {
    const box = document.getElementById("jualAkunList");
    const stEl = document.getElementById("statusJualAkun");
    if (!silentBadgeOnly && box) {
      box.innerHTML = '<p class="hint">Memuat pengajuan jual akun...</p>';
    }
    try {
      const res = await fetch(
        SB_URL + "/rest/v1/jual_akun?select=*&order=created_at.desc&limit=200",
        { headers: pinH(), cache: "no-store" }
      );
      if (!res.ok) throw new Error("HTTP " + res.status);
      const rows = await res.json();
      JUAL_AKUN_ROWS = Array.isArray(rows) ? rows : [];
      JUAL_AKUN_VISIBLE_LIMIT = PAGE_STEP;
      if (silentBadgeOnly) {
        updateJualAkunBadges();
      } else {
        renderJualAkunList();
        if (stEl) stEl.textContent = "";
      }
    } catch (err) {
      if (!silentBadgeOnly && box) {
        box.innerHTML =
          '<span class="err">Gagal memuat pengajuan jual akun (' +
          escHtml(err && err.message ? err.message : "cek PIN/koneksi") +
          ").</span>";
      }
    }
  }

  function setJualAkunFilter(mode) {
    JUAL_AKUN_FILTER = mode || "all";
    JUAL_AKUN_VISIBLE_LIMIT = PAGE_STEP;
    document.querySelectorAll(".ja-filter-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.jafilter === JUAL_AKUN_FILTER);
    });
    renderJualAkunList();
  }

  async function updateJualAkunStatus(id, newStatus, customMsg) {
    try {
      const res = await fetch(SB_URL + "/rest/v1/jual_akun?id=eq." + id, {
        method: "PATCH",
        headers: pinH(),
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const row = JUAL_AKUN_ROWS.find((r) => Number(r.id) === Number(id));
      if (row) row.status = newStatus;
      renderJualAkunList();
      const stEl = document.getElementById("statusJualAkun");
      if (customMsg && stEl) {
        stEl.innerHTML = '<span class="ok">' + escHtml(customMsg) + "</span>";
      }
      if (typeof notifyToast === "function") {
        notifyToast(
          customMsg || "✅ Status #" + id + " diubah ke " + String(newStatus).toUpperCase(),
          "ok"
        );
      }
    } catch (_) {
      if (typeof notifyToast === "function") notifyToast("❌ Gagal ubah status.", "err");
    }
  }

  // Tahap 1: Tolak dulu (pindahkan ke menu ❌ Ditolak, foto masih aman di Storage)
  function rejectJualAkunRow(id) {
    updateJualAkunStatus(
      id,
      "ditolak",
      "❌ Pengajuan #" + id + " dipindahkan ke menu Ditolak (buka tab ❌ Ditolak untuk Hapus Permanen)."
    );
  }

  // Pulihkan dari menu ❌ Ditolak kembali ke 🆕 Baru
  function restoreJualAkunRow(id) {
    updateJualAkunStatus(id, "baru", "↩️ Pengajuan #" + id + " dipulihkan kembali ke daftar Baru.");
  }

  function markJualAkunContacted(id) {
    const row = JUAL_AKUN_ROWS.find((r) => Number(r.id) === Number(id));
    if (row && String(row.status) === "baru") {
      updateJualAkunStatus(id, "dihubungi");
    }
  }

  // Tahap 2: Hapus Permanen (+ hapus file fisik di Supabase Storage) — khusus dari status Ditolak
  async function deleteJualAkunRow(id) {
    if (JUAL_AKUN_BUSY) return;
    const row = JUAL_AKUN_ROWS.find((r) => Number(r.id) === Number(id));
    if (!row) return;
    if (String(row.status) !== "ditolak") {
      if (typeof notifyToast === "function") {
        notifyToast("⚠️ Tolak dulu pengajuan ini sebelum menghapus permanen.", "info");
      }
      return;
    }
    const fotoCount = Array.isArray(row.foto_urls) ? row.foto_urls.filter(Boolean).length : 0;
    if (
      !confirm(
        "HAPUS PERMANEN pengajuan #" +
          id +
          " beserta " +
          fotoCount +
          " file fotonya dari Supabase Storage?\n\nTindakan ini tidak bisa dibatalkan."
      )
    ) {
      return;
    }
    JUAL_AKUN_BUSY = true;
    const stEl = document.getElementById("statusJualAkun");
    if (stEl) stEl.textContent = "Menghapus permanen " + fotoCount + " file foto dari Supabase Storage & data #" + id + "...";
    try {
      let purgeRes = { ok: true, deletedCount: 0, requestedCount: 0, failedPaths: [] };
      if (Array.isArray(row.foto_urls) && row.foto_urls.length) {
        purgeRes = await purgeJualAkunStorage(row.foto_urls);
        if (!purgeRes.ok && purgeRes.failedPaths.length) {
          const force = confirm(
            "Peringatan: " +
              purgeRes.failedPaths.length +
              " dari " +
              purgeRes.requestedCount +
              " foto gagal dihapus dari Storage karena kendala jaringan. Tetap hapus data #" +
              id +
              " sekarang? (Pilih Cancel untuk coba lagi nanti agar tidak ada foto nyangkut)"
          );
          if (!force) {
            if (stEl) stEl.innerHTML = '<span class="err">Dibatalkan agar tidak ada foto nyangkut di Storage. Silakan coba hapus ulang.</span>';
            return;
          }
        }
      }
      const res = await fetch(SB_URL + "/rest/v1/jual_akun?id=eq." + id, {
        method: "DELETE",
        headers: pinH(),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      EXPANDED_PHOTO_IDS.delete(Number(id));
      JUAL_AKUN_ROWS = JUAL_AKUN_ROWS.filter((r) => Number(r.id) !== Number(id));
      renderJualAkunList();
      const fotoNote =
        purgeRes.requestedCount > 0
          ? " & " + purgeRes.deletedCount + "/" + purgeRes.requestedCount + " file foto di Supabase Storage"
          : "";
      if (stEl) {
        stEl.innerHTML =
          '<span class="ok">✅ Pengajuan #' + id + fotoNote + " berhasil dihapus permanen!</span>";
      }
      if (typeof notifyToast === "function") {
        notifyToast("🗑️ #" + id + fotoNote + " terhapus permanen!", "ok");
      }
    } catch (_) {
      if (stEl) stEl.innerHTML = '<span class="err">Gagal menghapus pengajuan #' + id + ".</span>";
    } finally {
      JUAL_AKUN_BUSY = false;
    }
  }

  // Hapus permanen massal khusus seluruh pengajuan di menu ❌ Ditolak
  async function purgeRejectedJualAkun() {
    if (JUAL_AKUN_BUSY) return;
    const targets = JUAL_AKUN_ROWS.filter((r) => String(r.status) === "ditolak");
    if (!targets.length) {
      if (typeof notifyToast === "function") notifyToast("Tidak ada pengajuan di menu Ditolak.", "info");
      return;
    }
    const allUrls = [];
    targets.forEach((r) => {
      if (Array.isArray(r.foto_urls)) allUrls.push.apply(allUrls, r.foto_urls);
    });
    if (
      !confirm(
        "HAPUS PERMANEN semua " +
          targets.length +
          " pengajuan di menu Ditolak beserta " +
          allUrls.length +
          " file fotonya dari Supabase Storage?\n\nTindakan ini tidak bisa dibatalkan."
      )
    ) {
      return;
    }
    JUAL_AKUN_BUSY = true;
    const stEl = document.getElementById("statusJualAkun");
    if (stEl) stEl.textContent = "Menghapus permanen " + targets.length + " pengajuan ditolak & " + allUrls.length + " foto dari Storage...";
    try {
      let purgeRes = { ok: true, deletedCount: 0, requestedCount: 0, failedPaths: [] };
      if (allUrls.length) purgeRes = await purgeJualAkunStorage(allUrls);
      const ids = targets.map((r) => Number(r.id)).filter(Boolean);
      const res = await fetch(
        SB_URL + "/rest/v1/jual_akun?id=in.(" + ids.join(",") + ")",
        { method: "DELETE", headers: pinH() }
      );
      if (!res.ok) throw new Error("HTTP " + res.status);
      const idSet = new Set(ids);
      ids.forEach((id) => EXPANDED_PHOTO_IDS.delete(id));
      JUAL_AKUN_ROWS = JUAL_AKUN_ROWS.filter((r) => !idSet.has(Number(r.id)));
      renderJualAkunList();
      if (stEl) {
        stEl.innerHTML =
          '<span class="ok">🧹 ' +
          targets.length +
          " pengajuan ditolak & " +
          purgeRes.deletedCount +
          "/" +
          purgeRes.requestedCount +
          " file foto berhasil dihapus permanen dari Supabase Storage!</span>";
      }
      if (typeof notifyToast === "function") {
        notifyToast(
          "🧹 " + targets.length + " ditolak + " + purgeRes.deletedCount + " foto terhapus permanen!",
          "ok"
        );
      }
    } catch (_) {
      if (stEl) stEl.innerHTML = '<span class="err">Gagal menghapus permanen sebagian data ditolak.</span>';
    } finally {
      JUAL_AKUN_BUSY = false;
    }
  }

  window.loadJualAkunAdmin = loadJualAkunAdmin;
  window.setJualAkunFilter = setJualAkunFilter;
  window.updateJualAkunStatus = updateJualAkunStatus;
  window.rejectJualAkunRow = rejectJualAkunRow;
  window.restoreJualAkunRow = restoreJualAkunRow;
  window.markJualAkunContacted = markJualAkunContacted;
  window.deleteJualAkunRow = deleteJualAkunRow;
  window.purgeRejectedJualAkun = purgeRejectedJualAkun;
  window.purgeFinishedJualAkun = purgeRejectedJualAkun;
  window.expandJualAkunPhotos = expandJualAkunPhotos;
  window.openJualAkunGallery = openJualAkunGallery;
  window.stepJualAkunGallery = stepJualAkunGallery;
  window.jumpJualAkunGallery = jumpJualAkunGallery;
  window.closeJualAkunGallery = closeJualAkunGallery;
  window.loadMoreJualAkunRows = loadMoreJualAkunRows;

  // Auto-sync jika admin sudah ter-unlock via sessionStorage sebelum script ini selesai di-init
  setTimeout(function () {
    const ws = document.getElementById("adminWorkspace");
    if (ws && ws.style.display !== "none") {
      const isTabOpen = !!document.getElementById("tab-jualakun")?.classList.contains("active");
      loadJualAkunAdmin(!isTabOpen);
    }
  }, 350);
})();
