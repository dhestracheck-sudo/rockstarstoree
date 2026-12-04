import { getCloudflareContext } from "@opennextjs/cloudflare";

const INDEX_KEY = "news:index";
const MAX_INDEX_ITEMS = 300;

export async function getNewsKvEnv() {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = (ctx && ctx.env) || {};
    return {
      kv: env.NEWS_KV || null,
      publishSecret: String(env.NEWS_PUBLISH_SECRET || process.env.NEWS_PUBLISH_SECRET || "").trim(),
    };
  } catch {
    return {
      kv: null,
      publishSecret: String(process.env.NEWS_PUBLISH_SECRET || "").trim(),
    };
  }
}

export function sanitizeSlug(raw) {
  return String(raw || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

export function sanitizeArticleHtml(rawHtml) {
  return String(rawHtml || "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript\s*:/gi, "");
}

export async function getKvNewsIndex() {
  const { kv } = await getNewsKvEnv();
  if (!kv) return [];
  try {
    const data = await kv.get(INDEX_KEY, "json");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function getKvArticleBySlug(slug) {
  const clean = sanitizeSlug(slug);
  if (!clean) return null;
  const { kv } = await getNewsKvEnv();
  if (!kv) return null;
  try {
    const data = await kv.get(`news:item:${clean}`, "json");
    return data && typeof data === "object" && data.slug ? data : null;
  } catch {
    return null;
  }
}

export async function getKvImageBuffer(slug, idx) {
  const clean = sanitizeSlug(slug);
  const num = Number(idx);
  if (!clean || !Number.isInteger(num) || num < 1 || num > 10) return null;
  const { kv } = await getNewsKvEnv();
  if (!kv) return null;
  try {
    const buf = await kv.get(`news:img:${clean}:${num}`, "arrayBuffer");
    return buf || null;
  } catch {
    return null;
  }
}

export async function saveKvNewsArticle(article, slideBuffers = []) {
  const { kv } = await getNewsKvEnv();
  if (!kv) {
    throw new Error("Binding Cloudflare NEWS_KV tidak tersedia di environment ini.");
  }
  const slug = sanitizeSlug(article.slug);
  if (!slug) {
    throw new Error("Slug artikel tidak valid.");
  }

  // Save binary slide JPEGs in parallel (stored in Cloudflare KV, cached at edge forever!)
  const slideUrls = [];
  await Promise.all(
    slideBuffers.map(async (buf, idx) => {
      const n = idx + 1;
      await kv.put(`news:img:${slug}:${n}`, buf, {
        metadata: { contentType: "image/jpeg" },
      });
      slideUrls[idx] = `/api/news/img/${slug}/${n}.jpg`;
    })
  );

  const coverPath = slideUrls[0] || article.image || "/ROCKSTAROG.png";
  const record = {
    ...article,
    slug,
    isLiveNews: true,
    image: coverPath,
    slides: slideUrls.length ? slideUrls : (Array.isArray(article.slides) ? article.slides : []),
    contentHtml: sanitizeArticleHtml(article.contentHtml),
    updatedAt: article.updatedAt || article.isoDate || new Date().toISOString(),
  };

  await kv.put(`news:item:${slug}`, JSON.stringify(record));

  const summary = {
    slug: record.slug,
    title: record.title,
    excerpt: record.excerpt,
    category: record.category,
    categoryColor: record.categoryColor,
    date: record.date,
    isoDate: record.isoDate,
    updatedAt: record.updatedAt,
    author: record.author,
    readTime: record.readTime,
    image: record.image,
    tags: Array.isArray(record.tags) ? record.tags.slice(0, 8) : [],
    igPermalink: record.igPermalink || "",
    isLiveNews: true,
  };

  const prev = await getKvNewsIndex();
  const next = [summary, ...prev.filter((item) => item && item.slug !== slug)]
    .sort((a, b) => String(b.isoDate || "").localeCompare(String(a.isoDate || "")))
    .slice(0, MAX_INDEX_ITEMS);

  await kv.put(INDEX_KEY, JSON.stringify(next));
  return record;
}

export async function deleteKvNewsArticle(slug) {
  const clean = sanitizeSlug(slug);
  if (!clean) return false;
  const { kv } = await getNewsKvEnv();
  if (!kv) return false;
  await kv.delete(`news:item:${clean}`);
  for (let i = 1; i <= 5; i++) {
    await kv.delete(`news:img:${clean}:${i}`);
  }
  const prev = await getKvNewsIndex();
  const next = prev.filter((x) => x && x.slug !== clean);
  await kv.put(INDEX_KEY, JSON.stringify(next));
  return true;
}
