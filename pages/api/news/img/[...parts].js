import { getKvImageBuffer } from "../../../../lib/kv-news";

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).end();
  }

  const parts = Array.isArray(req.query.parts) ? req.query.parts : [];
  if (parts.length !== 2) {
    return res.status(404).end();
  }
  const slug = String(parts[0] || "");
  const filePart = String(parts[1] || "");
  const m = filePart.match(/^([1-9])\.jpe?g$/i);
  if (!m) {
    return res.status(404).end();
  }
  const idx = Number(m[1]);
  const arrBuf = await getKvImageBuffer(slug, idx);
  if (!arrBuf) {
    return res.status(404).end();
  }

  const buf = Buffer.from(arrBuf);
  res.setHeader("Content-Type", "image/jpeg");
  res.setHeader("Content-Length", String(buf.length));
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  if (req.method === "HEAD") {
    return res.status(200).end();
  }
  return res.status(200).send(buf);
}
