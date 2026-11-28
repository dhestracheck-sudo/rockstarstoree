import { useState, useRef, useEffect } from "react";
import Head from "next/head";
import Link from "next/link";
import SiteFooter from "../components/SiteFooter";
import { OG_IMAGE_URL, OG_IMAGE_WIDTH, OG_IMAGE_HEIGHT } from "../lib/seo-schema";

const SB_URL = "https://mvzlmjgfctdxnjxveuoo.supabase.co";
const SB_KEY = "sb_publishable_ZJIbLAyJKztU0Z14ZyQpGA_9_QooXth";
const MAX_PHOTOS = 10;
const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per file mentah sebelum kompresi browser
const RATE_LIMIT_KEY = "rs_jual_akun_last_submit_v1";
const RATE_LIMIT_MS = 60 * 1000; // Cooldown 60 detik anti-spam Storage Free Tier

const JUAL_AKUN_FAQS = [
  {
    q: "Apakah akun Roblox Data Polos dan Terkait Email sama-sama diterima?",
    a: "Ya, Rockstar.Store menerima penawaran akun Roblox Data Polos (belum terkait email/HP — prioritas proses lebih cepat) maupun akun Terkait Email, dengan syarat penjual wajib masih ingat dan bisa membuka email yang terkait untuk verifikasi saat transaksi.",
  },
  {
    q: "Apakah nomor WhatsApp dan foto spek saya aman & privat?",
    a: "100% aman dan privat. Nomor WA dan data penawaran dilindungi Row-Level Security (RLS) sehingga tidak tampil ke publik dan hanya bisa dilihat langsung oleh Admin Rockstar.Store.",
  },
  {
    q: "Berapa banyak foto spek yang bisa dikirim dan apakah berat di HP?",
    a: "Kamu bisa mengirim hingga 10 foto spek akun (profil, item/Brainrot, inventory, gamepass, avatar). Semua foto otomatis dikompres WebP ringan satu per satu di browser sehingga hemat kuota dan lancar di HP spesifikasi ringan.",
  },
  {
    q: "Kapan saya dihubungi admin setelah mengirim formulir?",
    a: "Admin akan meninjau spesifikasi dan harga penawaranmu. Jika admin berminat dengan akunmu, kamu akan langsung dihubungi melalui WhatsApp resmi Rockstar.Store (+62-896-6429-9571).",
  },
];

const jualAkunSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      "@id": "https://rockstarstore.id/jual-akun#breadcrumb",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: "https://rockstarstore.id/" },
        { "@type": "ListItem", position: 2, name: "Jual Akun Roblox", item: "https://rockstarstore.id/jual-akun" },
      ],
    },
    {
      "@type": "WebPage",
      "@id": "https://rockstarstore.id/jual-akun#webpage",
      url: "https://rockstarstore.id/jual-akun",
      name: "Jual Akun Roblox — Formulir Penawaran Amanah | Rockstar.Store",
      description:
        "Mau jual akun Roblox Data Polos atau Terkait Email? Kirim hingga 10 foto spek, tulis spesifikasi akun, tentukan harga jualmu sendiri, dan cantumkan No WA privat langsung ke Admin Rockstar.Store.",
      inLanguage: "id-ID",
      isPartOf: { "@id": "https://rockstarstore.id/#website" },
      breadcrumb: { "@id": "https://rockstarstore.id/jual-akun#breadcrumb" },
    },
    {
      "@type": "Service",
      "@id": "https://rockstarstore.id/jual-akun#service",
      name: "Layanan Terima Beli / Jual Akun Roblox — Rockstar.Store",
      serviceType: "Roblox Account Buyback Service",
      provider: {
        "@type": "Organization",
        name: "Rockstar.Store",
        url: "https://rockstarstore.id/",
      },
      areaServed: [
        { "@type": "Country", name: "Indonesia" },
        { "@type": "Country", name: "Malaysia" },
      ],
      description:
        "Layanan terima beli akun Roblox Data Polos dan Terkait Email (wajib ingat akses email terkait) dengan penawaran harga dari penjual, upload hingga 10 foto spek terkompresi, dan tindak lanjut privat via WhatsApp resmi Admin Rockstar.Store.",
    },
    {
      "@type": "HowTo",
      "@id": "https://rockstarstore.id/jual-akun#howto",
      name: "Cara Jual Akun Roblox ke Rockstar.Store",
      description:
        "Panduan 3 langkah cepat dan aman menawarkan akun Roblox Data Polos atau Terkait Email ke Admin Rockstar.Store.",
      totalTime: "PT3M",
      step: [
        {
          "@type": "HowToStep",
          position: 1,
          name: "Pilih status akun & kirim foto spek",
          text: "Pilih Akun Data Polos atau Terkait Email (centang konfirmasi ingat email), lalu unggah 1 sampai 10 screenshot spek akun.",
        },
        {
          "@type": "HowToStep",
          position: 2,
          name: "Tulis spesifikasi, tentukan harga & isi No WA",
          text: "Tulis detail item, Brainrot, pet, atau gamepass akunmu, tentukan harga jual yang diinginkan dalam Rupiah, dan cantumkan nomor WhatsApp aktif.",
        },
        {
          "@type": "HowToStep",
          position: 3,
          name: "Tunggu review & dihubungi Admin resmi via WA",
          text: "Kirim formulir. Jika Admin Rockstar.Store berminat, kamu akan langsung dihubungi melalui WhatsApp resmi +62-896-6429-9571.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": "https://rockstarstore.id/jual-akun#faq",
      mainEntity: JUAL_AKUN_FAQS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    },
  ],
};

