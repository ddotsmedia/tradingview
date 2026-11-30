import { describe, expect, it } from "vitest";
import { POOL_USD, WINNERS, TIERS, prizeFor, tiersTotal, paidPlaces, START_UTC, END_UTC } from "@/lib/championship";

describe("championship prize table", () => {
  it("adds up to exactly the pool", () => expect(tiersTotal()).toBe(POOL_USD));
  it("pays exactly the advertised number of winners", () => expect(paidPlaces()).toBe(WINNERS));
  it("has contiguous, non-overlapping ranks from 1", () => {
    let next = 1;
    for (const [a, b] of TIERS) { expect(a).toBe(next); expect(b).toBeGreaterThanOrEqual(a); next = b + 1; }
  });
  it("never pays a lower rank more than a higher rank", () => {
    for (let r = 2; r <= WINNERS; r++) expect(prizeFor(r)).toBeLessThanOrEqual(prizeFor(r - 1));
  });
  it("pays nothing outside the paid places", () => expect(prizeFor(WINNERS + 1)).toBe(0));
  it("starts 1 Jan 2027 00:00 IST and lasts one month", () => {
    expect(new Date(START_UTC).toISOString()).toBe("2026-12-31T18:30:00.000Z");
    expect(END_UTC - START_UTC).toBe(31 * 86400000);
  });
});
