import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { upcomingSessions, pastRecordings } from "@/lib/learn-data";
import { fmtIst } from "@/lib/learn";
import { ext } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "live" });
  return { title: t("title") };
}

export default async function Live({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, up, past] = await Promise.all([getTranslations("live"), upcomingSessions(10), pastRecordings(20)]);
  const ml = locale === "ml";
  const row = (title: string, when: Date, href: string | null, label: string) => (
    <div className="row" key={`${title}${when.getTime()}`} style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
      <span><b>{title}</b><br /><small className="num" style={{ color: "var(--muted)" }}>{fmtIst(when, locale)} IST</small></span>
      {href ? <a href={href} {...ext(href)} className="btn btn-line btn-sm">{label}</a> : <span />}
    </div>
  );
  return (
    <section className="page">
      <div className="wrap" style={{ maxWidth: 860 }}>
        <h1 style={{ fontSize: "clamp(30px,4vw,48px)" }}>{t("title")}</h1>
        <p className="lead" style={{ marginTop: 8 }}>{t("lead")}</p>
        <h2 style={{ fontSize: 24, marginTop: 36 }}>{t("upcoming")}</h2>
        <div className="panel board" style={{ marginTop: 12 }}>{up.length ? up.map((s) => row(ml ? s.titleMl : s.titleEn, s.startsAt, s.youtubeUrl, t("join"))) : <p className="note">{t("none")}</p>}</div>
        <h2 style={{ fontSize: 24, marginTop: 36 }}>{t("recordings")}</h2>
        <div className="panel board" style={{ marginTop: 12 }}>{past.length ? past.map((s) => row(ml ? s.titleMl : s.titleEn, s.startsAt, s.recordingUrl, t("watch"))) : <p className="note">{t("none")}</p>}</div>
      </div>
    </section>
  );
}
