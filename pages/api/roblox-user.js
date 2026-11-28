export default async function handler(req, res) {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const raw = Array.isArray(req.query?.username) ? req.query.username[0] : req.query?.username;
  const clean = String(raw || "").trim().replace(/^@+/, "");

  if (!/^[A-Za-z0-9_]{3,20}$/.test(clean)) {
    res.setHeader("Cache-Control", "public, s-maxage=60");
    return res.status(200).json({ ok: true, found: false, reason: "invalid" });
  }

  try {
    const userRes = await fetch("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
      signal: AbortSignal.timeout(5000),
    });

    if (!userRes.ok) {
      return res.status(200).json({ ok: false, found: false });
    }

    const userJson = await userRes.json();
    const user = Array.isArray(userJson?.data) ? userJson.data[0] : null;
    if (!user || !user.id) {
      res.setHeader("Cache-Control", "public, s-maxage=60");
      return res.status(200).json({ ok: true, found: false });
    }

    let avatarUrl = "";
    try {
      const thumbRes = await fetch(
        `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${encodeURIComponent(
          String(user.id)
        )}&size=150x150&format=Webp&isCircular=true`,
        {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(4000),
        }
      );
      if (thumbRes.ok) {
        const thumbJson = await thumbRes.json();
        const item = Array.isArray(thumbJson?.data) ? thumbJson.data[0] : null;
        if (item?.imageUrl && /^https:\/\//i.test(item.imageUrl)) {
          avatarUrl = item.imageUrl;
        }
      }
    } catch {
      // Tetap kembalikan username ditemukan meski thumbnail gagal
    }

    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json({
      ok: true,
      found: true,
      id: user.id,
      username: user.name,
      displayName: user.displayName || user.name,
      avatarUrl,
    });
  } catch {
    return res.status(200).json({ ok: false, found: false });
  }
}