function formatNumberDots(digits) {
  const clean = String(digits || "").replace(/\D/g, "");
  if (!clean) return "";
  return clean.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function cleanWaDigits(raw) {
  return String(raw || "").replace(/\D/g, "");
}

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function freeCanvas(canvas) {
  try {
    canvas.width = 0;
    canvas.height = 0;
  } catch {}
}

function compressPhotoToWebp(file, maxEdge = 850, webpQuality = 0.72, jpgQuality = 0.76) {
  return new Promise((resolve, reject) => {
    if (!file || (file.type && !file.type.startsWith("image/"))) {
      reject(new Error("File bukan gambar yang valid."));
      return;
    }
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    let settled = false;
    const finishOk = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const finishErr = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };
    img.onload = () => {
      img.onload = null;
      img.onerror = null;
      const canvas = document.createElement("canvas");
      try {
        URL.revokeObjectURL(objUrl);
        const w0 = img.naturalWidth || 1;
        const h0 = img.naturalHeight || 1;
        // Pengaman 1: 850px max edge, WebP q0.72 -> ~35-55 KB/foto (teks spek tajam, 10 foto cuma ~0,5 MB)
        const scale = Math.min(1, maxEdge / Math.max(w0, h0));
        canvas.width = Math.max(1, Math.round(w0 * scale));
        canvas.height = Math.max(1, Math.round(h0 * scale));
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob && webpBlob.type === "image/webp" && webpBlob.size > 0) {
              freeCanvas(canvas);
              finishOk({ blob: webpBlob, mime: "image/webp", ext: "webp" });
              return;
            }
            // Fallback JPEG untuk browser HP lama yang belum support canvas WebP encode
            canvas.toBlob(
              (jpgBlob) => {
                freeCanvas(canvas);
                if (jpgBlob && jpgBlob.size > 0) {
                  finishOk({ blob: jpgBlob, mime: "image/jpeg", ext: "jpg" });
                } else {
                  finishErr(new Error("Gagal memproses gambar."));
                }
              },
              "image/jpeg",
              jpgQuality
            );
          },
          "image/webp",
          webpQuality
        );
      } catch (err) {
        freeCanvas(canvas);
        finishErr(err);
      }
    };
    img.onerror = () => {
      img.onload = null;
      img.onerror = null;
      URL.revokeObjectURL(objUrl);
      finishErr(new Error("Foto rusak atau format tidak didukung."));
    };
    img.src = objUrl;
  });
}

// Thumbnail pratinjau mikro (180px ~4 KB) agar 10 foto sekaligus TIDAK makan RAM HP kentang
async function makeTinyPreviewUrl(file) {
  try {
    const { blob } = await compressPhotoToWebp(file, 180, 0.65, 0.7);
    return URL.createObjectURL(blob);
  } catch {
    return URL.createObjectURL(file);
  }
}

async function deleteStoragePaths(paths) {
  if (!Array.isArray(paths) || !paths.length) return;
  try {
    await fetch(`${SB_URL}/storage/v1/object/foto`, {
      method: "DELETE",
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${SB_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prefixes: paths }),
    });
  } catch {
    // Abaikan error pembersihan opsional
  }
}

