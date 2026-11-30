import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/site";
import { Header } from "@/components/ui/Header";
import { AnnounceBar, Badge, Footer } from "@/components/home/Chrome";


export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#FBF9F6" }, { media: "(prefers-color-scheme: dark)", color: "#0B0A14" }],
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("title"), template: `%s · Trade Route` },
    description: t("description"),
    alternates: { canonical: `/${locale}`, languages: { en: "/en", ml: "/ml" } },
    openGraph: { title: t("title"), description: t("description"), locale: locale === "ml" ? "ml_IN" : "en_IN", type: "website" },
  };
}

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: "Trade Route Malayalam",
  url: SITE_URL,
  description: "Free gold, forex and crypto trading education in Malayalam.",
  availableLanguage: ["ml", "en"],
};

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700&family=Geist:wght@400..700&family=Geist+Mono:wght@400..600&family=Noto+Sans+Malayalam:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>
        <NextIntlClientProvider>
          <AnnounceBar />
          <Header />
          <main id="top">{children}</main>
          <Footer />
          <Badge />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
