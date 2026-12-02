import { cache } from "react";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { LINK_KEYS, type LinkKey } from "@/lib/admin-utils";

// All settings rows, once per request; empty map if the DB is unreachable so pages never break.
export const getSettings = cache(async (): Promise<Map<string, string>> => {
  try {
    return new Map((await db().select().from(settings)).map((r) => [r.key, r.value]));
  } catch {
    return new Map();
  }
});

// Public community links: admin setting → env → default.
export async function getLinks(): Promise<Record<LinkKey, string>> {
  const s = await getSettings();
  const def: Partial<Record<LinkKey, string>> = { youtube: "https://www.youtube.com/results?search_query=Trade+Route+Malayalam" };
  return Object.fromEntries(LINK_KEYS.map(([k, , env]) => [k, s.get(`link.${k}`) || process.env[env] || def[k] || "#"])) as Record<LinkKey, string>;
}
