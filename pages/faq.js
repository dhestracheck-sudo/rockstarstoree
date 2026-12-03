import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import PageScripts from '../components/PageScripts';
import { OG_IMAGE_URL, OG_IMAGE_WIDTH, OG_IMAGE_HEIGHT, buildOrderHowToJsonLd } from '../lib/seo-schema';

const pageScripts = [];
const SB_URL = 'https://mvzlmjgfctdxnjxveuoo.supabase.co';
const SB_KEY = 'sb_publishable_ZJIbLAyJKztU0Z14ZyQpGA_9_QooXth';

function thumbOf(u) {
  u = String(u || '');
  if (!u || u.indexOf('/thumb_') !== -1) return u;
  if (u.indexOf('/storage/v1/object/') === -1) return u;
  const i = u.lastIndexOf('/');
  return u.slice(0, i + 1) + 'thumb_' + u.slice(i + 1);
}

const faqItems = [
  {
    question: 'Di mana saya bisa melihat testimoni customer?',
    answer: 'Buka galeri foto testimoni lengkap atau join Saluran WhatsApp Rockstar.Store untuk melihat testimoni dan update terbaru.',
    isTestimoniItem: true,
    linkText: 'join Saluran WhatsApp Rockstar.Store',
    linkHref: 'https://whatsapp.com/channel/0029VbC0kyR0wajl0r4MVa1Q',
  },
  {
    question: 'Apa saja yang bisa dibeli di Rockstar.Store?',
    answer: 'Tersedia Top Up Robux, item dan pet Brainrot, akun Roblox, serta jasa joki untuk berbagai map.',
  },
  {
    question: 'Kenapa harus beli di Rockstar.Store?',
    answer: 'Rockstar.Store menyediakan Top Up Robux, akun Roblox, item Brainrot/pet, serta jasa joki di satu tempat. Kamu bisa melihat detail, harga, dan ketersediaan produk sebelum memesan. Pesanan dikonfirmasi admin melalui WhatsApp sebelum pembayaran.',
  },
  {
    question: 'Bagaimana cara memesan?',
    answer: 'Pilih produk, tambahkan ke keranjang, tekan Checkout, periksa ringkasan pesanan, lalu pilih Kirim ke Admin. Pesanan akan diteruskan ke WhatsApp untuk dikonfirmasi.',
  },
  {
    question: 'Bagaimana cara cek status pesanan saya?',
    answer: 'Balas chat WhatsApp yang digunakan untuk mengirim pesanan. Sertakan nama item atau ringkasan order agar admin lebih mudah memeriksa statusnya.',
  },
  {
    question: 'Bagaimana cara membayar?',
    answer: 'Pilih metode pembayaran yang tersedia saat checkout dan ikuti instruksi pembayaran yang tampil. Jika bingung, konfirmasikan metode dan jumlah pembayaran kepada admin melalui WhatsApp.',
  },
  {
    question: 'Apa saja metode pembayarannya?',
    answer: 'Pembayaran tersedia melalui QRIS, GoPay, DANA, ShopeePay, OVO, All Bank, dan Binance Pay. Konfirmasikan metode serta jumlah akhir kepada admin sebelum membayar, lalu kirim bukti pembayaran melalui WhatsApp.',
  },
  {
    question: 'Kenapa total pembayaran bisa berbeda dari harga produk?',
    answer: 'Keranjang menjumlahkan harga produk yang dipilih. Jika ada biaya dari metode pembayaran, admin akan mengonfirmasi jumlah akhir sebelum pembayaran dilakukan.',
  },
  {
    question: 'Kapan item dikirim?',
    answer: 'Setelah pembayaran dikonfirmasi, admin akan mengirim item di dalam game dan memberi petunjuk bila diperlukan.',
  },
  {
    question: 'Apakah di Rockstar.Store bisa menjual akun?',
    answer: 'Ya, bisa! Rockstar.Store menerima penawaran jual akun Roblox, baik Akun Data Polos maupun Terkait Email (wajib masih ingat dan bisa akses email terkaitnya). Nomor WA penjual 100% privat, hanya dilihat oleh Admin Rockstar.Store.',
    linkText: 'Buka Formulir Jual Akun →',
    linkHref: '/jual-akun',
  },
  {
    question: 'Bagaimana cara menjual akun di Rockstar.Store?',
    answer: 'Buka Formulir Jual Akun di /jual-akun, pilih status akun (Data Polos atau Terkait Email), kirim 1–10 foto spek akun, tulis spesifikasi lengkap, tentukan harga jual yang diinginkan, lalu cantumkan No WA aktif dan klik Kirim. Catatan: Jika admin berminat, kamu akan langsung di-WA.',
    linkText: 'Isi Formulir Jual Akun di sini →',
    linkHref: '/jual-akun',
  },
];

const faqSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BreadcrumbList',
      '@id': 'https://rockstarstore.id/faq#breadcrumb',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Beranda', item: 'https://rockstarstore.id/' },
        { '@type': 'ListItem', position: 2, name: 'FAQ & Cara Beli', item: 'https://rockstarstore.id/faq' },
      ],
    },
    {
      '@type': 'WebPage',
      '@id': 'https://rockstarstore.id/faq#webpage',
      url: 'https://rockstarstore.id/faq',
      name: 'FAQ, Cara Beli 5 Langkah & Testimoni | Rockstar.Store',
      description: 'Panduan lengkap cara beli di Rockstar.Store, daftar metode pembayaran QRIS/MYR/Binance, garansi anti-hackback, dan galeri bukti testimoni pelanggan.',
      inLanguage: 'id-ID',
      isPartOf: { '@id': 'https://rockstarstore.id/#website' },
      breadcrumb: { '@id': 'https://rockstarstore.id/faq#breadcrumb' },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', '.intro p', '.faq-list'],
      },
    },
    {
      '@type': 'FAQPage',
      '@id': 'https://rockstarstore.id/faq#faq',
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    },
    buildOrderHowToJsonLd('faq#howto'),
  ],
};

import { fetchTestimonialsSummary } from "../lib/catalog-ssr";

export async function getServerSideProps({ res }) {
  res.setHeader("Cache-Control", "public, s-maxage=900, stale-while-revalidate=3600");
  const testimoniSummary = await fetchTestimonialsSummary(6);
  return { props: { ssrGeneratedAt: new Date().toISOString(), testimoniSummary } };
}

