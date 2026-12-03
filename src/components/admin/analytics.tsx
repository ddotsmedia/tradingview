import { KERALA, heatLevel } from "@/lib/admin-utils";

// Sequential shading: one hue (--s1) mixed into the panel colour, 5 steps. Level 0 = no data.
const shade = (lvl: number) => (lvl === 0 ? "var(--surface-2)" : `color-mix(in srgb, var(--s1) ${[0, 22, 45, 70, 100][lvl]}%, var(--ad-panel))`);
const ink = (lvl: number) => (lvl >= 3 ? "#fff" : "var(--ad-text)");

export function HeatLegend({ low = "Less", high = "More" }: { low?: string; high?: string }) {
  return <div className="ad-heat-legend"><span>{low}</span>{[0, 1, 2, 3, 4].map((l) => <i key={l} style={{ background: shade(l) }} />)}<span>{high}</span></div>;
}

// Day-of-week × hour (IST) activity heatmap.
export function WeekHourHeat({ cells }: { cells: { dow: number; h: number; n: number }[] }) {
  const m = new Map(cells.map((c) => [`${c.dow}|${c.h}`, Number(c.n)]));
  const max = Math.max(0, ...cells.map((c) => Number(c.n)));
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const hrLbl = (h: number) => (h === 0 ? "12a" : h < 12 ? `${h}a` : h === 12 ? "12p" : `${h - 12}p`);
  let best = { dow: 0, h: 0, n: 0 };
  for (const c of cells) if (Number(c.n) > best.n) best = { dow: c.dow, h: c.h, n: Number(c.n) };
  const total = cells.reduce((a, c) => a + Number(c.n), 0);
  const sum = (f: (c: { dow: number; h: number }) => boolean) => cells.filter(f).reduce((a, c) => a + Number(c.n), 0);
  const evening = sum((c) => c.h >= 18 && c.h < 23), morning = sum((c) => c.h >= 5 && c.h < 9), weekend = sum((c) => c.dow >= 6);
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);
  const top3 = [...cells].sort((a, b) => Number(b.n) - Number(a.n)).slice(0, 3);
  return (
    <div className="ad-heat-wrap">
      <div className="ad-heat" role="img" aria-label={best.n ? `Busiest: ${days[best.dow - 1]} ${hrLbl(best.h)} IST with ${best.n} activities` : "No activity yet"}>
        <span />
        {Array.from({ length: 24 }, (_, h) => <span key={h} className="ad-heat-h">{h % 3 === 0 ? hrLbl(h) : ""}</span>)}
        {days.map((d, i) => (
          <div key={d} className="ad-heat-row">
            <span className="ad-heat-d">{d}</span>
            {Array.from({ length: 24 }, (_, h) => {
              const n = m.get(`${i + 1}|${h}`) ?? 0;
              return <i key={h} style={{ background: shade(heatLevel(n, max)) }} data-tip={`${d} ${hrLbl(h)}–${hrLbl((h + 1) % 24)} IST: ${n}`} />;
            })}
          </div>
        ))}
      </div>
      <div className="ad-heat-foot">
        <span className="ad-muted">{best.n ? <>Busiest: <b>{days[best.dow - 1]} {hrLbl(best.h)} IST</b>. Good slot for live sessions.</> : "No learner activity in this period yet."}</span>
        <HeatLegend />
      </div>
      {total > 0 && (
        <div className="ad-heat-ins">
          <div><p>Top time slots</p><ol>{top3.map((c) => <li key={`${c.dow}${c.h}`}><span>{days[c.dow - 1]} {hrLbl(c.h)}–{hrLbl((c.h + 1) % 24)}</span><b className="num">{c.n}</b></li>)}</ol></div>
          <div><p>Evenings (6–11 pm)</p><b className="num">{pct(evening)}%</b><small>of all activity</small></div>
          <div><p>Mornings (5–9 am)</p><b className="num">{pct(morning)}%</b><small>of all activity</small></div>
          <div><p>Weekends</p><b className="num">{pct(weekend)}%</b><small>Sat + Sun (2 of 7 days = 29%)</small></div>
        </div>
      )}
    </div>
  );
}

// Weekly retention triangle.
export function Cohorts({ rows, weeks }: { rows: { cohort: string; size: number; cells: (number | null)[] }[]; weeks: number }) {
  if (!rows.length) return <p className="ad-empty">No sign-ups in the last {weeks} weeks yet.</p>;
  const fmt = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <div className="scroll">
      <table className="ad-cohort">
        <thead><tr><th>Week of sign-up</th><th>Learners</th>{Array.from({ length: weeks }, (_, i) => <th key={i}>W{i}</th>)}</tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.cohort}><td>{fmt(r.cohort)}</td><td className="num">{r.size}</td>
            {r.cells.map((v, i) => v === null ? <td key={i} className="ad-cohort-na" /> : (
              <td key={i} className="num" style={{ background: shade(heatLevel(v, 100)), color: ink(heatLevel(v, 100)) }} data-tip={`${fmt(r.cohort)} cohort, week ${i}: ${v}% active`}>{v}%</td>
            ))}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

// Kerala district tile map (learners per district).
export function KeralaMap({ counts, other }: { counts: Map<string, number>; other: number }) {
  const max = Math.max(0, ...counts.values());
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  return (
    <div className="ad-kerala-wrap">
      <div className="ad-kerala" role="img" aria-label={KERALA.map(([n]) => `${n}: ${counts.get(n) ?? 0}`).join(", ")}>
        {KERALA.map(([name, abbr, c, r]) => {
          const n = counts.get(name) ?? 0, lvl = heatLevel(n, max);
          return (
            <div key={name} className="ad-tile" style={{ gridColumn: c + 1, gridRow: r + 1, background: shade(lvl), color: ink(lvl) }} data-tip={`${name}: ${n} learners`}>
              <b>{abbr}</b><span className="num">{n}</span>
            </div>
          );
        })}
      </div>
      <div className="ad-kerala-side">
        <p className="ad-muted" style={{ fontSize: 13 }}>Learners by district. Hover a tile for the name.</p>
        <dl className="ad-kv" style={{ marginTop: 12 }}>
          <dt>In Kerala districts</dt><dd className="num">{total}</dd>
          <dt>Other / not set</dt><dd className="num">{other}</dd>
          <dt>Districts reached</dt><dd className="num">{[...counts.values()].filter((v) => v > 0).length} of 14</dd>
        </dl>
        <div style={{ marginTop: 16 }}><HeatLegend low="Fewer" high="More" /></div>
      </div>
    </div>
  );
}

// Inline bar for table cells (0–100).
export const Meter = ({ pct, slot = 1 }: { pct: number; slot?: 1 | 2 | 3 }) => (
  <span className="ad-meter"><span style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: `var(--s${slot})` }} /></span>
);
