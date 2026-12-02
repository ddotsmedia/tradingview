import type { ReactNode } from "react";
import { AdminNav, type NavGroup } from "@/components/admin/AdminNav";
import { flags } from "@/lib/flags";

// Admin shell (English only; admins are staff). Each page still checks the admin role itself.
export default function AdminLayout({ children }: { children: ReactNode }) {
  const groups: NavGroup[] = [
    ["Overview", [["/admin", "Dashboard"]]],
    ["Learning", [["/admin/lessons", "Lessons"], ["/admin/quizzes", "Quizzes"], ["/admin/live", "Live sessions"], ["/admin/studies", "Market studies"], ["/admin/certificates", "Certificates"]]],
    ["People", [["/admin/users", "Users"], ["/admin/mentors", "Mentors"], ["/admin/announcements", "Announcements"]]],
    ["Championship", [["/admin/contests", "Contests"], ...(flags().brokers ? [["/admin/brokers", "Brokers"] as const] : [])]],
    ["System", [["/admin/settings", "Settings"], ["/admin/audit", "Audit log"], ["/admin/system", "System health"]]],
  ];
  return (
    <div className="wrap adm">
      <aside><p className="adm-brand">Admin</p><AdminNav groups={groups} /></aside>
      <div className="adm-main">{children}</div>
    </div>
  );
}
