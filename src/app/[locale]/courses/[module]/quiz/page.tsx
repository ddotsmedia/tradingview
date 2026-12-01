import { metaTitle } from "@/lib/meta";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { currentUser } from "@/lib/session";
import { getModule } from "@/lib/learn-data";
import { QuizForm } from "@/components/learn/QuizForm";

export const dynamic = "force-dynamic";
export const generateMetadata = metaTitle("quiz");

export default async function QuizPage({ params }: { params: Promise<{ locale: string; module: string }> }) {
  const { locale, module } = await params;
  setRequestLocale(locale);
  const n = Number(module);
  if (!(n >= 1 && n <= 11)) notFound();
  const [t, tc, user, data] = await Promise.all([getTranslations("learn"), getTranslations("courses"), currentUser(), getModule(n).catch(() => null)]);
  if (!data || !data.questions.length) notFound();
  const ml = locale === "ml";
  // Answer keys stay on the server; the client only gets question text and options.
  const qs = data.questions.map((q) => ({ id: q.id, q: ml ? q.qMl : q.qEn, options: q.options.map((o) => (ml ? o.ml : o.en)) }));

  return (
    <section className="page">
      <div className="wrap" style={{ maxWidth: 760 }}>
        <Link href={`/courses/${n}`} className="kicker">{t("module", { n })} · {tc(`m${n}`)}</Link>
        <h1 style={{ fontSize: "clamp(28px,3.6vw,42px)", marginTop: 14 }}>{t("quiz")}</h1>
        {user ? (
          <QuizForm module={n} questions={qs} labels={{ submit: t("submit"), passed: t("passed"), failed: t("failed"), score: t("score") }} />
        ) : (
          <p className="note"><Link href="/login" className="btn btn-gold">{t("signIn")}</Link></p>
        )}
      </div>
    </section>
  );
}
