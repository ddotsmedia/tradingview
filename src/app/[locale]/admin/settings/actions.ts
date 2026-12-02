"use server";
import { inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { adminId, audit, str } from "@/lib/admin";
import { LINK_KEYS, okUrl } from "@/lib/admin-utils";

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
