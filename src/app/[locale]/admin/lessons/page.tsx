import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { lessons, modules } from "@/db/schema";
import { adminPage } from "@/lib/admin";
import { deleteLesson, saveLesson } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Lessons", robots: { index: false } };

export default async function AdminLessons({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ edit?: string }> }) {
  const { locale } = await params;
  const { edit } = await searchParams;
  setRequestLocale(locale);
  await adminPage(locale);
  const rows = await db().select({ l: lessons, n: modules.number }).from(lessons).innerJoin(modules, eq(modules.id, lessons.moduleId)).orderBy(asc(modules.number), asc(lessons.sort), asc(lessons.id));
  const e = rows.find((r) => r.l.id === Number(edit));

  return (
    <section className="page">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,3.5vw,44px)" }}>Lessons</h1>
        <p className="lead" style={{ marginTop: 8 }}>Video ID = Bunny Stream video GUID, or a full YouTube URL.</p>
        <form action={saveLesson} className="form panel" style={{ padding: 24, marginTop: 24, maxWidth: 760 }} key={e?.l.id ?? "new"}>
          {e && <input type="hidden" name="id" value={e.l.id} />}
          <label>Module (1–11)<input name="module" type="number" min={1} max={11} required defaultValue={e?.n ?? 1} /></label>
          <label>Order<input name="sort" type="number" min={0} defaultValue={e?.l.sort ?? 0} /></label>
          <label>Title (English)<input name="titleEn" required defaultValue={e?.l.titleEn} /></label>
          <label>Title (Malayalam)<input name="titleMl" required lang="ml" defaultValue={e?.l.titleMl} /></label>
          <label>Video ID or YouTube URL<input name="videoId" defaultValue={e?.l.videoId ?? ""} /></label>
          <label>Duration (minutes)<input name="durationMin" type="number" min={0} defaultValue={e ? Math.round(e.l.durationS / 60) : 0} /></label>
          <label>Notes (English)<textarea name="notesEn" defaultValue={e?.l.notesEn ?? ""} /></label>
          <label>Notes (Malayalam)<textarea name="notesMl" lang="ml" defaultValue={e?.l.notesMl ?? ""} /></label>
          <label style={{ display: "flex", gap: 10, alignItems: "center" }}><input type="checkbox" name="published" defaultChecked={e?.l.published ?? true} style={{ minHeight: 0, width: 20, height: 20 }} />Published</label>
          <button className="btn btn-gold">{e ? "Save changes" : "Add lesson"}</button>
        </form>
        <div className="panel scroll" style={{ marginTop: 28, padding: 8 }}>
          <table className="table"><thead><tr><th>Module</th><th>#</th><th>Title</th><th>Video</th><th>Published</th><th /></tr></thead>
            <tbody>{rows.map(({ l, n }) => (
              <tr key={l.id}><td>{n}</td><td>{l.sort}</td><td>{l.titleEn}<br /><small lang="ml">{l.titleMl}</small></td><td>{l.videoId ? "✓" : "—"}</td><td>{l.published ? "Yes" : "No"}</td>
                <td style={{ whiteSpace: "nowrap" }}><a className="btn btn-line btn-sm" href={`?edit=${l.id}`}>Edit</a>{" "}
                  <form action={deleteLesson} style={{ display: "inline" }}><input type="hidden" name="id" value={l.id} /><button className="btn btn-line btn-sm">Delete</button></form></td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
