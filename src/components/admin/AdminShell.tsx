"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { Icon } from "./icons";

type Item = readonly [href: string, label: string, icon: string];
export type NavGroup = readonly [title: string, items: readonly Item[]];

// Admin app shell: dark sidebar (drawer on mobile) + top bar. Pages render inside <main>.
export function AdminShell({ groups, user, signOut, children }: {
  groups: readonly NavGroup[];
  user: { email: string; role: string } | null;
  signOut: () => Promise<void>;
  children: ReactNode;
}) {
  const path = usePathname();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]); // close drawer after navigating
  const active = (h: string) => (h === "/admin" ? path === h : path === h || path.startsWith(h + "/"));

  return (
    <div className="ad-app">
      <aside className="ad-side" data-open={open || undefined}>
        <Link href="/admin" className="ad-brand">
          <span className="ad-logo" aria-hidden>TR</span>
          <span><b>Trade Route</b><small>Admin console</small></span>
        </Link>
        <nav aria-label="Admin">
          {groups.map(([title, items]) => (
            <div className="ad-group" key={title}>
              <p>{title}</p>
              {items.map(([href, label, icon]) => (
                <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}>
                  <Icon name={icon} /><span>{label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <Link href="/" className="ad-side-foot"><Icon name="external" size={16} />View live site</Link>
      </aside>
      {open && <button className="ad-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}

      <div className="ad-body">
        <header className="ad-top">
          <button className="ad-burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" size={20} /></button>
          <form action={`/${locale}/admin/users`} className="ad-search" role="search">
            <Icon name="search" size={16} />
            <input name="q" placeholder="Search users by name, email, phone…" aria-label="Search users" />
          </form>
          <div className="ad-top-r">
            {user && (
              <div className="ad-user">
                <span className="ad-avatar" aria-hidden>{user.email.slice(0, 1).toUpperCase()}</span>
                <span className="ad-user-t"><b>{user.email}</b><small>{user.role}</small></span>
                <form action={signOut}><button className="ad-icon-btn" title="Sign out" aria-label="Sign out"><Icon name="logout" size={18} /></button></form>
              </div>
            )}
          </div>
        </header>
        <main className="ad-main" id="top">{children}</main>
      </div>
    </div>
  );
}
