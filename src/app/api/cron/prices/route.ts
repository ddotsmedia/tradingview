import { NextResponse } from "next/server";
import { cronGuard } from "@/lib/cron";
import { checkExits, fetchPrices } from "@/lib/paper-data";

export const dynamic = "force-dynamic";

// Every minute: store latest prices, then close positions that hit SL/TP.
export async function GET(req: Request) {
  const denied = cronGuard(req);
  if (denied) return denied;
  const stored = await fetchPrices().catch(() => 0);
  const closed = await checkExits();
  return NextResponse.json({ stored, closed });
}
