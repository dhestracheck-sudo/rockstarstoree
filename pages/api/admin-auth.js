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

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const submitted = String(req.body?.pin || "").trim();
  const expected = String(process.env.ADMIN_PIN || "112233").trim();

  if (!submitted || !safeEqual(submitted, expected)) {
    // Jeda kecil untuk mencegah brute-force PIN otomatis
    await new Promise((resolve) => setTimeout(resolve, 450));
    return res.status(401).json({ ok: false, error: "PIN salah. Coba lagi." });
  }

  return res.status(200).json({ ok: true });
}
