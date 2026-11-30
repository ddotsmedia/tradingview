"use server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { contestEntries, contests } from "@/db/schema";
import { adminId, audit, str } from "@/lib/admin";
import { rankContest } from "@/lib/paper-data";

const cid = (fd: FormData) => z.coerce.number().int().positive().parse(fd.get("id"));

// New monthly contest: 1st of month 00:00 IST → 1st of next month 00:00 IST.
export async function createContest(fd: FormData) {
  const a = await adminId();
  const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).parse(str(fd, "month"));
  const [y, m] = month.split("-").map(Number);
  const startAt = new Date(Date.UTC(y, m - 1, 1) - 5.5 * 3600e3);
  const endAt = new Date(Date.UTC(y, m, 1) - 5.5 * 3600e3);
  const startBalance = String(z.coerce.number().min(100).max(1e7).parse(fd.get("startBalance") || 10000));
  await db().insert(contests).values({ month, startAt, endAt, startBalance }).onConflictDoNothing();
  await audit(a, "create", "contest", month);
}

export async function setContestStatus(fd: FormData) {
  const a = await adminId();
  const id = cid(fd);
  const status = z.enum(["draft", "open", "frozen", "paid"]).parse(fd.get("status"));
  await db().update(contests).set({ status }).where(eq(contests.id, id));
  if (status === "frozen") await rankContest(id); // final standings + prizes
  await audit(a, "status", "contest", id, { status });
}

export async function rankNow(fd: FormData) {
  const a = await adminId();
  const id = cid(fd);
  await rankContest(id);
  await audit(a, "rank", "contest", id);
}

export async function toggleFlag(fd: FormData) {
  const a = await adminId();
  const id = cid(fd);
  const [e] = await db().select().from(contestEntries).where(eq(contestEntries.id, id));
  if (e) {
    await db().update(contestEntries).set({ flagged: !e.flagged }).where(eq(contestEntries.id, id));
    await rankContest(e.contestId);
  }
  await audit(a, "flag", "contest_entry", id);
}

export async function markPaid(fd: FormData) {
  const a = await adminId();
  const id = cid(fd);
  const ref = z.string().min(3).max(80).parse(str(fd, "ref"));
  await db().update(contestEntries).set({ payoutRef: ref }).where(eq(contestEntries.id, id));
  await audit(a, "paid", "contest_entry", id, { ref });
}
