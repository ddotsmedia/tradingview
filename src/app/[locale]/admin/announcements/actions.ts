"use server";
import { revalidatePath } from "next/cache";
import { eq, not } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { announcements, auditLog } from "@/db/schema";
import { requireAdmin } from "@/auth";

const Input = z.object({
  textEn: z.string().trim().min(2).max(160),
  textMl: z.string().trim().min(2).max(200),
  link: z.string().trim().regex(/^(\/[\w\-/#]*|https:\/\/\S+)$/, "Use /path or https:// URL"),
  placement: z.enum(["bar", "badge", "ribbon"]),
  sort: z.coerce.number().int().min(0).max(999),
});

async function guard() {
  const s = await requireAdmin();
  if (!s) throw new Error("Admins only");
  return s.user.id;
}

export async function createAnnouncement(fd: FormData) {
  const actor = await guard();
  const data = Input.parse(Object.fromEntries(fd));
  const [row] = await db().insert(announcements).values(data).returning({ id: announcements.id });
  await db().insert(auditLog).values({ actorId: actor, action: "create", entity: "announcement", entityId: String(row.id), data });
  revalidatePath("/", "layout");
}

export async function toggleAnnouncement(fd: FormData) {
  const actor = await guard();
  const id = z.coerce.number().int().parse(fd.get("id"));
  await db().update(announcements).set({ active: not(announcements.active) }).where(eq(announcements.id, id));
  await db().insert(auditLog).values({ actorId: actor, action: "toggle", entity: "announcement", entityId: String(id) });
  revalidatePath("/", "layout");
}

export async function deleteAnnouncement(fd: FormData) {
  const actor = await guard();
  const id = z.coerce.number().int().parse(fd.get("id"));
  await db().delete(announcements).where(eq(announcements.id, id));
  await db().insert(auditLog).values({ actorId: actor, action: "delete", entity: "announcement", entityId: String(id) });
  revalidatePath("/", "layout");
}
