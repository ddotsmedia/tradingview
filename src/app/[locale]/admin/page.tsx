import type { Metadata } from "next";
import { asc, count, desc, eq, gt, isNotNull, sql } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { auditLog, certificates, contestEntries, contests, lessonProgress, lessons, liveSessions, modules, quizAttempts, users } from "@/db/schema";
import { Link } from "@/i18n/routing";
import { adminPage } from "@/lib/admin";
import { dailySeries } from "@/lib/admin-utils";
import { AdminHead, Bars, Pill, Stat, fmt } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminHome({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await adminPage(locale);
  const d = db();
  const now = new Date();
  const week = new Date(Date.now() - 7 * 86400e3);
  const month = new Date(Date.now() - 30 * 86400e3);
  const n = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;

  const [usersN, newWeek, optIn, suspended, published, doneWeek, quizWeek, certsN, entriesN] = await Promise.all([
    n(d.select({ n: count() }).from(users)),
    n(d.select({ n: count() }).from(users).where(gt(users.createdAt, week))),
    n(d.select({ n: count() }).from(users).where(eq(users.whatsappOptIn, true))),
    n(d.select({ n: count() }).from(users).where(isNotNull(users.disabledAt))),
    n(d.select({ n: count() }).from(lessons).where(eq(lessons.published, true))),
    n(d.select({ n: count() }).from(lessonProgress).where(gt(lessonProgress.completedAt, week))),
    n(d.select({ n: count() }).from(quizAttempts).where(gt(quizAttempts.at, week))),
    n(d.select({ n: count() }).from(certificates)),
    n(d.select({ n: count() }).from(contestEntries)),
  ]);
  const [signups, completions, gaps, upcoming, contest, log] = await Promise.all([
    d.select({ at: users.createdAt }).from(users).where(gt(users.createdAt, month)),
    d.select({ at: lessonProgress.completedAt }).from(lessonProgress).where(gt(lessonProgress.completedAt, month)),
    d.select({
      num: modules.number,
      les: sql<number>`(select count(*)::int from lessons l where l.module_id = "modules"."id" and l.published)`,
      qs: sql<number>`(select count(*)::int from quiz_questions q where q.module_id = "modules"."id")`,
    }).from(modules).orderBy(asc(modules.number)),
    d.select().from(liveSessions).where(gt(liveSessions.startsAt, now)).orderBy(asc(liveSessions.startsAt)).limit(5),
    d.select().from(contests).orderBy(desc(contests.startAt)).limit(1),
    d.select({ l: auditLog, email: users.email }).from(auditLog).leftJoin(users, eq(users.id, auditLog.actorId)).orderBy(desc(auditLog.at)).limit(8),
  ]);
  const c = contest[0];
  const missing = gaps.filter((g) => g.les === 0 || g.qs === 0);

  return (
    <section className="page">
      <AdminHead title="Dashboard" lead="Trade Route at a glance. Times are IST." />
      <div className="adm-stats">
        <Stat label="Users" value={usersN} hint={`+${newWeek} this week`} href="/admin/users" />
        <Stat label="WhatsApp opt-in" value={optIn} hint={usersN ? `${Math.round((optIn / usersN) * 100)}% of users` : undefined} href="/admin/users?optin=1" />
        <Stat label="Published lessons" value={published} href="/admin/lessons" />
        <Stat label="Lessons done (7d)" value={doneWeek} />
        <Stat label="Quiz attempts (7d)" value={quizWeek} />
        <Stat label="Certificates" value={certsN} href="/admin/certificates" />
        <Stat label="Championship entries" value={entriesN} href="/admin/contests" />
        <Stat label="Suspended" value={suspended} href="/admin/users?status=suspended" />
      </div>

      <div className="adm-cols">
        <Bars label="Sign-ups · last 30 days" data={dailySeries(signups.map((r) => r.at), 30)} />
        <Bars label="Lessons completed · last 30 days" data={dailySeries(completions.map((r) => r.at), 30)} />
      </div>

      <div className="adm-cols">
        <div className="panel adm-card">
          <h2>Content gaps</h2>
          {missing.length === 0 ? <p className="lead">Every module has lessons and quiz questions.</p> : (
            <ul className="adm-list">{missing.map((g) => (
              <li key={g.num}><span>Module {g.num}</span><span>{g.les === 0 && <Pill tone="warn">no lessons</Pill>} {g.qs === 0 && <Pill tone="warn">no quiz</Pill>}</span></li>
            ))}</ul>
          )}
        </div>
        <div className="panel adm-card">
          <h2>Next live sessions</h2>
          {upcoming.length === 0 ? <p className="lead">Nothing scheduled. <Link href="/admin/live">Schedule sessions →</Link></p> : (
            <ul className="adm-list">{upcoming.map((s) => <li key={s.id}><span>{s.titleEn}</span><span className="num">{fmt(s.startsAt)}</span></li>)}</ul>
          )}
          {c && <p style={{ marginTop: 16, fontSize: 14 }}>Championship {c.month}: <Pill tone={c.status === "open" ? "ok" : "mute"}>{c.status}</Pill></p>}
        </div>
      </div>

      <div className="panel adm-card" style={{ marginTop: 16 }}>
        <h2 style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>Recent admin activity <Link href="/admin/audit" style={{ fontSize: 13, fontFamily: "var(--body)", fontWeight: 500 }}>View all →</Link></h2>
        <div className="scroll">
          <table className="table"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Entity</th></tr></thead>
            <tbody>{log.map(({ l, email }) => <tr key={l.id}><td className="num">{fmt(l.at)}</td><td>{email ?? "—"}</td><td>{l.action}</td><td>{l.entity} {l.entityId}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
