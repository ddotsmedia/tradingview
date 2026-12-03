"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { Customizer, usePrefs } from "./Customizer";
import { Icon } from "./icons";

type Item = readonly [href: string, label: string, icon: string];
export type NavGroup = readonly [title: string, items: readonly Item[]];
export type Notice = { id: string; name: string | null; email: string | null; at: string };

// Admin app shell: sidebar (collapsible; drawer on mobile) + top bar (breadcrumbs, search, notifications, customizer, account).
export function AdminShell({ groups, user, signOut, notices, children }: {
  groups: readonly NavGroup[];
  user: { email: string; role: string } | null;
  signOut: () => Promise<void>;
  notices: { count24h: number; items: Notice[] };
  children: ReactNode;
}) {
  const path = usePathname();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [bell, setBell] = useState(false);
  const [custom, setCustom] = useState(false);
  const [prefs, setPrefs] = usePrefs();
  const bellRef = useRef<HTMLDivElement>(null);
  useEffect(() => { setOpen(false); setBell(false); }, [path]);
  useEffect(() => {
    if (!bell) return;
    const off = (e: MouseEvent) => { if (!bellRef.current?.contains(e.target as Node)) setBell(false); };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [bell]);

  const active = (h: string) => (h === "/admin" ? path === h : path === h || path.startsWith(h + "/"));
  const all = groups.flatMap(([g, items]) => items.map(([h, l]) => ({ h, l, g })));
  const cur = [...all].sort((a, b) => b.h.length - a.h.length).find((i) => active(i.h));
  const detail = cur && path !== cur.h ? "Details" : null;
  const ago = (iso: string) => {
    const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
  };

  return (
    <div className="ad-app">
      <aside className="ad-side" data-open={open || undefined}>
        <Link href="/admin" className="ad-brand" title="Trade Route admin">
          <span className="ad-logo" aria-hidden>TR</span>
          <span><b>Trade Route</b><small>Admin console</small></span>
        </Link>
        <nav aria-label="Admin">
          {groups.map(([title, items]) => (
            <div className="ad-group" key={title}>
              <p>{title}</p>
              {items.map(([href, label, icon]) => (
                <Link key={href} href={href} title={label} aria-current={active(href) ? "page" : undefined}>
                  <Icon name={icon} /><span>{label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <Link href="/" className="ad-side-foot" title="View live site"><Icon name="external" size={16} /><span>View live site</span></Link>
      </aside>
      {open && <button className="ad-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}

      <div className="ad-body">
        <header className="ad-top">
          <button className="ad-burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" size={20} /></button>
          <button className="ad-collapse" aria-label={prefs.collapsed ? "Expand sidebar" : "Collapse sidebar"} title={prefs.collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setPrefs({ collapsed: !prefs.collapsed })}><Icon name="panel" size={17} /></button>
          <nav className="ad-crumbs" aria-label="Breadcrumb">
            <span>Admin</span>
            {cur && cur.h !== "/admin" && <><Icon name="chevron" size={14} />{detail ? <Link href={cur.h}>{cur.l}</Link> : <b>{cur.l}</b>}</>}
            {cur?.h === "/admin" && <><Icon name="chevron" size={14} /><b>Dashboard</b></>}
            {detail && <><Icon name="chevron" size={14} /><b>{detail}</b></>}
          </nav>
          <form action={`/${locale}/admin/users`} className="ad-search" role="search">
            <Icon name="search" size={16} />
            <input name="q" placeholder="Search users…" aria-label="Search users" />
          </form>
          <div className="ad-top-r">
            <div className="ad-pop" ref={bellRef}>
              <button className="ad-icon-btn" aria-label={`Notifications, ${notices.count24h} new`} aria-expanded={bell} onClick={() => setBell((v) => !v)}>
                <Icon name="bell" size={18} />
              </button>
              {notices.count24h > 0 && <span className="ad-badge" aria-hidden>{notices.count24h > 99 ? "99+" : notices.count24h}</span>}
              {bell && (
                <div className="ad-menu" role="menu">
                  <header><span>New learners</span><span className="ad-muted" style={{ fontWeight: 400 }}>{notices.count24h} in 24 h</span></header>
                  {notices.items.length === 0 ? <p className="ad-empty">No sign-ups in the last 7 days.</p> : (
                    <ul>{notices.items.map((n) => (
                      <li key={n.id}><Link href={`/admin/users/${n.id}`}><span className="ad-avatar sm" aria-hidden>{(n.name || n.email || "?").slice(0, 1).toUpperCase()}</span><span><b>{n.name || n.email}</b> joined<small>{ago(n.at)}</small></span></Link></li>
                    ))}</ul>
                  )}
                  <Link href="/admin/users" className="ad-link" style={{ display: "block", padding: "10px 14px" }}>All users →</Link>
                </div>
              )}
            </div>
            <button className="ad-icon-btn" aria-label="Customize appearance" title="Customize" onClick={() => setCustom(true)}><Icon name="palette" size={18} /></button>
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
      {custom && <Customizer prefs={prefs} set={setPrefs} onClose={() => setCustom(false)} />}
    </div>
  );
}
