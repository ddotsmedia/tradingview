import type { Metadata } from "next";
import { desc, ilike, or } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { adminPage } from "@/lib/admin";
import { setRole } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Users", robots: { index: false } };

export default async function AdminUsers({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const { locale } = await params;
  const { q } = await searchParams;
  setRequestLocale(locale);
  await adminPage(locale);
  const term = (q ?? "").trim().slice(0, 60);
  const base = db().select().from(users);
  const rows = await (term ? base.where(or(ilike(users.email, `%${term}%`), ilike(users.name, `%${term}%`), ilike(users.phone, `%${term}%`))) : base).orderBy(desc(users.createdAt)).limit(100);

  return (
    <section className="page">
      <div className="wrap">
        <h1 style={{ fontSize: "clamp(28px,3.5vw,44px)" }}>Users</h1>
        <form className="form" style={{ marginTop: 16, display: "flex", gap: 10, maxWidth: 520 }}><input name="q" defaultValue={term} placeholder="Search email, name or phone" style={{ flex: 1 }} /><button className="btn btn-line">Search</button></form>
        <div className="panel scroll" style={{ marginTop: 20, padding: 8 }}>
          <table className="table"><thead><tr><th>Joined</th><th>Name / email</th><th>WhatsApp</th><th>District</th><th>Role</th></tr></thead>
            <tbody>{rows.map((u) => (
              <tr key={u.id}><td className="num">{u.createdAt.toISOString().slice(0, 10)}</td><td>{u.name}<br /><small>{u.email}</small></td><td>{u.phone}{u.whatsappOptIn ? " ✓" : ""}</td><td>{u.district}</td>
                <td><form action={setRole} style={{ display: "flex", gap: 6 }}><input type="hidden" name="userId" value={u.id} />
                  <select name="role" defaultValue={u.role} style={{ minHeight: 36 }}><option>student</option><option>mentor</option><option>admin</option></select><button className="btn btn-line btn-sm">Set</button></form></td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
