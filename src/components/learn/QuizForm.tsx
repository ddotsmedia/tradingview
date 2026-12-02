"use client";
import { useActionState } from "react";
import { submitQuiz, type QuizResult } from "@/app/[locale]/(site)/courses/actions";

type Q = { id: number; q: string; options: string[] };

export function QuizForm({ module, questions, labels }: { module: number; questions: Q[]; labels: Record<"submit" | "passed" | "failed" | "score", string> }) {
  const [res, action, pending] = useActionState<QuizResult, FormData>(submitQuiz, null);
  return (
    <form action={action} className="form" style={{ maxWidth: "none", marginTop: 24 }}>
      <input type="hidden" name="module" value={module} />
      {questions.map((q, i) => (
        <fieldset key={q.id} className="panel" style={{ padding: 20, border: "1px solid var(--line)" }}>
          <legend style={{ fontWeight: 700, padding: "0 6px" }}>{i + 1}. {q.q}</legend>
          {q.options.map((o, k) => (
            <label key={k} style={{ display: "flex", gap: 10, alignItems: "center", fontWeight: 500, marginTop: 8 }}>
              <input type="radio" name={`q${q.id}`} value={k} required style={{ minHeight: 0, width: 18, height: 18 }} /> {o}
            </label>
          ))}
        </fieldset>
      ))}
      <button className="btn btn-gold" disabled={pending}>{labels.submit}</button>
      {res && (
        <p className="flash" style={res.passed ? undefined : { background: "var(--bear-soft)", color: "var(--bear)" }} role="status">
          {labels.score}: {res.scorePct}% · {res.passed ? labels.passed : labels.failed}
        </p>
      )}
    </form>
  );
}
