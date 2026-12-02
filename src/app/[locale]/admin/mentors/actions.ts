"use server";
import { eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { mentors } from "@/db/schema";
import { adminId, audit, opt, str } from "@/lib/admin";
import { okUrl } from "@/lib/admin-utils";

// Saving a lead mentor un-sets every other lead (the home page shows exactly one).
export async function saveMentor(fd: FormData) {
  const a = await adminId();
  const photo = str(fd, "photoUrl");
  if (!okUrl(photo)) throw new Error("Photo URL must start with https://");
  const v = {
    name: z.string().min(2).max(80).parse(str(fd, "name")),
    titleEn: z.string().min(2).max(60).parse(str(fd, "titleEn")),
    titleMl: z.string().min(2).max(60).parse(str(fd, "titleMl")),
    photoUrl: photo || null,
    bioEn: opt(fd, "bioEn"), bioMl: opt(fd, "bioMl"),
    yearsTeaching: z.coerce.number().int().min(0).max(60).parse(fd.get("yearsTeaching") || 0),
    isLead: fd.get("isLead") === "on",
  };
  const editId = Number(fd.get("id") || 0);
  let id = editId;
  if (editId) await db().update(mentors).set(v).where(eq(mentors.id, editId));
  else id = (await db().insert(mentors).values(v).returning({ id: mentors.id }))[0].id;
  if (v.isLead) await db().update(mentors).set({ isLead: false }).where(ne(mentors.id, id));
  await audit(a, editId ? "update" : "create", "mentor", id, { name: v.name, lead: v.isLead });
}

export async function deleteMentor(fd: FormData) {
  const a = await adminId();
  const id = z.coerce.number().int().positive().parse(fd.get("id"));
  await db().delete(mentors).where(eq(mentors.id, id));
  await audit(a, "delete", "mentor", id);
}
