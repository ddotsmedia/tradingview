import type { Metadata } from "next";
import { and, count, desc, eq, ilike, isNotNull, isNull, or, type SQL } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { Link } from "@/i18n/routing";
import { adminPage } from "@/lib/admin";
import { pageOf } from "@/lib/admin-utils";
import { AdminHead, Pager, Pill, fmt, ExportLink } from "@/components/admin/ui";
import { setRole } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Users", robots: { index: false } };

type Q = { q?: string; role?: string; status?: string; optin?: string; page?: string };

export default async function AdminUsers({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Q> }) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);
  await adminPage(locale);
  const term = (sp.q ?? "").trim().slice(0, 60);
  const where: SQL[] = [];
  if (term) where.push(or(ilike(users.email, `%${term}%`), ilike(users.name, `%${term}%`), ilike(users.phone, `%${term}%`), ilike(users.district, `%${term}%`))!);
  if (sp.role === "student" || sp.role === "mentor" || sp.role === "admin") where.push(eq(users.role, sp.role));
  if (sp.status === "suspended") where.push(isNotNull(users.disabledAt));
  if (sp.status === "active") where.push(isNull(users.disabledAt));
  if (sp.optin === "1") where.push(eq(users.whatsappOptIn, true));
  const w = where.length ? and(...where) : undefined;
  const [{ n }] = await db().select({ n: count() }).from(users).where(w);
  const pg = pageOf(sp.page, n);
  const rows = await db().select().from(users).where(w).orderBy(desc(users.createdAt)).limit(pg.size).offset(pg.offset);
  const qs = new URLSearchParams(Object.entries({ q: term, role: sp.role, status: sp.status, optin: sp.optin }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <section className="page">
      <AdminHead title="Users" lead={`${n} matching`} actions={<ExportLink href={`/api/admin/export/users${qs ? `?${qs}` : ""}`} />} />
      <form className="form adm-filter">
        <input name="q" defaultValue={term} placeholder="Email, name, phone, district" style={{ flex: "1 1 220px" }} />
        <select name="role" defaultValue={sp.role ?? ""}><option value="">All roles</option><option>student</option><option>mentor</option><option>admin</option></select>
        <select name="status" defaultValue={sp.status ?? ""}><option value="">Any status</option><option value="active">Active</option><option value="suspended">Suspended</option></select>
        <select name="optin" defaultValue={sp.optin ?? ""}><option value="">WhatsApp: any</option><option value="1">Opted in</option></select>
        <button className="btn btn-line btn-sm">Filter</button>
        {qs && <Link href="/admin/users" className="btn btn-line btn-sm">Clear</Link>}
      </form>
      <div className="panel scroll" style={{ marginTop: 16, padding: 8 }}>
        <table className="table"><thead><tr><th>Joined</th><th>Name / email</th><th>WhatsApp</th><th>District</th><th>Role</th><th /></tr></thead>
          <tbody>{rows.map((u) => (
            <tr key={u.id}>
              <td className="num">{fmt(u.createdAt).slice(0, 10)}</td>
              <td><Link href={`/admin/users/${u.id}`}>{u.name || "—"}</Link><br /><small>{u.email}</small> {u.disabledAt && <Pill tone="bad">suspended</Pill>}</td>
              <td>{u.phone}{u.whatsappOptIn ? " ✓" : ""}</td><td>{u.district}</td>
              <td><form action={setRole} style={{ display: "flex", gap: 6 }}><input type="hidden" name="userId" value={u.id} />
                <select name="role" defaultValue={u.role} style={{ minHeight: 36 }}><option>student</option><option>mentor</option><option>admin</option></select><button className="btn btn-line btn-sm">Set</button></form></td>
              <td><Link className="btn btn-line btn-sm" href={`/admin/users/${u.id}`}>Open</Link></td>
            </tr>
          ))}</tbody>
        </table>
        {rows.length === 0 && <p className="lead" style={{ padding: 16 }}>No users match.</p>}
      </div>
      <Pager page={pg.page} pages={pg.pages} params={{ q: term, role: sp.role, status: sp.status, optin: sp.optin }} />
    </section>
  );
}
