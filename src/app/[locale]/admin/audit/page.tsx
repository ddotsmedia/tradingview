import type { Metadata } from "next";
import { and, count, desc, eq, type SQL } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { auditLog, users } from "@/db/schema";
import { Link } from "@/i18n/routing";
import { adminPage } from "@/lib/admin";
import { pageOf } from "@/lib/admin-utils";
import { AdminHead, Pager, fmt } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Audit log", robots: { index: false } };

export default async function AdminAudit({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ entity?: string; action?: string; page?: string }> }) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);
  await adminPage(locale);
  const [entities, actions] = await Promise.all([
    db().selectDistinct({ v: auditLog.entity }).from(auditLog).orderBy(auditLog.entity),
    db().selectDistinct({ v: auditLog.action }).from(auditLog).orderBy(auditLog.action),
  ]);
  const w: SQL[] = [];
  if (sp.entity) w.push(eq(auditLog.entity, sp.entity));
  if (sp.action) w.push(eq(auditLog.action, sp.action));
  const where = w.length ? and(...w) : undefined;
  const [{ n }] = await db().select({ n: count() }).from(auditLog).where(where);
  const pg = pageOf(sp.page, n);
  const rows = await db().select({ l: auditLog, email: users.email }).from(auditLog).leftJoin(users, eq(users.id, auditLog.actorId)).where(where).orderBy(desc(auditLog.at)).limit(pg.size).offset(pg.offset);

  return (
    <section className="page">
      <AdminHead title="Audit log" lead={`${n} admin actions recorded. Every change made in the admin is logged here.`} />
      <form className="form adm-filter">
        <select name="entity" defaultValue={sp.entity ?? ""}><option value="">All entities</option>{entities.map((e) => <option key={e.v}>{e.v}</option>)}</select>
        <select name="action" defaultValue={sp.action ?? ""}><option value="">All actions</option>{actions.map((a) => <option key={a.v}>{a.v}</option>)}</select>
        <button className="btn btn-line btn-sm">Filter</button>
      </form>
      <div className="panel scroll" style={{ marginTop: 16, padding: 8 }}>
        <table className="table"><thead><tr><th>When (IST)</th><th>Admin</th><th>Action</th><th>Entity</th><th>Details</th></tr></thead>
          <tbody>{rows.map(({ l, email }) => (
            <tr key={l.id}><td className="num">{fmt(l.at)}</td><td>{email ?? "—"}</td><td>{l.action}</td>
              <td>{l.entity === "user" && l.entityId ? <Link href={`/admin/users/${l.entityId}`}>user</Link> : l.entity} {l.entity !== "user" && l.entityId}</td>
              <td>{l.data ? <pre>{JSON.stringify(l.data)}</pre> : "—"}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <Pager page={pg.page} pages={pg.pages} params={{ entity: sp.entity, action: sp.action }} />
    </section>
  );
}
