import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

// Localized <title> from messages "meta" namespace; extra = other static metadata (robots etc.)
export const metaTitle = (key: string, extra: Metadata = {}) =>
  async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "meta" });
    return { ...extra, title: t(key) };
  };
