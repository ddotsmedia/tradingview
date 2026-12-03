import type { ReactNode } from "react";
import { Link } from "@/i18n/routing";
import { Icon } from "./icons";

// Server-rendered dashboard pieces. Hover tooltips are CSS (data-tip), so no client JS.

export function Kpi({ label, value, delta, spark, href, hint, suffix, icon }: {
  icon?: string; label: string; value: number | string; delta?: number | null; spark?: number[]; href?: string; hint?: string; suffix?: string;
}) {
  const up = (delta ?? 0) >= 0;
  const body = (
    <>
      <p className="ad-kpi-l">{icon && <span className="ad-kpi-i"><Icon name={icon} size={15} /></span>}{label}</p>
      <div className="ad-kpi-v"><b className="num">{value}{suffix}</b>
        {delta !== undefined && (delta === null
          ? <span className="ad-delta mute">new</span>
          : <span className={`ad-delta ${up ? "up" : "down"}`}><Icon name={up ? "up" : "down"} size={14} />{Math.abs(delta)}%</span>)}
      </div>
      <div className="ad-kpi-f">
        <small>{hint ?? "vs previous period"}</small>
        {spark && spark.length > 1 && <Spark values={spark} />}
      </div>
    </>
  );
  return href ? <Link href={href} className="ad-card ad-kpi">{body}</Link> : <div className="ad-card ad-kpi">{body}</div>;
}

function Spark({ values }: { values: number[] }) {
  const W = 96, H = 28, max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i * W) / (values.length - 1)},${H - 2 - (v / max) * (H - 4)}`).join(" ");
  return <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden className="ad-spark"><polyline points={pts} fill="none" stroke="var(--s1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

export function Card({ title, action, children, className = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`ad-card ${className}`}>
      <header className="ad-card-h"><h2>{title}</h2>{action}</header>
      {children}
    </section>
  );
}

// Ranked horizontal bars, one hue (magnitude), value + share as text.
export function HBars({ items, total }: { items: { label: string; value: number }[]; total: number }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length) return <p className="ad-empty">No data yet.</p>;
  return (
    <ul className="ad-hbars">
      {items.map((i) => (
        <li key={i.label} data-tip={`${i.label}: ${i.value} (${total ? Math.round((i.value / total) * 100) : 0}%)`}>
          <span className="ad-hb-l">{i.label}</span>
          <span className="ad-hb-t"><span style={{ width: `${(i.value / max) * 100}%` }} /></span>
          <span className="ad-hb-v num">{i.value}<small>{total ? ` ${Math.round((i.value / total) * 100)}%` : ""}</small></span>
        </li>
      ))}
    </ul>
  );
}

// Vertical columns (e.g. per module). Labels under each column, value on hover.
export function Columns({ items, unit }: { items: { label: string; value: number }[]; unit: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="ad-cols-chart" role="img" aria-label={items.map((i) => `${i.label}: ${i.value} ${unit}`).join(", ")}>
      {items.map((i) => (
        <div key={i.label} className="ad-col" data-tip={`Module ${i.label}: ${i.value} ${unit}`}>
          <span className="ad-col-v num">{i.value}</span>
          <span className="ad-col-bar" style={{ height: `${Math.max(2, (i.value / max) * 100)}%` }} data-zero={i.value === 0 || undefined} />
          <span className="ad-col-l">{i.label}</span>
        </div>
      ))}
    </div>
  );
}

// Two-part share bar with legend (e.g. Malayalam vs English).
export function Split({ parts }: { parts: { label: string; value: number; slot: 1 | 2 }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  return (
    <div>
      <div className="ad-split">{parts.map((p) => total > 0 && p.value > 0 && <span key={p.label} style={{ flexGrow: p.value, background: `var(--s${p.slot})` }} data-tip={`${p.label}: ${p.value}`} />)}{total === 0 && <span style={{ flexGrow: 1, background: "var(--ad-line)" }} />}</div>
      <div className="ad-legend" style={{ marginTop: 10 }}>{parts.map((p) => <span key={p.label}><i style={{ background: `var(--s${p.slot})` }} />{p.label} <b className="num">{total ? Math.round((p.value / total) * 100) : 0}%</b></span>)}</div>
    </div>
  );
}

// Learner funnel: each step's bar is relative to the first; conversion from the previous step shown.
export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <ol className="ad-funnel">
      {steps.map((s, i) => {
        const prev = i ? steps[i - 1].value : 0;
        return (
          <li key={s.label}>
            <div className="ad-fn-h"><span>{s.label}</span><b className="num">{s.value}</b></div>
            <div className="ad-fn-t"><span style={{ width: `${Math.max(1, (s.value / top) * 100)}%` }} /></div>
            <small>{i === 0 ? "All sign-ups" : `${prev ? Math.round((s.value / prev) * 100) : 0}% of previous step · ${Math.round((s.value / top) * 100)}% of sign-ups`}</small>
          </li>
        );
      })}
    </ol>
  );
}

// Radial progress ring (0–100). Track + arc; value in the centre, label below.
export function Ring({ pct, label, sub, slot = 1 }: { pct: number; label: string; sub?: string; slot?: 1 | 2 | 3 }) {
  const r = 42, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct));
  return (
    <div className="ad-ring" data-tip={`${label}: ${v}%`}>
      <svg viewBox="0 0 100 100" role="img" aria-label={`${label} ${v}%`}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={`var(--s${slot})`} strokeWidth="9" strokeLinecap="round"
          strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 50 50)" />
        <text x="50" y="55" textAnchor="middle" style={{ font: "650 19px var(--body)", fill: "var(--ad-text)" }}>{v}%</text>
      </svg>
      <span className="ad-ring-t">{label}</span>
      {sub && <small>{sub}</small>}
    </div>
  );
}
