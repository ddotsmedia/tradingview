import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { db } from "@/db";
import { brokerAccounts } from "@/db/schema";
import { flags } from "@/lib/flags";
import { currentUser } from "@/lib/session";
import { Brokers } from "@/components/home/Sections";
import { linkAccount } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Partner brokers" };

// Whole page exists only when FEATURE_BROKERS=true (legal gate).
export default async function Partners({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!flags().brokers) notFound();
  const [t, user] = await Promise.all([getTranslations("partner"), currentUser()]);
  const mine = user ? await db().select().from(brokerAccounts).where(eq(brokerAccounts.userId, user.id)) : [];

  return (
    <>
      <div style={{ paddingTop: 48 }}><Brokers /></div>
      <section style={{ paddingTop: 0 }}>
        <div className="wrap" style={{ maxWidth: 760 }}>
          <h2>{t("title")}</h2>
          <p className="lead">{t("lead")}</p>
          {user ? (
            <form action={linkAccount} className="form panel" style={{ padding: 22, marginTop: 18 }}>
              <label>{t("broker")}<select name="broker"><option value="exness">Exness</option><option value="vantage">Vantage</option></select></label>
              <label>{t("account")}<input name="accountId" required pattern="[A-Za-z0-9-]{4,30}" maxLength={30} /></label>
              <button className="btn btn-gold">{t("submit")}</button>
            </form>
          ) : <p className="cta-row"><Link href="/login" className="btn btn-gold">Sign in</Link></p>}
          {mine.length > 0 && (
            <div className="panel board" style={{ marginTop: 18 }}>
              <div className="board-head"><b>{t("mine")}</b></div>
              {mine.map((m) => <div className="row" key={m.id} style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}><span>{m.broker} · {m.accountId}</span><span className="soon">{m.status}</span></div>)}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
