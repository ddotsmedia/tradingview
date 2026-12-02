"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { lessonProgress, quizAttempts } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { ensureCertificate, getModule } from "@/lib/learn-data";
import { grade } from "@/lib/learn";

export async function markLessonDone(fd: FormData) {
  const u = await requireUser();
  const lessonId = z.coerce.number().int().parse(fd.get("lessonId"));
  await db().insert(lessonProgress).values({ userId: u.id, lessonId }).onConflictDoNothing();
  await ensureCertificate(u.id);
  revalidatePath("/", "layout");
}

export type QuizResult = { scorePct: number; passed: boolean } | null;

export async function submitQuiz(_: QuizResult, fd: FormData): Promise<QuizResult> {
  const u = await requireUser();
  const n = z.coerce.number().int().min(1).max(11).parse(fd.get("module"));
  const data = await getModule(n);
  if (!data || !data.questions.length) return null;
  const answers = data.questions.map((q) => { const v = fd.get(`q${q.id}`); return v === null ? null : Number(v); });
  const r = grade(answers, data.questions.map((q) => q.answerIdx));
  await db().insert(quizAttempts).values({ moduleId: data.module.id, userId: u.id, ...r });
  if (r.passed) await ensureCertificate(u.id);
  revalidatePath("/", "layout");
  return r;
}
