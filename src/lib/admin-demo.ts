// Sample data for the admin "Preview with sample data" mode (?demo=1). Never touches the database.
// Seeded so the preview looks the same on every visit. Shapes mirror the real query results.
import { KERALA, istDay } from "@/lib/admin-utils";

function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const NAMES = ["Arjun Nair", "Fathima Rahman", "Vishnu Menon", "Anjali Pillai", "Muhammed Shafi", "Sneha Thomas", "Rahul Krishnan", "Ayesha Beevi", "Nikhil Varghese", "Divya Mohan"];
const DISTRICTS = KERALA.map(([n]) => n);
const W = [9, 8, 4, 10, 9, 6, 7, 6, 2, 3, 4, 5, 2, 7]; // rough district weights, same order as KERALA

// Daily series: gentle growth with weekday rhythm.
function series(days: number, base: number, now: Date, r: () => number) {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now.getTime() - (days - 1 - i) * 86400e3);
    const growth = 0.55 + (0.45 * i) / Math.max(1, days - 1);
    const weekday = [0.8, 1, 1.05, 1.1, 1, 0.85, 0.75][d.getUTCDay()];
    return { d: istDay(d), n: Math.round(base * growth * weekday * (0.8 + r() * 0.4)) };
  });
}

export function demoDashboard(days: number, now = new Date()) {
  const r = rng(42);
  const signupDays = series(days, 22, now, r);
  const activeDays = series(days, 64, now, r);
  const sum = (a: { n: number }[]) => a.reduce((s, x) => s + x.n, 0);
  const newCur = sum(signupDays), newPrev = Math.round(newCur * 0.78);
  const usersTotal = 4860;
  const districts = DISTRICTS.map((d, i) => ({ d, n: Math.round(W[i] * 45 + r() * 30) })).concat([{ d: null as unknown as string, n: 410 }, { d: "Dubai", n: 180 }]);
  const minutes = (m: number) => new Date(now.getTime() - m * 60000);
  return [
    usersTotal, newCur, newPrev, 1240, 1065, 9830, 8420, 64, 51,
    [{ a: 3120, p: 2140 }], [{ a: 2890, p: 1880 }],
    signupDays, activeDays, districts,
    [{ l: "ml", n: 3940 }, { l: "en", n: 920 }],
    4310, 3020, 286,
    { rows: [2980, 2610, 2290, 1960, 1720, 1430, 1150, 930, 720, 540, 410].map((v, i) => ({ label: i + 1, value: v })) },
    NAMES.slice(0, 6).map((name, i) => ({ id: `demo-${i}`, name, email: name.split(" ")[0].toLowerCase() + "@example.com", district: DISTRICTS[(i * 5) % 14], createdAt: minutes(12 + i * 47) })),
    [["Gold weekly outlook", 20], ["Support & resistance live", 44], ["Risk management Q&A", 68], ["Forex basics workshop", 92]].map(([t, h], i) => ({ id: i + 1, titleEn: t, startsAt: new Date(now.getTime() + Number(h) * 3600e3) })),
    [["update", "lesson", "34"], ["create", "live_session", "12"], ["publish", "study", "8"], ["update", "settings", "links"], ["create", "quiz_question", "51"], ["export", "users", null]].map(([action, entity, id], i) => ({ l: { id: i + 1, action, entity, entityId: id, at: minutes(25 + i * 95) }, email: "admin@traderoute.website" })),
    [{ month: "2027-01", status: "open", startAt: new Date("2026-12-31T18:30:00Z") }],
    842,
    [{ at: minutes(1).toISOString() }],
    { rows: [{ signups: 37, active: 214, lessons: 612, optin: 3110, qa: 3120, qp: 2140 }] },
  ];
}

export function demoAnalytics(days: number, now = new Date()) {
  const r = rng(7);
  // evening-heavy IST pattern with a morning bump
  const hourW = [1, 0.5, 0.3, 0.2, 0.3, 1, 2.5, 4, 4.5, 3, 2, 2, 2.5, 2, 1.8, 2, 2.5, 3.5, 5, 7, 8.5, 9, 6, 3];
  const heat = [];
  for (let dow = 1; dow <= 7; dow++) for (let h = 0; h < 24; h++) heat.push({ dow, h, n: Math.round(hourW[h] * (dow >= 6 ? 0.8 : 1) * (days / 30) * 9 * (0.75 + r() * 0.5)) });
  const weeks = 8, sizes = [], active = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const d = new Date(now.getTime() - w * 7 * 86400e3); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const cohort = d.toISOString().slice(0, 10), size = Math.round(320 + r() * 160);
    sizes.push({ cohort, n: size });
    for (let k = 0; k <= w; k++) active.push({ cohort, wk: k, n: Math.round(size * [0.92, 0.64, 0.51, 0.44, 0.39, 0.35, 0.32, 0.3][k] * (0.92 + r() * 0.16)) });
  }
  const titles = ["What is trading", "Candlesticks", "Support & resistance", "Trend lines", "Risk per trade", "Position sizing", "Gold basics", "Forex pairs", "Crypto basics", "Trading psychology", "Your trading journal"];
  const mods = titles.map((_, i) => {
    const started = Math.round(4310 * Math.pow(0.86, i)), attempts = Math.round(started * 0.8);
    return { number: i + 1, lessons: 3 + (i % 3), started, completed: Math.round(started * (0.72 - i * 0.03)), attempts, passes: Math.round(attempts * (0.78 - i * 0.025)), avg_score: 82 - i * 2 };
  });
  return [
    [{ dau: 214, wau: 1240, mau: 2980, lessons: 9830, learners: 1240, cert_days: 37.5, optin: 3110, users: 4860 }],
    heat, sizes, active, mods,
    [0, 1, 2, 3, 4].map((i) => ({ title: `${titles[i]} · part 1`, number: i + 1, n: 3900 - i * 420 })),
    [10, 9, 8, 7, 6].map((i, k) => ({ title: `${titles[i]} · part ${3 - (k % 3)}`, number: i + 1, n: 310 + k * 95 })),
    [["1", 420], ["2–3", 760], ["4–6", 980], ["7–10", 1120], ["11–20", 1040], ["21+", 540]].map(([b, n]) => ({ b, n })),
    DISTRICTS.map((d, i) => ({ d, n: Math.round(W[i] * 45 + r() * 30) })).concat([{ d: null as unknown as string, n: 410 }, { d: "Dubai", n: 180 }]),
    [{ month: "2027-01", status: "open", entries: 842, avg_ret: "3.84",
      top: [["Arjun Nair", 24.6], ["Fathima Rahman", 21.9], ["Vishnu Menon", 19.3], ["Sneha Thomas", 17.8], ["Rahul Krishnan", 16.2]].map(([name, ret]) => ({ name, email: null, return_pct: String(ret) })) }],
  ];
}
