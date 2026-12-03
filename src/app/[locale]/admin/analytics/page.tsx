import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { Link } from "@/i18n/routing";
import { adminPage } from "@/lib/admin";
import { demoAnalytics } from "@/lib/admin-demo";
import { DemoBar, DemoToggle } from "@/components/admin/Demo";
import { EVENTS, ist } from "@/lib/admin-sql";
import { RANGES, cohortMatrix, keralaDistrict, rangeOf, ratio } from "@/lib/admin-utils";
import { mask } from "@/lib/paper-data";
import { Card, Columns } from "@/components/admin/charts";
import { Cohorts, KeralaMap, Meter, WeekHourHeat } from "@/components/admin/analytics";
import { Icon } from "@/components/admin/icons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Analytics", robots: { index: false } };

const WEEKS = 8;
type R = Record<string, unknown>;
const rows = async <T extends R>(q: ReturnType<typeof sql>) => (await db().execute(q)).rows as T[];
const num = (v: unknown) => Number(v ?? 0);

export default async function AdminAnalytics({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ range?: string; demo?: string }> }) {
  const { locale } = await params;
  const sp = await searchParams;
  const range = rangeOf(sp.range);
  const demo = sp.demo === "1"; // sample-data preview: no DB reads
  setRequestLocale(locale);
  await adminPage(locale);
  const days = RANGES[range];
  const from = new Date(Date.now() - days * 86400e3);
  const cohortFrom = new Date(Date.now() - WEEKS * 7 * 86400e3);

  const load = () => Promise.all([
    rows<R>(sql`select
      (select count(distinct user_id) from ${EVENTS} e where ts > now() at time zone 'UTC' - interval '1 day') as dau,
      (select count(distinct user_id) from ${EVENTS} e where ts > now() at time zone 'UTC' - interval '7 days') as wau,
      (select count(distinct user_id) from ${EVENTS} e where ts > now() at time zone 'UTC' - interval '30 days') as mau,
      (select count(*) from lesson_progress where completed_at > ${from}) as lessons,
      (select count(distinct user_id) from lesson_progress where completed_at > ${from}) as learners,
      (select percentile_cont(0.5) within group (order by extract(epoch from c.issued_at - u.created_at) / 86400) from certificates c join users u on u.id = c.user_id) as cert_days,
      (select count(*) from users where whatsapp_opt_in) as optin,
      (select count(*) from users) as users`),
    rows<{ dow: number; h: number; n: number }>(sql`select extract(isodow from ${ist(sql`ts`)})::int as dow, extract(hour from ${ist(sql`ts`)})::int as h, count(*)::int as n from ${EVENTS} e where ts > ${from} group by 1, 2`),
    rows<{ cohort: string; n: number }>(sql`select to_char(date_trunc('week', ${ist(sql`created_at`)})::date, 'YYYY-MM-DD') as cohort, count(*)::int as n from users where created_at > ${cohortFrom} group by 1`),
    rows<{ cohort: string; wk: number; n: number }>(sql`
      select to_char(date_trunc('week', ${ist(sql`u.created_at`)})::date, 'YYYY-MM-DD') as cohort,
             floor(extract(epoch from (e.ts - u.created_at)) / 604800)::int as wk, count(distinct u.id)::int as n
      from users u join ${EVENTS} e on e.user_id = u.id
      where u.created_at > ${cohortFrom} and e.ts >= u.created_at group by 1, 2`),
    rows<R>(sql`
      select m.number,
        (select count(*) from lessons l where l.module_id = m.id and l.published)::int as lessons,
        (select count(distinct lp.user_id) from lesson_progress lp join lessons l on l.id = lp.lesson_id where l.module_id = m.id)::int as started,
        (select count(*) from (select lp.user_id from lesson_progress lp join lessons l on l.id = lp.lesson_id
            where l.module_id = m.id and l.published group by lp.user_id
            having count(*) >= greatest(1, (select count(*) from lessons l2 where l2.module_id = m.id and l2.published))) t)::int as completed,
        (select count(*) from quiz_attempts qa where qa.module_id = m.id)::int as attempts,
        (select count(*) from quiz_attempts qa where qa.module_id = m.id and qa.passed)::int as passes,
        (select round(avg(qa.score_pct)) from quiz_attempts qa where qa.module_id = m.id)::int as avg_score
      from modules m order by m.number`),
    rows<R>(sql`select l.title_en as title, m.number, count(lp.user_id)::int as n from lessons l join modules m on m.id = l.module_id left join lesson_progress lp on lp.lesson_id = l.id where l.published group by l.id, m.number order by n desc, m.number limit 5`),
    rows<R>(sql`select l.title_en as title, m.number, count(lp.user_id)::int as n from lessons l join modules m on m.id = l.module_id left join lesson_progress lp on lp.lesson_id = l.id where l.published group by l.id, m.number order by n asc, m.number limit 5`),
    rows<{ b: string; n: number }>(sql`
      select b, count(*)::int as n from (select case when c = 1 then '1' when c <= 3 then '2–3' when c <= 6 then '4–6' when c <= 10 then '7–10' when c <= 20 then '11–20' else '21+' end as b
        from (select user_id, count(*) as c from lesson_progress group by user_id) x) y group by b`),
    rows<{ d: string | null; n: number }>(sql`select district as d, count(*)::int as n from users group by district`),
    rows<R>(sql`select c.month, c.status, (select count(*) from contest_entries e where e.contest_id = c.id)::int as entries,
      (select round(avg(e.return_pct)::numeric, 2) from contest_entries e where e.contest_id = c.id and not e.flagged) as avg_ret,
      (select json_agg(t) from (select u.name, u.email, e.return_pct from contest_entries e join users u on u.id = e.user_id where e.contest_id = c.id and not e.flagged order by e.return_pct desc limit 5) t) as top
      from contests c order by c.start_at desc limit 1`),
  ]);
  const [eng, heat, sizes, active, mods, topL, lowL, depth, dist, contest] = demo ? (demoAnalytics(days) as unknown as Awaited<ReturnType<typeof load>>) : await load();

  const e = eng[0] ?? {};
  const dau = num(e.dau), wau = num(e.wau), mau = num(e.mau), users = num(e.users);
  const certDays = e.cert_days == null ? null : Math.round(num(e.cert_days));
  const counts = new Map<string, number>();
  let other = 0;
  for (const r of dist) { const k = keralaDistrict(r.d); if (k) counts.set(k, (counts.get(k) ?? 0) + num(r.n)); else other += num(r.n); }
  const BUCKETS = ["1", "2–3", "4–6", "7–10", "11–20", "21+"];
  const depthMap = new Map(depth.map((d) => [d.b, num(d.n)]));
  const c = contest[0];
  const top = (c?.top as { name: string | null; email: string | null; return_pct: string }[] | null) ?? [];

  const stats: [string, string, string, string][] = [
    ["Daily active", String(dau), "learners in the last 24 h", "users"],
    ["Weekly active", String(wau), "last 7 days", "users"],
    ["Monthly active", String(mau), `${ratio(mau, users)}% of all sign-ups`, "users"],
    ["Stickiness", `${ratio(dau, mau)}%`, "daily ÷ monthly active", "system"],
    ["Lessons per learner", num(e.learners) ? (num(e.lessons) / num(e.learners)).toFixed(1) : "0", `active learners, last ${days} days`, "lessons"],
    ["Days to certificate", certDays === null ? "—" : String(certDays), "median, sign-up → certificate", "certificates"],
  ];

  return (
    <div className="ad-page">
      {demo && <DemoBar href="/admin/analytics" />}
      <div className="ad-head">
        <div><h1>Analytics</h1><p>Engagement, retention and content performance · IST</p>{!demo && <div style={{ marginTop: 10 }}><DemoToggle href="/admin/analytics?demo=1" light /></div>}</div>
        <nav className="ad-seg" aria-label="Date range">
          {(Object.keys(RANGES) as (keyof typeof RANGES)[]).map((k) => <Link key={k} href={`/admin/analytics?range=${k}${demo ? "&demo=1" : ""}`} aria-current={k === range ? "true" : undefined}>{k === "7d" ? "7 days" : k === "30d" ? "30 days" : "90 days"}</Link>)}
        </nav>
      </div>

      <div className="ad-minis">
        {stats.map(([l, v, h, icon]) => (
          <div key={l} className="ad-card ad-mini"><span className="ad-mini-i"><Icon name={icon} size={18} /></span><div><p>{l}</p><b className="num">{v}</b><small>{h}</small></div></div>
        ))}
      </div>

      <div className="ad-grid">
        <Card title="When learners study" className="span-7" action={<span className="ad-card-sub">Lessons + quizzes by day and hour, last {days} days</span>}>
          <WeekHourHeat cells={heat.map((h) => ({ dow: num(h.dow), h: num(h.h), n: num(h.n) }))} />
        </Card>
        <Card title="Where learners are" className="span-5" action={<span className="ad-card-sub">Kerala, all time</span>}>
          <KeralaMap counts={counts} other={other} />
        </Card>

        <Card title="Retention by sign-up week" className="span-12" action={<span className="ad-card-sub">% of each week&apos;s new learners active N weeks later</span>}>
          <Cohorts rows={cohortMatrix(sizes, active, WEEKS)} weeks={WEEKS} />
        </Card>

        <Card title="Module performance" className="span-12" action={<span className="ad-card-sub">All time · completion = finished every published lesson</span>}>
          <div className="scroll">
            <table className="ad-mod">
              <thead><tr><th>Module</th><th>Lessons</th><th>Started</th><th>Completed</th><th>Quiz attempts</th><th>Pass rate</th><th>Avg score</th></tr></thead>
              <tbody>{mods.map((m) => {
                const started = num(m.started), done = num(m.completed), att = num(m.attempts), pr = ratio(num(m.passes), att);
                return (
                  <tr key={num(m.number)}>
                    <td><b>Module {num(m.number)}</b></td>
                    <td className="num">{num(m.lessons) || <span className="adm-pill warn">none</span>}</td>
                    <td className="num">{started}</td>
                    <td><span className="ad-cell-bar"><Meter pct={ratio(done, started)} /><span className="num">{done} <small>({ratio(done, started)}%)</small></span></span></td>
                    <td className="num">{att}</td>
                    <td><span className="ad-cell-bar"><Meter pct={pr} slot={3} /><span className="num">{att ? `${pr}%` : "—"}</span></span></td>
                    <td className="num">{m.avg_score == null ? "—" : `${num(m.avg_score)}%`}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        </Card>

        <Card title="Most completed lessons" className="span-6">
          {topL.length === 0 ? <p className="ad-empty">No published lessons yet.</p> : (
            <ol className="ad-rank">{topL.map((l, i) => <li key={i}><span className="ad-rank-n">{i + 1}</span><span><b>{String(l.title)}</b><small>Module {num(l.number)}</small></span><span className="num">{num(l.n)}</span></li>)}</ol>
          )}
        </Card>
        <Card title="Least completed lessons" className="span-6" action={<span className="ad-card-sub">Candidates to review or re-record</span>}>
          {lowL.length === 0 ? <p className="ad-empty">No published lessons yet.</p> : (
            <ol className="ad-rank">{lowL.map((l, i) => <li key={i}><span className="ad-rank-n warn">{i + 1}</span><span><b>{String(l.title)}</b><small>Module {num(l.number)}</small></span><span className="num">{num(l.n)}</span></li>)}</ol>
          )}
        </Card>

        <Card title="Learning depth" className="span-6" action={<span className="ad-card-sub">Learners by lessons completed, all time</span>}>
          <Columns unit="learners" items={BUCKETS.map((b) => ({ label: b, value: depthMap.get(b) ?? 0 }))} />
        </Card>
        <Card title="Championship" className="span-6" action={<Link href="/admin/contests" className="ad-link">Manage →</Link>}>
          {!c ? <p className="ad-empty">No contest yet.</p> : (
            <>
              <dl className="ad-kv"><dt>Month</dt><dd>{String(c.month)} · {String(c.status)}</dd><dt>Entries</dt><dd className="num">{num(c.entries)}</dd><dt>Average return</dt><dd className="num">{c.avg_ret == null ? "—" : `${c.avg_ret}%`}</dd></dl>
              <h3 className="ad-sub" style={{ marginTop: 18 }}>Top 5</h3>
              {top.length === 0 ? <p className="ad-empty">No ranked entries yet.</p> : (
                <ol className="ad-rank">{top.map((t, i) => <li key={i}><span className="ad-rank-n">{i + 1}</span><span><b>{mask(t.name, t.email)}</b></span><span className="num">{Number(t.return_pct).toFixed(2)}%</span></li>)}</ol>
              )}
            </>
          )}
          <p className="ad-muted" style={{ marginTop: 16, fontSize: 13 }}>WhatsApp opt-in: <b className="num">{ratio(num(e.optin), users)}%</b> of learners ({num(e.optin)})</p>
        </Card>
      </div>
    </div>
  );
}
