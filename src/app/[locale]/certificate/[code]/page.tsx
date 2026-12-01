import { metaTitle } from "@/lib/meta";
import { eq } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/db";
import { certificates, users } from "@/db/schema";
import { BrandMark } from "@/components/ui/icons";
import { PrintButton } from "@/components/learn/PrintButton";

export const dynamic = "force-dynamic";
export const generateMetadata = metaTitle("certificate", { robots: { index: false } });

// Public, printable certificate; doubles as the verification page (/verify/<code> redirects here).
export default async function Certificate({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("cert");
  const clean = code.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, 10);
  const [row] = await db().select({ code: certificates.code, issuedAt: certificates.issuedAt, name: users.name, email: users.email })
    .from(certificates).innerJoin(users, eq(users.id, certificates.userId)).where(eq(certificates.code, clean)).catch(() => []);

  if (!row) return <section className="page"><div className="wrap prose"><h1 style={{ fontSize: 36 }}>{t("invalid")}</h1></div></section>;
  const name = row.name || row.email?.split("@")[0] || "Trade Route learner";

  return (
    <section className="page">
      <div className="wrap" style={{ maxWidth: 900 }}>
        <div className="panel" style={{ padding: "clamp(28px,6vw,64px)", textAlign: "center", border: "2px solid var(--gold)" }}>
          <div style={{ display: "flex", justifyContent: "center" }}><BrandMark /></div>
          <p className="kicker" style={{ justifyContent: "center", marginTop: 18 }}>{t("valid")}</p>
          <h1 style={{ fontSize: "clamp(28px,4vw,46px)", marginTop: 10 }}>{t("title")}</h1>
          <p className="gold-text" style={{ fontFamily: "var(--display)", fontSize: "clamp(30px,5vw,56px)", marginTop: 24 }}>{name}</p>
          <p className="lead" style={{ margin: "16px auto 0" }}>{t("body")}</p>
          <p className="note num">{t("issued")}: {row.issuedAt.toISOString().slice(0, 10)} · {t("code")}: {row.code}</p>
        </div>
        <div className="cta-row" style={{ justifyContent: "center" }}><PrintButton label={t("print")} /></div>
      </div>
    </section>
  );
}
