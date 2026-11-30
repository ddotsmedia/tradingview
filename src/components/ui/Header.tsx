"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { BrandMark } from "./icons";

export function Header() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const cur = (href: string) => (pathname === href ? "page" : undefined);

  return (
    <header className="top">
      <div className="wrap nav">
        <Link href="/" className="brand" aria-label="Trade Route Malayalam home" onClick={close}>
          <BrandMark />
          <span>Trade Route<small>MALAYALAM</small></span>
        </Link>
        <nav className={`nav-links${open ? " open" : ""}`} id="navLinks" aria-label="Main">
          <Link href="/courses" aria-current={cur("/courses")} onClick={close}>{t("courses")}<span className="nav-free" aria-hidden="true">{t("free")}</span></Link>
          <Link href="/live" aria-current={cur("/live")} onClick={close}>{t("live")}</Link>
          <Link href="/markets" aria-current={cur("/markets")} onClick={close}>{t("markets")}</Link>
          <Link href="/championship" aria-current={cur("/championship")} onClick={close}>{t("championship")}</Link>
          <Link href="/about" aria-current={cur("/about")} onClick={close}>{t("about")}</Link>
          <Link href="/#community" onClick={close}>{t("community")}</Link>
        </nav>
        <div className="nav-right">
          <div className="lang" role="group" aria-label={t("language")}>
            <Link href={pathname} locale="en" aria-current={locale === "en" ? "true" : undefined}>EN</Link>
            <Link href={pathname} locale="ml" aria-current={locale === "ml" ? "true" : undefined}>മലയാളം</Link>
          </div>
          <Link href="/login" className="btn btn-gold btn-sm">{t("join")}</Link>
          <button type="button" className="menu-btn" aria-label={t("menu")} aria-expanded={open} aria-controls="navLinks" onClick={() => setOpen((o) => !o)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h10" /></svg>
          </button>
        </div>
      </div>
    </header>
  );
}
