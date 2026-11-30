import { NextResponse } from "next/server";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { contests } from "@/db/schema";
import { cronGuard } from "@/lib/cron";
import { rankContest } from "@/lib/paper-data";

export const dynamic = "force-dynamic";

// Every 12 hours: refresh equity, return and rank for open and frozen contests.
export async function GET(req: Request) {
  const denied = cronGuard(req);
  if (denied) return denied;
  const live = await db().select({ id: contests.id }).from(contests).where(inArray(contests.status, ["open", "frozen"]));
  let entries = 0;
  for (const c of live) entries += await rankContest(c.id);
  return NextResponse.json({ contests: live.length, entries });
}
