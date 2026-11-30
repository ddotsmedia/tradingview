import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";

export default async function NotFound() {
  const t = await getTranslations("pages");
  return (
    <section className="page">
      <div className="wrap prose">
        <h1 style={{ fontSize: "clamp(32px,4vw,52px)" }}>{t("notFound")}</h1>
        <p>{t("notFoundLead")}</p>
        <p><Link href="/" className="btn btn-gold" style={{ marginTop: 16 }}>{t("home")}</Link></p>
      </div>
    </section>
  );
}
