import type { ReactNode } from "react";
import { auth, signOut } from "@/auth";
import { AdminShell, type NavGroup } from "@/components/admin/AdminShell";
import { flags } from "@/lib/flags";

// Admin app shell (English; admins are staff). Each page still enforces the admin role itself.
export default async function AdminLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  let s = null;
  try { s = await auth(); } catch { s = null; }
  const user = s?.user?.email ? { email: s.user.email, role: s.user.role } : null;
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
  return <div className="ad"><AdminShell groups={groups} user={user} signOut={out}>{children}</AdminShell></div>;
}
