"use client";
import { useCallback, useState } from "react";
import { CandleChart } from "./CandleChart";

const fmt = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function HeroChart({ demo }: { demo: string }) {
  const [px, setPx] = useState<{ p: number; c: number } | null>(null);
  const onPrice = useCallback((p: number, c: number) => setPx({ p, c }), []);
  return (
    <div className="float f-chart" aria-label="Gold demo chart">
      <div className="fc-top"><span>XAU/USD · 1H</span><span className="sample">{demo}</span></div>
      <div className="fc-px">
        <b className="num">{px ? fmt(px.p) : "4,128.40"}</b>
        <small className={`num ${!px || px.c >= 0 ? "up" : "down"}`}>{px ? `${px.c >= 0 ? "+" : ""}${px.c.toFixed(2)}%` : "+1.42%"}</small>
      </div>
      <CandleChart seed={11} n={28} base={4070} vol={12} last live onPrice={onPrice} />
    </div>
  );
}
