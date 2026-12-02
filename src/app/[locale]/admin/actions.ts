"use server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { lessons, liveSessions, modules, quizQuestions, studies, users } from "@/db/schema";
import { adminId, audit, opt, str } from "@/lib/admin";

const id = (fd: FormData) => z.coerce.number().int().positive().parse(fd.get("id"));

// ---- Lessons ----
export async function saveLesson(fd: FormData) {
  const a = await adminId();
  const n = z.coerce.number().int().min(1).max(11).parse(fd.get("module"));
  const [m] = await db().select().from(modules).where(eq(modules.number, n));
  if (!m) throw new Error("Module not found");
  const v = {
    moduleId: m.id, sort: z.coerce.number().int().min(0).parse(fd.get("sort") || 0),
    titleEn: z.string().min(2).parse(str(fd, "titleEn")), titleMl: z.string().min(2).parse(str(fd, "titleMl")),
    videoId: opt(fd, "videoId"), durationS: z.coerce.number().int().min(0).parse(fd.get("durationMin") || 0) * 60,
    notesEn: opt(fd, "notesEn"), notesMl: opt(fd, "notesMl"), published: fd.get("published") === "on",
  };
  const editId = Number(fd.get("id") || 0);
  if (editId) await db().update(lessons).set(v).where(eq(lessons.id, editId));
  else await db().insert(lessons).values(v);
  await audit(a, editId ? "update" : "create", "lesson", editId || undefined, { title: v.titleEn });
}

export async function deleteLesson(fd: FormData) {
  const a = await adminId();
  const i = id(fd);
  await db().delete(lessons).where(eq(lessons.id, i));
  await audit(a, "delete", "lesson", i);
}

// ---- Quiz questions ----
export async function saveQuestion(fd: FormData) {
  const a = await adminId();
  const n = z.coerce.number().int().min(1).max(11).parse(fd.get("module"));
  const [m] = await db().select().from(modules).where(eq(modules.number, n));
  if (!m) throw new Error("Module not found");
  const en = str(fd, "optionsEn").split("\n").map((s) => s.trim()).filter(Boolean);
  const ml = str(fd, "optionsMl").split("\n").map((s) => s.trim()).filter(Boolean);
  if (en.length < 2 || en.length !== ml.length) throw new Error("Give 2+ options, same count in EN and ML");
  const answerIdx = z.coerce.number().int().min(1).max(en.length).parse(fd.get("answer")) - 1;
  const v = { moduleId: m.id, sort: Number(fd.get("sort") || 0), qEn: z.string().min(2).parse(str(fd, "qEn")), qMl: z.string().min(2).parse(str(fd, "qMl")), options: en.map((e, i) => ({ en: e, ml: ml[i] })), answerIdx };
  const editId = Number(fd.get("id") || 0);
  if (editId) await db().update(quizQuestions).set(v).where(eq(quizQuestions.id, editId));
  else await db().insert(quizQuestions).values(v);
  await audit(a, editId ? "update" : "create", "quiz_question", editId || undefined, { module: n });
}

export async function deleteQuestion(fd: FormData) {
  const a = await adminId();
  const i = id(fd);
  await db().delete(quizQuestions).where(eq(quizQuestions.id, i));
  await audit(a, "delete", "quiz_question", i);
}

// ---- Live sessions (time entered in IST) ----
const istToDate = (local: string) => new Date(`${z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/).parse(local)}:00+05:30`);

export async function saveSession(fd: FormData) {
  const a = await adminId();
  const v = { titleEn: z.string().min(2).parse(str(fd, "titleEn")), titleMl: z.string().min(2).parse(str(fd, "titleMl")), startsAt: istToDate(str(fd, "startsAt")), youtubeUrl: opt(fd, "youtubeUrl"), recordingUrl: opt(fd, "recordingUrl") };
  const editId = Number(fd.get("id") || 0);
  if (editId) await db().update(liveSessions).set(v).where(eq(liveSessions.id, editId));
  else await db().insert(liveSessions).values(v);
  await audit(a, editId ? "update" : "create", "live_session", editId || undefined);
}

// Creates Mon–Fri 8:30 PM IST sessions for the next 14 days that don't exist yet.
export async function scheduleTwoWeeks() {
  const a = await adminId();
  const existing = new Set((await db().select({ s: liveSessions.startsAt }).from(liveSessions)).map((r) => r.s.toISOString()));
  const rows = [];
  for (let d = 0; d < 14; d++) {
    const day = new Date(Date.now() + d * 86400e3);
    const ist = new Date(day.getTime() + 5.5 * 3600e3);
    const wd = ist.getUTCDay();
    if (wd === 0 || wd === 6) continue;
    const at = new Date(`${ist.toISOString().slice(0, 10)}T20:30:00+05:30`);
    if (at.getTime() < Date.now() || existing.has(at.toISOString())) continue;
    rows.push({ titleEn: "Live market session", titleMl: "ലൈവ് മാർക്കറ്റ് സെഷൻ", startsAt: at, youtubeUrl: process.env.NEXT_PUBLIC_YOUTUBE_URL || null });
  }
  if (rows.length) await db().insert(liveSessions).values(rows);
  await audit(a, "schedule", "live_session", undefined, { count: rows.length });
}

export async function deleteSession(fd: FormData) {
  const a = await adminId();
  const i = id(fd);
  await db().delete(liveSessions).where(eq(liveSessions.id, i));
  await audit(a, "delete", "live_session", i);
}

// ---- Market studies ----
export async function saveStudy(fd: FormData) {
  const a = await adminId();
  const levels = ["resistance", "support", "watch"].map((k) => ({ k, v: str(fd, k) })).filter((l) => l.v);
  const editId = Number(fd.get("id") || 0);
  const v = {
    symbol: z.string().min(2).max(12).parse(str(fd, "symbol").toUpperCase()), bias: z.enum(["bull", "bear", "flat"]).parse(fd.get("bias")),
    price: z.string().min(1).parse(str(fd, "price")), changePct: String(z.coerce.number().parse(fd.get("changePct") || 0)),
    levels, noteEn: z.string().min(2).parse(str(fd, "noteEn")), noteMl: z.string().min(2).parse(str(fd, "noteMl")),
  };
  if (editId) await db().update(studies).set(v).where(eq(studies.id, editId));
  else await db().insert(studies).values(v);
  await audit(a, editId ? "update" : "create", "study", editId || undefined, { symbol: v.symbol });
}

export async function deleteStudy(fd: FormData) {
  const a = await adminId();
  const i = id(fd);
  await db().delete(studies).where(eq(studies.id, i));
  await audit(a, "delete", "study", i);
}

export async function toggleStudy(fd: FormData) {
  const a = await adminId();
  const i = id(fd);
  const [s] = await db().select().from(studies).where(eq(studies.id, i));
  if (s) await db().update(studies).set({ published: !s.published }).where(eq(studies.id, i));
  await audit(a, "toggle", "study", i);
}

// ---- Users ----
export async function setRole(fd: FormData) {
  const a = await adminId();
  const uid = z.string().min(1).parse(fd.get("userId"));
  const role = z.enum(["student", "mentor", "admin"]).parse(fd.get("role"));
  if (uid === a && role !== "admin") throw new Error("You cannot remove your own admin role");
  await db().update(users).set({ role }).where(eq(users.id, uid));
  await audit(a, "role", "user", uid, { role });
}