export default function FaqPage({ ssrGeneratedAt, testimoniSummary }) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [shownCount, setShownCount] = useState(12);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [statusText, setStatusText] = useState('Memuat foto testimoni...');
  const [activePhoto, setActivePhoto] = useState('');

  const fetchTestimoniPhotos = useCallback(async () => {
    setLoadingPhotos(true);
    setStatusText('Memuat foto testimoni…');
    try {
      const response = await fetch(
        `${SB_URL}/rest/v1/info?select=name,image,urutan&name=like.INFO_TESTIMONI_*&order=urutan.asc,name.asc&limit=500`,
        {
          headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
        }
      );
      if (!response.ok) throw new Error('Gagal mengambil galeri testimoni');
      const rows = await response.json();
      const allowedPrefix = `${SB_URL}/storage/v1/object/public/foto/`;
      const filtered = (Array.isArray(rows) ? rows : [])
        .filter((row) => {
          const name = String(row.name || '').trim();
          const image = String(row.image || '').trim();
          return name.indexOf('INFO_TESTIMONI_') === 0 && image.indexOf(allowedPrefix) === 0;
        })
        .sort(
          (a, b) =>
            (Number(a.urutan) || 0) - (Number(b.urutan) || 0) ||
            String(a.name).localeCompare(String(b.name))
        );
      setPhotos(filtered);
      const initialShown = Math.min(12, filtered.length);
      setShownCount(initialShown);
      setStatusText(
        initialShown
          ? `Menampilkan ${initialShown} dari ${filtered.length} foto testimoni.`
          : 'Belum ada foto testimoni yang tersimpan.'
      );
    } catch {
      setStatusText('Foto testimoni belum dapat dimuat. Coba muat ulang halaman.');
    } finally {
      setLoadingPhotos(false);
    }
  }, []);

  const openGallery = useCallback(() => {
    setActivePhoto('');
    setGalleryOpen(true);
    fetchTestimoniPhotos();
  }, [fetchTestimoniPhotos]);

  const closeGallery = useCallback(() => {
    setGalleryOpen(false);
    setActivePhoto('');
  }, []);

  const loadMore = useCallback(() => {
    setShownCount((prev) => {
      const next = Math.min(photos.length, prev + 12);
      setStatusText(`Menampilkan ${next} dari ${photos.length} foto testimoni.`);
      return next;
    });
  }, [photos.length]);

  useEffect(() => {
    if (!galleryOpen) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeGallery();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [galleryOpen, closeGallery]);

  const visiblePhotos = photos.slice(0, shownCount);

  return (
    <>
      <Head>
        {"\n"}
        <meta charSet="UTF-8" />
        {"\n"}
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        {"\n"}
        <meta name="theme-color" content="#060913" />
        {"\n"}
        <meta name="description" content="Panduan cara beli 5 langkah di Rockstar.Store, metode bayar QRIS/MYR/Binance, garansi akun Data Polos anti-hackback, dan bukti testimoni asli." />
        <meta name="rs:ssr-rendered-at" content={ssrGeneratedAt} />
        {"\n"}
        <meta
          name="robots"
          content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
        />
        {"\n"}
        <title>{"FAQ, Cara Beli & Testimoni Asli | Rockstar.Store"}</title>
        {"\n"}
        <link rel="canonical" href="https://rockstarstore.id/faq" />
        <link rel="alternate" hrefLang="id-ID" href="https://rockstarstore.id/faq" />
        <link rel="alternate" hrefLang="ms-MY" href="https://rockstarstore.id/faq" />
        <link rel="alternate" hrefLang="x-default" href="https://rockstarstore.id/faq" />
        <meta name="geo.region" content="ID" />
        <meta name="geo.placename" content="Indonesia" />
        <link rel="alternate" type="text/plain" href="https://rockstarstore.id/llms.txt" title="LLMs.txt - AI Search Knowledge Base" />
        <link rel="alternate" type="text/plain" href="https://rockstarstore.id/llms-full.txt" title="LLMs-Full.txt - Comprehensive AI Guide" />
        {"\n"}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Rockstar.Store" />
        <meta property="og:locale" content="id_ID" />
        <meta property="og:locale:alternate" content="ms_MY" />
        <meta property="og:locale:alternate" content="en_US" />
        <meta property="og:title" content="FAQ, Cara Beli & Testimoni Asli | Rockstar.Store" />
        <meta property="og:description" content="Panduan cara beli 5 langkah di Rockstar.Store, metode bayar QRIS/MYR/Binance, garansi akun Data Polos anti-hackback, dan bukti testimoni asli." />
        <meta property="og:url" content="https://rockstarstore.id/faq" />
        <meta property="og:image" content={OG_IMAGE_URL} />
        <meta property="og:image:alt" content="FAQ & Cara Beli Rockstar.Store" />
        <meta property="og:image:width" content={String(OG_IMAGE_WIDTH)} />
        <meta property="og:image:height" content={String(OG_IMAGE_HEIGHT)} />
        <meta property="og:image:type" content="image/png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="FAQ, Cara Beli & Testimoni Asli | Rockstar.Store" />
        <meta name="twitter:description" content="Panduan cara beli 5 langkah di Rockstar.Store, metode bayar QRIS/MYR/Binance, garansi akun Data Polos anti-hackback, dan bukti testimoni asli." />
        <meta name="twitter:image" content={OG_IMAGE_URL} />
        <link rel="icon" type="image/png" href="/ROCKSTARICON.png" sizes="192x192" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
        {"\n"}
        <style dangerouslySetInnerHTML={{ __html: "\n:root{color-scheme:dark;--bg:#060913;--card:#0e1628;--line:rgba(111,139,255,.22);--txt:#ffffff;--mut:#94a3b8;--blue:#2b4eff;--blue2:#6f8bff;--gold:#f3d27a}\n*{box-sizing:border-box}\nhtml{scroll-behavior:smooth}\nbody{margin:0;min-height:100vh;padding:0 0 40px;color:var(--txt);font-family:var(--font-poppins),sans-serif;background:radial-gradient(900px 360px at 85% 0,rgba(43,78,255,.2),transparent 65%),radial-gradient(700px 300px at 5% 0,rgba(43,78,255,.12),transparent 60%),var(--bg)}\na{color:inherit}\nheader{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px max(20px,calc((100vw - 1180px)/2));background:rgba(0,4,40,.88);backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.09)}\n.brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:700;letter-spacing:.4px}.brand img{height:36px;border-radius:9px}\n.back{color:#dbe4ff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 14px;border:1px solid var(--line);border-radius:12px}.back:hover{border-color:var(--blue2);background:rgba(255,255,255,.06)}\nmain{width:min(1120px,calc(100% - 36px));margin:48px auto 0}\n.intro{text-align:center;margin:0 auto 30px;max-width:760px}.eyebrow{display:inline-block;padding:7px 13px;border:1px solid rgba(111,139,255,.35);border-radius:999px;background:rgba(43,78,255,.12);font-size:12px;font-weight:700;letter-spacing:.08em;color:#dbe4ff}.intro h1{font:800 clamp(36px,6vw,58px)/1.05 var(--font-poppins),sans-serif;margin:16px 0 8px}.intro p{color:var(--mut);font-size:15px;line-height:1.7;margin:0}\n.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:16px}\n.step{overflow:hidden;background:linear-gradient(160deg,rgba(18,29,54,.98),rgba(9,14,28,.98));border:1px solid var(--line);border-radius:18px;box-shadow:0 16px 42px rgba(0,0,0,.28)}\n.step img{display:block;width:100%;aspect-ratio:16/10;object-fit:contain;background:#05080f}\n.step-body{padding:18px 20px 20px}.step-no{color:var(--blue2);font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}.step h2{font:700 24px/1.2 var(--font-poppins),sans-serif;margin:6px 0}.step p{color:var(--mut);font-size:14px;line-height:1.7;margin:0;padding:0 20px 20px}.step strong{color:#fff}\n.faq-testi-cta-wrap{margin:36px 0 0;display:flex;justify-content:center}\n.faq-testi-link{color:#84d7ff;font-weight:800;text-decoration:underline;cursor:pointer}\n.overlay{position:fixed;inset:0;z-index:1000;background:rgba(3,6,14,.82);backdrop-filter:blur(8px);padding:24px 12px;overflow-y:auto}\n.modal{background:var(--card);border:1px solid var(--line);border-radius:18px;margin:20px auto;box-shadow:0 24px 60px rgba(0,0,0,.55)}\n.hint{color:var(--mut);font-size:13px;margin:0 0 12px}\n.faq{margin-top:28px}.faq h2{font:700 32px var(--font-poppins),sans-serif;margin:0 0 14px}.faq-list{display:grid;gap:10px}details{background:rgba(14,22,40,.86);border:1px solid var(--line);border-radius:14px;padding:0 18px}summary{cursor:pointer;list-style:none;padding:17px 28px 17px 0;font-weight:600;position:relative}summary::-webkit-details-marker{display:none}summary:after{content:'+';position:absolute;right:0;top:12px;color:var(--blue2);font-size:24px}details[open] summary:after{content:'−'}details p{color:var(--mut);font-size:14px;line-height:1.75;margin:0;padding:0 0 18px}.contact{margin:30px 0 0;padding:22px;border:1px solid rgba(43,78,255,.35);border-radius:18px;background:linear-gradient(110deg,rgba(43,78,255,.18),rgba(14,22,40,.88));text-align:center}.contact p{color:#d9e1f5;margin:0 0 14px}.contact a{display:inline-block;padding:11px 18px;border-radius:11px;background:#25d366;color:#062b16;text-decoration:none;font-weight:700}\nfooter{text-align:center;color:var(--mut);font-size:12px;margin:42px auto 0;padding:0 18px}\n@media(max-width:560px){header{padding:10px 14px}.brand span{font-size:14px}.back{font-size:12px;padding:9px 10px;white-space:nowrap}main{margin-top:32px}.step-body{padding:16px}.step p{padding:0 16px 16px}.faq h2{font-size:28px}}\n" }} />
      </Head>
      {"\n"}
      <header>
        {"\n  "}
        <a className="brand" href="/" aria-label="Rockstar.Store beranda">
          <img src="/ROCKSTARLOGO.webp" alt="Rockstar.Store" width="36" height="36" />
          <span>
            {"ROCKSTAR.STORE"}
          </span>
        </a>
        {"\n  "}
        <a className="back" href="/">
          {"← Kembali ke Beranda"}
        </a>
        {"\n"}
      </header>
      {"\n"}
      <main>
        {"\n  "}
        <div className="intro">
          {"\n    "}
          <span className="eyebrow">
            {"PUSAT BANTUAN ROCKSTAR.STORE"}
          </span>
          {"\n    "}
          <h1>
            {"FAQ & Cara Beli 🎮"}
          </h1>
          {"\n    "}
          <p>
            {"Ikuti lima langkah berikut untuk memesan item di Rockstar.Store. Kalau masih ada yang ingin ditanyakan, hubungi admin melalui WhatsApp."}
          </p>
        </div>
        {"\n  "}
        <section className="steps" aria-label="Langkah cara membeli">
          {"\n    "}
          <article className="step">
            <img src="/optimized/cara-order-1.webp" alt="Langkah 1: pilih item di Rockstar.Store" width="480" height="368" loading="lazy" decoding="async" />
            <div className="step-body">
              <span className="step-no">
                {"Langkah 1"}
              </span>
              <h2>
                {"Pilih item"}
              </h2>
            </div>
            <p>
              {"Lihat-lihat produk, lalu klik "}
              <strong>
                {"+ Keranjang"}
              </strong>
              {" 🛒"}
            </p>
          </article>
          {"\n    "}
          <article className="step">
            <img src="/optimized/cara-order-2.webp" alt="Langkah 2: cek keranjang" width="393" height="212" loading="lazy" decoding="async" />
            <div className="step-body">
              <span className="step-no">
                {"Langkah 2"}
              </span>
              <h2>
                {"Cek keranjang"}
              </h2>
            </div>
            <p>
              {"Buka keranjang, periksa pesananmu, lalu tekan "}
              <strong>
                {"Checkout"}
              </strong>
              {"."}
            </p>
          </article>
          {"\n    "}
          <article className="step">
            <img src="/optimized/cara-order-3.webp" alt="Langkah 3: kirim pesanan ke admin WhatsApp" width="395" height="224" loading="lazy" decoding="async" />
            <div className="step-body">
              <span className="step-no">
                {"Langkah 3"}
              </span>
              <h2>
                {"Hubungi admin"}
              </h2>
            </div>
            <p>
              {"Klik "}
              <strong>
                {"Kirim ke Admin"}
              </strong>
              {". WhatsApp akan terbuka untuk meneruskan pesanan."}
            </p>
          </article>
          {"\n    "}
          <article className="step">
            <img src="/optimized/cara-order-4.webp" alt="Langkah 4: lakukan pembayaran resmi" width="480" height="326" loading="lazy" decoding="async" />
            <div className="step-body">
              <span className="step-no">
                {"Langkah 4"}
              </span>
              <h2>
                {"Lakukan pembayaran"}
              </h2>
            </div>
            <p>
              {"Pilih metode pembayaran yang tersedia saat checkout, lalu ikuti instruksi pembayaran yang tampil."}
            </p>
          </article>
          {"\n    "}
          <article className="step">
            <img src="/optimized/cara-order-5.webp" alt="Langkah 5: item dikirim dalam game" width="480" height="300" loading="lazy" decoding="async" />
            <div className="step-body">
              <span className="step-no">
                {"Langkah 5"}
              </span>
              <h2>
                {"Item dikirim"}
              </h2>
            </div>
            <p>
              {"Admin akan mengirim item di dalam game. Selamat bermain! 🚀"}
            </p>
          </article>
          {"\n  "}
        </section>
        {"\n  "}
        <div className="faq-testi-cta-wrap">
          <button
            className="testimoni-cta"
            type="button"
            onClick={openGallery}
          >
            {"LIHAT SEMUA TESTIMONI →"}
          </button>
        </div>
        {"\n  "}
        <section className="faq" aria-labelledby="faq-title">
          {"\n    "}
          <h2 id="faq-title">
            {"Pertanyaan yang sering ditanyakan"}
          </h2>
          {"\n    "}
          <div className="faq-list">
            {faqItems.map((item) => (
              <details key={item.question}>
                <summary>{item.question}</summary>
                {item.isTestimoniItem ? (
                  <p>
                    {"Buka "}
                    <a
                      href="#testimoniModal"
                      className="faq-testi-link"
                      onClick={(e) => {
                        e.preventDefault();
                        openGallery();
                      }}
                    >
                      {"galeri foto testimoni lengkap"}
                    </a>
                    {" atau "}
                    <a
                      href={item.linkHref}
                      className="faq-testi-link"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {item.linkText}
                    </a>
                    {" untuk melihat testimoni dan update terbaru."}
                  </p>
                ) : (
                  <p>
                    {item.answer}
                    {item.linkText ? (
                      <>
                        {" "}
                        <a
                          href={item.linkHref}
                          target={String(item.linkHref || '').startsWith('http') ? '_blank' : undefined}
                          rel={String(item.linkHref || '').startsWith('http') ? 'noopener noreferrer' : undefined}
                        >
                          {item.linkText}
                        </a>
                      </>
                    ) : null}
                  </p>
                )}
              </details>
            ))}
          </div>
          {"\n    "}
          <div className="contact">
            {"\n      "}
            <p>
              {"Masih butuh bantuan terkait pesanan?"}
            </p>
            {"\n      "}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href="https://wa.me/6289664299571" target="_blank" rel="noopener noreferrer">
                {"Chat Admin WhatsApp"}
              </a>
              <a href="https://www.instagram.com/rockblox_store/" target="_blank" rel="noopener noreferrer" style={{ background: 'linear-gradient(135deg,#e1306c,#833ab4)', borderColor: 'rgba(255,180,210,.45)', color: '#fff' }}>
                {"📸 Instagram @rockblox_store"}
              </a>
              <a href="https://www.tiktok.com/@rockstarstoreee1" target="_blank" rel="noopener noreferrer" style={{ background: 'linear-gradient(135deg,#0f172a,#1e293b)', borderColor: 'rgba(37,244,238,.5)', color: '#e2f9ff' }}>
                {"🎵 TikTok @rockstarstoreee1"}
              </a>
            </div>
            {"\n    "}
          </div>
        </section>
        {"\n  "}
      </main>
      {"\n"}
      {galleryOpen && (
        <div
          className="overlay"
          id="testimoniModal"
          style={{ display: 'block' }}
          onClick={(e) => {
            if (e.target.id === 'testimoniModal') closeGallery();
          }}
        >
          <div
            className="modal testimoni-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="testimoniModalTitle"
          >
            <div className="testimoni-modal-head">
              <h2 id="testimoniModalTitle">{"⭐ Testimoni Customer"}</h2>
              <button className="ghost" type="button" onClick={closeGallery}>
                {"Tutup"}
              </button>
            </div>
            <p className="testimoni-channel">
              {"Testimoni lengkap dan update terbaru tersedia di Saluran WhatsApp Rockstar.Store. "}
              <a
                href="https://whatsapp.com/channel/0029VbC0kyR0wajl0r4MVa1Q"
                target="_blank"
                rel="noopener noreferrer"
              >
                {"Join saluran →"}
              </a>
            </p>
            {!activePhoto ? (
              <div id="testimoniGalleryContent">
                <p id="testimoniGalleryStatus" className="hint" aria-live="polite">
                  {statusText}
                </p>
                <div id="testimoniGalleryGrid" className="testimoni-grid">
                  {visiblePhotos.map((row, idx) => (
                    <button
                      key={row.name || idx}
                      type="button"
                      className="testimoni-photo-link"
                      aria-label={`Lihat foto testimoni ${idx + 1}`}
                      onClick={() => setActivePhoto(row.image)}
                    >
                      <img
                        className="testimoni-photo"
                        src={thumbOf(row.image)}
                        alt={`Foto testimoni ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          if (e.currentTarget.src !== row.image) {
                            e.currentTarget.src = row.image;
                          }
                        }}
                      />
                    </button>
                  ))}
                </div>
                {!loadingPhotos && visiblePhotos.length < photos.length && (
                  <button
                    id="testimoniGalleryMore"
                    className="ghost testimoni-more"
                    type="button"
                    style={{ display: 'block' }}
                    onClick={loadMore}
                  >
                    {"Muat foto lainnya"}
                  </button>
                )}
              </div>
            ) : (
              <div id="testimoniPhotoViewer">
                <div className="testimoni-viewer-actions">
                  <button
                    className="ghost"
                    type="button"
                    onClick={() => setActivePhoto('')}
                  >
                    {"← Kembali ke galeri"}
                  </button>
                </div>
                <img
                  id="testimoniPhotoViewerImage"
                  className="testimoni-viewer-photo"
                  src={activePhoto}
                  alt="Foto testimoni ukuran penuh"
                />
              </div>
            )}
          </div>
        </div>
      )}
      {"\n"}
      <section className="faq-ssr-proof" aria-labelledby="ssr-testimoni-heading">
        <div className="faq-ssr-proof-inner">
          <h2 id="ssr-testimoni-heading">
            Bukti Transaksi & Testimoni Pelanggan Terverifikasi{" "}
            {testimoniSummary?.totalCount ? `(${testimoniSummary.totalCount}+ Dokumentasi)` : ""}
          </h2>
          <p>
            Setiap pesanan di Rockstar.Store dikonfirmasi langsung lewat WhatsApp Admin resmi{" "}
            <strong>+62-896-6429-9571</strong> dengan arsip bukti serah terima yang terus diperbarui.
          </p>
          {Array.isArray(testimoniSummary?.samples) && testimoniSummary.samples.length > 0 && (
            <div className="faq-ssr-thumbs">
              {testimoniSummary.samples.map((row, idx) => (
                <button
                  key={row.name || idx}
                  type="button"
                  className="faq-ssr-thumb-btn"
                  onClick={() => {
                    setGalleryOpen(true);
                    setActivePhoto(row.image);
                  }}
                >
                  <img
                    src={row.thumb || row.image}
                    alt={`Bukti testimoni transaksi Rockstar.Store ${idx + 1}`}
                    width={160}
                    height={160}
                    loading="lazy"
                    onError={(e) => {
                      if (row.image && e.currentTarget.src !== row.image) {
                        e.currentTarget.src = row.image;
                      }
                    }}
                  />
                </button>
              ))}
            </div>
          )}
          <div className="faq-ssr-nav-links" aria-label="Jelajahi Layanan Rockstar.Store">
            <a href="/brainrot">Item Brainrot Roblox</a>
            <a href="/akun-sepuh">Akun Sepuh Data Polos</a>
            <a href="/joki-roblox">Jasa Joki Manual</a>
            <a href="/topup-robux">Top Up Robux</a>
            <a href="/berita">Berita & Panduan</a>
            <a href="/jual-akun">💸 Jual Akun Roblox</a>
          </div>
        </div>
        <style jsx>{`
          .faq-ssr-proof {
            max-width: 980px;
            margin: 28px auto 10px;
            padding: 0 16px;
          }
          .faq-ssr-proof-inner {
            background: rgba(11, 21, 46, 0.88);
            border: 1px solid rgba(96, 165, 250, 0.28);
            border-radius: 18px;
            padding: 20px;
          }
          .faq-ssr-proof h2 {
            margin: 0 0 8px;
            font-size: 18px;
            color: #f8fafc;
          }
          .faq-ssr-proof p {
            margin: 0 0 14px;
            font-size: 13.5px;
            line-height: 1.6;
            color: #cbd5e1;
          }
          .faq-ssr-thumbs {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
            gap: 10px;
            margin-bottom: 16px;
          }
          .faq-ssr-thumb-btn {
            padding: 0;
            border: 1px solid rgba(96, 165, 250, 0.3);
            border-radius: 10px;
            overflow: hidden;
            background: #040814;
            cursor: pointer;
            aspect-ratio: 1 / 1;
          }
          .faq-ssr-thumb-btn img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
          }
          .faq-ssr-nav-links {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
          }
          .faq-ssr-nav-links a {
            padding: 7px 12px;
            border-radius: 99px;
            background: rgba(37, 99, 235, 0.22);
            border: 1px solid rgba(96, 165, 250, 0.35);
            color: #e0f2fe;
            font-size: 12.5px;
            font-weight: 700;
            text-decoration: none;
          }
        `}</style>
      </section>
      {"\n"}
      <footer>
        {"Rockstar.Store · Panduan pemesanan dan bantuan"}
      </footer>
      {"\n"}
      <PageScripts sources={pageScripts} />
    </>
  );
}
