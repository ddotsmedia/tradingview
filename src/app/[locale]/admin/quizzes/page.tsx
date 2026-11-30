import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { modules, quizQuestions } from "@/db/schema";
import { adminPage } from "@/lib/admin";
import { deleteQuestion, saveQuestion } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Quizzes", robots: { index: false } };

export default async function AdminQuizzes({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await adminPage(locale);
  const rows = await db().select({ q: quizQuestions, n: modules.number }).from(quizQuestions).innerJoin(modules, eq(modules.id, quizQuestions.moduleId)).orderBy(asc(modules.number), asc(quizQuestions.sort));

  return (
    <section className="page">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,3.5vw,44px)" }}>Quiz questions</h1>
        <p className="lead" style={{ marginTop: 8 }}>Pass mark is 70%. One option per line, same number of lines in both languages.</p>
        <form action={saveQuestion} className="form panel" style={{ padding: 24, marginTop: 24, maxWidth: 760 }}>
          <label>Module (1–11)<input name="module" type="number" min={1} max={11} required defaultValue={1} /></label>
          <label>Order<input name="sort" type="number" min={0} defaultValue={0} /></label>
          <label>Question (English)<input name="qEn" required /></label>
          <label>Question (Malayalam)<input name="qMl" required lang="ml" /></label>
          <label>Options (English, one per line)<textarea name="optionsEn" required /></label>
          <label>Options (Malayalam, one per line)<textarea name="optionsMl" required lang="ml" /></label>
          <label>Correct option number<input name="answer" type="number" min={1} required defaultValue={1} /></label>
          <button className="btn btn-gold">Add question</button>
        </form>
        <div className="panel scroll" style={{ marginTop: 28, padding: 8 }}>
          <table className="table"><thead><tr><th>Module</th><th>Question</th><th>Answer</th><th /></tr></thead>
            <tbody>{rows.map(({ q, n }) => (
              <tr key={q.id}><td>{n}</td><td>{q.qEn}<br /><small lang="ml">{q.qMl}</small></td><td>{q.options[q.answerIdx]?.en}</td>
                <td><form action={deleteQuestion}><input type="hidden" name="id" value={q.id} /><button className="btn btn-line btn-sm">Delete</button></form></td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
