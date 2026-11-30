import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { currentUser } from "@/lib/session";
import { getDoneLessonIds, getModule } from "@/lib/learn-data";

export const dynamic = "force-dynamic";

const num = (s: string) => (/^\d{1,2}$/.test(s) ? Number(s) : NaN);

export async function generateMetadata({ params }: { params: Promise<{ locale: string; module: string }> }): Promise<Metadata> {
  const { locale, module } = await params;
  const t = await getTranslations({ locale, namespace: "courses" });
  const n = num(module);
  return { title: n >= 1 && n <= 11 ? t(`m${n}`) : "Course" };
}

export default async function ModulePage({ params }: { params: Promise<{ locale: string; module: string }> }) {
  const { locale, module } = await params;
  setRequestLocale(locale);
  const n = num(module);
  if (!(n >= 1 && n <= 11)) notFound();
  const [t, tc, user, data] = await Promise.all([getTranslations("learn"), getTranslations("courses"), currentUser(), getModule(n).catch(() => null)]);
  if (!data) notFound();
  const done = user ? await getDoneLessonIds(user.id, data.lessons.map((l) => l.id)) : new Set<number>();
  const ml = locale === "ml";

  return (
    <section className="page">
      <div className="wrap" style={{ maxWidth: 860 }}>
        <Link href="/courses" className="kicker">{t("back")}</Link>
        <h1 style={{ fontSize: "clamp(30px,4vw,48px)", marginTop: 14 }}>{t("module", { n })} · {tc(`m${n}`)}</h1>
        <p className="lead" style={{ marginTop: 10 }}>{tc(`m${n}s`)}</p>
        {!user && <p className="note"><Link href="/login" style={{ color: "var(--gold-ink)", fontWeight: 700 }}>{t("signIn")}</Link> · {t("signInToSave")}</p>}

        <h2 style={{ fontSize: 24, marginTop: 36 }}>{t("lessons")}</h2>
        {data.lessons.length === 0 ? (
          <p className="note">{t("noLessons")}</p>
        ) : (
          <div className="panel" style={{ marginTop: 12, padding: "6px 22px" }}>
            {data.lessons.map((l, i) => (
              <Link key={l.id} href={`/courses/${n}/${l.id}`} className="mod">
                <i>{String(i + 1).padStart(2, "0")}</i>
                <div><b>{ml ? l.titleMl : l.titleEn}</b><small>{l.durationS ? `${Math.round(l.durationS / 60)} min` : ""}{done.has(l.id) ? ` · ✓ ${t("done")}` : ""}</small></div>
              </Link>
            ))}
          </div>
        )}

        {data.questions.length > 0 && (
          <div className="cta-row"><Link href={`/courses/${n}/quiz`} className="btn btn-gold">{t("takeQuiz")}</Link></div>
        )}
      </div>
    </section>
  );
}
