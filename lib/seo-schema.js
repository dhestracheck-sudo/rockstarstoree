export const SITE_URL = "https://rockstarstore.id";
export const SITE_NAME = "Rockstar.Store";
export const OG_IMAGE_URL = `${SITE_URL}/og-rockstarstore.png`;
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const LOGO_URL = `${SITE_URL}/ROCKSTARLOGO.png`;
export const LOGO_IMAGE_OBJECT = {
  "@type": "ImageObject",
  url: LOGO_URL,
  width: 500,
  height: 500,
};

export const DIGITAL_SHIPPING_DETAILS = {
  "@type": "OfferShippingDetails",
  shippingRate: {
    "@type": "MonetaryAmount",
    value: "0",
    currency: "IDR",
  },
  shippingDestination: [
    { "@type": "DefinedRegion", addressCountry: "ID" },
    { "@type": "DefinedRegion", addressCountry: "MY" },
    { "@type": "DefinedRegion", addressCountry: "SG" },
  ],
  deliveryTime: {
    "@type": "ShippingDeliveryTime",
    handlingTime: {
      "@type": "QuantitativeValue",
      minValue: 0,
      maxValue: 0,
      unitCode: "DAY",
    },
    transitTime: {
      "@type": "QuantitativeValue",
      minValue: 0,
      maxValue: 1,
      unitCode: "DAY",
    },
  },
};

export const DIGITAL_RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: ["ID", "MY", "SG"],
  returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
  merchantReturnLink: `${SITE_URL}/faq`,
};

/**
 * Safely RFC-3986 encodes local or remote URLs so spaces and '+' never break
 * OpenGraph, Twitter Cards, Sitemap XML, or Schema.org validators.
 */
export function toSafeAbsoluteUrl(raw, fallback = OG_IMAGE_URL) {
  const value = String(raw || "").trim();
  if (!value) return fallback;
  if (/^https?:\/\//i.test(value)) {
    try {
      const u = new URL(value.replace(/^http:/i, "https:"));
      return u.href;
    } catch {
      return fallback;
    }
  }
  const normalized = value.startsWith("/") ? value : `/${value}`;
  const encodedPath = normalized
    .split("/")
    .map((segment) => {
      if (!segment) return "";
      try {
        return encodeURIComponent(decodeURIComponent(segment));
      } catch {
        return encodeURIComponent(segment);
      }
    })
    .join("/");
  return `${SITE_URL}${encodedPath}`;
}

export function buildOrderHowToJsonLd(idSuffix = "#howto-order") {
  return {
    "@type": "HowTo",
    "@id": `${SITE_URL}/${idSuffix.replace(/^\/+/, "")}`,
    name: "Cara Beli Item Brainrot, Akun Sepuh, Joki & Top Up Robux di Rockstar.Store",
    description:
      "Panduan 5 langkah cepat dan aman berbelanja kebutuhan Roblox di Rockstar.Store menggunakan QRIS, E-Wallet, Bank IDR/MYR, atau Binance Pay.",
    totalTime: "PT5M",
    estimatedCost: {
      "@type": "MonetaryAmount",
      currency: "IDR",
      value: "5000",
    },
    step: [
      {
        "@type": "HowToStep",
        position: 1,
        name: "Pilih produk lalu klik + Keranjang",
        text: "Buka katalog Brainrot, Akun Sepuh, Joki Manual, atau Top Up Robux di rockstarstore.id lalu tekan tombol + Keranjang pada item yang diinginkan.",
        image: `${SITE_URL}/optimized/cara-order-1.webp`,
      },
      {
        "@type": "HowToStep",
        position: 2,
        name: "Periksa keranjang dan atur jumlah",
        text: "Buka ikon keranjang, pastikan nama produk dan jumlah pesanan sudah sesuai, lalu tekan tombol Checkout.",
        image: `${SITE_URL}/optimized/cara-order-2.webp`,
      },
      {
        "@type": "HowToStep",
        position: 3,
        name: "Isi username Roblox dan kirim ke Admin WhatsApp",
        text: "Masukkan username Roblox (jika memesan item/top up) lalu tekan Kirim ke Admin untuk meneruskan pesanan ke WhatsApp resmi +62-896-6429-9571.",
        image: `${SITE_URL}/optimized/cara-order-3.webp`,
      },
      {
        "@type": "HowToStep",
        position: 4,
        name: "Lakukan pembayaran resmi",
        text: "Bayar sesuai konfirmasi Admin Rock melalui QRIS (DANA, GoPay, OVO, ShopeePay, Bank Indonesia), Bank Malaysia (MYR / Touch 'n Go / DuitNow), atau Binance Pay.",
        image: `${SITE_URL}/optimized/cara-order-4.webp`,
      },
      {
        "@type": "HowToStep",
        position: 5,
        name: "Item atau akun langsung diproses",
        text: "Setelah pembayaran terverifikasi, Admin Rock langsung menyerahkan item via Private Server resmi atau panduan serah terima Data Polos anti-hackback.",
        image: `${SITE_URL}/optimized/cara-order-5.webp`,
      },
    ],
  };
}
