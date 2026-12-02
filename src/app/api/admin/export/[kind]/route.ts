import { and, asc, desc, eq, ilike, isNotNull, isNull, or, type SQL } from "drizzle-orm";
import { requireAdmin } from "@/auth";
import { db } from "@/db";
import { certificates, contestEntries, contests, users } from "@/db/schema";
import { audit } from "@/lib/admin";
import { toCsv } from "@/lib/admin-utils";

export const dynamic = "force-dynamic";
const MAX = 20000;

// Admin-only CSV downloads. Each export is audited (it can contain personal data).
export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const s = await requireAdmin().catch(() => null);
  if (!s) return new Response("Forbidden", { status: 403 });
  const { kind } = await params;
  const sp = new URL(req.url).searchParams;
  let csv: string;

  if (kind === "users") {
    const w: SQL[] = [];
    const q = (sp.get("q") ?? "").trim().slice(0, 60);
    if (q) w.push(or(ilike(users.email, `%${q}%`), ilike(users.name, `%${q}%`), ilike(users.phone, `%${q}%`), ilike(users.district, `%${q}%`))!);
    const role = sp.get("role");
    if (role === "student" || role === "mentor" || role === "admin") w.push(eq(users.role, role));
    if (sp.get("status") === "suspended") w.push(isNotNull(users.disabledAt));
    if (sp.get("status") === "active") w.push(isNull(users.disabledAt));
    if (sp.get("optin") === "1") w.push(eq(users.whatsappOptIn, true));
    const rows = await db().select().from(users).where(w.length ? and(...w) : undefined).orderBy(desc(users.createdAt)).limit(MAX);
    csv = toCsv(["joined", "name", "email", "phone", "whatsapp_opt_in", "district", "locale", "role", "suspended"],
      rows.map((u) => [u.createdAt, u.name, u.email, u.phone, u.whatsappOptIn, u.district, u.locale, u.role, u.disabledAt ?? ""]));
  } else if (kind === "entries") {
    const month = sp.get("month") ?? "";
    const rows = await db().select({ e: contestEntries, month: contests.month, email: users.email, name: users.name }).from(contestEntries)
      .innerJoin(contests, eq(contests.id, contestEntries.contestId)).innerJoin(users, eq(users.id, contestEntries.userId))
      .where(month ? eq(contests.month, month) : undefined).orderBy(desc(contests.month), asc(contestEntries.rank)).limit(MAX);
    csv = toCsv(["month", "rank", "name", "email", "return_pct", "equity", "prize_usd", "flagged", "kyc_name", "kyc_pan", "kyc_upi", "payout_ref"],
      rows.map(({ e, month: m, email, name }) => [m, e.rank, name, email, e.returnPct, e.equity, e.prizeUsd, e.flagged, e.kycName, e.kycPan, e.kycUpi, e.payoutRef]));
  } else if (kind === "certificates") {
    const rows = await db().select({ c: certificates, email: users.email, name: users.name }).from(certificates).innerJoin(users, eq(users.id, certificates.userId)).orderBy(desc(certificates.issuedAt)).limit(MAX);
    csv = toCsv(["issued", "code", "name", "email"], rows.map(({ c, email, name }) => [c.issuedAt, c.code, name, email]));
  } else {
    return new Response("Unknown export", { status: 404 });
  }

  await audit(s.user.id, "export", kind, undefined, Object.fromEntries(sp));
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="traderoute-${kind}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
