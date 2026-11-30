import { and, desc, eq, inArray, isNull, lte, gte, ne } from "drizzle-orm";
import { db } from "@/db";
import { contestEntries, contests, paperPositions, prices, users } from "@/db/schema";
import { prizeFor } from "./championship";
import { SYMBOLS, equityOf, exitHit, pnl, rankEntries, returnPct, type Pos, type Side } from "./paper";

const n = (v: string | null) => (v === null ? null : Number(v));
const toPos = (r: typeof paperPositions.$inferSelect): Pos & { id: number } => ({ id: r.id, symbol: r.symbol, side: r.side as Side, lots: Number(r.lots), openPx: Number(r.openPx), sl: n(r.sl), tp: n(r.tp) });

export async function latestPrices() {
  const out: Record<string, { px: number; ts: Date }> = {};
  for (const s of Object.keys(SYMBOLS)) {
    const [r] = await db().select().from(prices).where(eq(prices.symbol, s)).orderBy(desc(prices.ts)).limit(1);
    if (r) out[s] = { px: Number(r.px), ts: r.ts };
  }
  return out;
}

// The contest that is open right now (status open and inside its dates).
export async function currentContest() {
  const now = new Date();
  const [c] = await db().select().from(contests).where(and(eq(contests.status, "open"), lte(contests.startAt, now), gte(contests.endAt, now))).limit(1);
  return c ?? null;
}

// Most recent contest that has started (drafts are never public).
export async function latestContest() {
  const [c] = await db().select().from(contests).where(and(ne(contests.status, "draft"), lte(contests.startAt, new Date()))).orderBy(desc(contests.startAt)).limit(1);
  return c ?? null;
}

export async function entryFor(contestId: number, userId: string) {
  const [e] = await db().select().from(contestEntries).where(and(eq(contestEntries.contestId, contestId), eq(contestEntries.userId, userId)));
  return e ?? null;
}

export async function openPositions(entryId: number) {
  return (await db().select().from(paperPositions).where(and(eq(paperPositions.entryId, entryId), isNull(paperPositions.closedAt)))).map(toPos);
}

export async function closePosition(posId: number, px: number) {
  const [r] = await db().select().from(paperPositions).where(and(eq(paperPositions.id, posId), isNull(paperPositions.closedAt)));
  if (!r) return;
  const realised = pnl(toPos(r), px);
  await db().transaction(async (tx) => {
    await tx.update(paperPositions).set({ closePx: String(px), closedAt: new Date(), pnl: String(realised) }).where(eq(paperPositions.id, posId));
    const [e] = await tx.select().from(contestEntries).where(eq(contestEntries.id, r.entryId));
    await tx.update(contestEntries).set({ cash: String(Number(e.cash) + realised) }).where(eq(contestEntries.id, r.entryId));
  });
}

// Twelve Data quotes for all symbols (env TWELVE_KEY). USOIL maps to WTI/USD by default.
export async function fetchPrices() {
  const key = process.env.TWELVE_KEY;
  if (!key) return 0;
  const map: Record<string, string> = { "XAU/USD": "XAU/USD", "EUR/USD": "EUR/USD", "BTC/USD": "BTC/USD", USOIL: process.env.TWELVE_OIL_SYMBOL || "WTI/USD" };
  const r = await fetch(`https://api.twelvedata.com/price?symbol=${encodeURIComponent(Object.values(map).join(","))}&apikey=${key}`, { cache: "no-store" });
  if (!r.ok) return 0;
  const j = (await r.json()) as Record<string, { price?: string }>;
  const ts = new Date();
  const rows = Object.entries(map).map(([sym, src]) => ({ symbol: sym, ts, px: j[src]?.price })).filter((x): x is { symbol: string; ts: Date; px: string } => !!x.px && Number(x.px) > 0);
  if (rows.length) await db().insert(prices).values(rows).onConflictDoNothing();
  return rows.length;
}

// Closes positions whose stop loss or take profit was hit at the latest price.
export async function checkExits() {
  const px = await latestPrices();
  const open = await db().select().from(paperPositions).where(isNull(paperPositions.closedAt));
  let closed = 0;
  for (const r of open) {
    const p = px[r.symbol]?.px;
    if (p === undefined) continue;
    const hit = exitHit(toPos(r), p);
    if (hit) { await closePosition(r.id, hit === "sl" ? Number(r.sl) : Number(r.tp)); closed++; }
  }
  return closed;
}

// Recomputes equity, return and rank for every entry of a contest; prizes only after freeze.
export async function rankContest(contestId: number) {
  const [c] = await db().select().from(contests).where(eq(contests.id, contestId));
  if (!c) return 0;
  const px = await latestPrices();
  const entries = await db().select().from(contestEntries).where(eq(contestEntries.contestId, contestId));
  const ids = entries.map((e) => e.id);
  const open = ids.length ? await db().select().from(paperPositions).where(and(inArray(paperPositions.entryId, ids), isNull(paperPositions.closedAt))) : [];
  const start = Number(c.startBalance);
  const scored = entries.map((e) => {
    const eq_ = equityOf(Number(e.cash), open.filter((o) => o.entryId === e.id).map(toPos), (s) => px[s]?.px ?? null);
    return { ...e, eqv: eq_, returnPct: returnPct(eq_, start) };
  });
  const ranked = rankEntries(scored);
  const final = c.status === "frozen" || c.status === "paid";
  for (const [i, e] of ranked.entries()) {
    await db().update(contestEntries).set({ equity: e.eqv.toFixed(2), returnPct: e.returnPct.toFixed(4), rank: i + 1, prizeUsd: final && !e.flagged ? prizeFor(i + 1) : 0 }).where(eq(contestEntries.id, e.id));
  }
  await db().update(contests).set({ rankedAt: new Date() }).where(eq(contests.id, contestId));
  return ranked.length;
}

export async function leaderboard(contestId: number, limit = 50) {
  return db().select({ id: contestEntries.id, rank: contestEntries.rank, returnPct: contestEntries.returnPct, prizeUsd: contestEntries.prizeUsd, name: users.name, email: users.email, userId: users.id })
    .from(contestEntries).innerJoin(users, eq(users.id, contestEntries.userId))
    .where(eq(contestEntries.contestId, contestId)).orderBy(contestEntries.rank).limit(limit);
}

// "Rahul K." → "R***l K."
export function mask(name: string | null, email: string | null) {
  const base = (name || email?.split("@")[0] || "Trader").trim();
  const [first, ...rest] = base.split(/\s+/);
  const f = first.length <= 2 ? `${first[0]}*` : `${first[0]}***${first[first.length - 1]}`;
  return rest.length ? `${f} ${rest[rest.length - 1][0].toUpperCase()}.` : f;
}
