const DEFAULT_N8N_ORIGIN = "https://n8n.rockstarstore.id";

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

function resolveN8nOrigin(rawOrigin) {
  const candidate = String(rawOrigin || process.env.N8N_STUDIO_ORIGIN || DEFAULT_N8N_ORIGIN).trim();
  try {
    const u = new URL(candidate);
    if (u.protocol === "https:" && u.hostname && !/^(localhost|127\.|10\.|192\.168\.|169\.254\.)/i.test(u.hostname)) {
      return u.origin;
    }
  } catch {}
  return DEFAULT_N8N_ORIGIN;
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
    await new Promise((resolve) => setTimeout(resolve, 400));
    return res.status(401).json({ ok: false, error: "PIN admin tidak valid." });
  }

  const action = String(body.action || "history").trim().toLowerCase();
  if (!["start", "status", "history", "publish_ig"].includes(action)) {
    return res.status(400).json({ ok: false, error: "Aksi video studio tidak dikenal." });
  }

  const origin = resolveN8nOrigin(body.n8nOrigin);
  const targetUrl = `${origin}/webhook/rockstar-video-studio`;

  const forwardBody = {
    pin: submittedPin,
    action,
    render_id: body.render_id ? String(body.render_id).trim() : undefined,
    file: body.file ? String(body.file).trim() : undefined,
    caption: body.caption ? String(body.caption).trim() : undefined,
    payload: body.payload && typeof body.payload === "object" ? body.payload : undefined,
  };

  try {
    const controller = new AbortController();
    const timeoutMs = action === "publish_ig" ? 95000 : 25000;
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const upstream = await fetch(targetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(forwardBody),
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));

    const text = await upstream.text();
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { ok: false, error: text.slice(0, 300) || `HTTP ${upstream.status}` };
    }

    if (!upstream.ok) {
      return res.status(upstream.status).json({
        ok: false,
        error: (parsed && parsed.error) || `Server Video Studio Drive E mengembalikan HTTP ${upstream.status}. Pastikan PC & n8n aktif.`,
        detail: parsed,
      });
    }

    return res.status(200).json(parsed);
  } catch (err) {
    const isAbort = err && err.name === "AbortError";
    return res.status(502).json({
      ok: false,
      error: isAbort
        ? "Koneksi ke Studio Video Drive E timeout. Coba cek ulang riwayat video."
        : "Tidak dapat menghubungi Studio Video Drive E (n8n.rockstarstore.id). Pastikan PC & layanan Drive E sedang menyala.",
    });
  }
}
