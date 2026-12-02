import type { Metadata } from "next";
import { asc, desc } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { mentors } from "@/db/schema";
import { adminPage } from "@/lib/admin";
import { AdminHead, Pill } from "@/components/admin/ui";
import { deleteMentor, saveMentor } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Mentors", robots: { index: false } };

export default async function AdminMentors({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ edit?: string }> }) {
  const { locale } = await params;
  const { edit } = await searchParams;
  setRequestLocale(locale);
  await adminPage(locale);
  const rows = await db().select().from(mentors).orderBy(desc(mentors.isLead), asc(mentors.id));
  const e = rows.find((m) => m.id === Number(edit));

  return (
    <section className="page">
      <AdminHead title="Mentors" lead="The lead mentor appears in the About section of the home page. Photo: a square image (at least 600×600) hosted on https." />
      <form action={saveMentor} className="form panel adm-form" key={e?.id ?? "new"}>
        {e && <input type="hidden" name="id" value={e.id} />}
        <label>Name<input name="name" required defaultValue={e?.name} /></label>
        <label>Years teaching<input name="yearsTeaching" type="number" min={0} max={60} defaultValue={e?.yearsTeaching ?? 3} /></label>
        <label>Title (English)<input name="titleEn" required defaultValue={e?.titleEn ?? "Lead Mentor"} /></label>
        <label>Title (Malayalam)<input name="titleMl" required lang="ml" defaultValue={e?.titleMl ?? "ലീഡ് മെന്റർ"} /></label>
        <label className="full">Photo URL (https)<input name="photoUrl" type="url" placeholder="https://…" defaultValue={e?.photoUrl ?? ""} /></label>
        <label>Bio (English)<textarea name="bioEn" defaultValue={e?.bioEn ?? ""} /></label>
        <label>Bio (Malayalam)<textarea name="bioMl" lang="ml" defaultValue={e?.bioMl ?? ""} /></label>
        <label className="adm-check full"><input type="checkbox" name="isLead" defaultChecked={e?.isLead ?? rows.length === 0} />Lead mentor (shown on home page)</label>
        <div className="full" style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-gold btn-sm">{e ? "Save changes" : "Add mentor"}</button>
          {e && <a className="btn btn-line btn-sm" href="?">Cancel</a>}
        </div>
      </form>
      <div className="panel scroll" style={{ marginTop: 20, padding: 8 }}>
        <table className="table"><thead><tr><th>Photo</th><th>Name</th><th>Title</th><th>Years</th><th /></tr></thead>
          <tbody>{rows.map((m) => (
            <tr key={m.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <td>{m.photoUrl ? <img src={m.photoUrl} alt="" width={44} height={44} style={{ borderRadius: 10, objectFit: "cover" }} /> : "—"}</td>
              <td>{m.name} {m.isLead && <Pill tone="ok">lead</Pill>}</td><td>{m.titleEn}<br /><small lang="ml">{m.titleMl}</small></td><td className="num">{m.yearsTeaching}</td>
              <td style={{ whiteSpace: "nowrap" }}><a className="btn btn-line btn-sm" href={`?edit=${m.id}`}>Edit</a>{" "}
                <form action={deleteMentor} className="adm-inline"><input type="hidden" name="id" value={m.id} /><button className="btn btn-line btn-sm">Delete</button></form></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}
