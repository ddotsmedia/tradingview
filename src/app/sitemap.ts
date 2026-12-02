export const dynamic = "force-dynamic"; // SITE_URL is runtime env, not build-time
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

const PATHS = ["", "/about", "/courses", "/markets", "/championship", "/faq", "/risk", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((p) => ({
    url: `${SITE_URL}/ml${p}`,
    changeFrequency: p === "/markets" ? "daily" : "weekly",
    priority: p === "" ? 1 : 0.7,
    alternates: { languages: { ml: `${SITE_URL}/ml${p}`, en: `${SITE_URL}/en${p}` } },
  }));
}
