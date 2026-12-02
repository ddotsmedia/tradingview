import type { Metadata } from "next";
import { count, desc, eq, ilike, or } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { certificates, users } from "@/db/schema";
import { Link } from "@/i18n/routing";
import { adminPage } from "@/lib/admin";
import { pageOf } from "@/lib/admin-utils";
import { AdminHead, Pager, fmt, ExportLink } from "@/components/admin/ui";
import { revokeCertificate } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Certificates", robots: { index: false } };

export default async function AdminCertificates({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string; page?: string }> }) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);
  await adminPage(locale);
  const q = (sp.q ?? "").trim().slice(0, 60);
  const w = q ? or(ilike(certificates.code, `%${q}%`), ilike(users.email, `%${q}%`), ilike(users.name, `%${q}%`)) : undefined;
  const [{ n }] = await db().select({ n: count() }).from(certificates).innerJoin(users, eq(users.id, certificates.userId)).where(w);
  const pg = pageOf(sp.page, n);
  const rows = await db().select({ c: certificates, u: users }).from(certificates).innerJoin(users, eq(users.id, certificates.userId)).where(w).orderBy(desc(certificates.issuedAt)).limit(pg.size).offset(pg.offset);

  return (
    <section className="page">
      <AdminHead title="Certificates" lead={`${n} issued. Issued automatically when a student completes all 11 modules.`} actions={<ExportLink href="/api/admin/export/certificates" />} />
      <form className="form adm-filter"><input name="q" defaultValue={q} placeholder="Code, email or name" style={{ flex: "1 1 240px" }} /><button className="btn btn-line btn-sm">Search</button></form>
      <div className="panel scroll" style={{ marginTop: 16, padding: 8 }}>
        <table className="table"><thead><tr><th>Issued</th><th>Code</th><th>Student</th><th /></tr></thead>
          <tbody>{rows.map(({ c, u }) => (
            <tr key={c.id}><td className="num">{fmt(c.issuedAt)}</td><td className="num"><Link href={`/verify/${c.code}`}>{c.code}</Link></td>
              <td><Link href={`/admin/users/${u.id}`}>{u.name || u.email}</Link><br /><small>{u.email}</small></td>
              <td><form action={revokeCertificate}><input type="hidden" name="id" value={c.id} /><button className="btn btn-line btn-sm adm-danger">Revoke</button></form></td></tr>
          ))}</tbody>
        </table>
        {rows.length === 0 && <p className="lead" style={{ padding: 16 }}>No certificates yet.</p>}
      </div>
      <Pager page={pg.page} pages={pg.pages} params={{ q }} />
    </section>
  );
}
