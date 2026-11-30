import type { ReactNode } from "react";
import { Link } from "@/i18n/routing";

const LINKS = [
  ["/admin", "Overview"], ["/admin/announcements", "Announcements"], ["/admin/lessons", "Lessons"], ["/admin/quizzes", "Quizzes"],
  ["/admin/live", "Live sessions"], ["/admin/studies", "Market studies"], ["/admin/contests", "Championship"], ["/admin/brokers", "Brokers"], ["/admin/users", "Users"],
] as const;

// Admin nav (English only; admins are staff). Each page checks the admin role itself.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <nav className="wrap" aria-label="Admin" style={{ display: "flex", gap: 6, flexWrap: "wrap", paddingTop: 24 }}>
        {LINKS.map(([href, label]) => <Link key={href} href={href} className="btn btn-line btn-sm">{label}</Link>)}
      </nav>
      {children}
    </>
  );
}
