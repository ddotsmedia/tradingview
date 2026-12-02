"use client";
import { useActionState } from "react";
import { changeStaffPassword } from "@/app/[locale]/admin/settings/actions";

export function PasswordForm() {
  const [res, action, pending] = useActionState(changeStaffPassword, null);
  return (
    <form action={action} className="form panel adm-form" key={res === "ok" ? "done" : "form"}>
      <h2 className="full" style={{ fontSize: 16 }}>Change admin password</h2>
      <p className="lead full" style={{ fontSize: 14, marginTop: -6 }}>Used at /en/staff. At least 12 characters. Other signed-in admin sessions are signed out.</p>
      <label className="full">Current password<input type="password" name="current" required autoComplete="current-password" /></label>
      <label>New password<input type="password" name="next" required minLength={12} autoComplete="new-password" /></label>
      <label>Repeat new password<input type="password" name="again" required minLength={12} autoComplete="new-password" /></label>
      {res && <p className={`full adm-pill ${res === "ok" ? "ok" : "bad"} pw-msg`} role="status" style={{ padding: "8px 12px", borderRadius: 10, fontSize: 14 }}>{res === "ok" ? "Password changed. Use the new one next time you sign in." : res}</p>}
      <button className="btn btn-gold btn-sm full" style={{ justifySelf: "start" }} disabled={pending}>{pending ? "Saving…" : "Change password"}</button>
    </form>
  );
}
