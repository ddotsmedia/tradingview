import { NextResponse } from "next/server";

// Cron endpoints require header X-Cron-Key = CRON_KEY (host crontab calls them with curl).
export function cronGuard(req: Request) {
  const key = process.env.CRON_KEY;
  if (!key || req.headers.get("x-cron-key") !== key) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return null;
}
