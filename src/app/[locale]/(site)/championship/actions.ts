"use server";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { contestEntries, contests, paperPositions } from "@/db/schema";
import { flags } from "@/lib/flags";
import { requireUser } from "@/lib/session";
import { closePosition, currentContest, entryFor, latestPrices, openPositions } from "@/lib/paper-data";
import { panOk, upiOk, validateOrder } from "@/lib/paper";

export type TradeState = { error?: string; ok?: string } | null;

export async function joinContest(): Promise<void> {
  if (!flags().championshipJoin) throw new Error("Registration closed");
  const u = await requireUser();
  const c = await currentContest();
  if (!c) throw new Error("No open contest");
  await db().insert(contestEntries).values({ contestId: c.id, userId: u.id, cash: c.startBalance, equity: c.startBalance }).onConflictDoNothing();
  revalidatePath("/", "layout");
}

const numOrNull = z.preprocess((v) => (v === "" || v === null ? null : Number(v)), z.number().positive().nullable());

export async function placeOrder(_: TradeState, fd: FormData): Promise<TradeState> {
  const u = await requireUser();
  const c = await currentContest();
  if (!c) return { error: "The contest is not open." };
  const e = await entryFor(c.id, u.id);
  if (!e) return { error: "Join the contest first." };
  const parsed = z.object({ symbol: z.string(), side: z.enum(["buy", "sell"]), lots: z.coerce.number(), sl: numOrNull, tp: numOrNull }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Check the order fields." };
  const o = parsed.data;
  const px = (await latestPrices())[o.symbol]?.px ?? null;
  const err = validateOrder(o, px, (await openPositions(e.id)).length);
  if (err) return { error: err };
  await db().insert(paperPositions).values({ entryId: e.id, symbol: o.symbol, side: o.side, lots: String(o.lots), openPx: String(px), sl: o.sl === null ? null : String(o.sl), tp: o.tp === null ? null : String(o.tp) });
  revalidatePath("/", "layout");
  return { ok: `${o.side.toUpperCase()} ${o.lots} ${o.symbol} @ ${px}` };
}

export async function closeOrder(fd: FormData) {
  const u = await requireUser();
  const id = z.coerce.number().int().parse(fd.get("id"));
  const c = await currentContest();
  if (!c) throw new Error("Contest closed");
  const e = await entryFor(c.id, u.id);
  const [p] = e ? await db().select().from(paperPositions).where(and(eq(paperPositions.id, id), eq(paperPositions.entryId, e.id), isNull(paperPositions.closedAt))) : [];
  if (!p) throw new Error("Position not found");
  const px = (await latestPrices())[p.symbol]?.px;
  if (px === undefined) throw new Error("No price");
  await closePosition(id, px);
  revalidatePath("/", "layout");
}

export async function saveKyc(_: TradeState, fd: FormData): Promise<TradeState> {
  const u = await requireUser();
  const contestId = z.coerce.number().int().parse(fd.get("contestId"));
  const [c] = await db().select().from(contests).where(eq(contests.id, contestId));
  const e = c ? await entryFor(c.id, u.id) : null;
  if (!c || c.status !== "frozen" || !e || !e.prizeUsd) return { error: "Not eligible." };
  const name = String(fd.get("name") ?? "").trim(), pan = String(fd.get("pan") ?? "").trim().toUpperCase(), upi = String(fd.get("upi") ?? "").trim();
  if (name.length < 3 || !panOk(pan) || !upiOk(upi)) return { error: "Check name, PAN (ABCDE1234F) and UPI ID." };
  await db().update(contestEntries).set({ kycName: name, kycPan: pan, kycUpi: upi }).where(eq(contestEntries.id, e.id));
  return { ok: "Saved." };
}
