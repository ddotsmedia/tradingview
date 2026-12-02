// Pure admin helpers (no DB) — unit-tested in tests/admin.test.ts

// CSV cell: quote when needed; neutralise spreadsheet formulas (=,+,-,@,tab,CR) to block CSV injection.
export function csvCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  let s = v instanceof Date ? v.toISOString() : typeof v === "object" ? JSON.stringify(v) : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const toCsv = (header: string[], rows: unknown[][]) =>
  "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n"; // BOM so Excel reads Malayalam

export const PAGE_SIZE = 50;
export function pageOf(raw: string | undefined, total: number, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(pages, Math.max(1, Number.parseInt(raw ?? "1", 10) || 1));
  return { page, pages, offset: (page - 1) * size, size };
}

// Daily buckets (IST dates, oldest first) for the last `days` days, filled with 0.
export function dailySeries(dates: Date[], days: number, now = new Date()) {
  const ist = (d: Date) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) keys.push(ist(new Date(now.getTime() - i * 86400e3)));
  const m = new Map(keys.map((k) => [k, 0]));
  for (const d of dates) { const k = ist(d); if (m.has(k)) m.set(k, m.get(k)! + 1); }
  return keys.map((day) => ({ day, n: m.get(day)! }));
}

// Editable public links; env var names are the fallback source.
export const LINK_KEYS = [
  ["whatsapp", "WhatsApp channel/group URL", "NEXT_PUBLIC_WHATSAPP_URL"],
  ["telegram", "Telegram URL", "NEXT_PUBLIC_TELEGRAM_URL"],
  ["youtube", "YouTube channel URL", "NEXT_PUBLIC_YOUTUBE_URL"],
  ["instagram", "Instagram URL", "NEXT_PUBLIC_INSTAGRAM_URL"],
] as const;
export type LinkKey = (typeof LINK_KEYS)[number][0];

export const okUrl = (v: string) => v === "" || /^https:\/\/[^\s<>"]+$/.test(v);
