import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { About, Community } from "@/components/home/Sections";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return { title: t("title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <><About withMentor /><Community /></>;
}
