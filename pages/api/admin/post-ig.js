import n8nWorkflowTemplate from "../../../n8n/rockstar-instagram-workflow.json";

const SITE_ORIGIN = "https://rockstarstore.id";

function safeEqual(a, b) {
  const s1 = String(a || "");
  const s2 = String(b || "");
  const len = Math.max(s1.length, s2.length);
  let diff = s1.length ^ s2.length;
  for (let i = 0; i < len; i++) {
    diff |= (s1.charCodeAt(i) || 0) ^ (s2.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function isBlockedHost(hostname) {
  const host = String(hostname || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }
  // IPv6 private/link-local
  if (host.includes(":")) {
    if (host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80") || host.startsWith("::ffff:")) {
      return true;
    }
  }
  // IPv4 private / loopback / link-local / metadata ranges
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

function validateWebhookUrl(rawUrl) {
  const text = String(rawUrl || "").trim();
  if (!text) return { ok: false, error: "Webhook URL n8n belum diisi." };
  let parsed;
  try {
    parsed = new URL(text);
  } catch {
    return { ok: false, error: "Format Webhook URL n8n tidak valid." };
  }
  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Webhook URL n8n wajib menggunakan HTTPS." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "Webhook URL tidak boleh berisi kredensial di URL." };
  }
  if (isBlockedHost(parsed.hostname)) {
    return { ok: false, error: "Host Webhook URL tidak diizinkan (wajib domain publik HTTPS)." };
  }
  return { ok: true, url: parsed.toString() };
}

function resolveAbsoluteImageUrl(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (/^https:\/\//i.test(s)) return s;
  if (/^http:\/\//i.test(s)) return s.replace(/^http:\/\//i, "https://");
  const cleanPath = s.replace(/^\/+/, "");
  const encodedPath = cleanPath
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return `${SITE_ORIGIN}/${encodedPath}`;
}

function toInstagramJpegUrl(absUrl, postType) {
  const isStory = postType === "story";
  const w = 1080;
  const h = isStory ? 1920 : 1080;
  // Konversi on-the-fly WebP/PNG -> JPEG 1080x1080 (Feed/Carousel) atau 1080x1920 (Story)
  // dengan padding warna Rockstar Midnight Navy (#080e24) tanpa menyentuh Supabase Storage!
  return (
    "https://wsrv.nl/?url=" +
    encodeURIComponent(absUrl) +
    `&output=jpg&q=90&w=${w}&h=${h}&fit=contain&cbg=080e24`
  );
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const submittedPin = String(body.pin || req.headers["x-admin-pin"] || "").trim();
  const expectedPin = String(process.env.ADMIN_PIN || "112233").trim();

  if (!submittedPin || !safeEqual(submittedPin, expectedPin)) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return res.status(401).json({ ok: false, error: "PIN admin tidak valid." });
  }

  const serverWebhookUrl = String(process.env.N8N_IG_WEBHOOK_URL || "").trim();
  const serverWebhookSecret = String(process.env.N8N_IG_WEBHOOK_SECRET || "").trim();
  const action = String(body.action || "publish").trim().toLowerCase();

  // Cek apakah env server sudah terpasang (tanpa membocorkan URL/secret ke browser)
  if (action === "status") {
    return res.status(200).json({
      ok: true,
      hasServerWebhook: Boolean(serverWebhookUrl),
      hasServerSecret: Boolean(serverWebhookSecret),
    });
  }

  // Download template JSON workflow n8n siap import (khusus admin terautentikasi PIN)
  if (action === "workflow") {
    return res.status(200).json({
      ok: true,
      filename: "rockstar-instagram-workflow.json",
      workflow: n8nWorkflowTemplate,
    });
  }

  const targetRawUrl = String(body.webhookUrl || "").trim() || serverWebhookUrl;
  const targetSecret = String(body.webhookSecret || "").trim() || serverWebhookSecret;
  const checkUrl = validateWebhookUrl(targetRawUrl);
  if (!checkUrl.ok) {
    return res.status(400).json({ ok: false, error: checkUrl.error });
  }

  let outgoingPayload;
  if (action === "test") {
    outgoingPayload = {
      event: "rockstar_ig_test",
      source: "rockstarstore.id",
      message: "Ping tes koneksi dari Panel Admin Rockstar.Store",
      sent_at: new Date().toISOString(),
    };
  } else if (action === "mark_sold") {
    const prodName = String(body.productName || "").trim().slice(0, 180);
    const mediaId = String(body.mediaId || "").trim().replace(/[^0-9]/g, "");
    if (!prodName && !mediaId) {
      return res.status(400).json({ ok: false, error: "Nama produk atau Media ID IG wajib diisi." });
    }
    const defaultMsg =
      "❌ SOLD OUT / SUDAH TERJUAL! Terima kasih yang sudah order 🙏 Cek stok akun sepuh & Brainrot ready lainnya di rockstarstore.id 🔥";
    outgoingPayload = {
      event: "rockstar_ig_mark_sold",
      source: "rockstarstore.id",
      media_id: mediaId,
      product_name: prodName,
      message: String(body.message || defaultMsg).trim().slice(0, 500),
      sent_at: new Date().toISOString(),
    };
  } else if (action === "unmark_sold") {
    const prodName = String(body.productName || "").trim().slice(0, 180);
    const mediaId = String(body.mediaId || "").trim().replace(/[^0-9]/g, "");
    const commentId = String(body.commentId || "").trim().replace(/[^0-9]/g, "");
    if (!prodName && !mediaId && !commentId) {
      return res.status(400).json({ ok: false, error: "Nama produk, Media ID, atau Comment ID wajib diisi." });
    }
    outgoingPayload = {
      event: "rockstar_ig_unmark_sold",
      source: "rockstarstore.id",
      media_id: mediaId,
      comment_id: commentId,
      product_name: prodName,
      sent_at: new Date().toISOString(),
    };
  } else {
    const prod = body.product && typeof body.product === "object" ? body.product : {};
    const postType = body.postType === "story" ? "story" : "feed";
    const rawList = Array.isArray(body.images) ? body.images : [];
    const maxSlides = postType === "story" ? 1 : 10;
    const absImages = rawList
      .map(resolveAbsoluteImageUrl)
      .filter(Boolean)
      .slice(0, maxSlides);

    if (!absImages.length) {
      return res.status(400).json({
        ok: false,
        error: "Minimal pilih 1 foto produk yang valid untuk di-upload ke Instagram.",
      });
    }

    const igImages = absImages.map((u) => toInstagramJpegUrl(u, postType));
    const mode = postType === "story" ? "story" : igImages.length > 1 ? "carousel" : "single";
    const caption = String(body.caption || "").trim().slice(0, 2200);
    const priceNum = Number(prod.price) || 0;
    const coretNum = Number(prod.original_price) || 0;

    outgoingPayload = {
      event: "rockstar_ig_publish",
      source: "rockstarstore.id",
      mode,
      post_type: postType,
      product: {
        sheet: String(prod.sheet || "").slice(0, 40),
        name: String(prod.name || "").slice(0, 180),
        category: String(prod.category || "").slice(0, 100),
        price: priceNum,
        price_formatted: priceNum > 0 ? "Rp " + priceNum.toLocaleString("id-ID") : "",
        original_price: coretNum,
        stock: Number.isFinite(Number(prod.stock)) ? Number(prod.stock) : 0,
        description: String(prod.description || "").slice(0, 1000),
        url: String(prod.url || SITE_ORIGIN).slice(0, 350),
      },
      caption,
      ig_images: igImages,
      raw_images: absImages,
      sent_at: new Date().toISOString(),
    };
  }

  const headers = {
    "Content-Type": "application/json",
    "User-Agent": "RockstarStore-n8n-Bridge/1.0",
  };
  if (targetSecret) {
    headers["x-n8n-secret"] = targetSecret;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 28000);

  try {
    const resp = await fetch(checkUrl.url, {
      method: "POST",
      headers,
      body: JSON.stringify(outgoingPayload),
      signal: controller.signal,
    });
    clearTimeout(timer);

    const text = await resp.text();
    let parsed = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = { raw: text.slice(0, 400) };
    }

    if (!resp.ok) {
      const errMsg =
        (parsed && (parsed.error || parsed.message)) ||
        `n8n mengembalikan status HTTP ${resp.status}. Pastikan workflow sudah Active.`;
      return res.status(resp.status >= 400 && resp.status < 500 ? resp.status : 502).json({
        ok: false,
        error: String(errMsg),
        n8n_status: resp.status,
        n8n_response: parsed,
      });
    }

    if (parsed && parsed.ok === false) {
      return res.status(400).json({
        ok: false,
        error: String(parsed.error || parsed.message || "Workflow n8n menolak permintaan."),
        n8n_status: resp.status,
        n8n_response: parsed,
      });
    }

    return res.status(200).json({
      ok: true,
      action,
      mode: outgoingPayload.mode || "test",
      ig_images_count: Array.isArray(outgoingPayload.ig_images) ? outgoingPayload.ig_images.length : 0,
      n8n_status: resp.status,
      n8n_response: parsed,
    });
  } catch (err) {
    clearTimeout(timer);
    const isAbort = err && err.name === "AbortError";
    return res.status(isAbort ? 504 : 502).json({
      ok: false,
      error: isAbort
        ? "Koneksi ke n8n timeout (>28 detik). Cek apakah upload tetap masuk di IG atau aktifkan Respond Immediately di n8n."
        : "Gagal menghubungi Webhook n8n. Cek kembali URL HTTPS dan pastikan server n8n aktif.",
    });
  }
}
