import type { Metadata } from "next";
import { and, asc, count, countDistinct, desc, eq, gt, gte, isNotNull, lt, sql, type Column } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { auditLog, certificates, contestEntries, contests, lessonProgress, liveSessions, prices, quizAttempts, users } from "@/db/schema";
import { Link } from "@/i18n/routing";
import { adminPage } from "@/lib/admin";
import { demoDashboard } from "@/lib/admin-demo";
import { DemoBar, DemoToggle } from "@/components/admin/Demo";
import { EVENTS, istDay } from "@/lib/admin-sql";
import { Icon } from "@/components/admin/icons";
import { RANGES, fillDays, keralaDistrict, pctDelta, rangeOf } from "@/lib/admin-utils";
import { Card, Columns, Funnel, HBars, Kpi, Ring, Split } from "@/components/admin/charts";
import { LineChart } from "@/components/admin/LineChart";
import { Pill, fmt } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false } };


export default async function AdminHome({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ range?: string; demo?: string }> }) {
  const { locale } = await params;
  const sp = await searchParams;
  const range = rangeOf(sp.range);
  const demo = sp.demo === "1"; // sample-data preview: no DB reads
  setRequestLocale(locale);
  await adminPage(locale);
  const d = db();
  const days = RANGES[range];
  const now = new Date();
  const from = new Date(now.getTime() - days * 86400e3);
  const prevFrom = new Date(now.getTime() - 2 * days * 86400e3);
  const n = async (q: Promise<{ n: number }[]>) => Number((await q)[0]?.n ?? 0);
  const cur = (c: Column) => gt(c, from);
  const prev = (c: Column) => and(gt(c, prevFrom), lt(c, from));
  const passRate = (w: ReturnType<typeof cur> | ReturnType<typeof prev>) =>
    d.select({ a: count(), p: sql<number>`count(*) filter (where ${quizAttempts.passed})::int` }).from(quizAttempts).where(w);

  const load = () => Promise.all([
    n(d.select({ n: count() }).from(users)),
    n(d.select({ n: count() }).from(users).where(cur(users.createdAt))),
    n(d.select({ n: count() }).from(users).where(prev(users.createdAt))),
    n(d.select({ n: countDistinct(lessonProgress.userId) }).from(lessonProgress).where(cur(lessonProgress.completedAt))),
    n(d.select({ n: countDistinct(lessonProgress.userId) }).from(lessonProgress).where(prev(lessonProgress.completedAt))),
    n(d.select({ n: count() }).from(lessonProgress).where(cur(lessonProgress.completedAt))),
    n(d.select({ n: count() }).from(lessonProgress).where(prev(lessonProgress.completedAt))),
    n(d.select({ n: count() }).from(certificates).where(cur(certificates.issuedAt))),
    n(d.select({ n: count() }).from(certificates).where(prev(certificates.issuedAt))),
    passRate(cur(quizAttempts.at)),
    passRate(prev(quizAttempts.at)),
    d.select({ d: istDay(users.createdAt), n: count() }).from(users).where(gte(users.createdAt, from)).groupBy(sql`1`),
    d.select({ d: istDay(lessonProgress.completedAt), n: countDistinct(lessonProgress.userId) }).from(lessonProgress).where(gte(lessonProgress.completedAt, from)).groupBy(sql`1`),
    d.select({ d: users.district, n: count() }).from(users).groupBy(users.district),
    d.select({ l: users.locale, n: count() }).from(users).groupBy(users.locale),
    n(d.select({ n: countDistinct(lessonProgress.userId) }).from(lessonProgress)),
    n(d.select({ n: countDistinct(quizAttempts.userId) }).from(quizAttempts).where(eq(quizAttempts.passed, true))),
    n(d.select({ n: count() }).from(certificates)),
    d.execute(sql`select m.number as label, (select count(distinct qa.user_id)::int from quiz_attempts qa where qa.module_id = m.id and qa.passed) as value from modules m order by m.number`),
    d.select().from(users).orderBy(desc(users.createdAt)).limit(6),
    d.select().from(liveSessions).where(gt(liveSessions.startsAt, now)).orderBy(asc(liveSessions.startsAt)).limit(4),
    d.select({ l: auditLog, email: users.email }).from(auditLog).leftJoin(users, eq(users.id, auditLog.actorId)).orderBy(desc(auditLog.at)).limit(6),
    d.select().from(contests).orderBy(desc(contests.startAt)).limit(1),
    n(d.select({ n: count() }).from(contestEntries)),
    d.select({ at: sql<string | null>`max(${prices.ts})` }).from(prices).where(isNotNull(prices.ts)),
    d.execute(sql`select
      (select count(*) from users where ${istDay(sql`created_at`)} = ${istDay(sql`now() at time zone 'UTC'`)})::int as signups,
      (select count(distinct user_id) from ${EVENTS} e where ${istDay(sql`ts`)} = ${istDay(sql`now() at time zone 'UTC'`)})::int as active,
      (select count(*) from lesson_progress where ${istDay(sql`completed_at`)} = ${istDay(sql`now() at time zone 'UTC'`)})::int as lessons,
      (select count(*) from users where whatsapp_opt_in)::int as optin,
      (select count(*) from quiz_attempts)::int as qa,
      (select count(*) from quiz_attempts where passed)::int as qp`),
  ]);
  const [
    usersTotal, newCur, newPrev, activeCur, activePrev, doneCur, donePrev, certCur, certPrev,
    passCur, passPrev, signupDays, activeDays, districts, langs, started, passedAny, certsAll, perModule,
    recent, upcoming, log, contest, entries, px, todayRes,
  ] = demo ? (demoDashboard(days, now) as unknown as Awaited<ReturnType<typeof load>>) : await load();

  // merge free-text districts (Kochi → Ernakulam, Calicut → Kozhikode…); non-Kerala → Other
  const byDistrict = new Map<string, number>();
  for (const r of districts) {
    const k = keralaDistrict(r.d) ?? (r.d?.trim() ? "Other" : "Not set");
    byDistrict.set(k, (byDistrict.get(k) ?? 0) + Number(r.n));
  }
  const topDistricts = [...byDistrict].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([label, value]) => ({ label, value }));
  const signups = fillDays(signupDays, days, now);
  const active = fillDays(activeDays, days, now);
  const rate = (r: { a: number; p: number }[]) => (r[0]?.a ? Math.round((Number(r[0].p) / Number(r[0].a)) * 100) : 0);
  const pr = rate(passCur), pp = rate(passPrev);
  const ml = Number(langs.find((l) => l.l === "ml")?.n ?? 0), en = Number(langs.find((l) => l.l === "en")?.n ?? 0);
  const c = contest[0];
  const lastPx = px[0]?.at ? new Date(px[0].at) : null;
  const pxOk = !!lastPx && Date.now() - lastPx.getTime() < 10 * 60000;
  const integrations = ["EMAIL_SERVER", "AUTH_GOOGLE_ID", "BUNNY_LIBRARY_ID", "WA_TOKEN", "TWELVE_KEY"].filter((k) => !!process.env[k]).length;
  const td = (todayRes.rows[0] ?? {}) as { signups?: number; active?: number; lessons?: number; optin?: number; qa?: number; qp?: number };
  const pctOf = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
  const hour = Number(now.toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

  return (
    <div className="ad-page">
      {demo && <DemoBar href="/admin" />}
      <section className="ad-hero">
        <div className="ad-hero-t">
          <p className="ad-hero-k">{today} · IST</p>
          <h1>{greet}</h1>
          <p>Here&apos;s how Trade Route is doing today.</p>
          <div className="ad-hero-cta">
            <Link href="/admin/lessons" className="ad-hero-btn"><Icon name="lessons" size={16} />Add lesson</Link>
            <Link href="/admin/live" className="ad-hero-btn"><Icon name="live" size={16} />Schedule session</Link>
            <Link href={`/admin/analytics${demo ? "?demo=1" : ""}`} className="ad-hero-btn solid"><Icon name="studies" size={16} />Open analytics</Link>
            {!demo && <DemoToggle href="/admin?demo=1" />}
          </div>
        </div>
        <dl className="ad-hero-s">
          <div><dt>Learners</dt><dd className="num">{usersTotal}</dd></div>
          <div><dt>Joined today</dt><dd className="num">{Number(td.signups ?? 0)}</dd></div>
          <div><dt>Active today</dt><dd className="num">{Number(td.active ?? 0)}</dd></div>
          <div><dt>Lessons today</dt><dd className="num">{Number(td.lessons ?? 0)}</dd></div>
        </dl>
      </section>

      <div className="ad-head">
        <div><h2 className="ad-h2">Performance</h2><p>Compared with the previous {days} days</p></div>
        <nav className="ad-seg" aria-label="Date range">
          {(Object.keys(RANGES) as (keyof typeof RANGES)[]).map((k) => (
            <Link key={k} href={`/admin?range=${k}${demo ? "&demo=1" : ""}`} aria-current={k === range ? "true" : undefined}>{k === "7d" ? "7 days" : k === "30d" ? "30 days" : "90 days"}</Link>
          ))}
        </nav>
      </div>

      <div className="ad-kpis">
        <Kpi icon="users" label="New sign-ups" value={newCur} delta={pctDelta(newCur, newPrev)} spark={signups.map((s) => s.n)} href="/admin/users" />
        <Kpi icon="system" label="Active learners" value={activeCur} delta={pctDelta(activeCur, activePrev)} spark={active.map((s) => s.n)} hint="completed ≥1 lesson" />
        <Kpi icon="lessons" label="Lessons completed" value={doneCur} delta={pctDelta(doneCur, donePrev)} />
        <Kpi icon="quizzes" label="Quiz pass rate" value={pr} suffix="%" delta={pctDelta(pr, pp)} />
        <Kpi icon="certificates" label="Certificates issued" value={certCur} delta={pctDelta(certCur, certPrev)} href="/admin/certificates" />
      </div>

      <div className="ad-grid">
        <Card title="Growth" className="span-8" action={<span className="ad-card-sub">Per day, last {days} days</span>}>
          <LineChart labels={signups.map((s) => s.day)} series={[{ name: "Sign-ups", slot: 1, values: signups.map((s) => s.n) }, { name: "Active learners", slot: 2, values: active.map((s) => s.n) }]} />
        </Card>
        <Card title="Learner funnel" className="span-4" action={<span className="ad-card-sub">All time</span>}>
          <Funnel steps={[{ label: "Signed up", value: usersTotal }, { label: "Started a lesson", value: started }, { label: "Passed a quiz", value: passedAny }, { label: "Earned certificate", value: certsAll }]} />
        </Card>

        <Card title="Module quiz passes" className="span-8" action={<span className="ad-card-sub">Learners who passed each module, all time</span>}>
          <Columns unit="learners" items={(perModule.rows as { label: number; value: number }[]).map((r) => ({ label: String(r.label), value: Number(r.value) }))} />
        </Card>
        <Card title="Audience" className="span-4">
          <h3 className="ad-sub">Language</h3>
          <Split parts={[{ label: "Malayalam", value: ml, slot: 1 }, { label: "English", value: en, slot: 2 }]} />
          <h3 className="ad-sub" style={{ marginTop: 22 }}>Top districts</h3>
          <HBars total={usersTotal} items={topDistricts} />
        </Card>

        <Card title="Key rates" className="span-4" action={<span className="ad-card-sub">All time</span>}>
          <div className="ad-rings">
            <Ring label="Started learning" sub={`${started} of ${usersTotal}`} pct={pctOf(started, usersTotal)} />
            <Ring label="Quiz pass rate" sub={`${Number(td.qp ?? 0)} of ${Number(td.qa ?? 0)} attempts`} pct={pctOf(Number(td.qp ?? 0), Number(td.qa ?? 0))} slot={3} />
            <Ring label="Certified" sub={`${certsAll} learners`} pct={pctOf(certsAll, usersTotal)} slot={2} />
            <Ring label="WhatsApp opt-in" sub={`${Number(td.optin ?? 0)} learners`} pct={pctOf(Number(td.optin ?? 0), usersTotal)} />
          </div>
        </Card>
        <Card title="Newest sign-ups" className="span-4" action={<Link href="/admin/users" className="ad-link">All users →</Link>}>
          {recent.length === 0 ? <p className="ad-empty">No sign-ups yet.</p> : (
            <table className="ad-table"><tbody>{recent.map((u) => (
              <tr key={u.id}>
                <td><Link href={demo ? "/admin/users" : `/admin/users/${u.id}`} className="ad-person"><span className="ad-avatar sm" aria-hidden>{(u.name || u.email || "?").slice(0, 1).toUpperCase()}</span><span><b>{u.name || "—"}</b><small>{u.email}</small></span></Link></td>
                <td className="ad-muted">{u.district ?? ""}</td>
                <td className="ad-muted num" style={{ textAlign: "right", whiteSpace: "nowrap" }}>{fmt(u.createdAt).slice(5, 16)}</td>
              </tr>
            ))}</tbody></table>
          )}
        </Card>
        <Card title="Recent admin activity" className="span-4" action={<Link href="/admin/audit" className="ad-link">Audit log →</Link>}>
          {log.length === 0 ? <p className="ad-empty">No admin actions yet.</p> : (
            <ul className="ad-feed">{log.map(({ l, email }) => (
              <li key={l.id}><span className="ad-dot" aria-hidden /><span><b>{email ?? "system"}</b> {l.action} <em>{l.entity}{l.entityId && l.entity !== "user" ? ` #${l.entityId}` : ""}</em></span><time className="num">{fmt(l.at).slice(5, 16)}</time></li>
            ))}</ul>
          )}
        </Card>

        <Card title="Next live sessions" className="span-4" action={<Link href="/admin/live" className="ad-link">Schedule →</Link>}>
          {upcoming.length === 0 ? <p className="ad-empty">Nothing scheduled.</p> : (
            <ul className="ad-list">{upcoming.map((s) => <li key={s.id}><span>{s.titleEn}</span><span className="num ad-muted">{fmt(s.startsAt).slice(5, 16)}</span></li>)}</ul>
          )}
        </Card>
        <Card title="Championship" className="span-4" action={<Link href="/admin/contests" className="ad-link">Manage →</Link>}>
          {c ? (
            <dl className="ad-kv">
              <dt>Month</dt><dd>{c.month}</dd>
              <dt>Status</dt><dd><Pill tone={c.status === "open" ? "ok" : "mute"}>{c.status}</Pill></dd>
              <dt>Entries</dt><dd className="num">{entries}</dd>
              <dt>Starts</dt><dd className="num">{fmt(c.startAt).slice(0, 10)}</dd>
            </dl>
          ) : <p className="ad-empty">No contest created.</p>}
        </Card>
        <Card title="System" className="span-4" action={<Link href="/admin/system" className="ad-link">Details →</Link>}>
          <ul className="ad-list">
            <li><span>Database</span><Pill tone="ok">● Online</Pill></li>
            <li><span>Market prices</span>{pxOk ? <Pill tone="ok">● Live</Pill> : <Pill tone="warn">▲ {lastPx ? "Stale" : "No data"}</Pill>}</li>
            <li><span>Integrations</span><span className="num ad-muted">{integrations} of 5 configured</span></li>
            <li><span>Release</span><span className="num ad-muted">{(process.env.TAG ?? "local").slice(0, 7)}</span></li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
