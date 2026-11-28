(function initAdminJualAkunInbox() {
  let JUAL_AKUN_ROWS = [];
  let JUAL_AKUN_FILTER = "all";
  let JUAL_AKUN_BUSY = false;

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

  async function purgeJualAkunStorage(urls) {
    const paths = extractFotoPaths(urls);
    if (!paths.length) return true;
    try {
      const res = await fetch(SB_URL + "/storage/v1/object/foto", {
        method: "DELETE",
        headers: sbH(),
        body: JSON.stringify({ prefixes: paths }),
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  function updateJualAkunBadges() {
    const baruCount = JUAL_AKUN_ROWS.filter((r) => String(r.status) === "baru").length;
    const hubCount = JUAL_AKUN_ROWS.filter((r) => String(r.status) === "dihubungi").length;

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
    setT("jaStatTotal", JUAL_AKUN_ROWS.length);
  }

  function renderJualAkunList() {
    const box = document.getElementById("jualAkunList");
    if (!box) return;
    updateJualAkunBadges();

    const filtered = JUAL_AKUN_ROWS.filter((r) => {
      const st = String(r.status || "baru");
      if (JUAL_AKUN_FILTER === "all") return true;
      return st === JUAL_AKUN_FILTER;
    });

    if (!filtered.length) {
      box.innerHTML =
        '<p class="hint" style="text-align:center;padding:24px 12px;">' +
        (JUAL_AKUN_ROWS.length
          ? "Tidak ada pengajuan dengan filter ini."
          : "Belum ada pengajuan jual akun masuk.") +
        "</p>";
      return;
    }

    box.innerHTML = filtered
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

        const photos = Array.isArray(row.foto_urls) ? row.foto_urls.filter(Boolean) : [];
        const photosHtml = photos.length
          ? '<div class="ja-photos-row">' +
            photos
              .map(
                (u, i) =>
                  '<a href="' +
                  escHtml(u) +
                  '" target="_blank" rel="noopener noreferrer" class="ja-photo-thumb" title="Buka foto spek #' +
                  (i + 1) +
                  ' (HD)"><img src="' +
                  escHtml(u) +
                  '" alt="Spek #' +
                  (i + 1) +
                  '" loading="lazy" decoding="async"></a>'
              )
              .join("") +
            "</div>"
          : '<div class="hint" style="margin:6px 0 0;">Tidak ada foto terlampir.</div>';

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
          '<select class="ja-status-sel" aria-label="Ubah status pengajuan #' +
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
          "</select>" +
          '<button type="button" class="danger ja-del-btn" onclick="deleteJualAkunRow(' +
          row.id +
          ')">🗑️ Hapus + Foto</button>' +
          "</div>" +
          "</article>"
        );
      })
      .join("");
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
    document.querySelectorAll(".ja-filter-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.jafilter === JUAL_AKUN_FILTER);
    });
    renderJualAkunList();
  }

  async function updateJualAkunStatus(id, newStatus) {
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
      if (typeof notifyToast === "function") {
        notifyToast("✅ Status #" + id + " diubah ke " + String(newStatus).toUpperCase(), "ok");
      }
    } catch (_) {
      if (typeof notifyToast === "function") notifyToast("❌ Gagal ubah status.", "err");
    }
  }

  function markJualAkunContacted(id) {
    const row = JUAL_AKUN_ROWS.find((r) => Number(r.id) === Number(id));
    if (row && String(row.status) === "baru") {
      updateJualAkunStatus(id, "dihubungi");
    }
  }

  async function deleteJualAkunRow(id) {
    if (JUAL_AKUN_BUSY) return;
    const row = JUAL_AKUN_ROWS.find((r) => Number(r.id) === Number(id));
    if (!confirm("Hapus pengajuan #" + id + " beserta seluruh fotonya dari Supabase Storage?")) {
      return;
    }
    JUAL_AKUN_BUSY = true;
    const stEl = document.getElementById("statusJualAkun");
    if (stEl) stEl.textContent = "Menghapus foto dari Supabase Storage & data #" + id + "...";
    try {
      if (row && Array.isArray(row.foto_urls) && row.foto_urls.length) {
        await purgeJualAkunStorage(row.foto_urls);
      }
      const res = await fetch(SB_URL + "/rest/v1/jual_akun?id=eq." + id, {
        method: "DELETE",
        headers: pinH(),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      JUAL_AKUN_ROWS = JUAL_AKUN_ROWS.filter((r) => Number(r.id) !== Number(id));
      renderJualAkunList();
      if (stEl) stEl.innerHTML = '<span class="ok">✅ Pengajuan #' + id + " & fotonya berhasil dihapus bersih!</span>";
      if (typeof notifyToast === "function") notifyToast("🗑️ Pengajuan #" + id + " & foto dihapus bersih.", "ok");
    } catch (_) {
      if (stEl) stEl.innerHTML = '<span class="err">Gagal menghapus pengajuan #' + id + ".</span>";
    } finally {
      JUAL_AKUN_BUSY = false;
    }
  }

  async function purgeFinishedJualAkun() {
    if (JUAL_AKUN_BUSY) return;
    const targets = JUAL_AKUN_ROWS.filter(
      (r) => String(r.status) === "selesai" || String(r.status) === "ditolak"
    );
    if (!targets.length) {
      if (typeof notifyToast === "function") notifyToast("Tidak ada pengajuan berstatus Selesai/Ditolak.", "info");
      return;
    }
    if (
      !confirm(
        "Hapus " +
          targets.length +
          " pengajuan berstatus Selesai/Ditolak beserta seluruh fotonya agar storage Supabase tetap lega?"
      )
    ) {
      return;
    }
    JUAL_AKUN_BUSY = true;
    const stEl = document.getElementById("statusJualAkun");
    if (stEl) stEl.textContent = "Membersihkan " + targets.length + " pengajuan & foto...";
    try {
      const allUrls = [];
      targets.forEach((r) => {
        if (Array.isArray(r.foto_urls)) allUrls.push.apply(allUrls, r.foto_urls);
      });
      if (allUrls.length) await purgeJualAkunStorage(allUrls);
      const ids = targets.map((r) => Number(r.id)).filter(Boolean);
      const res = await fetch(
        SB_URL + "/rest/v1/jual_akun?id=in.(" + ids.join(",") + ")",
        { method: "DELETE", headers: pinH() }
      );
      if (!res.ok) throw new Error("HTTP " + res.status);
      const idSet = new Set(ids);
      JUAL_AKUN_ROWS = JUAL_AKUN_ROWS.filter((r) => !idSet.has(Number(r.id)));
      renderJualAkunList();
      if (stEl) {
        stEl.innerHTML =
          '<span class="ok">🧹 ' +
          targets.length +
          " pengajuan & fotonya berhasil dibersihkan dari Storage!</span>";
      }
      if (typeof notifyToast === "function") {
        notifyToast("🧹 " + targets.length + " pengajuan + foto dibersihkan!", "ok");
      }
    } catch (_) {
      if (stEl) stEl.innerHTML = '<span class="err">Gagal membersihkan sebagian data.</span>';
    } finally {
      JUAL_AKUN_BUSY = false;
    }
  }

  window.loadJualAkunAdmin = loadJualAkunAdmin;
  window.setJualAkunFilter = setJualAkunFilter;
  window.updateJualAkunStatus = updateJualAkunStatus;
  window.markJualAkunContacted = markJualAkunContacted;
  window.deleteJualAkunRow = deleteJualAkunRow;
  window.purgeFinishedJualAkun = purgeFinishedJualAkun;

  // Auto-sync jika admin sudah ter-unlock via sessionStorage sebelum script ini selesai di-init
  setTimeout(function () {
    const ws = document.getElementById("adminWorkspace");
    if (ws && ws.style.display !== "none") {
      const isTabOpen = !!document.getElementById("tab-jualakun")?.classList.contains("active");
      loadJualAkunAdmin(!isTabOpen);
    }
  }, 350);
})();
