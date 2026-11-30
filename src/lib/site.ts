// Public links come from env so they can be set per environment without code changes.
// Unset links fall back to "#" and are listed in the launch checklist (docs/LAUNCH.md).
const env = (k: string, d = "#") => process.env[k] || d;

export function siteLinks() {
  return {
    whatsapp: env("NEXT_PUBLIC_WHATSAPP_URL"),
    telegram: env("NEXT_PUBLIC_TELEGRAM_URL"),
    youtube: env("NEXT_PUBLIC_YOUTUBE_URL", "https://www.youtube.com/results?search_query=Trade+Route+Malayalam"),
    instagram: env("NEXT_PUBLIC_INSTAGRAM_URL"),
    exness: env("BROKER_EXNESS_URL"),
    vantage: env("BROKER_VANTAGE_URL"),
  };
}

export const SITE_URL = process.env.SITE_URL || "http://localhost:3000";

export const ext = (href: string) => (href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {});
