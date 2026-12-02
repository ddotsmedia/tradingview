import type { Metadata } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { contestEntries, contests, users } from "@/db/schema";
import { ExportLink } from "@/components/admin/ui";
import { adminPage } from "@/lib/admin";
import { flags } from "@/lib/flags";
import { createContest, markPaid, rankNow, setContestStatus, toggleFlag } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Championship", robots: { index: false } };

export default async function AdminContests({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ c?: string }> }) {
  const { locale } = await params;
  const { c } = await searchParams;
  setRequestLocale(locale);
  await adminPage(locale);
  const all = await db().select().from(contests).orderBy(desc(contests.startAt));
  const sel = all.find((x) => x.id === Number(c)) ?? all[0];
  const entries = sel ? await db().select({ e: contestEntries, email: users.email, name: users.name }).from(contestEntries).innerJoin(users, eq(users.id, contestEntries.userId)).where(eq(contestEntries.contestId, sel.id)).orderBy(asc(contestEntries.rank)).limit(200) : [];

  return (
    <section className="page">
      <div className="wrap">
        <div className="adm-head" style={{ marginBottom: 0 }}><h1>Championship</h1><ExportLink href="/api/admin/export/entries">Export entries CSV</ExportLink></div>
        <p className="lead" style={{ marginTop: 8 }}>Paper trading. Join button is {flags().championshipJoin ? "ON" : "OFF"} (FEATURE_CHAMPIONSHIP_JOIN). Flow: draft → open → frozen (final ranks + prizes) → paid.</p>
        <form action={createContest} className="form" style={{ marginTop: 18, display: "flex", gap: 10, flexWrap: "wrap", maxWidth: 640 }}>
          <input name="month" placeholder="2027-02" required pattern="\d{4}-\d{2}" style={{ width: 140 }} />
          <input name="startBalance" type="number" defaultValue={10000} style={{ width: 140 }} />
          <button className="btn btn-line">Create month</button>
        </form>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 18 }}>
          {all.map((x) => <a key={x.id} href={`?c=${x.id}`} className={`btn btn-sm ${x.id === sel?.id ? "btn-gold" : "btn-line"}`}>{x.month} · {x.status}</a>)}
        </div>
        {sel && (
          <>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 18 }}>
              {(["open", "frozen", "paid", "draft"] as const).filter((s) => s !== sel.status).map((s) => (
                <form key={s} action={setContestStatus}><input type="hidden" name="id" value={sel.id} /><input type="hidden" name="status" value={s} /><button className="btn btn-line btn-sm">Set {s}</button></form>
              ))}
              <form action={rankNow}><input type="hidden" name="id" value={sel.id} /><button className="btn btn-line btn-sm">Recalculate ranks</button></form>
            </div>
            <p className="note">Start {sel.startAt.toISOString()} · End {sel.endAt.toISOString()} · Balance ${sel.startBalance} · Ranked {sel.rankedAt?.toISOString() ?? "never"}</p>
            <div className="panel scroll" style={{ marginTop: 16, padding: 8 }}>
              <table className="table num"><thead><tr><th>Rank</th><th>Trader</th><th>Equity</th><th>Return</th><th>Prize</th><th>KYC</th><th>Payout</th><th /></tr></thead>
                <tbody>{entries.map(({ e, email, name }) => (
                  <tr key={e.id}><td>{e.rank ?? "—"}{e.flagged ? " ⚑" : ""}</td><td>{name}<br /><small>{email}</small></td><td>{e.equity}</td><td>{Number(e.returnPct).toFixed(2)}%</td><td>{e.prizeUsd ? `$${e.prizeUsd}` : ""}</td>
                    <td>{e.kycPan ? <>{e.kycName}<br /><small>{e.kycPan} · {e.kycUpi}</small></> : "—"}</td>
                    <td>{e.payoutRef ?? (e.prizeUsd ? <form action={markPaid} style={{ display: "flex", gap: 6 }}><input type="hidden" name="id" value={e.id} /><input name="ref" placeholder="UTR / ref" required style={{ minHeight: 36, width: 120 }} /><button className="btn btn-line btn-sm">Paid</button></form> : "")}</td>
                    <td><form action={toggleFlag}><input type="hidden" name="id" value={e.id} /><button className="btn btn-line btn-sm">{e.flagged ? "Unflag" : "Flag"}</button></form></td></tr>
                ))}</tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
