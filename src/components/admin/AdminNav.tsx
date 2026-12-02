"use client";
import { Link, usePathname } from "@/i18n/routing";

type Item = readonly [href: string, label: string];
export type NavGroup = readonly [title: string, items: readonly Item[]];

// Sidebar on desktop, horizontal scroller on mobile. Active = exact match or sub-page.
export function AdminNav({ groups }: { groups: readonly NavGroup[] }) {
  const path = usePathname();
  const active = (h: string) => (h === "/admin" ? path === h : path === h || path.startsWith(h + "/"));
  return (
    <nav className="adm-nav" aria-label="Admin">
      {groups.map(([title, items]) => (
        <div className="adm-group" key={title}>
          <p>{title}</p>
          {items.map(([href, label]) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}>{label}</Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
