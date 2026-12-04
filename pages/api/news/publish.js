import {
  getNewsKvEnv,
  sanitizeSlug,
  saveKvNewsArticle,
  deleteKvNewsArticle,
} from "../../../lib/kv-news";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "4mb",
    },
  },
};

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

function formatIndoDate(isoStr) {
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];
  const d = isoStr ? new Date(isoStr) : new Date();
  if (Number.isNaN(d.getTime())) return "Hari ini";
  const wib = new Date(d.getTime() + 7 * 3600 * 1000);
  return `${wib.getUTCDate()} ${months[wib.getUTCMonth()]} ${wib.getUTCFullYear()}`;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const { kv, publishSecret } = await getNewsKvEnv();
  const authHeader = String(req.headers.authorization || "").trim();
  const token = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : String(req.headers["x-news-secret"] || "").trim();

  if (!publishSecret || !token || !safeEqual(token, publishSecret)) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }
  if (!kv) {
    return res.status(500).json({ ok: false, error: "NEWS_KV binding belum aktif." });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const action = String(body.action || "publish").trim().toLowerCase();

  if (action === "delete") {
    const slug = sanitizeSlug(body.slug);
    if (!slug) return res.status(400).json({ ok: false, error: "Slug wajib diisi." });
    await deleteKvNewsArticle(slug);
    return res.status(200).json({ ok: true, deleted: slug });
  }

  const title = String(body.title || "").trim();
  const excerpt = String(body.excerpt || "").trim();
  const contentHtml = String(body.contentHtml || "").trim();
  if (!title || !contentHtml) {
    return res.status(400).json({ ok: false, error: "title dan contentHtml wajib diisi." });
  }

  const slug = sanitizeSlug(body.slug || title);
  if (!slug) {
    return res.status(400).json({ ok: false, error: "Gagal membentuk slug artikel." });
  }

  const nowIso = String(body.isoDate || "").trim() || new Date().toISOString();
  const dateLabel = String(body.date || "").trim() || formatIndoDate(nowIso);
  const category = String(body.category || "Berita Roblox").trim().slice(0, 48);
  const categoryColor = /^#[0-9a-fA-F]{6}$/.test(String(body.categoryColor || ""))
    ? String(body.categoryColor)
    : "#2563eb";
  const author = String(body.author || "Min Rock - Roblox News Desk").trim().slice(0, 64);
  const readTime = String(body.readTime || "4 menit baca").trim().slice(0, 32);
  const views = String(body.views || "Baru").trim().slice(0, 20);
  const quickAnswer = String(body.quickAnswer || excerpt).trim().slice(0, 450);
  const tags = Array.isArray(body.tags)
    ? body.tags.map((t) => String(t || "").trim()).filter(Boolean).slice(0, 10)
    : ["Berita Roblox", "Update Roblox", "Rockstar Store"];
  const faqs = Array.isArray(body.faqs)
    ? body.faqs
        .map((f) => ({
          question: String(f && f.question ? f.question : "").trim(),
          answer: String(f && f.answer ? f.answer : "").trim(),
        }))
        .filter((f) => f.question && f.answer)
        .slice(0, 6)
    : [];

  // Decode up to 5 base64 JPEG slides into Uint8Array buffers for Cloudflare KV
  const rawSlides = Array.isArray(body.slidesBase64) ? body.slidesBase64.slice(0, 5) : [];
  const slideBuffers = [];
  for (const b64 of rawSlides) {
    const cleanB64 = String(b64 || "").replace(/^data:image\/[a-z+]+;base64,/i, "").trim();
    if (!cleanB64) continue;
    const buf = Buffer.from(cleanB64, "base64");
    if (buf.length > 0 && buf.length <= 700 * 1024) {
      slideBuffers.push(buf);
    }
  }

  try {
    const saved = await saveKvNewsArticle(
      {
        slug,
        title,
        excerpt: excerpt || quickAnswer.slice(0, 160),
        quickAnswer,
        category,
        categoryColor,
        date: dateLabel,
        updatedLabel: dateLabel,
        isoDate: nowIso,
        updatedAt: nowIso,
        author,
        readTime,
        views,
        tags,
        faqs,
        contentHtml,
        igPermalink: String(body.igPermalink || "").trim(),
        viralReason: String(body.viralReason || "").trim(),
        sourceTitle: String(body.sourceTitle || "").trim(),
        jobId: String(body.jobId || "").trim(),
      },
      slideBuffers
    );

    const webUrl = `https://rockstarstore.id/berita/${saved.slug}`;
    return res.status(200).json({
      ok: true,
      slug: saved.slug,
      url: webUrl,
      cover_url: `https://rockstarstore.id${saved.image}`,
      slides_count: saved.slides.length,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: String(err && err.message ? err.message : err),
    });
  }
}
