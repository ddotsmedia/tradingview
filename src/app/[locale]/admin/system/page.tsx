import type { Metadata } from "next";
import { desc, isNotNull, max, sql } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { contests, liveSessions, prices } from "@/db/schema";
import { adminPage } from "@/lib/admin";
import { flags } from "@/lib/flags";
import { SITE_URL } from "@/lib/site";
import { AdminHead, Pill, fmt } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · System", robots: { index: false } };

// Which integrations are configured (names only — values are never shown).
const INTEGRATIONS = [
  ["Email sign-in", ["EMAIL_SERVER", "EMAIL_FROM"]],
  ["Google sign-in", ["AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET"]],
  ["Admin email (seed)", ["ADMIN_EMAIL"]],
  ["Bunny Stream video", ["BUNNY_LIBRARY_ID", "BUNNY_TOKEN_KEY"]],
  ["WhatsApp reminders", ["WA_TOKEN", "WA_PHONE_ID", "WA_TEMPLATE"]],
  ["Market prices (Twelve Data)", ["TWELVE_KEY"]],
  ["Cron key", ["CRON_KEY"]],
] as const;

const ago = (d: Date | null | undefined) => {
  if (!d) return null;
  const m = Math.round((Date.now() - d.getTime()) / 60000);
  return m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
};

export default async function AdminSystem({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await adminPage(locale);
  const t0 = Date.now();
  let dbOk = true, dbMs = 0, dbVersion = "", dbSize = "";
  try {
    const [r] = (await db().execute(sql`select version() as v, pg_size_pretty(pg_database_size(current_database())) as s`)).rows as { v: string; s: string }[];
    dbVersion = r.v.split(" ").slice(0, 2).join(" ");
    dbSize = r.s;
    dbMs = Date.now() - t0;
  } catch { dbOk = false; }
  const [px, lastReminder, lastRank] = dbOk ? await Promise.all([
    db().select({ symbol: prices.symbol, at: max(prices.ts) }).from(prices).groupBy(prices.symbol),
    db().select({ at: max(liveSessions.reminderSentAt) }).from(liveSessions).where(isNotNull(liveSessions.reminderSentAt)),
    db().select({ month: contests.month, at: contests.rankedAt }).from(contests).where(isNotNull(contests.rankedAt)).orderBy(desc(contests.rankedAt)).limit(1),
  ]) : [[], [], []];
  const set = (keys: readonly string[]) => keys.every((k) => !!process.env[k]);
  const f = flags();
  const pxStale = (d: Date | null) => !d || Date.now() - d.getTime() > 10 * 60000;

  return (
    <section className="page">
      <AdminHead title="System health" lead="Live status of this server, its database and the scheduled jobs." />
      <div className="adm-cols" style={{ marginTop: 0 }}>
        <div className="panel adm-card">
          <h2>Server</h2>
          <dl className="adm-kv">
            <dt>Database</dt><dd>{dbOk ? <><Pill tone="ok">ok</Pill> <span className="num">{dbMs} ms</span></> : <Pill tone="bad">unreachable</Pill>}</dd>
            {dbOk && <><dt>Postgres</dt><dd>{dbVersion} · {dbSize}</dd></>}
            <dt>Site URL</dt><dd>{SITE_URL}</dd>
            <dt>Release</dt><dd className="num">{(process.env.TAG ?? "local").slice(0, 7)}</dd>
            <dt>Node</dt><dd className="num">{process.version}</dd>
            <dt>Uptime</dt><dd>{Math.round(process.uptime() / 3600)} h</dd>
            <dt>Memory</dt><dd className="num">{Math.round(process.memoryUsage().rss / 1048576)} MB</dd>
          </dl>
        </div>
        <div className="panel adm-card">
          <h2>Scheduled jobs</h2>
          <dl className="adm-kv">
            <dt>Prices (every min)</dt><dd>{px.length === 0 ? <Pill tone={process.env.TWELVE_KEY ? "bad" : "mute"}>{process.env.TWELVE_KEY ? "no data yet" : "no API key"}</Pill> : px.map((p) => <div key={p.symbol}>{p.symbol} <Pill tone={pxStale(p.at) ? "warn" : "ok"}>{ago(p.at)}</Pill></div>)}</dd>
            <dt>Reminders (5 min)</dt><dd>{lastReminder[0]?.at ? `last sent ${ago(lastReminder[0].at)}` : "none sent yet"}</dd>
            <dt>Ranking (12 h)</dt><dd>{lastRank[0] ? `${lastRank[0].month} ranked ${fmt(lastRank[0].at)}` : "not run yet"}</dd>
          </dl>
        </div>
      </div>
      <div className="adm-cols">
        <div className="panel adm-card">
          <h2>Integrations</h2>
          <ul className="adm-list">{INTEGRATIONS.map(([label, keys]) => <li key={label}><span>{label}</span>{set(keys) ? <Pill tone="ok">configured</Pill> : <Pill tone="warn">missing {keys.filter((k) => !process.env[k]).join(", ")}</Pill>}</li>)}</ul>
        </div>
        <div className="panel adm-card">
          <h2>Feature flags</h2>
          <ul className="adm-list">
            <li><span>Partner brokers</span><Pill tone={f.brokers ? "warn" : "mute"}>{f.brokers ? "ON" : "off"}</Pill></li>
            <li><span>Championship join</span><Pill tone={f.championshipJoin ? "warn" : "mute"}>{f.championshipJoin ? "ON" : "off"}</Pill></li>
          </ul>
        </div>
      </div>
    </section>
  );
}
