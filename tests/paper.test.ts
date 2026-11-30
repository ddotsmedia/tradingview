import { describe, expect, it } from "vitest";
import { equityOf, exitHit, panOk, pnl, rankEntries, returnPct, upiOk, validateOrder } from "@/lib/paper";
import { mask } from "@/lib/paper-data";

describe("paper trading", () => {
  it("computes P&L with contract sizes", () => {
    expect(pnl({ symbol: "XAU/USD", side: "buy", lots: 0.1, openPx: 4000 }, 4010)).toBeCloseTo(100); // $10 × 100 oz × 0.1
    expect(pnl({ symbol: "EUR/USD", side: "sell", lots: 1, openPx: 1.085 }, 1.084)).toBeCloseTo(100);
    expect(pnl({ symbol: "BTC/USD", side: "buy", lots: 2, openPx: 96000 }, 95000)).toBeCloseTo(-2000);
  });
  it("validates orders", () => {
    expect(validateOrder({ symbol: "XAU/USD", side: "buy", lots: 0.1 }, 4000, 0)).toBeNull();
    expect(validateOrder({ symbol: "XYZ", side: "buy", lots: 0.1 }, 4000, 0)).toMatch(/unknown/);
    expect(validateOrder({ symbol: "XAU/USD", side: "buy", lots: 3 }, 4000, 0)).toMatch(/lots/);
    expect(validateOrder({ symbol: "XAU/USD", side: "buy", lots: 0.015 }, 4000, 0)).toMatch(/lots/);
    expect(validateOrder({ symbol: "XAU/USD", side: "buy", lots: 0.1 }, null, 0)).toMatch(/price/);
    expect(validateOrder({ symbol: "XAU/USD", side: "buy", lots: 0.1 }, 4000, 5)).toMatch(/max/);
    expect(validateOrder({ symbol: "XAU/USD", side: "buy", lots: 0.1, sl: 4010 }, 4000, 0)).toMatch(/stop loss/);
    expect(validateOrder({ symbol: "XAU/USD", side: "sell", lots: 0.1, sl: 4010, tp: 3990 }, 4000, 0)).toBeNull();
  });
  it("triggers stop loss and take profit", () => {
    const buy = { symbol: "XAU/USD", side: "buy" as const, lots: 1, openPx: 4000, sl: 3990, tp: 4020 };
    expect(exitHit(buy, 3989)).toBe("sl");
    expect(exitHit(buy, 4021)).toBe("tp");
    expect(exitHit(buy, 4005)).toBeNull();
    const sell = { ...buy, side: "sell" as const, sl: 4010, tp: 3980 };
    expect(exitHit(sell, 4011)).toBe("sl");
    expect(exitHit(sell, 3979)).toBe("tp");
  });
  it("computes equity and return", () => {
    const e = equityOf(10000, [{ symbol: "XAU/USD", side: "buy", lots: 0.1, openPx: 4000 }], () => 4010);
    expect(e).toBeCloseTo(10100);
    expect(returnPct(e, 10000)).toBeCloseTo(1);
  });
  it("ranks by return, earlier entry wins ties, flagged last", () => {
    const d = (s: string) => new Date(s);
    const r = rankEntries([
      { id: 1, returnPct: 5, joinedAt: d("2027-01-02"), flagged: false },
      { id: 2, returnPct: 9, joinedAt: d("2027-01-03"), flagged: true },
      { id: 3, returnPct: 5, joinedAt: d("2027-01-01"), flagged: false },
      { id: 4, returnPct: 7, joinedAt: d("2027-01-05"), flagged: false },
    ]);
    expect(r.map((x) => x.id)).toEqual([4, 3, 1, 2]);
  });
  it("checks PAN, UPI and masks names", () => {
    expect(panOk("ABCDE1234F")).toBe(true);
    expect(panOk("ABCD1234F")).toBe(false);
    expect(upiOk("name@okhdfc")).toBe(true);
    expect(upiOk("name")).toBe(false);
    expect(mask("Rahul Kumar", null)).toBe("R***l K.");
    expect(mask(null, "anu@x.com")).toBe("A***u".replace("A", "a"));
  });
});
