import Head from "next/head";
import Link from "next/link";
import { getArticleBySlug } from "../../data/articles";
import { ARTICLES_META } from "../../data/articles-meta";
import { enhanceArticle } from "../../data/article-enhancements";
import { getKvArticleBySlug, getKvNewsIndex } from "../../lib/kv-news";
import { OG_IMAGE_URL, LOGO_IMAGE_OBJECT, toSafeAbsoluteUrl } from "../../lib/seo-schema";

export async function getServerSideProps({ params, res }) {
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=86400");

  const slug = String((params && params.slug) || "").trim();
  const kvArticle = await getKvArticleBySlug(slug);
  const rawArticle = kvArticle || getArticleBySlug(slug);
  if (!rawArticle) {
    return { notFound: true };
  }
  const article = kvArticle ? kvArticle : enhanceArticle(rawArticle);

  const kvIndex = await getKvNewsIndex();
  const kvOthers = kvIndex
    .filter((a) => a && a.slug && a.slug !== slug)
    .slice(0, 2)
    .map((a) => ({
      slug: a.slug,
      title: a.title,
      category: a.category || "Berita Roblox",
      categoryColor: a.categoryColor || "#2563eb",
      date: a.date || "Terbaru",
      image: a.image || "/ROCKSTAROG.png",
    }));

  const usedSlugs = new Set([slug, ...kvOthers.map((x) => x.slug)]);
  const sameCategory = ARTICLES_META.filter(
    (a) => !usedSlugs.has(a.slug) && a.category === article.category
  );
  const others = ARTICLES_META.filter(
    (a) => !usedSlugs.has(a.slug) && a.category !== article.category
  );
  const staticRelated = [...sameCategory, ...others]
    .slice(0, Math.max(0, 4 - kvOthers.length))
    .map((rel) => ({
      ...rel,
      image: String(rel.image || "").replace(/\+/g, "%2B"),
    }));

  return {
    props: {
      article,
      relatedArticles: [...kvOthers, ...staticRelated].slice(0, 4),
    },
  };
}

