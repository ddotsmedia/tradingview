"use server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { brokerAccounts, commissionReports } from "@/db/schema";
import { adminId, audit } from "@/lib/admin";
import { parseCommissionCsv } from "@/lib/brokers";

export async function setBrokerStatus(fd: FormData) {
  const a = await adminId();
  const id = z.coerce.number().int().parse(fd.get("id"));
  const status = z.enum(["pending", "verified", "rejected"]).parse(fd.get("status"));
  await db().update(brokerAccounts).set({ status }).where(eq(brokerAccounts.id, id));
  await audit(a, "status", "broker_account", id, { status });
}

// Imports a partner commission CSV; each row is matched to a linked account by broker + account id.
export async function importReport(fd: FormData) {
  const a = await adminId();
  const file = fd.get("file");
  const text = file instanceof File ? await file.text() : String(fd.get("csv") ?? "");
  const { rows, errors } = parseCommissionCsv(text.slice(0, 2_000_000));
  let matched = 0;
  for (const r of rows) {
    const [acc] = await db().select({ id: brokerAccounts.id }).from(brokerAccounts).where(and(eq(brokerAccounts.broker, r.broker), eq(brokerAccounts.accountId, r.accountId)));
    if (acc) matched++;
    await db().insert(commissionReports).values({ broker: r.broker, accountId: r.accountId, period: r.period, lots: String(r.lots), commissionUsd: String(r.commissionUsd), brokerAccountId: acc?.id ?? null });
  }
  await audit(a, "import", "commission_report", undefined, { rows: rows.length, matched, errors: errors.length });
  redirect(`/en/admin/brokers?imported=${rows.length}&matched=${matched}&errors=${errors.length}`);
}
