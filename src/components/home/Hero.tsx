import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getLeadMentor } from "@/lib/data";
import { siteLinks, ext } from "@/lib/site";
import { Arrow, Check, Play, Silhouette, Trophy } from "@/components/ui/icons";
import { HeroChart } from "@/components/ui/HeroChart";

export async function Hero() {
  const [t, locale, mentor] = await Promise.all([getTranslations("hero"), getLocale(), getLeadMentor()]);
  const links = await siteLinks();
  return (
    <section className="hero">
      <div className="hero-bg" aria-hidden="true" />
      <div className="wrap hero-grid">
        <div>
          <Link href="/championship" className="promo">
            <span className="promo-tag">{t("promoTag")}</span>
            <span className="promo-txt">{t("promo")}</span>
            <span className="arr" aria-hidden="true">→</span>
          </Link>
          <h1>
            <span>{t.rich("title", { g: (c) => <span className="gold-text">{c}</span> })}</span>
            <span className="h1-ml gold-text">{t("titleMl")}</span>
          </h1>
          <div className="free-hl"><span className="free-hl-tag">{t("freeTag")}</span><span>{t("free")}</span></div>
          <p className="lead">{t("lead")}</p>
          <div className="cta-row">
            <Link href="/courses" className="btn btn-gold">{t("start")}<Arrow /></Link>
            <a href={links.youtube} {...ext(links.youtube)} className="btn btn-line"><Play />{t("watch")}</a>
            <Link href="/#community" className="btn btn-line">{t("community")}</Link>
          </div>
          <div className="stats">
            <div className="stat"><b className="num">500+</b><small>{t("students")}</small></div>
            <div className="stat"><b className="num">11</b><small>{t("modules")}</small></div>
            <div className="stat"><b className="num">5×</b><small>{t("live")}</small></div>
            <div className="stat"><b className="num">{mentor.yearsTeaching}</b><small>{t("years")}</small></div>
          </div>
        </div>

        <div className="mentor">
          <div className="arch">
            <div className="arch-inner">
              {mentor.photoUrl ? (
                <Image src={mentor.photoUrl} alt={mentor.name} fill sizes="(max-width: 900px) 80vw, 380px" priority />
              ) : (
                <><Silhouette /><span className="photo-note">{t("photo")}</span></>
              )}
            </div>
          </div>
          <div className="name-tag">
            <span className="ok"><Check /></span>
            <span><b>{mentor.name}</b>{mentor.name !== mentor.titleEn && <small>{locale === "ml" ? mentor.titleMl : mentor.titleEn}</small>}</span>
          </div>
          <div className="float f-live"><span className="live-dot" />{t("liveChip")}</div>
          <HeroChart demo={t("demo")} />
          <Link href="/championship" className="float f-trophy">
            <Trophy id="hero" />
            <span><b>{t("trophy")}</b><small>{t("trophySub")}</small></span>
          </Link>
        </div>
      </div>
    </section>
  );
}

const TICKS: [string, string, string, number][] = [
  ["XAU/USD", "4,128.40", "+1.42%", 1], ["BTC/USD", "96,240", "−0.35%", 0], ["EUR/USD", "1.0864", "+0.22%", 1], ["USOIL", "68.15", "−1.10%", 0],
  ["GBP/USD", "1.2731", "+0.08%", 1], ["USD/JPY", "151.62", "−0.41%", 0], ["NAS100", "20,948", "+0.64%", 1], ["ലൈവ് ക്ലാസ്", "8:30 PM IST", "", 2],
];

export function Ticker() {
  const row = TICKS.map(([s, p, c, u], i) => (
    <span className="tick" key={i}>
      <b>{s}</b><span className="num">{p}</span>
      {c && <span className={`num ${u ? "up" : "down"}`}>{u ? "▲" : "▼"} {c}</span>}
    </span>
  ));
  return <div className="ticker" aria-hidden="true"><div className="ticker-track">{row}{row}</div></div>;
}
