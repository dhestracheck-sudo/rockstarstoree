# n8n Lokal di PC (100% Gratis Selamanya) — Rockstar.Store

## 1. Cara Menyalakan n8n Kapan Saja (1 Klik)
1. Buka folder `n8n` lalu klik 2× file **`JALANKAN-N8N-LOKAL.bat`**.
2. Buka browser ke **`http://localhost:5678`** (pertama kali diminta membuat akun lokal gratis — tidak butuh kartu kredit).
3. Import workflow **`rockstar-instagram-workflow.json`** lewat menu **⋮ → Import from File**.

## 2. Dua Mode Link HTTPS (Agar `rockstarstore.id` Bisa Hubungi PC Kamu)

### A. Mode Langsung Jalan (Otomatis)
- Saat `JALANKAN-N8N-LOKAL.bat` dijalankan, jendela kedua **Rockstar Cloudflare Tunnel** akan menampilkan URL gratis seperti `https://xxxx-xxxx.trycloudflare.com`.
- Gabungkan URL itu dengan path webhook n8n kamu, misal: `https://xxxx-xxxx.trycloudflare.com/webhook/rockstar-ig-post`, lalu tempel di `rockstarstore.id/admin` → Tab **⚙️ Toko**.
- *(Catatan: URL `trycloudflare.com` berubah setiap kali PC restart.)*

### B. Mode Domain Permanen Gratis Selamanya (`https://n8n.rockstarstore.id`) — **Direkomendasikan!**
1. Buka **Cloudflare Zero Trust Dashboard** (https://one.dash.cloudflare.com) → **Networks → Tunnels → Create a tunnel → Cloudflared**.
2. Beri nama misal `rockstar-n8n`, lalu salin **token** panjang setelah `--token ...`.
3. Di tab **Public Hostname**, tambahkan:
   - Subdomain: `n8n`, Domain: `rockstarstore.id`
   - Service: `HTTP` → `127.0.0.1:5678`
4. Di folder `n8n/` ini, buat 2 file teks kecil (sudah di-ignore Git agar aman):
   - `tunnel-token.txt` → isi dengan token Cloudflare Tunnel tadi (1 baris)
   - `tunnel-domain.txt` → isi dengan `n8n.rockstarstore.id` (1 baris)
5. Jalankan ulang `JALANKAN-N8N-LOKAL.bat` — sekarang link Webhook kamu permanen **`https://n8n.rockstarstore.id/webhook/rockstar-ig-post`** gratis selamanya!
