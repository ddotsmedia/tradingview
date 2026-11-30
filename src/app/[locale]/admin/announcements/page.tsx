import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/routing";
import { requireAdmin } from "@/auth";
import { db } from "@/db";
import { announcements } from "@/db/schema";
import { createAnnouncement, deleteAnnouncement, toggleAnnouncement } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Announcements", robots: { index: false } };

export default async function AdminAnnouncements({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const admin = await requireAdmin().catch(() => null);
  if (!admin) redirect({ href: "/login", locale });

  const t = await getTranslations("admin");
  const rows = await db().select().from(announcements).orderBy(asc(announcements.placement), asc(announcements.sort));

  return (
    <section className="page">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,3.5vw,44px)" }}>{t("title")}</h1>
        <p className="lead" style={{ marginTop: 8 }}>{t("lead")}</p>

        <form action={createAnnouncement} className="form panel" style={{ padding: 24, marginTop: 28, maxWidth: 640 }}>
          <label>{t("textEn")}<input name="textEn" required maxLength={160} /></label>
          <label>{t("textMl")}<input name="textMl" required maxLength={200} lang="ml" /></label>
          <label>{t("link")}<input name="link" defaultValue="/championship" required /></label>
          <label>{t("placement")}<select name="placement" defaultValue="bar"><option value="bar">bar</option><option value="badge">badge</option><option value="ribbon">ribbon</option></select></label>
          <label>{t("sort")}<input name="sort" type="number" min={0} max={999} defaultValue={0} /></label>
          <button className="btn btn-gold">{t("add")}</button>
        </form>

        <div className="panel scroll" style={{ marginTop: 28, padding: 8 }}>
          <table className="table">
            <thead><tr><th>{t("placement")}</th><th>{t("textEn")}</th><th>{t("textMl")}</th><th>{t("link")}</th><th>{t("active")}</th><th /></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>{a.placement} · {a.sort}</td>
                  <td>{a.textEn}</td>
                  <td lang="ml">{a.textMl}</td>
                  <td>{a.link}</td>
                  <td>{a.active ? t("on") : t("off")}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <form action={toggleAnnouncement} style={{ display: "inline" }}><input type="hidden" name="id" value={a.id} /><button className="btn btn-line btn-sm">{t("toggle")}</button></form>{" "}
                    <form action={deleteAnnouncement} style={{ display: "inline" }}><input type="hidden" name="id" value={a.id} /><button className="btn btn-line btn-sm">{t("delete")}</button></form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
