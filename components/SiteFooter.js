const sitemap = [
  { label: "Beranda", href: "/", icon: "⌂" },
  { label: "Brainrot", href: "/brainrot", icon: "🧠" },
  { label: "Akun Sepuh", href: "/akun-sepuh", icon: "👤" },
  { label: "Jual Akun", href: "/jual-akun", icon: "💸" },
  { label: "Joki Sepuh", href: "/joki-roblox", icon: "🏆" },
  { label: "Top Up Robux", href: "/topup-robux", icon: "💎" },
  { label: "Berita & Guide", href: "/berita", icon: "📰" },
  { label: "FAQ & Cara Beli", href: "/faq", icon: "?" },
  { label: "llms.txt (AI)", href: "/llms.txt", icon: "🤖" },
];

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <a className="site-footer-brand" href="/" aria-label="Rockstar.Store beranda">
        <img src="/ROCKSTARLOGO.webp" srcSet="/optimized/ROCKSTARLOGO-72.webp 72w, /optimized/ROCKSTARLOGO-220.webp 220w, /ROCKSTARLOGO.webp 500w" sizes="52px" alt="" width="52" height="52" loading="lazy" />
        <span>ROCKSTAR.STORE</span>
      </a>

      <nav className="site-footer-column" aria-label="Peta situs">
        <h2>PETA SITUS</h2>
        <div className="site-footer-links">
          {sitemap.map((item) => (
            <a href={item.href} key={item.label}>
              <span className="site-footer-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </a>
          ))}
        </div>
      </nav>

      <div className="site-footer-column">
        <h2>FOLLOW US</h2>
        <div className="site-footer-links">
          <a href="https://www.instagram.com/rockblox_store/" target="_blank" rel="noopener noreferrer">
            <span className="site-footer-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
            </span>
            <span>Instagram <small>@rockblox_store</small></span>
          </a>
          <a href="https://www.tiktok.com/@rockstarstoreee1" target="_blank" rel="noopener noreferrer">
            <span className="site-footer-icon" aria-hidden="true">♪</span>
            <span>TikTok <small>@rockstarstoreee1</small></span>
          </a>
          <a href="https://whatsapp.com/channel/0029VbC0kyR0wajl0r4MVa1Q" target="_blank" rel="noopener noreferrer">
            <span className="site-footer-icon" aria-hidden="true">◉</span>
            <span>Saluran WhatsApp</span>
          </a>
        </div>
      </div>

      <p className="site-footer-copy">
        Copyright © 2026 <strong>ROCKSTAR.STORE</strong>. All rights reserved.
      </p>
    </footer>
  );
}