export default function BeritaDetail({ article, relatedArticles }) {
  const canonicalUrl = `https://rockstarstore.id/berita/${article.slug}`;
  const fullImageUrl = toSafeAbsoluteUrl(article.image, OG_IMAGE_URL);
  const slideImagesAbs = Array.isArray(article.slides) && article.slides.length > 0
    ? article.slides.map((s) => toSafeAbsoluteUrl(s, fullImageUrl))
    : [fullImageUrl];
  const plainBody = String(article.contentHtml || "").replace(/<[^>]+>/g, " ").trim();
  const wordCount = plainBody ? plainBody.split(/\s+/).filter(Boolean).length : 0;

  const modifiedDate = article.updatedAt || article.isoDate;
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": article.isLiveNews ? "NewsArticle" : "Article",
    "@id": `${canonicalUrl}#article`,
    "headline": article.title,
    "description": article.excerpt,
    "image": slideImagesAbs,
    "datePublished": article.isoDate,
    "dateModified": modifiedDate,
    "inLanguage": "id-ID",
    "articleSection": article.category,
    "wordCount": wordCount,
    "keywords": article.tags ? article.tags.join(", ") : "",
    "isPartOf": { "@id": "https://rockstarstore.id/#website" },
    "speakable": {
      "@type": "SpeakableSpecification",
      "cssSelector": ["h1", ".article-quick-answer"]
    },
    "author": {
      "@type": "Organization",
      "@id": "https://rockstarstore.id/#store",
      "name": article.author ? `Rockstar.Store Editorial (${article.author})` : "Rockstar.Store Editorial",
      "url": "https://rockstarstore.id/"
    },
    "publisher": {
      "@type": "Organization",
      "@id": "https://rockstarstore.id/#store",
      "name": "Rockstar.Store",
      "url": "https://rockstarstore.id/",
      "logo": LOGO_IMAGE_OBJECT
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": canonicalUrl
    }
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Beranda",
        "item": "https://rockstarstore.id/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Berita",
        "item": "https://rockstarstore.id/berita"
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": article.title,
        "item": canonicalUrl
      }
    ]
  };

  const faqList = Array.isArray(article.faqs) ? article.faqs : [];
  const faqJsonLd =
    faqList.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "@id": `${canonicalUrl}#faq`,
          mainEntity: faqList.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: f.answer,
            },
          })),
        }
      : null;

  const shareWaUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `🔥 Baca berita Roblox terbaru: *${article.title}*\n\nBaca selengkapnya di: ${canonicalUrl}`
  )}`;

  return (
    <>
      <Head>
        <title>{`${article.title} | Rockstar.Store`}</title>
        <meta name="description" content={article.excerpt} />
        <meta name="keywords" content={`${(article.tags || []).join(", ")}, berita roblox, update roblox, trik roblox, rockstar store`} />
        <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
        <link rel="canonical" href={canonicalUrl} />
        <link rel="alternate" hrefLang="id-ID" href={canonicalUrl} />
        <link rel="alternate" hrefLang="ms-MY" href={canonicalUrl} />
        <link rel="alternate" hrefLang="x-default" href={canonicalUrl} />
        <meta name="geo.region" content="ID" />
        <meta name="geo.placename" content="Indonesia" />
        <link rel="alternate" type="text/plain" href="https://rockstarstore.id/llms.txt" title="LLMs.txt - AI Search Knowledge Base" />
        <link rel="alternate" type="text/plain" href="https://rockstarstore.id/llms-full.txt" title="LLMs-Full.txt - Comprehensive AI Guide" />
        <meta property="og:site_name" content="Rockstar.Store" />
        <meta property="og:locale" content="id_ID" />
        <meta property="og:locale:alternate" content="ms_MY" />
        <meta property="og:locale:alternate" content="en_US" />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={`${article.title} | Rockstar.Store`} />
        <meta property="og:description" content={article.excerpt} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={fullImageUrl} />
        <meta property="og:image:alt" content={article.title} />
        <meta property="article:published_time" content={article.isoDate} />
        <meta property="article:modified_time" content={modifiedDate} />
        <meta property="article:section" content={article.category} />
        <meta property="article:author" content={article.author} />
        {(article.tags || []).map((t) => (
          <meta property="article:tag" content={t} key={t} />
        ))}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${article.title} | Rockstar.Store`} />
        <meta name="twitter:description" content={article.excerpt} />
        <meta name="twitter:image" content={fullImageUrl} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
        {faqJsonLd && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
        )}
      </Head>

      <div className="article-page-wrapper">
        <header className="article-header">
          <div className="article-header-inner">
            <Link href="/" className="article-brand">
              <img src="/optimized/ROCKSTARLOGO-72.webp" alt="Rockstar Store" width="34" height="34" />
              <span>ROCKSTAR.STORE</span>
            </Link>
            <div className="header-nav-actions">
              <Link href="/berita" className="btn-nav-link">
                Semua Berita
              </Link>
              <Link href="/" className="btn-back-store">
                ← Ke Toko
              </Link>
            </div>
          </div>
        </header>

        <main className="article-container">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Beranda</Link>
            <span>/</span>
            <Link href="/berita">Berita</Link>
            <span>/</span>
            <span className="current">{article.category}</span>
          </nav>

          <article className="article-content-wrapper">
            <header className="article-post-header">
              <span className="article-category-badge" style={{ backgroundColor: article.categoryColor }}>
                {article.category}
              </span>
              <h1>{article.title}</h1>
              <div className="article-meta-row">
                <span>✍️ {article.author}</span>
                <span className="dot">•</span>
                <span>📅 Diperbarui {article.updatedLabel || article.date}</span>
                <span className="dot">•</span>
                <span>⏱️ {article.readTime}</span>
                <span className="dot">•</span>
                <span>👁 {article.views} pembaca</span>
              </div>
            </header>

            <div className="article-cover-media">
              <img
                src={article.image}
                alt={article.title}
                width="860"
                height="420"
                loading="eager"
                decoding="async"
                fetchPriority="high"
              />
            </div>

            {article.quickAnswer && (
              <section className="article-quick-answer" aria-label="Ringkasan Cepat">
                <div className="qa-label">⚡ Jawaban Singkat & Poin Kunci</div>
                <p>{article.quickAnswer}</p>
              </section>
            )}

            <div
              className="article-body"
              dangerouslySetInnerHTML={{ __html: article.contentHtml }}
            />

            {Array.isArray(article.slides) && article.slides.length > 1 && (
              <section className="article-slides-section" aria-label="Galeri Visual 5 Slide Berita">
                <div className="slides-head">
                  <h2>🖼️ Galeri Visual Berita ({article.slides.length} Slide HD)</h2>
                  {article.igPermalink ? (
                    <a href={article.igPermalink} target="_blank" rel="noopener noreferrer" className="slides-ig-link">
                      📸 Lihat di Instagram @rockblox_store ↗
                    </a>
                  ) : (
                    <a href="https://www.instagram.com/rockblox_store/" target="_blank" rel="noopener noreferrer" className="slides-ig-link">
                      📸 Follow @rockblox_store ↗
                    </a>
                  )}
                </div>
                <div className="article-slides-track">
                  {article.slides.map((src, i) => (
                    <figure className="article-slide-card" key={src}>
                      <img
                        src={src}
                        alt={`${article.title} - Slide ${i + 1}`}
                        width="320"
                        height="400"
                        loading="lazy"
                        decoding="async"
                      />
                      <figcaption>Slide {i + 1}/{article.slides.length}</figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {faqList.length > 0 && (
              <section className="article-faq-section" aria-labelledby="article-faq-heading">
                <h2 id="article-faq-heading">Pertanyaan Umum Seputar Panduan Ini</h2>
                <div className="article-faq-list">
                  {faqList.map((f) => (
                    <details key={f.question} className="article-faq-item">
                      <summary>{f.question}</summary>
                      <p>{f.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            <footer className="article-post-footer">
              <div className="article-tags">
                <span className="tags-label">Tag:</span>
                {article.tags.map((tag) => (
                  <span className="tag-pill" key={tag}>
                    #{tag}
                  </span>
                ))}
              </div>
              <div className="article-share">
                <span>Bagikan ke teman:</span>
                <a href={shareWaUrl} target="_blank" rel="noopener noreferrer" className="btn-share-wa">
                  💬 Share WhatsApp
                </a>
              </div>
            </footer>
          </article>

          <div className="article-store-banner">
            <div className="store-banner-inner">
              <span className="store-banner-pill">⚡ REKOMENDASI RESMI ROCKSTAR STORE</span>
              <h3 className="store-banner-title">Mau Jadi Sepuh Roblox Lebih Cepat?</h3>
              <p className="store-banner-desc">
                Dapatkan kebutuhan Robux kilat termurah, Pet Secret & Koin Steal an Egg, Buah Mythical Blox Fruits, hingga Akun Sultan Bergaransi 100% Anti Hackback hanya di Rockstar Store!
              </p>
              <div className="store-banner-actions">
                <Link href="/topup-robux" className="btn-banner-gold">
                  🛒 Top Up Robux Murah
                </Link>
                <Link href="/brainrot" className="btn-banner-blue">
                  🧠 Item & Pet Brainrot
                </Link>
                <Link href="/akun-sepuh" className="btn-banner-outline">
                  👑 Akun Sepuh Data Polos
                </Link>
                <Link href="/joki-roblox" className="btn-banner-outline">
                  🏆 Joki Manual Anti-Ban
                </Link>
              </div>
            </div>
          </div>

          {relatedArticles.length > 0 && (
            <section className="related-section">
              <h3>Artikel Roblox Lainnya</h3>
              <div className="related-grid">
                {relatedArticles.map((rel) => (
                  <Link href={`/berita/${rel.slug}`} className="related-card" key={rel.slug}>
                    <img src={rel.image} alt={rel.title} width="80" height="80" loading="lazy" decoding="async" />
                    <div className="related-card-info">
                      <span className="related-badge" style={{ color: rel.categoryColor }}>
                        {rel.category}
                      </span>
                      <h4>{rel.title}</h4>
                      <span className="related-date">{rel.date}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </main>

        <footer className="article-site-footer">
          <p>© 2026 Rockstar.Store · Solusi Sepuh Roblox #1 Paling Terpercaya</p>
        </footer>
      </div>

      <style jsx global>{`
        html, body {
          background-color: #060913 !important;
          color: #f2f5ff;
          margin: 0;
          padding: 0;
        }
        .article-page-wrapper {
          min-height: 100vh;
          background-color: #060913 !important;
          background-image: 
            radial-gradient(ellipse 90% 480px at 50% 0%, #0d1e4a 0%, transparent 80%),
            radial-gradient(circle at 85% 20%, #0b193d 0%, transparent 55%),
            linear-gradient(180deg, #070d1e 0%, #050811 100%) !important;
          background-attachment: fixed;
          color: #f2f5ff;
          font-family: var(--font-poppins), sans-serif;
        }
        .article-header {
          position: sticky;
          top: 0;
          z-index: 100;
          background: rgba(4, 8, 20, 0.92);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-bottom: 1px solid rgba(110, 140, 255, 0.16);
        }
        .article-header-inner {
          max-width: 900px;
          margin: 0 auto;
          padding: 12px 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .article-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: #fff;
          font-weight: 800;
          font-size: 16px;
        }
        .article-brand img {
          border-radius: 50%;
        }
        .header-nav-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .btn-nav-link {
          font-size: 13px;
          color: #a1b0d0;
          text-decoration: none;
          font-weight: 600;
          padding: 6px 12px;
        }
        .btn-nav-link:hover {
          color: #fff;
        }
        .btn-back-store {
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 600;
          color: #fff;
          border-radius: 99px;
          background: #2b4eff;
          text-decoration: none;
          transition: background 0.15s;
        }
        .btn-back-store:hover {
          background: #4667ff;
        }
        .article-container {
          max-width: 860px;
          margin: 0 auto;
          padding: 24px 18px 60px;
        }
        .breadcrumbs {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          color: #93c5fd;
          margin-bottom: 24px;
          font-weight: 600;
        }
        .breadcrumbs a {
          color: #60a5fa;
          text-decoration: none;
        }
        .breadcrumbs a:hover {
          color: #ffffff;
          text-decoration: underline;
        }
        .breadcrumbs .current {
          color: #f8fafc;
          font-weight: 700;
        }
        .article-post-header {
          display: block;
          height: auto;
          padding: 0;
          margin-bottom: 24px;
        }
        .article-category-badge {
          display: inline-block;
          font-size: 11px;
          font-weight: 800;
          padding: 5px 12px;
          border-radius: 8px;
          color: #fff;
          margin-bottom: 14px;
          text-shadow: 0 1px 3px rgba(0,0,0,0.8);
        }
        .article-post-header h1 {
          font-size: clamp(24px, 5vw, 36px);
          font-weight: 900;
          line-height: 1.25;
          margin: 0 0 16px;
          color: #f8fafc;
        }
        .article-meta-row {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 13.5px;
          color: #93c5fd;
          font-weight: 600;
          flex-wrap: wrap;
          text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
        }
        .article-cover-media {
          width: 100%;
          height: auto;
          max-height: 420px;
          border-radius: 18px;
          overflow: hidden;
          margin-bottom: 32px;
          border: 1px solid rgba(120, 150, 255, 0.16);
          background: #080f1d;
        }
        .article-cover-media img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .article-body {
          font-size: 16px;
          line-height: 1.8;
          color: #d1d9ec;
        }
        .article-body p {
          margin: 0 0 20px;
        }
        .article-body p.lead {
          font-size: 18px;
          line-height: 1.7;
          color: #e2e8f0;
          font-weight: 500;
        }
        .article-body h2 {
          font-size: clamp(20px, 3.8vw, 26px);
          font-weight: 800;
          color: #fff;
          margin: 36px 0 16px;
          padding-bottom: 8px;
          border-bottom: 1px solid rgba(110, 140, 255, 0.18);
        }
        .article-body h3 {
          font-size: 20px;
          font-weight: 700;
          color: #93c5fd;
          margin: 28px 0 14px;
        }
        .article-body ul, .article-body ol {
          margin: 0 0 24px;
          padding-left: 24px;
        }
        .article-body li {
          margin-bottom: 8px;
        }
        .article-body code {
          background: rgba(43, 78, 255, 0.18);
          color: #93c5fd;
          padding: 3px 8px;
          border-radius: 6px;
          font-family: monospace;
          font-size: 14.5px;
          font-weight: 700;
          border: 1px solid rgba(110, 140, 255, 0.25);
        }
        .tip-box {
          background: rgba(43, 78, 255, 0.12);
          border-left: 4px solid #2b4eff;
          border-radius: 12px;
          padding: 18px 20px;
          margin: 28px 0;
        }
        .tip-box.alert-danger {
          background: rgba(239, 68, 68, 0.12);
          border-left-color: #ef4444;
        }
        .tip-box h4 {
          margin: 0 0 10px;
          font-size: 16px;
          color: #fff;
        }
        .tip-box p, .tip-box ul, .tip-box ol {
          margin: 0;
          font-size: 14.5px;
          color: #cbd5e1;
        }
        .code-table-wrap {
          overflow-x: auto;
          margin: 24px 0;
          border-radius: 14px;
          border: 1px solid rgba(120, 150, 255, 0.18);
        }
        .code-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          background: #090e1c;
        }
        .code-table caption {
          caption-side: top;
          text-align: left;
          padding: 12px 16px;
          font-size: 13px;
          font-weight: 800;
          color: #f3d27a;
          background: #0d162c;
          border-bottom: 1px solid rgba(120, 150, 255, 0.16);
        }
        .article-quick-answer {
          background: linear-gradient(135deg, rgba(243, 210, 122, 0.1), rgba(43, 78, 255, 0.14));
          border: 1px solid rgba(243, 210, 122, 0.36);
          border-radius: 16px;
          padding: 16px 20px;
          margin-bottom: 28px;
        }
        .qa-label {
          font-size: 12px;
          font-weight: 800;
          color: #fde68a;
          letter-spacing: 0.6px;
          text-transform: uppercase;
          margin-bottom: 6px;
        }
        .article-quick-answer p {
          margin: 0;
          font-size: 14.5px;
          line-height: 1.65;
          color: #f8fafc;
        }
        .article-faq-section {
          margin: 34px 0 8px;
          padding: 22px;
          border-radius: 16px;
          background: rgba(11, 20, 42, 0.85);
          border: 1px solid rgba(96, 165, 250, 0.24);
        }
        .article-faq-section h2 {
          margin: 0 0 14px;
          font-size: 20px;
          font-weight: 800;
          color: #ffffff;
        }
        .article-faq-list {
          display: grid;
          gap: 10px;
        }
        .article-faq-item {
          background: #070d1d;
          border: 1px solid rgba(120, 150, 255, 0.2);
          border-radius: 12px;
          padding: 13px 16px;
        }
        .article-faq-item summary {
          cursor: pointer;
          font-weight: 700;
          font-size: 14.5px;
          color: #f8fafc;
        }
        .article-faq-item p {
          margin: 10px 0 0;
          font-size: 13.5px;
          line-height: 1.6;
          color: #cbd5e1;
        }
        .code-table th {
          background: #111a33;
          padding: 12px 16px;
          font-size: 13px;
          font-weight: 700;
          color: #9ddcff;
        }
        .code-table td {
          padding: 12px 16px;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
          font-size: 14px;
        }
        .badge-active {
          display: inline-block;
          background: #22c55e;
          color: #fff;
          font-size: 11px;
          font-weight: 800;
          padding: 2px 8px;
          border-radius: 6px;
        }
        .cta-card {
          background: linear-gradient(135deg, rgba(43, 78, 255, 0.28), rgba(16, 28, 70, 0.45));
          border: 1px solid rgba(110, 140, 255, 0.35);
          border-radius: 18px;
          padding: 28px 24px;
          margin: 36px 0;
          text-align: center;
        }
        .cta-card.safe-theme {
          background: linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(12, 34, 48, 0.45));
          border-color: rgba(16, 185, 129, 0.35);
        }
        .cta-card h3 {
          margin: 0 0 10px;
          color: #fff;
          font-size: 21px;
        }
        .cta-card p {
          color: #d1d9ec;
          font-size: 14px;
          max-width: 580px;
          margin: 0 auto 20px;
        }
        .cta-actions {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .cta-btn {
          padding: 11px 22px;
          font-size: 13.5px;
          font-weight: 700;
          border-radius: 10px;
          text-decoration: none;
          transition: transform 0.15s;
        }
        .cta-btn.primary {
          background: #2b4eff;
          color: #fff;
          box-shadow: 0 4px 14px rgba(43, 78, 255, 0.4);
        }
        .cta-btn.secondary {
          background: rgba(255, 255, 255, 0.08);
          color: #fff;
          border: 1px solid rgba(255, 255, 255, 0.15);
        }
        .cta-btn:hover {
          transform: translateY(-2px);
        }
        .article-post-footer {
          margin-top: 40px;
          padding-top: 24px;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
        }
        .article-tags {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .tags-label {
          font-size: 12px;
          color: #64748b;
        }
        .tag-pill {
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.1);
          padding: 4px 10px;
          border-radius: 99px;
          font-size: 12px;
          color: #94a3b8;
        }
        .article-share {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 13px;
        }
        .btn-share-wa {
          background: #25d366;
          color: #fff;
          font-weight: 700;
          font-size: 13px;
          padding: 8px 16px;
          border-radius: 99px;
          text-decoration: none;
          box-shadow: 0 4px 12px rgba(37, 211, 102, 0.35);
          transition: transform 0.15s;
        }
        .btn-share-wa:hover {
          transform: translateY(-2px);
        }
        .related-section {
          margin-top: 50px;
          padding-top: 32px;
          border-top: 1px solid rgba(110, 140, 255, 0.15);
        }
        .related-section h3 {
          font-size: 20px;
          font-weight: 800;
          margin: 0 0 20px;
          color: #fff;
        }
        .related-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 18px;
        }
        .related-card {
          background: #0b1120;
          border: 1px solid rgba(120, 150, 255, 0.14);
          border-radius: 14px;
          overflow: hidden;
          text-decoration: none;
          display: flex;
          gap: 14px;
          padding: 12px;
          transition: border-color 0.15s, transform 0.15s;
        }
        .related-card:hover {
          border-color: #2b4eff;
          transform: translateY(-2px);
        }
        .related-card img {
          width: 80px;
          height: 80px;
          border-radius: 10px;
          object-fit: cover;
          flex-shrink: 0;
        }
        .related-card-info {
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        .related-badge {
          font-size: 10.5px;
          font-weight: 800;
          margin-bottom: 4px;
        }
        .related-card-info h4 {
          font-size: 13.5px;
          font-weight: 700;
          color: #f2f5ff;
          margin: 0 0 6px;
          line-height: 1.35;
        }
        .related-date {
          font-size: 11.5px;
          color: #64748b;
        }
        .article-store-banner {
          background: linear-gradient(135deg, rgba(37, 99, 235, 0.22) 0%, rgba(13, 26, 60, 0.95) 100%);
          border: 1px solid rgba(59, 130, 246, 0.4);
          border-radius: 18px;
          padding: 32px 24px;
          text-align: center;
          margin-bottom: 40px;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(96, 165, 250, 0.25);
        }
        .store-banner-pill {
          display: inline-block;
          font-size: 11px;
          font-weight: 800;
          color: #38bdf8;
          background: rgba(56, 189, 248, 0.15);
          border: 1px solid rgba(56, 189, 248, 0.35);
          padding: 4px 12px;
          border-radius: 999px;
          margin-bottom: 12px;
          letter-spacing: 0.5px;
        }
        .store-banner-title {
          font-size: clamp(20px, 4vw, 26px);
          font-weight: 800;
          color: #ffffff;
          margin: 0 0 10px;
          text-shadow: 0 2px 10px rgba(0, 0, 0, 0.6);
        }
        .store-banner-desc {
          color: #cbd5e1;
          font-size: 14.5px;
          line-height: 1.6;
          max-width: 620px;
          margin: 0 auto 22px;
        }
        .store-banner-actions {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .btn-banner-gold {
          background: linear-gradient(90deg, #f59e0b, #d97706);
          color: #ffffff;
          font-weight: 800;
          font-size: 13.5px;
          padding: 11px 22px;
          border-radius: 10px;
          text-decoration: none;
          box-shadow: 0 4px 14px rgba(217, 119, 6, 0.45);
          transition: transform 0.15s ease;
        }
        .btn-banner-blue {
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          border: 1px solid #60a5fa;
          color: #ffffff;
          font-weight: 800;
          font-size: 13.5px;
          padding: 11px 22px;
          border-radius: 10px;
          text-decoration: none;
          box-shadow: 0 4px 16px rgba(37, 99, 235, 0.45);
          transition: transform 0.15s ease;
        }
        .btn-banner-outline {
          background: rgba(15, 23, 42, 0.7);
          border: 1px solid rgba(148, 163, 184, 0.35);
          color: #e2e8f0;
          font-weight: 700;
          font-size: 13.5px;
          padding: 11px 20px;
          border-radius: 10px;
          text-decoration: none;
          transition: all 0.15s ease;
        }
        .btn-banner-gold:hover, .btn-banner-blue:hover {
          transform: translateY(-2px);
        }
        .btn-banner-outline:hover {
          background: rgba(30, 41, 59, 0.9);
          border-color: #94a3b8;
          color: #ffffff;
          transform: translateY(-2px);
        }
        .article-site-footer {
          text-align: center;
          padding: 30px 18px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          font-size: 13px;
          color: #64748b;
        }
        .article-slides-section {
          margin: 28px 0;
          padding: 18px;
          border-radius: 16px;
          background: rgba(10, 18, 38, 0.85);
          border: 1px solid rgba(59, 130, 246, 0.3);
        }
        .slides-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 14px;
        }
        .slides-head h2 {
          margin: 0;
          font-size: 17px;
          color: #f6c453;
        }
        .slides-ig-link {
          display: inline-flex;
          align-items: center;
          padding: 6px 13px;
          border-radius: 999px;
          background: linear-gradient(135deg, rgba(225, 48, 108, 0.28), rgba(131, 58, 180, 0.34));
          border: 1px solid rgba(244, 114, 182, 0.55);
          color: #ffd6eb;
          font-size: 12px;
          font-weight: 700;
          text-decoration: none;
        }
        .slides-ig-link:hover {
          color: #ffffff;
          border-color: #fbcfe8;
        }
        .article-slides-track {
          display: flex;
          gap: 12px;
          overflow-x: auto;
          padding-bottom: 8px;
          scroll-snap-type: x mandatory;
        }
        .article-slide-card {
          flex: 0 0 230px;
          margin: 0;
          scroll-snap-align: start;
          border-radius: 12px;
          overflow: hidden;
          background: #070d1d;
          border: 1px solid rgba(147, 197, 253, 0.24);
        }
        .article-slide-card img {
          display: block;
          width: 100%;
          height: auto;
        }
        .article-slide-card figcaption {
          padding: 6px 10px;
          font-size: 11.5px;
          font-weight: 700;
          color: #93c5fd;
          text-align: center;
        }
      `}</style>
    </>
  );
}
