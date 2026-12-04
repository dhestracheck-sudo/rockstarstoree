import { ARTICLES } from "../../data/articles";
import { getKvNewsIndex } from "../../lib/kv-news";
import { OG_IMAGE_URL, toSafeAbsoluteUrl } from "../../lib/seo-schema";

function escXml(v) {
  return String(v || "").replace(/[<>&'"]/g, (ch) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    '"': "&quot;",
  })[ch]);
}

export async function getServerSideProps({ res }) {
  const kvNews = await getKvNewsIndex();
  const seen = new Set(kvNews.map((a) => a.slug));
  const merged = [
    ...kvNews,
    ...ARTICLES.filter((a) => !seen.has(a.slug)).slice(0, 30),
  ].slice(0, 50);

  const itemsXml = merged
    .map((a) => {
      const link = `https://rockstarstore.id/berita/${a.slug}`;
      const pubDate = a.isoDate ? new Date(a.isoDate).toUTCString() : new Date().toUTCString();
      const imgUrl = toSafeAbsoluteUrl(a.image, OG_IMAGE_URL);
      return `    <item>
      <title>${escXml(a.title)}</title>
      <link>${escXml(link)}</link>
      <guid isPermaLink="true">${escXml(link)}</guid>
      <pubDate>${escXml(pubDate)}</pubDate>
      <category>${escXml(a.category || "Berita Roblox")}</category>
      <description>${escXml(a.excerpt || a.title)}</description>
      <enclosure url="${escXml(imgUrl)}" type="image/jpeg" />
      <media:content url="${escXml(imgUrl)}" medium="image" />
    </item>`;
    })
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Berita &amp; Panduan Roblox Terbaru | Rockstar.Store</title>
    <link>https://rockstarstore.id/berita</link>
    <atom:link href="https://rockstarstore.id/berita/rss.xml" rel="self" type="application/rss+xml" />
    <description>Berita Roblox paling viral, update event, tier list, dan panduan resmi dari Rockstar.Store Indonesia &amp; Malaysia.</description>
    <language>id-ID</language>
    <lastBuildDate>${escXml(new Date().toUTCString())}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

  res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
  res.statusCode = 200;
  res.write(rss);
  res.end();
  return { props: {} };
}

export default function BeritaRss() {
  return null;
}
