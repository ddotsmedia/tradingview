"use server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { redirect } from "@/i18n/routing";
import { adminId, audit, str } from "@/lib/admin";

const uid = (fd: FormData) => z.string().min(1).parse(fd.get("userId"));

// Suspend = block sign-in + end every active session. Admins can't suspend themselves.
export async function setSuspended(fd: FormData) {
  const a = await adminId();
  const id = uid(fd);
  const on = fd.get("on") === "1";
  if (on && id === a) throw new Error("You cannot suspend yourself");
  await db().update(users).set({ disabledAt: on ? new Date() : null }).where(eq(users.id, id));
  if (on) await db().delete(sessions).where(eq(sessions.userId, id));
  await audit(a, on ? "suspend" : "unsuspend", "user", id);
}

export async function signOutEverywhere(fd: FormData) {
  const a = await adminId();
  const id = uid(fd);
  await db().delete(sessions).where(eq(sessions.userId, id));
  await audit(a, "signout_all", "user", id);
}

export async function updateProfile(fd: FormData) {
  const a = await adminId();
  const id = uid(fd);
  const v = {
    name: z.string().max(80).parse(str(fd, "name")) || null,
    phone: z.string().regex(/^\+?[0-9 ]{0,16}$/, "Phone: digits, spaces, optional +").parse(str(fd, "phone")) || null,
    district: z.string().max(40).parse(str(fd, "district")) || null,
    locale: z.enum(["en", "ml"]).parse(fd.get("locale")),
    whatsappOptIn: fd.get("whatsappOptIn") === "on",
  };
  await db().update(users).set(v).where(eq(users.id, id));
  await audit(a, "update", "user", id, { fields: Object.keys(v) });
}

// Permanent delete (data requests). Must type the user's email to confirm; cascades progress, entries, sessions.
export async function deleteUser(fd: FormData) {
  const a = await adminId();
  const id = uid(fd);
  if (id === a) throw new Error("You cannot delete yourself");
  const [u] = await db().select().from(users).where(eq(users.id, id));
  if (!u) throw new Error("User not found");
  if (str(fd, "confirm").toLowerCase() !== (u.email ?? "").toLowerCase()) throw new Error("Type the user's email exactly to confirm");
  await db().delete(users).where(eq(users.id, id));
  await audit(a, "delete", "user", id, { email: u.email });
  redirect({ href: "/admin/users", locale: str(fd, "locale") || "en" });
}
