import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { studies } from "@/db/schema";
import { adminPage } from "@/lib/admin";
import { saveStudy, toggleStudy } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Market studies", robots: { index: false } };

export default async function AdminStudies({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await adminPage(locale);
  const rows = await db().select().from(studies).orderBy(desc(studies.publishedAt)).limit(40);

  return (
    <section className="page">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,3.5vw,44px)" }}>Market studies</h1>
        <p className="lead" style={{ marginTop: 8 }}>The newest post per symbol replaces the sample cards on the home and Markets pages. Educational structure only: no buy or sell calls.</p>
        <form action={saveStudy} className="form panel" style={{ padding: 24, marginTop: 24, maxWidth: 760 }}>
          <label>Symbol<input name="symbol" required placeholder="XAU/USD" /></label>
          <label>Bias<select name="bias"><option value="bull">Bullish</option><option value="bear">Bearish</option><option value="flat">Ranging</option></select></label>
          <label>Price<input name="price" required /></label>
          <label>Change %<input name="changePct" type="number" step="0.01" defaultValue={0} /></label>
          <label>Resistance<input name="resistance" /></label>
          <label>Support<input name="support" /></label>
          <label>Watch zone<input name="watch" /></label>
          <label>Note (English)<textarea name="noteEn" required /></label>
          <label>Note (Malayalam)<textarea name="noteMl" required lang="ml" /></label>
          <button className="btn btn-gold">Publish study</button>
        </form>
        <div className="panel scroll" style={{ marginTop: 28, padding: 8 }}>
          <table className="table"><thead><tr><th>Posted</th><th>Symbol</th><th>Bias</th><th>Price</th><th>Live</th><th /></tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id}><td className="num">{s.publishedAt.toISOString().slice(0, 16).replace("T", " ")}</td><td>{s.symbol}</td><td>{s.bias}</td><td className="num">{s.price}</td><td>{s.published ? "Yes" : "No"}</td>
                <td><form action={toggleStudy}><input type="hidden" name="id" value={s.id} /><button className="btn btn-line btn-sm">{s.published ? "Unpublish" : "Publish"}</button></form></td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
