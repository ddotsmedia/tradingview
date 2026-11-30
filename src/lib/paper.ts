// Paper-trading rules (pure, unit-tested in tests/paper.test.ts). No real money is involved.
export const SYMBOLS = {
  "XAU/USD": { contract: 100, dp: 2 },
  "EUR/USD": { contract: 100000, dp: 5 },
  "BTC/USD": { contract: 1, dp: 2 },
  USOIL: { contract: 1000, dp: 2 },
} as const;
export type Sym = keyof typeof SYMBOLS;
export const isSym = (s: string): s is Sym => s in SYMBOLS;

export const MAX_LOTS = 2;
export const MIN_LOTS = 0.01;
export const MAX_OPEN = 5;

export type Side = "buy" | "sell";
export type Pos = { symbol: string; side: Side; lots: number; openPx: number; sl?: number | null; tp?: number | null };

export const pnl = (p: Pos, px: number) => {
  const c = isSym(p.symbol) ? SYMBOLS[p.symbol].contract : 1;
  return (p.side === "buy" ? px - p.openPx : p.openPx - px) * p.lots * c;
};

export function validateOrder(o: { symbol: string; side: Side; lots: number; sl?: number | null; tp?: number | null }, px: number | null, openCount: number) {
  if (!isSym(o.symbol)) return "unknown symbol";
  if (px === null || !(px > 0)) return "no price";
  if (!(o.lots >= MIN_LOTS && o.lots <= MAX_LOTS) || Math.round(o.lots * 100) !== o.lots * 100) return `lots must be ${MIN_LOTS}–${MAX_LOTS} in 0.01 steps`;
  if (openCount >= MAX_OPEN) return `max ${MAX_OPEN} open positions`;
  const below = (v?: number | null) => v == null || v < px;
  const above = (v?: number | null) => v == null || v > px;
  if (o.side === "buy" && !(below(o.sl) && above(o.tp))) return "for a buy, stop loss must be below and take profit above the price";
  if (o.side === "sell" && !(above(o.sl) && below(o.tp))) return "for a sell, stop loss must be above and take profit below the price";
  return null;
}

// Which exit, if any, the latest price triggers.
export function exitHit(p: Pos, px: number): "sl" | "tp" | null {
  if (p.side === "buy") return p.sl != null && px <= p.sl ? "sl" : p.tp != null && px >= p.tp ? "tp" : null;
  return p.sl != null && px >= p.sl ? "sl" : p.tp != null && px <= p.tp ? "tp" : null;
}

export const equityOf = (cash: number, open: Pos[], price: (s: string) => number | null) =>
  open.reduce((e, p) => { const px = price(p.symbol); return e + (px === null ? 0 : pnl(p, px)); }, cash);

export const returnPct = (equity: number, start: number) => ((equity - start) / start) * 100;

// Highest return first; ties go to the earlier entry; flagged entries are ranked last and get no prize.
export function rankEntries<T extends { id: number; returnPct: number; joinedAt: Date; flagged: boolean }>(rows: T[]) {
  return [...rows].sort((a, b) => Number(a.flagged) - Number(b.flagged) || b.returnPct - a.returnPct || a.joinedAt.getTime() - b.joinedAt.getTime() || a.id - b.id);
}

export const panOk = (s: string) => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(s);
export const upiOk = (s: string) => /^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/.test(s);
