"use server";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { sessions, settings } from "@/db/schema";
import { adminId, audit, str } from "@/lib/admin";
import { LINK_KEYS, okUrl } from "@/lib/admin-utils";
import { getSettings } from "@/lib/settings";
import { MIN_PW, checkStaff, hashPw, staffConfig } from "@/lib/staff-auth";

// Empty value = delete the row so the env value (or "#") is used again.
export async function saveLinks(fd: FormData) {
  const a = await adminId();
  const set: { key: string; value: string }[] = [];
  const clear: string[] = [];
  for (const [k, label] of LINK_KEYS) {
    const v = str(fd, k);
    if (!okUrl(v)) throw new Error(`${label}: must start with https://`);
    if (v) set.push({ key: `link.${k}`, value: v });
    else clear.push(`link.${k}`);
  }
  if (set.length) await db().insert(settings).values(set).onConflictDoUpdate({ target: settings.key, set: { value: sql`excluded.value`, updatedAt: new Date() } });
  if (clear.length) await db().delete(settings).where(inArray(settings.key, clear));
  await audit(a, "update", "settings", "links", Object.fromEntries(set.map((s) => [s.key, s.value])));
}

// Change the staff password from the admin. Needs the current one; signs out every other session of this admin.
export async function changeStaffPassword(_: string | null, fd: FormData): Promise<string | null> {
  const a = await adminId();
  const cur = String(fd.get("current") ?? ""), next = String(fd.get("next") ?? ""), again = String(fd.get("again") ?? "");
  const stored = (await getSettings()).get("staff.pw");
  if (!checkStaff(staffConfig().email, cur, process.env, stored)) return "Current password is wrong.";
  if (next.length < MIN_PW) return `New password must be at least ${MIN_PW} characters.`;
  if (next !== again) return "The two new passwords don't match.";
  if (next === cur) return "Choose a different password.";
  await db().insert(settings).values({ key: "staff.pw", value: hashPw(next) }).onConflictDoUpdate({ target: settings.key, set: { value: sql`excluded.value`, updatedAt: new Date() } });
  const jar = await cookies();
  const mine = jar.get("__Secure-authjs.session-token")?.value ?? jar.get("authjs.session-token")?.value ?? "";
  await db().delete(sessions).where(and(eq(sessions.userId, a), ne(sessions.sessionToken, mine)));
  await audit(a, "change_password", "settings", "staff");
  return "ok";
}
