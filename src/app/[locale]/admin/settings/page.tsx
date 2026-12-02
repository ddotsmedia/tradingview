import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { adminPage } from "@/lib/admin";
import { LINK_KEYS } from "@/lib/admin-utils";
import { flags } from "@/lib/flags";
import { getSettings } from "@/lib/settings";
import { AdminHead, Pill } from "@/components/admin/ui";
import { saveLinks } from "./actions";
import { PasswordForm } from "@/components/admin/PasswordForm";
import { staffConfig } from "@/lib/staff-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin · Settings", robots: { index: false } };

export default async function AdminSettings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await adminPage(locale);
  const s = await getSettings();
  const f = flags();

  return (
    <section className="page">
      <AdminHead title="Settings" lead="Changes apply to the live site immediately." />
      <form action={saveLinks} className="form panel adm-form">
        <h2 className="full" style={{ fontSize: 18 }}>Community links</h2>
        <p className="lead full" style={{ fontSize: 14, marginTop: -6 }}>Used by the hero, Community and Join buttons. Leave empty to use the server default.</p>
        {LINK_KEYS.map(([k, label, env]) => (
          <label key={k}>{label}
            <input name={k} type="url" placeholder={process.env[env] || "https://…"} defaultValue={s.get(`link.${k}`) ?? ""} />
          </label>
        ))}
        <button className="btn btn-gold btn-sm full" style={{ justifySelf: "start" }}>Save links</button>
      </form>

      {staffConfig().enabled && <div style={{ marginTop: 16 }}><PasswordForm /></div>}

      <div className="panel adm-card" style={{ marginTop: 16 }}>
        <h2>Feature flags (read-only)</h2>
        <p className="lead" style={{ fontSize: 14, marginBottom: 12 }}>Set on the server in /opt/traderoute/.env. Keep both off until the legal opinion is in.</p>
        <dl className="adm-kv">
          <dt>Partner brokers</dt><dd><Pill tone={f.brokers ? "warn" : "mute"}>{f.brokers ? "ON" : "off"}</Pill></dd>
          <dt>Championship join</dt><dd><Pill tone={f.championshipJoin ? "warn" : "mute"}>{f.championshipJoin ? "ON" : "off"}</Pill></dd>
        </dl>
      </div>
    </section>
  );
}
