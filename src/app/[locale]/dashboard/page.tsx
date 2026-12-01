import { metaTitle } from "@/lib/meta";
import { eq } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/routing";
import { db } from "@/db";
import { certificates, users } from "@/db/schema";
import { currentUser } from "@/lib/session";
import { getProgress, upcomingSessions } from "@/lib/learn-data";
import { fmtIst } from "@/lib/learn";
import { saveProfile } from "./actions";

export const dynamic = "force-dynamic";
export const generateMetadata = metaTitle("dashboard", { robots: { index: false } });

export default async function Dashboard({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { locale } = await params;
  const { saved } = await searchParams;
  setRequestLocale(locale);
  const user = await currentUser();
  if (!user) redirect({ href: "/login", locale });
  const uid = user!.id;
  const [t, tc, progress, sessions, [me], [cert]] = await Promise.all([
    getTranslations("dash"), getTranslations("courses"), getProgress(uid), upcomingSessions(1),
    db().select().from(users).where(eq(users.id, uid)), db().select().from(certificates).where(eq(certificates.userId, uid)),
  ]);
  const mods = Object.entries(progress).map(([n, m]) => ({ n: Number(n), ...m }));
  const complete = mods.filter((m) => m.complete).length;
  const nextMod = mods.find((m) => !m.complete && m.lessons > 0) ?? mods.find((m) => !m.complete);
  const s = sessions[0];

  return (
    <section className="page">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(30px,4vw,48px)" }}>{t("title")}</h1>
        <p className="lead" style={{ marginTop: 8 }}>{t("modulesDone", { n: complete })}</p>
        <div className="lvls" style={{ maxWidth: 520, marginTop: 14 }}><div>{complete}/11<i style={{ ["--w" as string]: `${Math.round((complete / 11) * 100)}%` }} /></div></div>

        <div className="free-grid" style={{ marginTop: 32 }}>
          <div className="panel free-card">
            <h3>{t("continue")}</h3>
            {nextMod ? <><p>{tc(`m${nextMod.n}`)}</p><Link href={`/courses/${nextMod.n}`} className="btn btn-gold btn-sm">→</Link></> : <p>✓</p>}
          </div>
          <div className="panel free-card">
            <h3>{t("nextLive")}</h3>
            {s ? <><p>{locale === "ml" ? s.titleMl : s.titleEn}</p><p className="num">{fmtIst(s.startsAt, locale)} IST</p><Link href="/live" className="btn btn-line btn-sm">→</Link></> : <p>{t("noLive")}</p>}
          </div>
          <div className="panel free-card">
            <h3>{t("certificate")}</h3>
            {cert ? <><p>{t("certReady")}</p><Link href={`/certificate/${cert.code}`} className="btn btn-gold btn-sm">{t("viewCert")}</Link></> : <p>{t("certNotYet")}</p>}
          </div>
        </div>

        <h2 style={{ fontSize: 26, marginTop: 48 }}>{t("profile")}</h2>
        {saved && <p className="flash" style={{ marginTop: 12, maxWidth: 520 }}>{t("saved")}</p>}
        <form action={saveProfile} className="form" style={{ marginTop: 16 }}>
          <input type="hidden" name="locale" value={locale} />
          <label>{t("name")}<input name="name" defaultValue={me?.name ?? ""} maxLength={80} /></label>
          <label>{t("phone")}<input name="phone" type="tel" defaultValue={me?.phone ?? ""} placeholder="+91 98xxxxxxxx" maxLength={20} /></label>
          <label>{t("district")}<input name="district" defaultValue={me?.district ?? ""} maxLength={40} /></label>
          <label style={{ display: "flex", gap: 10, alignItems: "center" }}><input type="checkbox" name="optIn" defaultChecked={me?.whatsappOptIn} style={{ minHeight: 0, width: 20, height: 20 }} />{t("optIn")}</label>
          <button className="btn btn-gold">{t("save")}</button>
        </form>
      </div>
    </section>
  );
}
