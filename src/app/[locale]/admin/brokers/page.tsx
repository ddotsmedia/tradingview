import type { Metadata } from "next";
import { desc, eq, sql } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { brokerAccounts, commissionReports, users } from "@/db/schema";
import { adminPage } from "@/lib/admin";
import { flags } from "@/lib/flags";
import { importReport, setBrokerStatus } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Brokers", robots: { index: false } };

export default async function AdminBrokers({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);
  await adminPage(locale);
  const accounts = await db().select({ a: brokerAccounts, email: users.email }).from(brokerAccounts).innerJoin(users, eq(users.id, brokerAccounts.userId)).orderBy(desc(brokerAccounts.createdAt)).limit(200);
  const totals = await db().select({ period: commissionReports.period, broker: commissionReports.broker, lots: sql<string>`sum(${commissionReports.lots})`, usd: sql<string>`sum(${commissionReports.commissionUsd})`, unmatched: sql<number>`count(*) filter (where ${commissionReports.brokerAccountId} is null)` })
    .from(commissionReports).groupBy(commissionReports.period, commissionReports.broker).orderBy(desc(commissionReports.period)).limit(24);

  return (
    <section className="page">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,3.5vw,44px)" }}>Broker referrals</h1>
        <p className="lead" style={{ marginTop: 8 }}>Public broker pages are {flags().brokers ? "ON" : "OFF"} (FEATURE_BROKERS). Keep off until the legal opinion is in.</p>
        {sp.imported && <p className="flash" style={{ marginTop: 12 }}>Imported {sp.imported} rows · matched {sp.matched} · skipped lines {sp.errors}</p>}

        <form action={importReport} className="form panel" style={{ padding: 22, marginTop: 20, maxWidth: 640 }}>
          <label>Commission report CSV (broker,account_id,period,lots,commission_usd)<input type="file" name="file" accept=".csv,text/csv" required /></label>
          <button className="btn btn-gold">Import</button>
        </form>

        <h2 style={{ fontSize: 22, marginTop: 32 }}>Commission by month</h2>
        <div className="panel scroll" style={{ marginTop: 12, padding: 8 }}>
          <table className="table num"><thead><tr><th>Month</th><th>Broker</th><th>Lots</th><th>USD</th><th>Unmatched rows</th></tr></thead>
            <tbody>{totals.map((t) => <tr key={`${t.period}${t.broker}`}><td>{t.period}</td><td>{t.broker}</td><td>{Number(t.lots).toFixed(2)}</td><td>{Number(t.usd).toFixed(2)}</td><td>{t.unmatched}</td></tr>)}</tbody>
          </table>
        </div>

        <h2 style={{ fontSize: 22, marginTop: 32 }}>Linked accounts</h2>
        <div className="panel scroll" style={{ marginTop: 12, padding: 8 }}>
          <table className="table"><thead><tr><th>Date</th><th>User</th><th>Broker</th><th>Account</th><th>Status</th></tr></thead>
            <tbody>{accounts.map(({ a, email }) => (
              <tr key={a.id}><td className="num">{a.createdAt.toISOString().slice(0, 10)}</td><td>{email}</td><td>{a.broker}</td><td className="num">{a.accountId}</td>
                <td><form action={setBrokerStatus} style={{ display: "flex", gap: 6 }}><input type="hidden" name="id" value={a.id} />
                  <select name="status" defaultValue={a.status} style={{ minHeight: 36 }}><option>pending</option><option>verified</option><option>rejected</option></select><button className="btn btn-line btn-sm">Set</button></form></td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
