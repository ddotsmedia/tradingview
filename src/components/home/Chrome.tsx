// Site chrome rendered on every page: announcement bar, footer, floating badge.
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getAnnouncements } from "@/lib/data";
import { flags } from "@/lib/flags";
import { BrandMark } from "@/components/ui/icons";
import { FloatingBadge } from "@/components/ui/FloatingBadge";

export async function AnnounceBar() {
  const [locale, t, items] = await Promise.all([getLocale(), getTranslations("announce"), getAnnouncements("bar")]);
  const texts = items.map((a) => (locale === "ml" ? a.textMl : a.textEn));
  const loop = [...texts, ...texts, ...texts, ...texts]; // seamless marquee
  return (
    <Link className="announce" href={items[0]?.link ?? "/courses"}>
      <span className="ann-dot" aria-hidden="true" />
      <span className="ann-viewport"><span className="ann-track">{loop.map((x, i) => <span key={i}>{x}</span>)}</span></span>
      <span className="ann-cta">{t("cta")} →</span>
    </Link>
  );
}

export async function Badge() {
  const [locale, t, items] = await Promise.all([getLocale(), getTranslations("fab"), getAnnouncements("badge")]);
  const lines = [t("l1"), t("l2"), t("l3"), ...items.map((a) => (locale === "ml" ? a.textMl : a.textEn))];
  return <FloatingBadge lines={Array.from(new Set(lines))} href={items[0]?.link ?? "/championship"} hideLabel={t("hide")} />;
}

export async function Footer() {
  const t = await getTranslations("footer");
  const f = flags();
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <Link href="/" className="brand"><BrandMark /><span>Trade Route<small>MALAYALAM</small></span></Link>
            <p className="foot-about">{t("about")}</p>
          </div>
          <div><h4>{t("learn")}</h4><Link href="/courses">{t("courses")}</Link><Link href="/markets">{t("markets")}</Link><Link href="/faq">{t("faq")}</Link></div>
          <div><h4>{t("earn")}</h4><Link href="/championship">{t("championship")}</Link>{f.brokers && <Link href="/#brokers">{t("brokers")}</Link>}</div>
          <div><h4>{t("company")}</h4><Link href="/about">{t("about2")}</Link><Link href="/#community">{t("community")}</Link><Link href="/risk">{t("risk")}</Link><Link href="/privacy">{t("privacy")}</Link><Link href="/terms">{t("terms")}</Link></div>
        </div>
        <div className="legal">
          <span>© {new Date().getFullYear()} {t("rights")}</span>
          <span>{t("legal")}</span>
        </div>
        <div className="credit-row">
          {/* agency credit badge */}
          <a className="credit" href="https://ddotsmedia.com" target="_blank" rel="noopener">
            <span className="credit-logo" aria-hidden>D</span>
            <span className="credit-text"><small>{t("builtBy")}</small><b>Ddotsmedia Technologies LLC</b></span>
            <span className="credit-arrow" aria-hidden>↗</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
