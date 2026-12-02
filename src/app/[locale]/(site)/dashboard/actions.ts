"use server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/session";

const Profile = z.object({
  name: z.string().trim().max(80),
  phone: z.string().trim().regex(/^$|^\+?[0-9 ]{8,18}$/),
  district: z.string().trim().max(40),
  locale: z.enum(["en", "ml"]),
});

export async function saveProfile(fd: FormData) {
  const u = await requireUser();
  const p = Profile.parse(Object.fromEntries(fd));
  await db().update(users).set({ name: p.name || null, phone: p.phone.replace(/\s/g, "") || null, district: p.district || null, whatsappOptIn: fd.get("optIn") === "on", locale: p.locale }).where(eq(users.id, u.id));
  redirect(`/${p.locale}/dashboard?saved=1`);
}
