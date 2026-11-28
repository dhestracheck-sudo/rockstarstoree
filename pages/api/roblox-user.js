const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function lookupUserByPost(host, clean) {
  try {
    const r = await fetchWithTimeout(
      `https://${host}/v1/usernames/users`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": UA,
        },
        body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
      },
      4500
    );
    if (!r.ok) return { ok: false };
    const j = await r.json();
    const u = Array.isArray(j?.data) ? j.data[0] : null;
    if (u && u.id) {
      return { ok: true, found: true, id: u.id, username: u.name, displayName: u.displayName || u.name };
    }
    return { ok: true, found: false };
  } catch {
    return { ok: false };
  }
}

async function lookupUserBySearch(host, clean) {
  try {
    const r = await fetchWithTimeout(
      `https://${host}/v1/users/search?keyword=${encodeURIComponent(clean)}&limit=10`,
      {
        headers: { Accept: "application/json", "User-Agent": UA },
      },
      4500
    );
    if (!r.ok) return { ok: false };
    const j = await r.json();
    const list = Array.isArray(j?.data) ? j.data : [];
    const target = clean.toLowerCase();
    const match = list.find((u) => String(u?.name || "").toLowerCase() === target);
    if (match && match.id) {
      return {
        ok: true,
        found: true,
        id: match.id,
        username: match.name,
        displayName: match.displayName || match.name,
      };
    }
    return { ok: true, found: false };
  } catch {
    return { ok: false };
  }
}

async function lookupUserByProfileRedirect(clean) {
  try {
    const r = await fetchWithTimeout(
      `https://www.roblox.com/users/profile?username=${encodeURIComponent(clean)}`,
      {
        method: "GET",
        redirect: "manual",
        headers: { "User-Agent": UA },
      },
      4500
    );
    const loc = r.headers.get("location") || "";
    const m = loc.match(/\/users\/(\d+)\//i);
    if (m && m[1]) {
      const id = Number(m[1]);
      // Ambil casing username resmi dari endpoint user detail
      for (const host of ["users.roblox.com", "users.roproxy.com"]) {
        try {
          const ur = await fetchWithTimeout(
            `https://${host}/v1/users/${id}`,
            { headers: { Accept: "application/json", "User-Agent": UA } },
            3500
          );
          if (ur.ok) {
            const uj = await ur.json();
            if (uj && uj.name) {
              return { ok: true, found: true, id, username: uj.name, displayName: uj.displayName || uj.name };
            }
          }
        } catch {}
      }
      return { ok: true, found: true, id, username: clean, displayName: clean };
    }
    if (r.status === 404) return { ok: true, found: false };
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

async function fetchAvatarHeadshot(userId) {
  const qs = `userIds=${encodeURIComponent(String(userId))}&size=150x150&format=Webp&isCircular=true`;
  for (const host of ["thumbnails.roblox.com", "thumbnails.roproxy.com"]) {
    try {
      const r = await fetchWithTimeout(
        `https://${host}/v1/users/avatar-headshot?${qs}`,
        { headers: { Accept: "application/json", "User-Agent": UA } },
        4000
      );
      if (!r.ok) continue;
      const j = await r.json();
      const item = Array.isArray(j?.data) ? j.data[0] : null;
      if (item?.imageUrl && /^https:\/\//i.test(item.imageUrl)) {
        return item.imageUrl;
      }
    } catch {}
  }
  return "";
}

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

  // Coba berurutan: 1) Roblox POST usernames -> 2) Roblox GET search -> 3) Profile redirect -> 4) RoProxy POST
  let result = await lookupUserByPost("users.roblox.com", clean);
  if (!result.ok) result = await lookupUserBySearch("users.roblox.com", clean);
  if (!result.ok) result = await lookupUserByProfileRedirect(clean);
  if (!result.ok) result = await lookupUserByPost("users.roproxy.com", clean);

  if (!result.ok) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ ok: false, found: false });
  }

  if (!result.found) {
    res.setHeader("Cache-Control", "public, s-maxage=60");
    return res.status(200).json({ ok: true, found: false });
  }

  const avatarUrl = await fetchAvatarHeadshot(result.id);
  res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=1200");
  return res.status(200).json({
    ok: true,
    found: true,
    id: result.id,
    username: result.username,
    displayName: result.displayName,
    avatarUrl,
  });
}
