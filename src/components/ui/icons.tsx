// Inline SVG icons and the trophy symbol from the v2 design.
type P = { className?: string };

export const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const Play = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
);
export const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
export const Book = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z" /><path d="M4 5v16" /></svg>
);
export const Video = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M10 9l5 3-5 3z" fill="currentColor" /></svg>
);
export const People = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="9" cy="8" r="4" /><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 100-6M22 21c0-3-2-5-5-5.5" /></svg>
);
export const Route = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="5" cy="18" r="2" /><circle cx="19" cy="6" r="2" /><path d="M7 18h6a4 4 0 000-8H11a4 4 0 010-8h6" /></svg>
);
export const Chart = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 3v18h18" /><path d="M7 14l3-3 3 2 5-6" /></svg>
);
export const Heart = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-8-4.5-8-11a5 5 0 019-3 5 5 0 019 3c0 6.5-8 11-8 11z" /></svg>
);
export const WhatsApp = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 20.5l1.3-4.3A8.6 8.6 0 1112.4 21a8.6 8.6 0 01-4.3-1.1z" /><path d="M9.6 8c-.5 0-1 .5-1 1.3 0 2.7 2.6 5.3 5.3 5.3.8 0 1.3-.5 1.3-1v-.8l-1.7-.7-.8.8a4.6 4.6 0 01-2.4-2.4l.8-.8-.7-1.7z" fill="currentColor" stroke="none" /></svg>
);
export const Telegram = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.5 3.5L2.8 10.8c-1.2.5-1.2 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.3-1.5zM8.3 13.4l9.8-6.2c.5-.3.9-.1.5.2l-8.1 7.4-.3 3.3z" /></svg>
);
export const YouTube = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 7.2a3 3 0 00-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 001 7.2 31 31 0 00.5 12a31 31 0 00.5 4.8 3 3 0 002.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 002.1-2.1 31 31 0 00.5-4.8 31 31 0 00-.5-4.8zM9.7 15V9l5.8 3z" /></svg>
);
export const Instagram = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>
);

export const BrandMark = ({ className = "brand-mark" }: P) => (
  <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
    <defs><linearGradient id="bm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8EA2FF" /><stop offset="1" stopColor="#2440E0" /></linearGradient></defs>
    <rect width="40" height="40" rx="12" fill="url(#bm)" />
    <path d="M9 27l7.5-7.5 5 5L31 15" fill="none" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M25 15h6v6" fill="none" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Trophy drawn inline (gradient ids are unique per instance via `id` prop)
export const Trophy = ({ className, id = "t" }: P & { id?: string }) => (
  <svg className={className} viewBox="0 0 200 220" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FFE9A8" /><stop offset=".45" stopColor="#F5B83D" /><stop offset="1" stopColor="#B26E08" /></linearGradient>
      <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5A3A10" /><stop offset="1" stopColor="#2A1A06" /></linearGradient>
    </defs>
    <path d="M54 46H26v16c0 22 16 38 36 40" fill="none" stroke={`url(#${id}g)`} strokeWidth="12" strokeLinecap="round" />
    <path d="M146 46h28v16c0 22-16 38-36 40" fill="none" stroke={`url(#${id}g)`} strokeWidth="12" strokeLinecap="round" />
    <path d="M48 26h104v58a52 52 0 0 1-104 0z" fill={`url(#${id}g)`} />
    <path d="M66 40v42a36 36 0 0 0 14 28" fill="none" stroke="#FFF6D8" strokeOpacity=".6" strokeWidth="7" strokeLinecap="round" />
    <path d="M100 52l7.6 15.4 17 2.5-12.3 12 2.9 16.9L100 90.8l-15.2 8 2.9-16.9-12.3-12 17-2.5z" fill="#FFF6D8" fillOpacity=".85" />
    <path d="M86 134h28l4 26H82z" fill={`url(#${id}g)`} />
    <rect x="58" y="158" width="84" height="16" rx="5" fill={`url(#${id}g)`} />
    <rect x="44" y="174" width="112" height="30" rx="8" fill={`url(#${id}b)`} />
    <rect x="74" y="182" width="52" height="13" rx="3" fill={`url(#${id}g)`} />
  </svg>
);

export const Silhouette = () => (
  <svg className="sil" viewBox="0 0 320 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <radialGradient id="silBg" cx="50%" cy="38%" r="75%"><stop offset="0" className="s-a" /><stop offset="1" className="s-b" /></radialGradient>
      <linearGradient id="silBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="s-c" /><stop offset="1" className="s-d" /></linearGradient>
    </defs>
    <rect width="320" height="400" fill="url(#silBg)" />
    <g fill="url(#silBody)"><circle cx="160" cy="172" r="62" /><path d="M136 224h48v44h-48z" /><path d="M28 400c6-86 58-136 132-136s126 50 132 136z" /></g>
  </svg>
);