export default function JualAkunPage() {
  const [statusAkun, setStatusAkun] = useState("data_polos");
  const [ingatEmail, setIngatEmail] = useState(false);
  const [photos, setPhotos] = useState([]); // [{ id, file, previewUrl, name }]
  const [spesifikasi, setSpesifikasi] = useState("");
  const [hargaDigits, setHargaDigits] = useState("");
  const [noWa, setNoWa] = useState("");

  const [preparingPhotos, setPreparingPhotos] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedInfo, setSubmittedInfo] = useState(null);

  const fileInputRef = useRef(null);
  const photosRef = useRef(photos);
  photosRef.current = photos;

  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => {
        try {
          URL.revokeObjectURL(p.previewUrl);
        } catch {}
      });
    };
  }, []);

  const handleSelectPhotos = async (fileList) => {
    if (preparingPhotos || submitting) return;
    setErrorMsg("");
    const incoming = Array.from(fileList || []).filter((f) => f && (!f.type || f.type.startsWith("image/")));
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!incoming.length) return;

    const currentLen = photosRef.current.length;
    const room = MAX_PHOTOS - currentLen;
    if (room <= 0) {
      setErrorMsg(`Maksimal ${MAX_PHOTOS} foto spek akun.`);
      return;
    }

    const candidates = incoming.slice(0, room);
    let skippedBig = 0;
    const validFiles = [];
    for (const f of candidates) {
      if (f.size > MAX_RAW_FILE_BYTES) {
        skippedBig++;
      } else {
        validFiles.push(f);
      }
    }

    if (skippedBig > 0) {
      setErrorMsg("Ada foto yang lebih dari 10 MB sehingga dilewati.");
    } else if (incoming.length > room) {
      setErrorMsg(`Maksimal ${MAX_PHOTOS} foto. Hanya ${room} foto tambahan yang dimasukkan.`);
    }

    if (!validFiles.length) return;

    // Pengaman 2 (HP Kentang): buat pratinjau mini antre 1 per 1 agar RAM tidak lonjak
    setPreparingPhotos(true);
    try {
      for (let i = 0; i < validFiles.length; i++) {
        const f = validFiles[i];
        setProgressText(`Menyiapkan pratinjau foto (${i + 1}/${validFiles.length})...`);
        const previewUrl = await makeTinyPreviewUrl(f);
        const item = {
          id: `${Date.now()}_${i}_${Math.random().toString(36).slice(2, 8)}`,
          file: f,
          previewUrl,
          name: f.name || "spek.jpg",
        };
        setPhotos((prev) => (prev.length >= MAX_PHOTOS ? prev : [...prev, item]));
        if (i < validFiles.length - 1) await waitMs(15);
      }
    } finally {
      setPreparingPhotos(false);
      setProgressText("");
    }
  };

  const removePhoto = (id) => {
    if (submitting) return;
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) {
        try {
          URL.revokeObjectURL(target.previewUrl);
        } catch {}
      }
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || preparingPhotos) return;
    setErrorMsg("");

    // Validasi berurutan sesuai field formulir
    if (statusAkun !== "data_polos" && statusAkun !== "terkait_email") {
      setErrorMsg("Pilih dulu jenis akun: Akun Data Polos atau Terkait Email.");
      return;
    }
    if (statusAkun === "terkait_email" && !ingatEmail) {
      setErrorMsg("Untuk akun Terkait Email, wajib centang konfirmasi bahwa kamu ingat & punya akses ke email terkait.");
      return;
    }
    if (photos.length === 0) {
      setErrorMsg(`Kirim minimal 1 foto spek akun (maksimal ${MAX_PHOTOS} foto).`);
      return;
    }
    const cleanSpek = spesifikasi.trim();
    if (cleanSpek.length < 5) {
      setErrorMsg("Tulis spesifikasi akun minimal 5 karakter agar admin bisa menilai akunmu.");
      return;
    }
    const hargaNum = Number(hargaDigits);
    if (!Number.isFinite(hargaNum) || hargaNum < 1000 || hargaNum > 1000000000) {
      setErrorMsg("Isi harga jual yang wajar (contoh: 50.000 atau 150.000).");
      return;
    }
    const waDigits = cleanWaDigits(noWa);
    if (waDigits.length < 9 || waDigits.length > 15) {
      setErrorMsg("Cantumkan nomor WhatsApp aktif yang valid (contoh: 081234567890).");
      return;
    }

    // Anti-spam cooldown di browser agar Storage Free Tier aman
    try {
      const lastTs = Number(localStorage.getItem(RATE_LIMIT_KEY) || 0);
      if (lastTs && Date.now() - lastTs < RATE_LIMIT_MS) {
        const waitSec = Math.ceil((RATE_LIMIT_MS - (Date.now() - lastTs)) / 1000);
        setErrorMsg(`Tunggu ${waitSec} detik sebelum mengirim pengajuan lagi.`);
        return;
      }
    } catch {}

    setSubmitting(true);
    setProgressPct(4);
    const uploadedPaths = [];
    const uploadedUrls = [];

    try {
      const total = photos.length;
      // Pengaman 2: kompres & upload antre 1 per 1 (sequential) + jeda singkat agar RAM HP kentang selalu lega
      for (let i = 0; i < total; i++) {
        setProgressText(`Mengompres foto ${i + 1}/${total}...`);
        setProgressPct(Math.round(((i + 0.35) / (total + 1)) * 100));
        const { blob, mime, ext } = await compressPhotoToWebp(photos[i].file, 850, 0.72, 0.76);
        const kb = Math.max(1, Math.round(blob.size / 1024));

        setProgressText(`Mengunggah foto ${i + 1}/${total} (${kb} KB)...`);
        setProgressPct(Math.round(((i + 0.75) / (total + 1)) * 100));
        const path = `jual_akun_${Date.now()}_${i}_${Math.floor(Math.random() * 1e6)}.${ext}`;
        const upRes = await fetch(`${SB_URL}/storage/v1/object/foto/${path}`, {
          method: "PUT",
          headers: {
            apikey: SB_KEY,
            Authorization: `Bearer ${SB_KEY}`,
            "Content-Type": mime,
            "cache-control": "31536000",
            "x-upsert": "true",
          },
          body: blob,
        });
        if (!upRes.ok) {
          throw new Error(`Gagal mengunggah foto #${i + 1} (HTTP ${upRes.status}). Coba lagi.`);
        }
        uploadedPaths.push(path);
        uploadedUrls.push(`${SB_URL}/storage/v1/object/public/foto/${path}`);
        if (i < total - 1) await waitMs(35);
      }

      setProgressText("Menyimpan formulir ke Admin Rockstar.Store...");
      setProgressPct(94);
      const payload = {
        status_akun: statusAkun,
        ingat_email: statusAkun === "terkait_email" ? true : false,
        spesifikasi: cleanSpek.slice(0, 4000),
        harga: Math.round(hargaNum),
        no_wa: waDigits,
        foto_urls: uploadedUrls,
        status: "baru",
      };

      const insertRes = await fetch(`${SB_URL}/rest/v1/jual_akun`, {
        method: "POST",
        headers: {
          apikey: SB_KEY,
          Authorization: `Bearer ${SB_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify(payload),
      });

      if (!insertRes.ok) {
        await deleteStoragePaths(uploadedPaths);
        throw new Error(`Gagal menyimpan formulir (HTTP ${insertRes.status}). Cek koneksi lalu coba lagi.`);
      }

      setProgressPct(100);
      try {
        localStorage.setItem(RATE_LIMIT_KEY, String(Date.now()));
      } catch {}

      // Bersihkan object URL preview
      photos.forEach((p) => {
        try {
          URL.revokeObjectURL(p.previewUrl);
        } catch {}
      });

      setSubmittedInfo({
        statusLabel: statusAkun === "data_polos" ? "Akun Data Polos" : "Terkait Email (Ingat Email)",
        hargaFormatted: `Rp ${formatNumberDots(String(Math.round(hargaNum)))}`,
        noWa: waDigits,
        photoCount: uploadedUrls.length,
      });
      setPhotos([]);
      setSpesifikasi("");
      setHargaDigits("");
      setNoWa("");
      setIngatEmail(false);
    } catch (err) {
      if (uploadedPaths.length) {
        await deleteStoragePaths(uploadedPaths);
      }
      setErrorMsg(String(err?.message || "Terjadi kendala koneksi. Silakan coba kirim ulang."));
    } finally {
      setSubmitting(false);
      setProgressText("");
      setProgressPct(0);
    }
  };

  return (
    <>
      <Head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="theme-color" content="#060913" />
        <title>Jual Akun Roblox — Formulir Penawaran | Rockstar.Store</title>
        <meta
          name="description"
          content="Jual akun Roblox Data Polos atau Terkait Email langsung ke Rockstar.Store. Kirim hingga 10 foto spek, tulis spesifikasi, tentukan harga jualmu, dan cantumkan No WA."
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://rockstarstore.id/jual-akun" />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="id_ID" />
        <meta property="og:site_name" content="Rockstar.Store" />
        <meta property="og:title" content="Jual Akun Roblox — Formulir Penawaran | Rockstar.Store" />
        <meta
          property="og:description"
          content="Kirim hingga 10 foto spek & detail akun Roblox yang ingin kamu jual ke Rockstar.Store. Jika admin berminat, kamu akan langsung dihubungi via WhatsApp."
        />
        <meta property="og:url" content="https://rockstarstore.id/jual-akun" />
        <meta property="og:image" content={OG_IMAGE_URL} />
        <meta property="og:image:width" content={String(OG_IMAGE_WIDTH)} />
        <meta property="og:image:height" content={String(OG_IMAGE_HEIGHT)} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Jual Akun Roblox — Formulir Penawaran | Rockstar.Store" />
        <meta
          name="twitter:description"
          content="Terima beli akun Roblox Data Polos & Terkait Email. Kirim hingga 10 foto spek, tentukan harga jualmu, No WA 100% privat."
        />
        <meta name="twitter:image" content={OG_IMAGE_URL} />
        <link rel="icon" type="image/png" href="/ROCKSTARICON.png" sizes="192x192" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jualAkunSchema) }} />
        <style
          dangerouslySetInnerHTML={{
            __html: `
:root{color-scheme:dark;--bg:#060913;--card:#0e172c;--card2:#0a1122;--line:rgba(125,152,255,.22);--txt:#f8fafc;--mut:#94a3b8;--blue:#2b4eff;--blue2:#7c9bff;--gold:#f3d27a;--green:#2ecc71;--amber:#f59e0b;--red:#ff6b72}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;min-height:100vh;color:var(--txt);font-family:var(--font-poppins),system-ui,-apple-system,sans-serif;background:radial-gradient(880px 360px at 85% -5%,rgba(43,78,255,.22),transparent 62%),radial-gradient(640px 280px at 5% 0%,rgba(46,204,113,.1),transparent 60%),var(--bg)}
a{color:inherit}
.ja-header{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px max(16px,calc((100vw - 920px)/2));background:rgba(6,10,24,.94);border-bottom:1px solid rgba(255,255,255,.09)}
.ja-brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:800;letter-spacing:.4px;font-size:15px}
.ja-brand img{width:34px;height:34px;border-radius:9px;display:block}
.ja-back{display:inline-flex;align-items:center;gap:6px;padding:9px 13px;border-radius:11px;border:1px solid var(--line);background:rgba(255,255,255,.04);text-decoration:none;font-size:13px;font-weight:600;color:#dbe4ff;white-space:nowrap;flex-shrink:0}
.ja-back:hover{border-color:var(--blue2);background:rgba(43,78,255,.16)}
.ja-main{position:relative;z-index:2;width:min(720px,calc(100% - 28px));margin:28px auto 48px}
.site-footer{position:relative;z-index:2}
.ja-hero{text-align:center;margin-bottom:22px}
.ja-eyebrow{display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:999px;border:1px solid rgba(243,210,122,.38);background:rgba(243,210,122,.1);color:#fde68a;font-size:11.5px;font-weight:700;letter-spacing:.07em}
.ja-hero h1{margin:12px 0 8px;font-size:clamp(26px,5.2vw,40px);line-height:1.12;font-weight:800;letter-spacing:-.02em}
.ja-hero p{margin:0 auto;max-width:560px;color:var(--mut);font-size:14px;line-height:1.65}
.ja-pills{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:14px}
.ja-pill{padding:5px 11px;border-radius:999px;background:rgba(15,24,48,.92);border:1px solid var(--line);font-size:11.5px;font-weight:600;color:#cbd5e1}
.ja-card{background:linear-gradient(165deg,rgba(16,27,54,.98),rgba(9,15,31,.98));border:1px solid var(--line);border-top:1.5px solid rgba(243,210,122,.46);border-radius:20px;padding:22px 20px 24px;box-shadow:0 16px 42px rgba(0,0,0,.34)}
.ja-step{margin-bottom:22px}
.ja-step:last-of-type{margin-bottom:18px}
.ja-label{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;color:#eef2ff;margin-bottom:10px}
.ja-num{display:inline-flex;align-items:center;justify-content:center;width:23px;height:23px;border-radius:8px;background:linear-gradient(135deg,#2b4eff,#5574ff);color:#fff;font-size:12px;font-weight:800;flex-shrink:0}
.ja-req{color:#fb7185;font-size:13px}
.ja-opt-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ja-opt-btn{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;padding:13px 14px;border-radius:14px;border:1.5px solid rgba(125,152,255,.24);background:var(--card2);color:var(--txt);cursor:pointer;font-family:inherit;transition:border-color .15s,background .15s}
.ja-opt-btn strong{font-size:14px;font-weight:700;display:flex;align-items:center;gap:6px}
.ja-opt-btn span{font-size:12px;color:var(--mut);line-height:1.45}
.ja-opt-btn.is-active{border-color:#4ade80;background:linear-gradient(155deg,rgba(22,101,52,.32),rgba(10,20,38,.96));box-shadow:0 0 0 2px rgba(74,222,128,.16)}
.ja-opt-btn.is-active.is-email{border-color:#fbbf24;background:linear-gradient(155deg,rgba(146,64,14,.32),rgba(16,18,34,.96));box-shadow:0 0 0 2px rgba(251,191,36,.16)}
.ja-email-alert{margin-top:12px;padding:13px 14px;border-radius:13px;background:rgba(245,158,11,.12);border:1px solid rgba(251,191,36,.48);color:#fef3c7;font-size:12.8px;line-height:1.6}
.ja-email-alert strong{color:#fde047;display:block;margin-bottom:3px;font-size:13.2px}
.ja-check-row{display:flex;align-items:flex-start;gap:9px;margin-top:10px;padding-top:10px;border-top:1px dashed rgba(251,191,36,.32);cursor:pointer;font-size:12.5px;font-weight:600;color:#fffbeb}
.ja-check-row input{width:18px;height:18px;margin:2px 0 0;accent-color:#f59e0b;flex-shrink:0;cursor:pointer}
.ja-upload-box{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:100%;padding:20px 14px;border-radius:15px;border:1.5px dashed rgba(124,155,255,.46);background:rgba(12,21,44,.7);color:#dbeafe;text-align:center;cursor:pointer;transition:border-color .15s,background .15s}
.ja-upload-box:hover{border-color:#93c5fd;background:rgba(43,78,255,.12)}
.ja-upload-ico{font-size:26px;line-height:1}
.ja-upload-title{font-size:13.5px;font-weight:700}
.ja-upload-sub{font-size:11.8px;color:var(--mut)}
.ja-photo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;margin-top:12px}
.ja-photo-item{position:relative;border-radius:11px;overflow:hidden;border:1px solid var(--line);background:#070d1b;aspect-ratio:1/1}
.ja-photo-item img{width:100%;height:100%;object-fit:cover;display:block}
.ja-photo-num{position:absolute;left:5px;bottom:5px;padding:1px 6px;border-radius:999px;background:rgba(6,10,24,.82);color:#e2e8f0;font-size:10px;font-weight:700}
.ja-photo-del{position:absolute;top:4px;right:4px;width:24px;height:24px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(15,23,42,.88);color:#fff;font-size:12px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
.ja-photo-del:hover{background:#dc2626}
.ja-textarea,.ja-input{width:100%;padding:13px 14px;border-radius:13px;border:1.5px solid rgba(125,152,255,.24);background:var(--card2);color:var(--txt);font-family:inherit;font-size:14.5px;line-height:1.5;outline:none;transition:border-color .15s,box-shadow .15s}
.ja-textarea{min-height:122px;resize:vertical}
.ja-textarea:focus,.ja-input:focus{border-color:var(--blue2);box-shadow:0 0 0 3px rgba(124,155,255,.2)}
.ja-textarea::placeholder,.ja-input::placeholder{color:#64748b}
.ja-input-wrap{display:flex;align-items:center;border-radius:13px;border:1.5px solid rgba(125,152,255,.24);background:var(--card2);overflow:hidden;transition:border-color .15s,box-shadow .15s}
.ja-input-wrap:focus-within{border-color:var(--blue2);box-shadow:0 0 0 3px rgba(124,155,255,.2)}
.ja-prefix{padding:0 13px;font-weight:800;font-size:14px;color:var(--gold);background:rgba(255,255,255,.04);align-self:stretch;display:flex;align-items:center;border-right:1px solid rgba(125,152,255,.16);white-space:nowrap}
.ja-input-wrap input{border:0;background:transparent;box-shadow:none;padding:13px 14px;width:100%;color:var(--txt);font-family:inherit;font-size:15px;font-weight:600;outline:none}
.ja-input-wrap input::placeholder{color:#64748b;font-weight:400}
.ja-field-hint{margin-top:6px;font-size:11.8px;color:var(--mut)}
.ja-err{margin-bottom:14px;padding:12px 14px;border-radius:12px;background:rgba(239,68,68,.13);border:1px solid rgba(248,113,113,.45);color:#fecaca;font-size:13px;font-weight:600;line-height:1.5}
.ja-progress-wrap{margin-bottom:12px;padding:10px 12px;border-radius:12px;background:rgba(15,24,48,.88);border:1px solid rgba(74,222,128,.35)}
.ja-progress-top{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;color:#bbf7d0;margin-bottom:6px}
.ja-progress-track{height:7px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden}
.ja-progress-bar{height:100%;border-radius:999px;background:linear-gradient(90deg,#22c55e,#86efac);transition:width .2s ease}
.ja-submit{width:100%;min-height:52px;padding:14px 18px;border:1px solid rgba(243,210,122,.6);border-radius:14px;background:linear-gradient(135deg,#34d399 0%,#10b981 55%,#059669 100%);color:#031d11;font-family:inherit;font-size:15.5px;font-weight:900;letter-spacing:.02em;cursor:pointer;box-shadow:0 10px 26px rgba(16,185,129,.28);transition:filter .15s,transform .15s}
.ja-submit:hover:not(:disabled){filter:brightness(1.06);transform:translateY(-1px)}
.ja-submit:disabled{opacity:.65;cursor:wait;transform:none}
.ja-info-sec{margin-top:24px;display:grid;gap:16px}
.ja-info-card{background:linear-gradient(165deg,rgba(14,23,46,.95),rgba(8,13,28,.98));border:1px solid var(--line);border-radius:18px;padding:18px 18px 20px}
.ja-info-card h2{margin:0 0 12px;font-size:16.5px;font-weight:800;color:#f8fafc;display:flex;align-items:center;gap:8px}
.ja-steps-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.ja-step-box{padding:12px;border-radius:13px;background:rgba(6,11,24,.72);border:1px solid rgba(125,152,255,.18)}
.ja-step-box b{display:block;font-size:12.5px;color:#fde68a;margin-bottom:4px}
.ja-step-box p{margin:0;font-size:12px;color:#cbd5e1;line-height:1.5}
.ja-faq-list{display:grid;gap:8px}
.ja-faq-item{border-radius:12px;border:1px solid rgba(125,152,255,.2);background:rgba(6,11,24,.72);overflow:hidden}
.ja-faq-item summary{padding:12px 14px;font-size:13px;font-weight:700;color:#eef2ff;cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:10px}
.ja-faq-item summary::-webkit-details-marker{display:none}
.ja-faq-item summary::after{content:"+";color:#fde68a;font-size:16px;font-weight:800;flex-shrink:0}
.ja-faq-item[open] summary::after{content:"−"}
.ja-faq-ans{padding:0 14px 12px;font-size:12.5px;color:#cbd5e1;line-height:1.6;border-top:1px solid rgba(125,152,255,.12);padding-top:10px}
.ja-note{margin-top:12px;padding:12px 14px;border-radius:12px;background:rgba(43,78,255,.12);border:1px solid rgba(124,155,255,.32);text-align:center;font-size:13px;line-height:1.55;color:#dbeafe}
.ja-note strong{color:#fde68a}
.ja-success{text-align:center;padding:12px 6px}
.ja-success-ico{width:62px;height:62px;margin:0 auto 14px;border-radius:999px;background:rgba(34,197,94,.16);border:2px solid rgba(74,222,128,.55);display:flex;align-items:center;justify-content:center;font-size:30px}
.ja-success h2{margin:0 0 8px;font-size:22px;color:#bbf7d0}
.ja-success p{margin:0 auto 18px;max-width:480px;color:#cbd5e1;font-size:14px;line-height:1.65}
.ja-summary{text-align:left;background:rgba(6,11,24,.75);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:0 auto 20px;max-width:460px;display:grid;gap:8px;font-size:13px}
.ja-summary-row{display:flex;justify-content:space-between;gap:12px}
.ja-summary-row span{color:var(--mut)}
.ja-summary-row strong{color:#fff;text-align:right}
.ja-success-acts{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.ja-btn-sec{display:inline-flex;align-items:center;justify-content:center;padding:11px 18px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:#fff;text-decoration:none;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
.ja-btn-pri{display:inline-flex;align-items:center;justify-content:center;padding:11px 18px;border-radius:12px;border:0;background:linear-gradient(135deg,#2b4eff,#4f6eff);color:#fff;text-decoration:none;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
@media(max-width:560px){
  .ja-header{padding:10px 12px;gap:8px}
  .ja-brand{font-size:13.5px;gap:7px;letter-spacing:.2px}
  .ja-brand img{width:28px;height:28px}
  .ja-back{font-size:12px;padding:7px 10px;border-radius:10px}
  .ja-opt-grid{grid-template-columns:1fr}
  .ja-steps-grid{grid-template-columns:1fr}
  .ja-card{padding:18px 15px 20px;border-radius:16px}
  .ja-main{margin:20px auto 36px}
  .ja-photo-grid{grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:7px}
}
            `,
          }}
        />
      </Head>

      <header className="ja-header">
        <Link href="/" className="ja-brand" aria-label="Rockstar.Store Beranda">
          <img src="/ROCKSTARLOGO.webp" alt="Rockstar.Store" width="34" height="34" />
          <span>ROCKSTAR.STORE</span>
        </Link>
        <Link href="/" className="ja-back">
          ← Kembali ke Beranda
        </Link>
      </header>

      <main className="ja-main">
        <div className="ja-hero">
          <span className="ja-eyebrow">💸 JUAL AKUN ROBLOX KE ROCKSTAR.STORE</span>
          <h1>Formulir Jual Akun</h1>
          <p>
            Punya akun Roblox yang mau dijual cepat &amp; aman? Lengkapi formulir singkat di bawah ini beserta foto spek akunmu (hingga {MAX_PHOTOS} foto).
          </p>
          <div className="ja-pills">
            <span className="ja-pill">🛡️ Terima Data Polos &amp; Email</span>
            <span className="ja-pill">🔒 No WA Aman &amp; Privat</span>
            <span className="ja-pill">⚡ Kompres Ringan Hemat Kuota</span>
          </div>
        </div>

        <section className="ja-card" aria-label="Formulir Pengajuan Jual Akun">
          {submittedInfo ? (
            <div className="ja-success">
              <div className="ja-success-ico" aria-hidden="true">✅</div>
              <h2>Pengajuan Berhasil Dikirim!</h2>
              <p>
                Terima kasih sudah mengirim penawaran akunmu ke <strong>Rockstar.Store</strong>.
                <br />
                <strong>Catatan: Jika admin berminat, kamu akan segera di-WA.</strong>
              </p>
              <div className="ja-summary">
                <div className="ja-summary-row">
                  <span>Jenis Akun</span>
                  <strong>{submittedInfo.statusLabel}</strong>
                </div>
                <div className="ja-summary-row">
                  <span>Harga Penawaran</span>
                  <strong style={{ color: "#fde68a" }}>{submittedInfo.hargaFormatted}</strong>
                </div>
                <div className="ja-summary-row">
                  <span>Foto Spek</span>
                  <strong>{submittedInfo.photoCount} foto terunggah</strong>
                </div>
                <div className="ja-summary-row">
                  <span>No. WA Penjual</span>
                  <strong>{submittedInfo.noWa}</strong>
                </div>
              </div>
              <div className="ja-success-acts">
                <button
                  type="button"
                  className="ja-btn-sec"
                  onClick={() => setSubmittedInfo(null)}
                >
                  ➕ Kirim Akun Lain
                </button>
                <Link href="/" className="ja-btn-pri">
                  🏠 Kembali ke Beranda
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              {/* 1. Pilihan Akun Data Polos atau Terkait Email */}
              <div className="ja-step">
                <div className="ja-label">
                  <span className="ja-num">1</span>
                  <span>
                    Pilih Status Akun <span className="ja-req">*</span>
                  </span>
                </div>
                <div className="ja-opt-grid" role="radiogroup" aria-label="Status Data Akun">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={statusAkun === "data_polos"}
                    className={`ja-opt-btn ${statusAkun === "data_polos" ? "is-active" : ""}`}
                    onClick={() => {
                      setStatusAkun("data_polos");
                      setIngatEmail(false);
                      setErrorMsg("");
                    }}
                  >
                    <strong>🛡️ Akun Data Polos</strong>
                    <span>Belum terkait email maupun nomor HP (prioritas &amp; proses cepat).</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={statusAkun === "terkait_email"}
                    className={`ja-opt-btn ${statusAkun === "terkait_email" ? "is-active is-email" : ""}`}
                    onClick={() => {
                      setStatusAkun("terkait_email");
                      setErrorMsg("");
                    }}
                  >
                    <strong>📧 Terkait Email</strong>
                    <span>Akun sudah terhubung dengan alamat email aktif.</span>
                  </button>
                </div>

                {statusAkun === "terkait_email" && (
                  <div className="ja-email-alert" role="alert">
                    <strong>⚠️ Keterangan Wajib: Harus Ingat Email yang Terkait!</strong>
                    Jika akunmu terkait email, kamu <b>HARUS ingat dan masih bisa mengakses email yang terkait</b> dengan akun tersebut untuk proses verifikasi &amp; penggantian email saat transaksi.
                    <label className="ja-check-row">
                      <input
                        type="checkbox"
                        checked={ingatEmail}
                        onChange={(e) => setIngatEmail(e.target.checked)}
                      />
                      <span>Saya ingat &amp; masih bisa membuka email yang terkait dengan akun ini.</span>
                    </label>
                  </div>
                )}
              </div>

              {/* 2. Menu Kirim Foto Spek Akun */}
              <div className="ja-step">
                <div className="ja-label">
                  <span className="ja-num">2</span>
                  <span>
                    Kirim Foto Spek Akun (Maks {MAX_PHOTOS} Foto) <span className="ja-req">*</span>
                  </span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => handleSelectPhotos(e.target.files)}
                />
                <div
                  className="ja-upload-box"
                  role="button"
                  tabIndex={0}
                  onClick={() => !preparingPhotos && !submitting && fileInputRef.current && fileInputRef.current.click()}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && !preparingPhotos && !submitting) {
                      e.preventDefault();
                      fileInputRef.current && fileInputRef.current.click();
                    }
                  }}
                >
                  <span className="ja-upload-ico" aria-hidden="true">📸</span>
                  <span className="ja-upload-title">
                    {preparingPhotos
                      ? progressText || "Menyiapkan pratinjau..."
                      : photos.length >= MAX_PHOTOS
                        ? `Sudah mencapai batas ${MAX_PHOTOS} foto`
                        : `Pilih Foto Screenshot Spek Akun (${photos.length}/${MAX_PHOTOS})`}
                  </span>
                  <span className="ja-upload-sub">
                    Upload SS profil, item/Brainrot, inventory, atau gamepass • Otomatis dikompres WebP ringan (ramah HP)
                  </span>
                </div>

                {photos.length > 0 && (
                  <div className="ja-photo-grid">
                    {photos.map((p, idx) => (
                      <div className="ja-photo-item" key={p.id}>
                        <img src={p.previewUrl} alt={`Foto spek ${idx + 1}`} loading="lazy" decoding="async" />
                        <span className="ja-photo-num">{idx + 1}</span>
                        <button
                          type="button"
                          className="ja-photo-del"
                          aria-label={`Hapus foto ${idx + 1}`}
                          onClick={() => removePhoto(p.id)}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Menu Spesifikasi Akun Pakai Tulis */}
              <div className="ja-step">
                <label className="ja-label" htmlFor="jaSpesifikasi">
                  <span className="ja-num">3</span>
                  <span>
                    Spesifikasi Akun (Tulis Lengkap) <span className="ja-req">*</span>
                  </span>
                </label>
                <textarea
                  id="jaSpesifikasi"
                  className="ja-textarea"
                  rows={5}
                  maxLength={4000}
                  value={spesifikasi}
                  onChange={(e) => setSpesifikasi(e.target.value)}
                  placeholder={"Tulis spek akunmu di sini...\nContoh:\n• Map utama: Steal a Brainrot / Blox Fruits\n• Daftar Brainrot / Pet langka\n• Gamepass / Avatar / Total Robux\n• Keterangan tambahan lainnya"}
                  required
                />
                <div className="ja-field-hint">
                  Semakin jelas spek yang ditulis, semakin cepat admin menilai akunmu. ({spesifikasi.length}/4000)
                </div>
              </div>

              {/* 4. Menu Mau Jual Harga Berapa */}
              <div className="ja-step">
                <label className="ja-label" htmlFor="jaHarga">
                  <span className="ja-num">4</span>
                  <span>
                    Mau Jual Harga Berapa? <span className="ja-req">*</span>
                  </span>
                </label>
                <div className="ja-input-wrap">
                  <span className="ja-prefix">Rp</span>
                  <input
                    id="jaHarga"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={formatNumberDots(hargaDigits)}
                    onChange={(e) => setHargaDigits(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="Contoh: 150.000"
                    required
                  />
                </div>
                <div className="ja-field-hint">Masukkan harga yang kamu inginkan dalam Rupiah (IDR).</div>
              </div>

              {/* 5. Menu Cantumkan No WA Penjual */}
              <div className="ja-step">
                <label className="ja-label" htmlFor="jaNoWa">
                  <span className="ja-num">5</span>
                  <span>
                    Cantumkan No. WA Penjual <span className="ja-req">*</span>
                  </span>
                </label>
                <div className="ja-input-wrap">
                  <span className="ja-prefix">📱 WA</span>
                  <input
                    id="jaNoWa"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={noWa}
                    onChange={(e) => setNoWa(e.target.value.replace(/[^\d+\-\s]/g, "").slice(0, 22))}
                    placeholder="Contoh: 081234567890"
                    required
                  />
                </div>
                <div className="ja-field-hint">
                  Nomor WA hanya bisa dilihat oleh Admin Rockstar.Store (tidak tampil ke publik).
                </div>
              </div>

              {errorMsg && (
                <div className="ja-err" role="alert">
                  ⚠️ {errorMsg}
                </div>
              )}

              {submitting && (
                <div className="ja-progress-wrap" role="status" aria-live="polite">
                  <div className="ja-progress-top">
                    <span>{progressText || "Memproses..."}</span>
                    <span>{progressPct}%</span>
                  </div>
                  <div className="ja-progress-track">
                    <div className="ja-progress-bar" style={{ width: `${Math.max(4, progressPct)}%` }} />
                  </div>
                </div>
              )}

              {/* 6. Tombol Kirim + Catatan di Bawahnya */}
              <button type="submit" className="ja-submit" disabled={submitting || preparingPhotos}>
                {submitting ? progressText || "Mengirim..." : "🚀 Kirim Penawaran Akun"}
              </button>

              <div className="ja-note">
                📌 <strong>Catatan:</strong> Jika admin berminat, kamu akan di-WA.
              </div>
            </form>
          )}
        </section>

        <section className="ja-info-sec" aria-label="Panduan dan Pertanyaan Seputar Jual Akun">
          <div className="ja-info-card">
            <h2>⚡ Cara Jual Akun Roblox dalam 3 Langkah</h2>
            <div className="ja-steps-grid">
              <div className="ja-step-box">
                <b>1. Kirim Foto &amp; Spek</b>
                <p>Pilih Data Polos atau Terkait Email, unggah hingga 10 foto spek (otomatis dikompres ringan), dan tulis detail item/gamepass.</p>
              </div>
              <div className="ja-step-box">
                <b>2. Tentukan Harga Sendiri</b>
                <p>Masukkan harga penawaran yang kamu mau dalam Rupiah dan cantumkan No WA aktif (100% privat, hanya terbaca Admin).</p>
              </div>
              <div className="ja-step-box">
                <b>3. Admin Review &amp; WA</b>
                <p>Tim Rockstar.Store menilai akunmu. Jika admin berminat, kamu akan langsung di-WA dari nomor resmi +62-896-6429-9571.</p>
              </div>
            </div>
          </div>

          <div className="ja-info-card">
            <h2>❓ Pertanyaan Umum Jual Akun (FAQ)</h2>
            <div className="ja-faq-list">
              {JUAL_AKUN_FAQS.map((item, idx) => (
                <details className="ja-faq-item" key={idx}>
                  <summary>{item.q}</summary>
                  <div className="ja-faq-ans">{item.a}</div>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
