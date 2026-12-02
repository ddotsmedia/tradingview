import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { studies } from "@/db/schema";
import { adminPage } from "@/lib/admin";
import { deleteStudy, saveStudy, toggleStudy } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Market studies", robots: { index: false } };

export default async function AdminStudies({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ edit?: string }> }) {
  const { locale } = await params;
  const { edit } = await searchParams;
  setRequestLocale(locale);
  await adminPage(locale);
  const rows = await db().select().from(studies).orderBy(desc(studies.publishedAt)).limit(40);
  const e = rows.find((r) => r.id === Number(edit));
  const lv = (k: string) => e?.levels.find((l) => l.k === k)?.v ?? "";

  return (
    <section className="page">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,3.5vw,44px)" }}>Market studies</h1>
        <p className="lead" style={{ marginTop: 8 }}>The newest post per symbol replaces the sample cards on the home and Markets pages. Educational structure only: no buy or sell calls.</p>
        <form action={saveStudy} className="form panel" style={{ padding: 24, marginTop: 24, maxWidth: 760 }} key={e?.id ?? "new"}>
          {e && <input type="hidden" name="id" value={e.id} />}
          <label>Symbol<input name="symbol" required placeholder="XAU/USD" defaultValue={e?.symbol} /></label>
          <label>Bias<select name="bias" defaultValue={e?.bias ?? "bull"}><option value="bull">Bullish</option><option value="bear">Bearish</option><option value="flat">Ranging</option></select></label>
          <label>Price<input name="price" required defaultValue={e?.price} /></label>
          <label>Change %<input name="changePct" type="number" step="0.01" defaultValue={e ? Number(e.changePct) : 0} /></label>
          <label>Resistance<input name="resistance" defaultValue={lv("resistance")} /></label>
          <label>Support<input name="support" defaultValue={lv("support")} /></label>
          <label>Watch zone<input name="watch" defaultValue={lv("watch")} /></label>
          <label>Note (English)<textarea name="noteEn" required defaultValue={e?.noteEn} /></label>
          <label>Note (Malayalam)<textarea name="noteMl" required lang="ml" defaultValue={e?.noteMl} /></label>
          <div style={{ display: "flex", gap: 8 }}><button className="btn btn-gold">{e ? "Save changes" : "Publish study"}</button>{e && <a className="btn btn-line" href="?">Cancel</a>}</div>
        </form>
        <div className="panel scroll" style={{ marginTop: 28, padding: 8 }}>
          <table className="table"><thead><tr><th>Posted</th><th>Symbol</th><th>Bias</th><th>Price</th><th>Live</th><th /></tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id}><td className="num">{s.publishedAt.toISOString().slice(0, 16).replace("T", " ")}</td><td>{s.symbol}</td><td>{s.bias}</td><td className="num">{s.price}</td><td>{s.published ? "Yes" : "No"}</td>
                <td style={{ whiteSpace: "nowrap" }}><a className="btn btn-line btn-sm" href={`?edit=${s.id}`}>Edit</a>{" "}<form action={toggleStudy} className="adm-inline"><input type="hidden" name="id" value={s.id} /><button className="btn btn-line btn-sm">{s.published ? "Unpublish" : "Publish"}</button></form>{" "}<form action={deleteStudy} className="adm-inline"><input type="hidden" name="id" value={s.id} /><button className="btn btn-line btn-sm">Delete</button></form></td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
