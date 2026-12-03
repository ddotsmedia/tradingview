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

// IST calendar day for a Date (YYYY-MM-DD).
export const istDay = (d: Date) => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);

// Fill a per-day series (rows from SQL grouped by IST day) with zeros for the last `days` days, oldest first.
export function fillDays(rows: { d: string; n: number }[], days: number, now = new Date()) {
  const m = new Map(rows.map((r) => [String(r.d).slice(0, 10), Number(r.n)]));
  return Array.from({ length: days }, (_, i) => {
    const day = istDay(new Date(now.getTime() - (days - 1 - i) * 86400e3));
    return { day, n: m.get(day) ?? 0 };
  });
}

// % change vs previous period; null when there is no baseline.
export const pctDelta = (cur: number, prev: number) => (prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : null);

// Round an axis max up to a 1/2/2.5/5 × 10^n step so 4 gridlines land on clean numbers.
export function niceMax(v: number, ticks = 4) {
  if (v <= 0) return ticks;
  const raw = v / ticks, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
  return Math.max(ticks, step * ticks); // ≥ ticks so count axes step by whole numbers
}

export const RANGES = { "7d": 7, "30d": 30, "90d": 90 } as const;
export type RangeKey = keyof typeof RANGES;
export const rangeOf = (r?: string): RangeKey => (r && r in RANGES ? (r as RangeKey) : "30d");

// ---- Advanced analytics helpers ----

// Kerala's 14 districts on a rough geographic tile grid (col, row): north at top, coast on the left.
export const KERALA: readonly [name: string, abbr: string, col: number, row: number][] = [
  ["Kasaragod", "KSD", 0, 0], ["Kannur", "KNR", 0, 1], ["Wayanad", "WYD", 1, 1], ["Kozhikode", "KKD", 0, 2],
  ["Malappuram", "MLP", 1, 3], ["Palakkad", "PKD", 2, 3], ["Thrissur", "TSR", 1, 4], ["Ernakulam", "EKM", 1, 5],
  ["Idukki", "IDK", 2, 5], ["Alappuzha", "ALP", 1, 6], ["Kottayam", "KTM", 2, 6], ["Kollam", "KLM", 2, 7],
  ["Pathanamthitta", "PTA", 3, 7], ["Thiruvananthapuram", "TVM", 2, 8],
];
const ALIAS: Record<string, string> = {
  trivandrum: "Thiruvananthapuram", tvm: "Thiruvananthapuram", kochi: "Ernakulam", cochin: "Ernakulam", calicut: "Kozhikode",
  trichur: "Thrissur", palghat: "Palakkad", alleppey: "Alappuzha", quilon: "Kollam", cannanore: "Kannur", kasargod: "Kasaragod",
  kasargode: "Kasaragod", pathanamthita: "Pathanamthitta", ekm: "Ernakulam",
};
// Free-text district → canonical Kerala district, or null.
export function keralaDistrict(raw: string | null | undefined) {
  const k = (raw ?? "").trim().toLowerCase().replace(/\s+district$/, "");
  if (!k) return null;
  return KERALA.find(([n]) => n.toLowerCase() === k)?.[0] ?? ALIAS[k] ?? null;
}

// 0 (none) … 4 (highest) for sequential shading.
export const heatLevel = (v: number, max: number) => (v <= 0 || max <= 0 ? 0 : Math.min(4, Math.ceil((v / max) * 4)));

// Weekly retention: rows = cohorts (oldest first), cells = % of cohort active in week i after sign-up; null = week not reached yet.
export function cohortMatrix(sizes: { cohort: string; n: number }[], active: { cohort: string; wk: number; n: number }[], weeks: number, now = new Date()) {
  const m = new Map(active.map((a) => [`${a.cohort}|${a.wk}`, Number(a.n)]));
  return [...sizes].sort((a, b) => a.cohort.localeCompare(b.cohort)).map(({ cohort, n }) => {
    const elapsed = Math.floor((now.getTime() - new Date(cohort + "T00:00:00Z").getTime()) / (7 * 86400e3));
    return {
      cohort, size: Number(n),
      cells: Array.from({ length: weeks }, (_, w) => (w > elapsed ? null : Number(n) ? Math.round(((m.get(`${cohort}|${w}`) ?? 0) / Number(n)) * 100) : 0)),
    };
  });
}

export const ratio = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
