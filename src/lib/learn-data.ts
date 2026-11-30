import { and, asc, desc, eq, gt, inArray, lt } from "drizzle-orm";
import { db } from "@/db";
import { certificates, lessonProgress, lessons, liveSessions, modules, quizAttempts, quizQuestions, studies } from "@/db/schema";
import { certCode, certificateEligible, moduleComplete } from "./learn";

export async function getModule(number: number) {
  const [m] = await db().select().from(modules).where(and(eq(modules.number, number), eq(modules.published, true)));
  if (!m) return null;
  const ls = await db().select().from(lessons).where(and(eq(lessons.moduleId, m.id), eq(lessons.published, true))).orderBy(asc(lessons.sort), asc(lessons.id));
  const qs = await db().select().from(quizQuestions).where(eq(quizQuestions.moduleId, m.id)).orderBy(asc(quizQuestions.sort), asc(quizQuestions.id));
  return { module: m, lessons: ls, questions: qs };
}

// Per-module progress for one user: { [moduleNumber]: { lessons, done, hasQuiz, quizPassed, complete } }
export async function getProgress(userId: string | null) {
  const mods = await db().select().from(modules).where(eq(modules.published, true)).orderBy(asc(modules.number));
  const ls = await db().select({ id: lessons.id, moduleId: lessons.moduleId }).from(lessons).where(eq(lessons.published, true));
  const qs = await db().select({ moduleId: quizQuestions.moduleId }).from(quizQuestions);
  const done = userId ? await db().select({ lessonId: lessonProgress.lessonId }).from(lessonProgress).where(eq(lessonProgress.userId, userId)) : [];
  const passed = userId ? await db().select({ moduleId: quizAttempts.moduleId }).from(quizAttempts).where(and(eq(quizAttempts.userId, userId), eq(quizAttempts.passed, true))) : [];
  const doneSet = new Set(done.map((d) => d.lessonId));
  const passSet = new Set(passed.map((p) => p.moduleId));
  const quizSet = new Set(qs.map((q) => q.moduleId));
  const out: Record<number, { id: number; lessons: number; done: number; hasQuiz: boolean; quizPassed: boolean; complete: boolean }> = {};
  for (const m of mods) {
    const mine = ls.filter((l) => l.moduleId === m.id);
    const o = { lessons: mine.length, done: mine.filter((l) => doneSet.has(l.id)).length, hasQuiz: quizSet.has(m.id), quizPassed: passSet.has(m.id) };
    out[m.number] = { id: m.id, ...o, complete: moduleComplete(o) };
  }
  return out;
}

export async function getDoneLessonIds(userId: string, lessonIds: number[]) {
  if (!lessonIds.length) return new Set<number>();
  const rows = await db().select({ id: lessonProgress.lessonId }).from(lessonProgress).where(and(eq(lessonProgress.userId, userId), inArray(lessonProgress.lessonId, lessonIds)));
  return new Set(rows.map((r) => r.id));
}

// Issues the certificate once all modules are complete; idempotent.
export async function ensureCertificate(userId: string) {
  const p = await getProgress(userId);
  const complete = Object.values(p).filter((m) => m.complete).length;
  if (!certificateEligible(complete)) return null;
  const [existing] = await db().select().from(certificates).where(eq(certificates.userId, userId));
  if (existing) return existing;
  const [row] = await db().insert(certificates).values({ userId, code: certCode(userId) }).onConflictDoNothing().returning();
  return row ?? null;
}

export async function upcomingSessions(limit = 10) {
  try {
    return await db().select().from(liveSessions).where(gt(liveSessions.startsAt, new Date(Date.now() - 2 * 3600e3))).orderBy(asc(liveSessions.startsAt)).limit(limit);
  } catch {
    return [];
  }
}

export async function pastRecordings(limit = 20) {
  try {
    return (await db().select().from(liveSessions).where(lt(liveSessions.startsAt, new Date())).orderBy(desc(liveSessions.startsAt)).limit(limit)).filter((s) => s.recordingUrl);
  } catch {
    return [];
  }
}

// Latest published study per symbol; [] when DB is empty or down (UI falls back to sample cards).
export async function latestStudies() {
  try {
    const rows = await db().select().from(studies).where(eq(studies.published, true)).orderBy(desc(studies.publishedAt)).limit(40);
    const seen = new Set<string>();
    return rows.filter((r) => (seen.has(r.symbol) ? false : (seen.add(r.symbol), true))).slice(0, 4);
  } catch {
    return [];
  }
}
