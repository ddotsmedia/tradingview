"use client";
import { useActionState } from "react";
import { staffSignIn } from "@/app/[locale]/(site)/staff/actions";

export function StaffForm({ locale }: { locale: string }) {
  const [err, action, pending] = useActionState(staffSignIn, null);
  return (
    <form action={action} className="form" style={{ marginTop: 24 }}>
      <input type="hidden" name="locale" value={locale} />
      <label>Email<input type="email" name="email" required autoComplete="username" /></label>
      <label>Password<input type="password" name="password" required autoComplete="current-password" /></label>
      {err && <p className="flash staff-err" style={{ background: "var(--bear-soft)", color: "var(--bear)" }} role="alert">{err}</p>}
      <button className="btn btn-gold" disabled={pending}>{pending ? "Signing in…" : "Sign in to admin"}</button>
    </form>
  );
}
