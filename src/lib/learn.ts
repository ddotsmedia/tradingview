import { createHash } from "crypto";

// Pure learning rules (unit-tested in tests/learn.test.ts).
export const PASS_PCT = 70;
export const MODULE_COUNT = 11;

export function grade(answers: (number | null)[], key: number[]) {
  if (!key.length) return { scorePct: 100, passed: true };
  const right = key.reduce((n, a, i) => n + (answers[i] === a ? 1 : 0), 0);
  const scorePct = Math.round((right / key.length) * 100);
  return { scorePct, passed: scorePct >= PASS_PCT };
}

// A module is complete when every published lesson is done and its quiz (if any) is passed.
export function moduleComplete(o: { lessons: number; done: number; hasQuiz: boolean; quizPassed: boolean }) {
  if (o.lessons === 0 && !o.hasQuiz) return false; // nothing published yet
  return o.done >= o.lessons && (!o.hasQuiz || o.quizPassed);
}

export const certificateEligible = (completedModules: number) => completedModules >= MODULE_COUNT;

export const certCode = (userId: string) => createHash("sha256").update(`tr-cert:${userId}`).digest("hex").slice(0, 10).toUpperCase();

// Bunny Stream token auth: sha256(key + videoId + expires), hex. Returns null for unknown video ids.
export function videoEmbedUrl(videoId: string | null, now = Date.now()) {
  if (!videoId) return null;
  if (videoId.startsWith("https://")) {
    const m = videoId.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
    return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
  }
  const lib = process.env.BUNNY_LIBRARY_ID;
  if (!lib) return null;
  const key = process.env.BUNNY_TOKEN_KEY;
  const base = `https://iframe.mediadelivery.net/embed/${lib}/${videoId}`;
  if (!key) return base;
  const expires = Math.floor(now / 1000) + 3 * 3600;
  const token = createHash("sha256").update(key + videoId + expires).digest("hex");
  return `${base}?token=${token}&expires=${expires}`;
}

// Sessions that start between 25 and 35 minutes from now and have no reminder yet.
export const inReminderWindow = (startsAt: Date, now: Date) => {
  const mins = (startsAt.getTime() - now.getTime()) / 60000;
  return mins >= 25 && mins <= 35;
};

export const fmtIst = (d: Date, locale: string) =>
  new Intl.DateTimeFormat(locale === "ml" ? "ml-IN" : "en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(d);
