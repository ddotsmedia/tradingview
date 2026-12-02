"use server";
import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { redirect } from "@/i18n/routing";
import { audit } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import { checkStaff, clearFails, locked, recordFail, staffConfig } from "@/lib/staff-auth";

const DAYS = 7;

// Password sign-in for ADMIN_EMAIL. Creates a normal Auth.js database session, so admin guards and sign-out work unchanged.
export async function staffSignIn(_: string | null, fd: FormData): Promise<string | null> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  if (!staffConfig().enabled) return "Staff sign-in is not enabled.";
  if (locked(ip)) return "Too many attempts. Try again in 15 minutes.";
  const email = String(fd.get("email") ?? "");
  const stored = (await getSettings()).get("staff.pw"); // set via Admin → Settings; overrides ADMIN_PASSWORD
  if (!checkStaff(email, String(fd.get("password") ?? ""), process.env, stored)) {
    recordFail(ip);
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return "Wrong email or password.";
  }
  clearFails(ip);

  const adminEmail = staffConfig().email;
  let [u] = await db().select().from(users).where(eq(users.email, adminEmail));
  if (!u) [u] = await db().insert(users).values({ email: adminEmail, name: "Admin", role: "admin", emailVerified: new Date() }).returning();
  else if (u.role !== "admin") [u] = await db().update(users).set({ role: "admin" }).where(eq(users.id, u.id)).returning();
  if (u.disabledAt) return "This account is suspended.";

  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + DAYS * 86400e3);
  await db().insert(sessions).values({ sessionToken: token, userId: u.id, expires });
  // Same cookie Auth.js reads: __Secure- prefix on https (nginx sends X-Forwarded-Proto).
  const secure = (h.get("x-forwarded-proto") ?? new URL(process.env.AUTH_URL || process.env.SITE_URL || "http://x").protocol.replace(":", "")) === "https";
  (await cookies()).set(secure ? "__Secure-authjs.session-token" : "authjs.session-token", token, { httpOnly: true, sameSite: "lax", secure, path: "/", expires });
  await audit(u.id, "staff_login", "user", u.id, { ip });
  redirect({ href: "/admin", locale: String(fd.get("locale") || "en") });
  return null;
}
