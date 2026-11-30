"use client";
import { useEffect, useRef, useState } from "react";

type Candle = { o: number; c: number; h: number; l: number };

// Seeded sample candles (stable between renders). Replace with real delayed data in Phase 2.
export function makeCandles(seed: number, n: number, base: number, vol: number, drift: number): Candle[] {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out: Candle[] = [];
  let p = base;
  for (let i = 0; i < n; i++) {
    const o = p, c = o + (r() - drift) * vol;
    out.push({ o, c, h: Math.max(o, c) + r() * vol * 0.45, l: Math.min(o, c) - r() * vol * 0.45 });
    p = c;
  }
  return out;
}

const cssVar = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

function draw(cv: HTMLCanvasElement, data: Candle[], grid: boolean, last: boolean) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const x = cv.getContext("2d");
  if (!x) return;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
  const pad = 4, min = Math.min(...data.map((k) => k.l)), max = Math.max(...data.map((k) => k.h));
  const y = (v: number) => pad + (1 - (v - min) / (max - min || 1)) * (h - pad * 2);
  const step = w / data.length, bw = Math.max(2, step * 0.6);
  if (grid) {
    x.strokeStyle = cssVar("--chart-grid"); x.lineWidth = 1;
    for (let i = 1; i < 4; i++) { const gy = Math.round((h * i) / 4) + 0.5; x.beginPath(); x.moveTo(0, gy); x.lineTo(w, gy); x.stroke(); }
  }
  const bull = cssVar("--bull"), bear = cssVar("--bear");
  data.forEach((k, i) => {
    const cx = Math.round(i * step + step / 2) + 0.5, col = k.c >= k.o ? bull : bear;
    x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(cx, y(k.h)); x.lineTo(cx, y(k.l)); x.stroke();
    x.fillRect(cx - bw / 2, y(Math.max(k.o, k.c)), bw, Math.max(1.5, Math.abs(y(k.o) - y(k.c))));
  });
  if (last) {
    const ly = Math.round(y(data[data.length - 1].c)) + 0.5;
    x.setLineDash([3, 4]); x.strokeStyle = cssVar("--gold"); x.beginPath(); x.moveTo(0, ly); x.lineTo(w, ly); x.stroke(); x.setLineDash([]);
  }
}

export function CandleChart({ seed, n = 30, base, vol, drift = 0.42, grid = false, last = false, live = false, onPrice }: {
  seed: number; n?: number; base: number; vol: number; drift?: number; grid?: boolean; last?: boolean; live?: boolean;
  onPrice?: (last: number, changePct: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [data] = useState(() => makeCandles(seed, n, base, vol, drift));

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const redraw = () => {
      draw(cv, data, grid, last);
      onPrice?.(data[data.length - 1].c, ((data[data.length - 1].c - data[0].o) / data[0].o) * 100);
    };
    redraw();
    const ro = new ResizeObserver(redraw);
    ro.observe(cv);
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", redraw);
    let tick: ReturnType<typeof setInterval> | undefined;
    if (live && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      tick = setInterval(() => {
        const k = data[data.length - 1];
        k.c += (Math.random() - 0.48) * 1.6; k.h = Math.max(k.h, k.c); k.l = Math.min(k.l, k.c);
        redraw();
      }, 1500);
    }
    return () => { ro.disconnect(); mq.removeEventListener("change", redraw); if (tick) clearInterval(tick); };
  }, [data, grid, last, live, onPrice]);

  return <canvas ref={ref} aria-hidden="true" />;
}
