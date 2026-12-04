import { ARTICLES } from "../data/articles";
import { getArticleUpdatedIso } from "../data/article-enhancements";
import { getKvNewsIndex } from "../lib/kv-news";
import { OG_IMAGE_URL, toSafeAbsoluteUrl } from "../lib/seo-schema";

const SUPABASE_URL = "https://mvzlmjgfctdxnjxveuoo.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ZJIbLAyJKztU0Z14ZyQpGA_9_QooXth";

const PUBLIC_CATALOGS = [
  { tab: "brainrot", table: "brainrot" },
  { tab: "akun", table: "akun" },
  { tab: "joki", table: "joki" },
];

function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, (character) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    '"': "&quot;",
  })[character]);
}

async function categoryUrls({ tab, table }) {
  try {
    const endpoint = `${SUPABASE_URL}/rest/v1/${table}?select=name,kategori,price&order=urutan&limit=1000`;
    const response = await fetch(endpoint, {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      },
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!response.ok) return [];

    const rows = await response.json();
    if (!Array.isArray(rows)) return [];
    const categories = new Set(
      rows
        .filter((row) => String(row?.name || "").trim() && !String(row.name).trim().startsWith("CAT:") && Number(row?.price) > 0)
        .map((row) => String(row?.kategori || "").trim())
        .filter((category) =>
          category && category.length <= 80 && /^[\p{L}\p{N}\s.'&(),+/-]+$/u.test(category),
        )
    );
    return Array.from(categories, (category) => {
      const url = new URL("https://rockstarstore.id/");
      url.searchParams.set("tab", tab);
      url.searchParams.set("cat", category);
      return url.href;
    });
  } catch {
    return [];
  }
}

export async function getServerSideProps({ res }) {
  const lastmod = new Date().toISOString().slice(0, 10);

  const mainPages = [
    {
      loc: "https://rockstarstore.id/",
      changefreq: "daily",
      priority: "1.0",
      image: OG_IMAGE_URL,
      imageTitle: "Rockstar.Store — Solusi Sepuh Roblox #1 Indonesia & Malaysia",
    },
    {
      loc: "https://rockstarstore.id/brainrot",
      changefreq: "daily",
      priority: "0.95",
      image: OG_IMAGE_URL,
      imageTitle: "Katalog Item & Pet Brainrot Roblox di Rockstar.Store",
    },
    {
      loc: "https://rockstarstore.id/akun-sepuh",
      changefreq: "daily",
      priority: "0.95",
      image: OG_IMAGE_URL,
      imageTitle: "Jual Akun Roblox Sepuh Data Polos Anti-Hackback di Rockstar.Store",
    },
    {
      loc: "https://rockstarstore.id/jual-akun",
      changefreq: "weekly",
      priority: "0.85",
      image: OG_IMAGE_URL,
      imageTitle: "Formulir Jual Akun Roblox Data Polos & Terkait Email — Rockstar.Store",
    },
    {
      loc: "https://rockstarstore.id/joki-roblox",
      changefreq: "daily",
      priority: "0.95",
      image: OG_IMAGE_URL,
      imageTitle: "Jasa Joki Roblox 100% Manual & Anti-Ban di Rockstar.Store",
    },
    {
      loc: "https://rockstarstore.id/topup-robux",
      changefreq: "daily",
      priority: "0.95",
      image: "https://rockstarstore.id/ROBUX.webp",
      imageTitle: "Top Up Robux Murah & Aman Indonesia Malaysia — Rockstar.Store",
    },
    {
      loc: "https://rockstarstore.id/berita",
      changefreq: "daily",
      priority: "0.9",
      image: OG_IMAGE_URL,
      imageTitle: "Portal Berita & Panduan Roblox Terbaru — Rockstar.Store",
    },
    {
      loc: "https://rockstarstore.id/faq",
      changefreq: "monthly",
      priority: "0.75",
      image: OG_IMAGE_URL,
      imageTitle: "FAQ, Cara Beli & Bukti Testimoni Rockstar.Store",
    },
  ];

  const kvNews = await getKvNewsIndex();
  const kvSlugs = new Set(kvNews.map((a) => a.slug));
  const kvArticlePages = kvNews.map((a) => ({
    loc: `https://rockstarstore.id/berita/${a.slug}`,
    changefreq: "daily",
    priority: "0.85",
    lastmod: String(a.updatedAt || a.isoDate || lastmod).slice(0, 10),
    image: toSafeAbsoluteUrl(a.image, OG_IMAGE_URL),
    imageTitle: a.title,
  }));

  const articlePages = [
    ...kvArticlePages,
    ...ARTICLES.filter((a) => !kvSlugs.has(a.slug)).map((a) => ({
      loc: `https://rockstarstore.id/berita/${a.slug}`,
      changefreq: "weekly",
      priority: "0.8",
      lastmod: (() => {
        const updated = getArticleUpdatedIso(a.slug, a.isoDate);
        return updated ? updated.slice(0, 10) : lastmod;
      })(),
      image: toSafeAbsoluteUrl(a.image, OG_IMAGE_URL),
      imageTitle: a.title,
    })),
  ];

  const categories = (await Promise.all(PUBLIC_CATALOGS.map(categoryUrls))).flat();
  const categoryPages = Array.from(new Set(categories)).map((loc) => ({
    loc,
    changefreq: "weekly",
    priority: "0.7",
  }));

  const allUrls = [...mainPages, ...articlePages, ...categoryPages];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${allUrls
  .map((item) => {
    const imgXml = item.image
      ? `\n    <image:image>\n      <image:loc>${escapeXml(item.image)}</image:loc>${item.imageTitle ? `\n      <image:title>${escapeXml(item.imageTitle)}</image:title>` : ""}\n    </image:image>`
      : "";
    return `  <url>
    <loc>${escapeXml(item.loc)}</loc>
    <lastmod>${item.lastmod || lastmod}</lastmod>
    <changefreq>${item.changefreq || "weekly"}</changefreq>
    <priority>${item.priority || "0.7"}</priority>${imgXml}
  </url>`;
  })
  .join("\n")}
</urlset>`;

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=900, stale-while-revalidate=86400");
  res.statusCode = 200;
  res.end(xml);

  return { props: {} };
}

export default function SitemapXml() {
  return null;
}
