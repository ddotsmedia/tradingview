import type { Metadata } from "next";
import { count, desc, eq, gt } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { auditLog, brokerAccounts, contestEntries, lessonProgress, lessons, quizAttempts, users } from "@/db/schema";
import { adminPage } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminHome({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await adminPage(locale);
  const week = new Date(Date.now() - 7 * 86400e3);
  const c = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
  const stats = [
    ["Users", await c(db().select({ n: count() }).from(users))],
    ["New users (7 days)", await c(db().select({ n: count() }).from(users).where(gt(users.createdAt, week)))],
    ["Published lessons", await c(db().select({ n: count() }).from(lessons).where(eq(lessons.published, true)))],
    ["Lessons completed (7 days)", await c(db().select({ n: count() }).from(lessonProgress).where(gt(lessonProgress.completedAt, week)))],
    ["Quiz attempts (7 days)", await c(db().select({ n: count() }).from(quizAttempts).where(gt(quizAttempts.at, week)))],
    ["Championship entries", await c(db().select({ n: count() }).from(contestEntries))],
    ["Broker accounts linked", await c(db().select({ n: count() }).from(brokerAccounts))],
  ] as const;
  const log = await db().select().from(auditLog).orderBy(desc(auditLog.at)).limit(15);

  return (
    <section className="page">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,3.5vw,44px)" }}>Admin overview</h1>
        <div className="risk-grid" style={{ marginTop: 24 }}>
          {stats.map(([k, v]) => <div className="panel" key={k}><p>{k}</p><h3 className="num" style={{ fontSize: 30, marginTop: 6 }}>{v}</h3></div>)}
        </div>
        <h2 style={{ fontSize: 22, marginTop: 36 }}>Recent admin actions</h2>
        <div className="panel scroll" style={{ marginTop: 12, padding: 8 }}>
          <table className="table"><thead><tr><th>When</th><th>Action</th><th>Entity</th><th>ID</th></tr></thead>
            <tbody>{log.map((l) => <tr key={l.id}><td className="num">{l.at.toISOString().slice(0, 16).replace("T", " ")}</td><td>{l.action}</td><td>{l.entity}</td><td>{l.entityId}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
