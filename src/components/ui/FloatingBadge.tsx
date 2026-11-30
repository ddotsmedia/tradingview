"use client";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/routing";
import { Trophy } from "./icons";

// Rotating-line badge; dismissal is remembered for the browser session.
export function FloatingBadge({ lines, href, hideLabel }: { lines: string[]; href: string; hideLabel: string }) {
  const [hidden, setHidden] = useState(true);
  const [i, setI] = useState(0);

  useEffect(() => {
    try { setHidden(sessionStorage.getItem("tr-fab") === "off"); } catch { setHidden(false); }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || lines.length < 2) return;
    const id = setInterval(() => setI((x) => (x + 1) % lines.length), 2800);
    return () => clearInterval(id);
  }, [lines.length]);

  if (hidden || !lines.length) return null;
  return (
    <div className="fab-wrap">
      <Link href={href} className="fab" aria-label={lines.join(" · ")}>
        <span className="fab-ico"><Trophy id="fab" /></span>
        <span className="fab-lines" aria-hidden="true">
          <span className="fab-track" style={{ transform: `translateY(${-i * 40}px)` }}>
            {lines.map((l, k) => <span key={k}>{l}</span>)}
          </span>
        </span>
      </Link>
      <button type="button" className="fab-x" aria-label={hideLabel} onClick={() => { setHidden(true); try { sessionStorage.setItem("tr-fab", "off"); } catch {} }}>×</button>
    </div>
  );
}
