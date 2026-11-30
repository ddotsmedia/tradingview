"use client";
import { useTranslations } from "next-intl";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("pages");
  return (
    <section className="page">
      <div className="wrap prose">
        <h1 style={{ fontSize: "clamp(32px,4vw,52px)" }}>{t("error")}</h1>
        <p><button type="button" className="btn btn-gold" onClick={reset} style={{ marginTop: 16 }}>{t("retry")}</button></p>
      </div>
    </section>
  );
}
