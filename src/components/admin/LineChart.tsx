"use client";
import { useRef, useState } from "react";
import { niceMax } from "@/lib/admin-utils";

type Series = { name: string; values: number[]; slot: 1 | 2 | 3 };

// Multi-series line chart, one y-axis, crosshair + tooltip on hover/touch. Colors come from --s1..--s3.
export function LineChart({ labels, series, height = 240 }: { labels: string[]; series: Series[]; height?: number }) {
  const W = 720, H = height, L = 36, R = 12, T = 12, B = 26;
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const n = labels.length;
  const x = (i: number) => L + (n <= 1 ? 0 : (i * (W - L - R)) / (n - 1));
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const ticks = [0, 1, 2, 3, 4].map((k) => (max / 4) * k);
  const [hi, setHi] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const pick = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const px = ((clientX - r.left) / r.width) * W;
    setHi(Math.min(n - 1, Math.max(0, Math.round(((px - L) / (W - L - R)) * (n - 1)))));
  };
  const every = Math.ceil(n / 6); // ~6 x labels
  const fmtDay = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });

  return (
    <div className="ad-chart">
      <div className="ad-legend">{series.map((s) => <span key={s.name}><i style={{ background: `var(--s${s.slot})` }} />{s.name}</span>)}</div>
      <div className="ad-plot">
        <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${series.map((s) => s.name).join(" and ")} per day`}
          onMouseMove={(e) => pick(e.clientX)} onMouseLeave={() => setHi(null)} onTouchStart={(e) => pick(e.touches[0].clientX)} onTouchMove={(e) => pick(e.touches[0].clientX)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="ad-gl" />
              <text x={L - 8} y={y(t) + 4} textAnchor="end" className="ad-tick">{Math.round(t)}</text>
            </g>
          ))}
          {labels.map((d, i) => (i % every === 0 || i === n - 1) && (i === n - 1 || n - 1 - i >= every / 2) && (
            <text key={d} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="ad-tick">{fmtDay(d)}</text>
          ))}
          {series.map((s) => (
            <g key={s.name}>
              {s.slot === 1 && <path d={`M${x(0)},${y(0)} ` + s.values.map((v, i) => `L${x(i)},${y(v)}`).join(" ") + ` L${x(n - 1)},${y(0)} Z`} fill={`var(--s${s.slot})`} opacity={0.08} />}
              <path d={s.values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ")} fill="none" stroke={`var(--s${s.slot})`} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </g>
          ))}
          {hi !== null && (
            <g>
              <line x1={x(hi)} x2={x(hi)} y1={T} y2={H - B} className="ad-cross" />
              {series.map((s) => <circle key={s.name} cx={x(hi)} cy={y(s.values[hi])} r={4.5} fill={`var(--s${s.slot})`} stroke="var(--ad-panel)" strokeWidth={2} />)}
            </g>
          )}
        </svg>
        {hi !== null && (
          <div className="ad-tip" style={{ left: `${(x(hi) / W) * 100}%`, transform: `translateX(${hi > n / 2 ? "calc(-100% - 12px)" : "12px"})` }}>
            <b>{fmtDay(labels[hi])}</b>
            {series.map((s) => <span key={s.name}><i style={{ background: `var(--s${s.slot})` }} />{s.name}<em className="num">{s.values[hi]}</em></span>)}
          </div>
        )}
      </div>
    </div>
  );
}
