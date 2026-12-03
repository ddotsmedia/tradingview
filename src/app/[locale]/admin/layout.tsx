import type { ReactNode } from "react";
import { count, desc, gt } from "drizzle-orm";
import { auth, signOut } from "@/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { AdminShell, type NavGroup, type Notice } from "@/components/admin/AdminShell";
import { flags } from "@/lib/flags";

// Applies saved appearance (theme, accent, sidebar, density) to .ad before first paint — no theme flash.
const PREFS_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem("tr-admin-ui")||"{}"),e=document.currentScript.parentElement;e.dataset.theme=p.theme||"system";e.dataset.accent=p.accent||"indigo";e.dataset.side=p.side||"dark";e.dataset.density=p.density||"comfortable";if(p.collapsed)e.dataset.collapsed=""}catch(_){}})()`;

// Admin app shell (English; admins are staff). Each page still enforces the admin role itself.
export default async function AdminLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  let s = null;
  try { s = await auth(); } catch { s = null; }
  const isAdmin = s?.user?.role === "admin";
  const user = s?.user?.email ? { email: s.user.email, role: s.user.role } : null;

  // Bell: newest sign-ups (only queried for admins).
  let notices: { count24h: number; items: Notice[] } = { count24h: 0, items: [] };
  if (isAdmin) {
    try {
      const [c] = await db().select({ n: count() }).from(users).where(gt(users.createdAt, new Date(Date.now() - 86400e3)));
      const items = await db().select({ id: users.id, name: users.name, email: users.email, at: users.createdAt }).from(users)
        .where(gt(users.createdAt, new Date(Date.now() - 7 * 86400e3))).orderBy(desc(users.createdAt)).limit(8);
      notices = { count24h: Number(c?.n ?? 0), items: items.map((i) => ({ ...i, at: i.at.toISOString() })) };
    } catch { /* bell stays empty if the DB is unreachable */ }
  }

  const groups: NavGroup[] = [
    ["Overview", [["/admin", "Dashboard", "dashboard"], ["/admin/analytics", "Analytics", "studies"]]],
    ["Learning", [["/admin/lessons", "Lessons", "lessons"], ["/admin/quizzes", "Quizzes", "quizzes"], ["/admin/live", "Live sessions", "live"], ["/admin/studies", "Market studies", "studies"], ["/admin/certificates", "Certificates", "certificates"]]],
    ["People", [["/admin/users", "Users", "users"], ["/admin/mentors", "Mentors", "mentors"], ["/admin/announcements", "Announcements", "announcements"]]],
    ["Championship", [["/admin/contests", "Contests", "contests"], ...(flags().brokers ? [["/admin/brokers", "Brokers", "brokers"] as const] : [])]],
    ["System", [["/admin/settings", "Settings", "settings"], ["/admin/audit", "Audit log", "audit"], ["/admin/system", "System health", "system"]]],
  ];
  async function out() {
    "use server";
    await signOut({ redirectTo: `/${locale}` });
  }
  return (
    <div className="ad" data-theme="system" data-accent="indigo" data-side="dark" data-density="comfortable" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      <AdminShell groups={groups} user={user} signOut={out} notices={notices}>{children}</AdminShell>
    </div>
  );
}
