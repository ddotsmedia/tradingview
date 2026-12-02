import { metaTitle } from "@/lib/meta";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { currentUser } from "@/lib/session";
import { getDoneLessonIds, getModule } from "@/lib/learn-data";
import { videoEmbedUrl } from "@/lib/learn";
import { markLessonDone } from "../../actions";

export const dynamic = "force-dynamic";
export const generateMetadata = metaTitle("lesson");

export default async function LessonPage({ params }: { params: Promise<{ locale: string; module: string; lesson: string }> }) {
  const { locale, module, lesson } = await params;
  setRequestLocale(locale);
  const n = Number(module), id = Number(lesson);
  if (!Number.isInteger(n) || !Number.isInteger(id)) notFound();
  const [t, tc, user, data] = await Promise.all([getTranslations("learn"), getTranslations("courses"), currentUser(), getModule(n).catch(() => null)]);
  const idx = data?.lessons.findIndex((l) => l.id === id) ?? -1;
  if (!data || idx < 0) notFound();
  const l = data.lessons[idx], prev = data.lessons[idx - 1], next = data.lessons[idx + 1];
  const ml = locale === "ml";
  const done = user ? (await getDoneLessonIds(user.id, [l.id])).has(l.id) : false;
  const src = videoEmbedUrl(l.videoId);
  const notes = (ml ? l.notesMl : l.notesEn) || (ml ? l.notesEn : l.notesMl);

  return (
    <section className="page">
      <div className="wrap" style={{ maxWidth: 960 }}>
        <Link href={`/courses/${n}`} className="kicker">{t("module", { n })} · {tc(`m${n}`)}</Link>
        <h1 style={{ fontSize: "clamp(26px,3.4vw,40px)", marginTop: 14 }}>{ml ? l.titleMl : l.titleEn}</h1>

        <div className="panel" style={{ marginTop: 20, overflow: "hidden", aspectRatio: "16/9", display: "grid", placeItems: "center" }}>
          {src ? (
            <iframe src={src} title={l.titleEn} style={{ width: "100%", height: "100%", border: 0 }} allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
          ) : (
            <p className="note">{t("noVideo")}</p>
          )}
        </div>

        <div className="cta-row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          {user ? (
            done ? <span className="soon">✓ {t("done")}</span> : (
              <form action={markLessonDone}><input type="hidden" name="lessonId" value={l.id} /><button className="btn btn-gold">{t("markDone")}</button></form>
            )
          ) : <Link href="/login" className="btn btn-line">{t("signInToSave")}</Link>}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {prev && <Link href={`/courses/${n}/${prev.id}`} className="btn btn-line btn-sm">{t("prev")}</Link>}
            {next ? <Link href={`/courses/${n}/${next.id}`} className="btn btn-line btn-sm">{t("next")}</Link>
              : data.questions.length > 0 && <Link href={`/courses/${n}/quiz`} className="btn btn-line btn-sm">{t("takeQuiz")}</Link>}
          </div>
        </div>

        {notes && (
          <div className="prose" style={{ marginTop: 36 }}>
            <h2 style={{ fontSize: 22 }}>{t("notes")}</h2>
            {notes.split(/\n{2,}/).map((p, i) => <p key={i} style={{ whiteSpace: "pre-line" }}>{p}</p>)}
          </div>
        )}
      </div>
    </section>
  );
}
