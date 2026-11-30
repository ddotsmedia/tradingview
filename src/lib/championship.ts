// Championship config. Tier table MUST add up to POOL_USD (enforced by tests/championship.test.ts).
// v2 static site showed $500/$350/$150/$50/$50 for places 1–5 = $1,100 > $1,000 pool; corrected here.
export const POOL_USD = 1000;
export const WINNERS = 20;

// [fromRank, toRank, prizeEachUsd]
export const TIERS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 1, 300],
  [2, 2, 200],
  [3, 3, 100],
  [4, 5, 50],
  [6, 20, 20],
];

// 1 Jan 2027 00:00 IST → 1 Feb 2027 00:00 IST
export const START_UTC = Date.UTC(2026, 11, 31, 18, 30);
export const END_UTC = Date.UTC(2027, 0, 31, 18, 30);

export const prizeFor = (rank: number) => TIERS.find(([a, b]) => rank >= a && rank <= b)?.[2] ?? 0;
export const tiersTotal = () => TIERS.reduce((s, [a, b, p]) => s + p * (b - a + 1), 0);
export const paidPlaces = () => TIERS.reduce((s, [a, b]) => s + (b - a + 1), 0);

// Sample leaderboard rows shown with a "Sample" label until real data exists.
export const SAMPLE_BOARD = [
  { name: "R***l K.", roi: 57.4 },
  { name: "A***a M.", roi: 55.9 },
  { name: "S***y P.", roi: 54.6 },
  { name: "N***a D.", roi: 53.1 },
  { name: "V***m T.", roi: 52.2 },
];
