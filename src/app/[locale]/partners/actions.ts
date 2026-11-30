"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { brokerAccounts } from "@/db/schema";
import { flags } from "@/lib/flags";
import { requireUser } from "@/lib/session";
import { BROKERS } from "@/lib/brokers";

export async function linkAccount(fd: FormData) {
  if (!flags().brokers) throw new Error("Not available");
  const u = await requireUser();
  const v = z.object({ broker: z.enum(BROKERS), accountId: z.string().trim().regex(/^[A-Za-z0-9-]{4,30}$/) }).parse(Object.fromEntries(fd));
  await db().insert(brokerAccounts).values({ userId: u.id, ...v }).onConflictDoNothing();
  revalidatePath("/", "layout");
}
