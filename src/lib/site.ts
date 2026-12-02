import { getLinks } from "@/lib/settings";

// Community links: Admin → Settings, falling back to env, then "#". Broker links stay env-only (legal gate).
export async function siteLinks() {
  return { ...(await getLinks()), exness: process.env.BROKER_EXNESS_URL || "#", vantage: process.env.BROKER_VANTAGE_URL || "#" };
}

export const SITE_URL = process.env.SITE_URL || "http://localhost:3000";

export const ext = (href: string) => (href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {});
