"use server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { certificates } from "@/db/schema";
import { adminId, audit } from "@/lib/admin";

// Revoke = delete; /verify then shows "not found". Re-issued on the student's next lesson/quiz if still eligible.
export async function revokeCertificate(fd: FormData) {
  const a = await adminId();
  const id = z.coerce.number().int().positive().parse(fd.get("id"));
  const [c] = await db().delete(certificates).where(eq(certificates.id, id)).returning();
  await audit(a, "revoke", "certificate", id, { code: c?.code, userId: c?.userId });
}
