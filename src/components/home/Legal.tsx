import { getTranslations } from "next-intl/server";

export async function Legal({ k }: { k: "privacy" | "terms" }) {
  const t = await getTranslations("pages");
  return (
    <section className="page">
      <div className="wrap prose">
        <h1 style={{ fontSize: "clamp(32px,4vw,52px)" }}>{t(`${k}Title`)}</h1>
        <p>{t(`${k}Body`)}</p>
      </div>
    </section>
  );
}
