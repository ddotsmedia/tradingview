import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { modules, quizQuestions } from "@/db/schema";
import { adminPage } from "@/lib/admin";
import { deleteQuestion, saveQuestion } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Quizzes", robots: { index: false } };

export default async function AdminQuizzes({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ edit?: string; module?: string }> }) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);
  await adminPage(locale);
  const rows = await db().select({ q: quizQuestions, n: modules.number }).from(quizQuestions).innerJoin(modules, eq(modules.id, quizQuestions.moduleId)).orderBy(asc(modules.number), asc(quizQuestions.sort));
  const e = rows.find((r) => r.q.id === Number(sp.edit));
  const mod = Number(sp.module) || 0;
  const shown = mod ? rows.filter((r) => r.n === mod) : rows;
  const perModule = new Map<number, number>();
  for (const r of rows) perModule.set(r.n, (perModule.get(r.n) ?? 0) + 1);

  return (
    <section className="page">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,3.5vw,44px)" }}>Quiz questions</h1>
        <p className="lead" style={{ marginTop: 8 }}>Pass mark is 70%. One option per line, same number of lines in both languages.</p>
        <form action={saveQuestion} className="form panel" style={{ padding: 24, marginTop: 24, maxWidth: 760 }} key={e?.q.id ?? "new"}>
          {e && <input type="hidden" name="id" value={e.q.id} />}
          <label>Module (1–11)<input name="module" type="number" min={1} max={11} required defaultValue={e?.n ?? (mod || 1)} /></label>
          <label>Order<input name="sort" type="number" min={0} defaultValue={e?.q.sort ?? 0} /></label>
          <label>Question (English)<input name="qEn" required defaultValue={e?.q.qEn} /></label>
          <label>Question (Malayalam)<input name="qMl" required lang="ml" defaultValue={e?.q.qMl} /></label>
          <label>Options (English, one per line)<textarea name="optionsEn" required defaultValue={e?.q.options.map((o) => o.en).join("\n")} /></label>
          <label>Options (Malayalam, one per line)<textarea name="optionsMl" required lang="ml" defaultValue={e?.q.options.map((o) => o.ml).join("\n")} /></label>
          <label>Correct option number<input name="answer" type="number" min={1} required defaultValue={(e?.q.answerIdx ?? 0) + 1} /></label>
          <div style={{ display: "flex", gap: 8 }}><button className="btn btn-gold">{e ? "Save changes" : "Add question"}</button>{e && <a className="btn btn-line" href="?">Cancel</a>}</div>
        </form>
        <form className="form adm-filter" style={{ marginTop: 28 }}>
          <select name="module" defaultValue={mod || ""}><option value="">All modules ({rows.length})</option>{Array.from({ length: 11 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>Module {m} ({perModule.get(m) ?? 0})</option>)}</select>
          <button className="btn btn-line btn-sm">Show</button>
        </form>
        <div className="panel scroll" style={{ marginTop: 12, padding: 8 }}>
          <table className="table"><thead><tr><th>Module</th><th>Question</th><th>Answer</th><th /></tr></thead>
            <tbody>{shown.map(({ q, n }) => (
              <tr key={q.id}><td>{n}</td><td>{q.qEn}<br /><small lang="ml">{q.qMl}</small></td><td>{q.options[q.answerIdx]?.en}</td>
                <td style={{ whiteSpace: "nowrap" }}><a className="btn btn-line btn-sm" href={`?edit=${q.id}`}>Edit</a>{" "}<form action={deleteQuestion} className="adm-inline"><input type="hidden" name="id" value={q.id} /><button className="btn btn-line btn-sm">Delete</button></form></td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
