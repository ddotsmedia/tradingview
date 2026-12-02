import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Staff password sign-in (admin bootstrap without email/Google). Pure helpers — tested in tests/staff.test.ts.
export const MIN_PW = 12;

export function staffConfig(env: NodeJS.ProcessEnv = process.env) {
  const email = (env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const pw = env.ADMIN_PASSWORD ?? "";
  return { enabled: !!email && pw.length >= MIN_PW, email, pw };
}

const h = (s: string) => createHash("sha256").update(s).digest();
// Constant-time compare (hashing first equalises lengths).
export const same = (a: string, b: string) => timingSafeEqual(h(a), h(b));

// Password changed in Admin → Settings is stored as a scrypt hash ("scrypt$salt$hash") and replaces ADMIN_PASSWORD.
export function hashPw(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(pw, salt, 32).toString("hex")}`;
}
export function verifyHash(pw: string, stored: string) {
  const [alg, salt, hex] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hex) return false;
  return timingSafeEqual(scryptSync(pw, salt, 32), Buffer.from(hex, "hex"));
}

export function checkStaff(email: string, pw: string, env: NodeJS.ProcessEnv = process.env, storedHash?: string | null) {
  const c = staffConfig(env);
  if (!c.enabled) return false;
  const okEmail = same(email.trim().toLowerCase(), c.email);
  const okPw = storedHash ? verifyHash(pw, storedHash) : same(pw, c.pw);
  return okEmail && okPw;
}

// 5 failed attempts per key → locked 15 min. In-memory: one app container.
const MAX = 5, LOCK_MS = 15 * 60_000;
const fails = new Map<string, { n: number; until: number }>();
export function locked(key: string, now = Date.now()) {
  const f = fails.get(key);
  return !!f && f.n >= MAX && f.until > now;
}
export function recordFail(key: string, now = Date.now()) {
  const f = fails.get(key);
  const n = f && f.until > now ? f.n + 1 : 1;
  fails.set(key, { n, until: now + LOCK_MS });
}
export const clearFails = (key: string) => void fails.delete(key);
