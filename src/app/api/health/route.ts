import { NextResponse } from "next/server";
import { pool } from "@/db";

export const dynamic = "force-dynamic";

// Used by GitHub Actions after deploy and by the Docker healthcheck.
export async function GET() {
  let dbOk = false;
  try {
    await pool().query("select 1");
    dbOk = true;
  } catch {
    dbOk = false;
  }
  return NextResponse.json({ status: dbOk ? "ok" : "degraded", db: dbOk }, { status: dbOk ? 200 : 503 });
}
