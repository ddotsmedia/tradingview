import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, asc, count, desc, eq, gt, sql } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { auditLog, brokerAccounts, certificates, contestEntries, contests, modules, quizAttempts, sessions, users } from "@/db/schema";
import { Link } from "@/i18n/routing";
import { auth } from "@/auth";
import { adminPage } from "@/lib/admin";
import { AdminHead, Pill, fmt } from "@/components/admin/ui";
import { setRole } from "../../actions";
import { deleteUser, setSuspended, signOutEverywhere, updateProfile } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · User", robots: { index: false } };

export default async function AdminUser({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await adminPage(locale);
  const d = db();
  const [u] = await d.select().from(users).where(eq(users.id, id));
  if (!u) notFound();
  const self = (await auth())?.user?.id === u.id; // no suspend/delete on your own account

  const [progress, attempts, cert, entries, brokers, [{ n: live }], log] = await Promise.all([
    d.select({
      num: modules.number,
      // explicit "modules"."id": drizzle renders ${modules.id} unqualified, which binds to the inner table's id
      total: sql<number>`(select count(*)::int from lessons l where l.module_id = "modules"."id" and l.published)`,
      done: sql<number>`(select count(*)::int from lesson_progress lp join lessons l on l.id = lp.lesson_id where l.module_id = "modules"."id" and lp.user_id = ${id})`,
      passed: sql<boolean>`exists(select 1 from quiz_attempts qa where qa.module_id = "modules"."id" and qa.user_id = ${id} and qa.passed)`,
    }).from(modules).orderBy(asc(modules.number)),
    d.select({ a: quizAttempts, num: modules.number }).from(quizAttempts).innerJoin(modules, eq(modules.id, quizAttempts.moduleId)).where(eq(quizAttempts.userId, id)).orderBy(desc(quizAttempts.at)).limit(15),
    d.select().from(certificates).where(eq(certificates.userId, id)),
    d.select({ e: contestEntries, month: contests.month }).from(contestEntries).innerJoin(contests, eq(contests.id, contestEntries.contestId)).where(eq(contestEntries.userId, id)).orderBy(desc(contests.month)),
    d.select().from(brokerAccounts).where(eq(brokerAccounts.userId, id)),
    d.select({ n: count() }).from(sessions).where(and(eq(sessions.userId, id), gt(sessions.expires, new Date()))),
    d.select({ l: auditLog, email: users.email }).from(auditLog).leftJoin(users, eq(users.id, auditLog.actorId)).where(and(eq(auditLog.entity, "user"), eq(auditLog.entityId, id))).orderBy(desc(auditLog.at)).limit(10),
  ]);
  const doneTotal = progress.reduce((a, p) => a + p.done, 0);
  const lessonTotal = progress.reduce((a, p) => a + p.total, 0);
  const hid = <input type="hidden" name="userId" value={u.id} />;

  return (
    <section className="page">
      <p style={{ fontSize: 14 }}><Link href="/admin/users">← Users</Link></p>
      <AdminHead
        title={u.name || u.email || "User"}
        lead={<>{u.email} · joined {fmt(u.createdAt)} · <Pill tone={u.role === "admin" ? "warn" : "mute"}>{u.role}</Pill> {u.disabledAt ? <Pill tone="bad">suspended {fmt(u.disabledAt).slice(0, 10)}</Pill> : <Pill tone="ok">active</Pill>}</>}
      />

      <div className="adm-cols">
        <form action={updateProfile} className="form panel adm-form" key={u.id}>
          {hid}
          <label>Name<input name="name" defaultValue={u.name ?? ""} /></label>
          <label>WhatsApp number<input name="phone" defaultValue={u.phone ?? ""} inputMode="tel" /></label>
          <label>District<input name="district" defaultValue={u.district ?? ""} /></label>
          <label>Language<select name="locale" defaultValue={u.locale}><option value="ml">Malayalam</option><option value="en">English</option></select></label>
          <label className="adm-check full"><input type="checkbox" name="whatsappOptIn" defaultChecked={u.whatsappOptIn} />WhatsApp reminders opt-in</label>
          <button className="btn btn-gold btn-sm full">Save profile</button>
        </form>

        <div className="panel adm-card">
          <h2>Account</h2>
          <dl className="adm-kv">
            <dt>Email verified</dt><dd>{fmt(u.emailVerified)}</dd>
            <dt>Active sessions</dt><dd className="num">{live}</dd>
            <dt>Progress</dt><dd className="num">{doneTotal}/{lessonTotal} lessons</dd>
            <dt>Certificate</dt><dd>{cert[0] ? <Link href={`/verify/${cert[0].code}`}>{cert[0].code}</Link> : "—"}</dd>
          </dl>
          <div style={{ display: "grid", gap: 10, marginTop: 18 }}>
            <form action={setRole} style={{ display: "flex", gap: 8 }}>{hid}
              <select name="role" defaultValue={u.role} style={{ minHeight: 40, flex: 1 }}><option>student</option><option>mentor</option><option>admin</option></select>
              <button className="btn btn-line btn-sm">Set role</button></form>
            {!self && <form action={setSuspended} style={{ display: "flex", gap: 8 }}>{hid}<input type="hidden" name="on" value={u.disabledAt ? "0" : "1"} />
              <button className={`btn btn-line btn-sm ${u.disabledAt ? "" : "adm-danger"}`}>{u.disabledAt ? "Restore access" : "Suspend (blocks sign-in)"}</button>
            </form>}
            <form action={signOutEverywhere}>{hid}<button className="btn btn-line btn-sm">Sign out everywhere</button></form>
          </div>
        </div>
      </div>

      <div className="adm-cols">
        <div className="panel adm-card">
          <h2>Course progress</h2>
          <div className="scroll"><table className="table"><thead><tr><th>Module</th><th>Lessons</th><th>Quiz</th></tr></thead>
            <tbody>{progress.map((p) => <tr key={p.num}><td>{p.num}</td><td className="num">{p.done}/{p.total}</td><td>{p.passed ? <Pill tone="ok">passed</Pill> : "—"}</td></tr>)}</tbody>
          </table></div>
        </div>
        <div className="panel adm-card">
          <h2>Quiz attempts</h2>
          {attempts.length === 0 ? <p className="lead">None yet.</p> : (
            <div className="scroll"><table className="table"><thead><tr><th>When</th><th>Module</th><th>Score</th></tr></thead>
              <tbody>{attempts.map(({ a, num }) => <tr key={a.id}><td className="num">{fmt(a.at)}</td><td>{num}</td><td className="num">{a.scorePct}% {a.passed ? <Pill tone="ok">pass</Pill> : <Pill tone="bad">fail</Pill>}</td></tr>)}</tbody>
            </table></div>
          )}
        </div>
      </div>

      <div className="adm-cols">
        <div className="panel adm-card">
          <h2>Championship</h2>
          {entries.length === 0 ? <p className="lead">No entries.</p> : (
            <div className="scroll"><table className="table"><thead><tr><th>Month</th><th>Return</th><th>Rank</th><th>Prize</th><th>KYC</th></tr></thead>
              <tbody>{entries.map(({ e, month }) => <tr key={e.id}><td>{month}</td><td className="num">{Number(e.returnPct).toFixed(2)}%</td><td className="num">{e.rank ?? "—"}{e.flagged && <> <Pill tone="bad">flagged</Pill></>}</td><td className="num">${e.prizeUsd}</td><td>{e.kycName ? <Pill tone="ok">on file</Pill> : "—"}</td></tr>)}</tbody>
            </table></div>
          )}
          {brokers.length > 0 && <p style={{ marginTop: 12, fontSize: 14 }}>Broker accounts: {brokers.map((b) => `${b.broker} ${b.accountId} (${b.status})`).join(", ")}</p>}
        </div>
        <div className="panel adm-card">
          <h2>Admin history</h2>
          {log.length === 0 ? <p className="lead">No admin actions on this user.</p> : (
            <ul className="adm-list">{log.map(({ l, email }) => <li key={l.id}><span>{l.action} <small>by {email ?? "—"}</small></span><span className="num">{fmt(l.at)}</span></li>)}</ul>
          )}
        </div>
      </div>

      {!self && <details className="panel adm-card" style={{ marginTop: 16 }}>
        <summary style={{ cursor: "pointer", fontWeight: 600, color: "var(--bear)" }}>Delete user permanently</summary>
        <p className="lead" style={{ margin: "10px 0" }}>Removes the account, progress, quiz attempts, certificate and championship entries. Use for data-deletion requests. Cannot be undone.</p>
        <form action={deleteUser} className="form" style={{ display: "flex", gap: 8, maxWidth: 560 }}>{hid}<input type="hidden" name="locale" value={locale} />
          <input name="confirm" placeholder={`Type ${u.email ?? "the email"} to confirm`} required style={{ flex: 1 }} autoComplete="off" />
          <button className="btn btn-line btn-sm adm-danger">Delete</button></form>
      </details>}
    </section>
  );
}
