export const dynamic = "force-dynamic"; // SITE_URL is runtime env, not build-time
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/en/admin", "/ml/admin", "/en/login", "/ml/login", "/en/staff", "/ml/staff"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
