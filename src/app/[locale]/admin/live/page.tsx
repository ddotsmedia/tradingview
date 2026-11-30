import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { liveSessions } from "@/db/schema";
import { adminPage } from "@/lib/admin";
import { fmtIst } from "@/lib/learn";
import { deleteSession, saveSession, scheduleTwoWeeks } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Live sessions", robots: { index: false } };

const istInput = (d: Date) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 16);

export default async function AdminLive({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ edit?: string }> }) {
  const { locale } = await params;
  const { edit } = await searchParams;
  setRequestLocale(locale);
  await adminPage(locale);
  const rows = await db().select().from(liveSessions).orderBy(desc(liveSessions.startsAt)).limit(60);
  const e = rows.find((r) => r.id === Number(edit));

  return (
    <section className="page">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,3.5vw,44px)" }}>Live sessions</h1>
        <form action={scheduleTwoWeeks} style={{ marginTop: 16 }}><button className="btn btn-line">Add Mon–Fri 8:30 PM IST for the next 2 weeks</button></form>
        <form action={saveSession} className="form panel" style={{ padding: 24, marginTop: 20, maxWidth: 760 }} key={e?.id ?? "new"}>
          {e && <input type="hidden" name="id" value={e.id} />}
          <label>Title (English)<input name="titleEn" required defaultValue={e?.titleEn ?? "Live market session"} /></label>
          <label>Title (Malayalam)<input name="titleMl" required lang="ml" defaultValue={e?.titleMl ?? "ലൈവ് മാർക്കറ്റ് സെഷൻ"} /></label>
          <label>Starts at (IST)<input name="startsAt" type="datetime-local" required defaultValue={e ? istInput(e.startsAt) : ""} /></label>
          <label>YouTube live link<input name="youtubeUrl" type="url" defaultValue={e?.youtubeUrl ?? ""} /></label>
          <label>Recording link (after the session)<input name="recordingUrl" type="url" defaultValue={e?.recordingUrl ?? ""} /></label>
          <button className="btn btn-gold">{e ? "Save changes" : "Add session"}</button>
        </form>
        <div className="panel scroll" style={{ marginTop: 28, padding: 8 }}>
          <table className="table"><thead><tr><th>When (IST)</th><th>Title</th><th>Reminder</th><th>Recording</th><th /></tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id}><td className="num">{fmtIst(s.startsAt, "en")}</td><td>{s.titleEn}</td><td>{s.reminderSentAt ? "Sent" : "—"}</td><td>{s.recordingUrl ? "✓" : "—"}</td>
                <td style={{ whiteSpace: "nowrap" }}><a className="btn btn-line btn-sm" href={`?edit=${s.id}`}>Edit</a>{" "}
                  <form action={deleteSession} style={{ display: "inline" }}><input type="hidden" name="id" value={s.id} /><button className="btn btn-line btn-sm">Delete</button></form></td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
