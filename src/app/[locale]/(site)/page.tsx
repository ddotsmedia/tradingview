import { setRequestLocale } from "next-intl/server";
import { Hero, Ticker } from "@/components/home/Hero";
import { About, Brokers, Championship, Community, Cta, Faq, Free, Markets, Ribbons, Risk, Roadmap, Why } from "@/components/home/Sections";

export const dynamic = "force-dynamic"; // mentor, announcements and flags are read per request

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <Hero />
      <Ticker />
      <Free />
      <About />
      <Why />
      <Roadmap />
      <Ribbons />
      <Markets />
      <Championship />
      <Brokers />
      <Community />
      <Faq />
      <Cta />
      <Risk />
    </>
  );
}
