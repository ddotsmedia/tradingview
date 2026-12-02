import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Roadmap } from "@/components/home/Sections";
import { currentUser } from "@/lib/session";
import { getProgress } from "@/lib/learn-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pages" });
  return { title: t("coursesTitle") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, user] = await Promise.all([getTranslations("learn"), currentUser()]);
  let progress: Record<number, string> | undefined;
  if (user) {
    try {
      const p = await getProgress(user.id);
      progress = Object.fromEntries(Object.entries(p).map(([n, m]) => [n, m.complete ? `✓ ${t("done")}` : t("progress", { done: m.done, total: m.lessons })]));
    } catch { /* DB down: plain roadmap */ }
  }
  return <Roadmap asPage progress={progress} />;
}
