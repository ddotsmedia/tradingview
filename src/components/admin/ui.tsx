import type { ReactNode } from "react";
import { Link } from "@/i18n/routing";

// Shared admin building blocks (server components).
export function AdminHead({ title, lead, actions }: { title: string; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="adm-head">
      <div><h1>{title}</h1>{lead && <p className="lead">{lead}</p>}</div>
      {actions && <div className="adm-actions">{actions}</div>}
    </header>
  );
}

export function Stat({ label, value, hint, href }: { label: string; value: ReactNode; hint?: string; href?: string }) {
  const body = <><p>{label}</p><b className="num">{value}</b>{hint && <small>{hint}</small>}</>;
  return href ? <Link className="panel adm-stat" href={href}>{body}</Link> : <div className="panel adm-stat">{body}</div>;
}

// Server-rendered bar chart (no JS). Bars scale to the max value; each has a tooltip.
export function Bars({ data, label }: { data: { day: string; n: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  const total = data.reduce((a, d) => a + d.n, 0);
  return (
    <figure className="panel adm-chart">
      <figcaption><span>{label}</span><b className="num">{total}</b></figcaption>
      <div className="adm-bars" role="img" aria-label={`${label}: ${total} total`}>
        {data.map((d) => <span key={d.day} title={`${d.day}: ${d.n}`} style={{ height: `${Math.max(2, (d.n / max) * 100)}%` }} data-zero={d.n === 0 || undefined} />)}
      </div>
      <div className="adm-axis"><span>{data[0]?.day.slice(5)}</span><span>{data.at(-1)?.day.slice(5)}</span></div>
    </figure>
  );
}

// Prev/next pager that keeps the other query params.
export function Pager({ page, pages, params }: { page: number; pages: number; params: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (p: number) => "?" + new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([, v]) => v)), page: String(p) } as Record<string, string>).toString();
  return (
    <div className="adm-pager">
      {page > 1 ? <a className="btn btn-line btn-sm" href={href(page - 1)}>← Prev</a> : <span />}
      <span className="num">Page {page} of {pages}</span>
      {page < pages ? <a className="btn btn-line btn-sm" href={href(page + 1)}>Next →</a> : <span />}
    </div>
  );
}

export const fmt = (d: Date | null | undefined) => (d ? new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 16).replace("T", " ") : "—");
export const Pill = ({ tone, children }: { tone?: "ok" | "warn" | "bad" | "mute"; children: ReactNode }) => <span className={`adm-pill ${tone ?? "mute"}`}>{children}</span>;

// File download (plain <a>: a CSV response, not a page — Link would try client navigation).
export const ExportLink = ({ href, children = "Export CSV" }: { href: string; children?: ReactNode }) => (
  <a className="btn btn-line btn-sm" href={href} download>{children}</a>
);
