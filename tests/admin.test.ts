import { describe, expect, it } from "vitest";
import { csvCell, dailySeries, okUrl, pageOf, toCsv } from "@/lib/admin-utils";

describe("csv", () => {
  it("escapes quotes, commas, newlines", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("x\ny")).toBe('"x\ny"');
    expect(csvCell(null)).toBe("");
  });
  it("neutralises formulas", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("+91 98")).toBe("'+91 98");
    expect(csvCell("-5")).toBe("'-5");
  });
  it("adds BOM and CRLF", () => {
    expect(toCsv(["a"], [[1]])).toBe("﻿a\r\n1\r\n");
  });
});

describe("pageOf", () => {
  it("clamps", () => {
    expect(pageOf("0", 120)).toMatchObject({ page: 1, pages: 3, offset: 0 });
    expect(pageOf("9", 120)).toMatchObject({ page: 3, offset: 100 });
    expect(pageOf("x", 0)).toMatchObject({ page: 1, pages: 1 });
  });
});

describe("dailySeries", () => {
  it("buckets by IST day with zero fill", () => {
    const now = new Date("2026-12-02T06:00:00Z"); // 11:30 IST
    const s = dailySeries([new Date("2026-12-01T20:00:00Z"), new Date("2026-12-01T10:00:00Z")], 3, now);
    expect(s).toEqual([{ day: "2026-11-30", n: 0 }, { day: "2026-12-01", n: 1 }, { day: "2026-12-02", n: 1 }]);
  });
});

describe("okUrl", () => {
  it("https only", () => {
    expect(okUrl("https://wa.me/123")).toBe(true);
    expect(okUrl("")).toBe(true);
    expect(okUrl("javascript:alert(1)")).toBe(false);
    expect(okUrl("http://x.com")).toBe(false);
  });
});

import { fillDays, niceMax, pctDelta, rangeOf } from "@/lib/admin-utils";
describe("dashboard helpers", () => {
  it("fillDays zero-fills oldest→newest", () => {
    const now = new Date("2026-12-02T06:00:00Z");
    expect(fillDays([{ d: "2026-12-01", n: 4 }], 3, now)).toEqual([{ day: "2026-11-30", n: 0 }, { day: "2026-12-01", n: 4 }, { day: "2026-12-02", n: 0 }]);
  });
  it("pctDelta", () => {
    expect(pctDelta(15, 10)).toBe(50);
    expect(pctDelta(5, 10)).toBe(-50);
    expect(pctDelta(3, 0)).toBeNull();
  });
  it("niceMax gives clean gridlines", () => {
    expect(niceMax(0)).toBe(4);
    expect(niceMax(7)).toBe(8);
    expect(niceMax(37)).toBe(40);
    expect(niceMax(130)).toBe(200);
  });
  it("rangeOf defaults to 30d", () => {
    expect(rangeOf("7d")).toBe("7d");
    expect(rangeOf("x")).toBe("30d");
  });
});

import { KERALA, cohortMatrix, heatLevel, keralaDistrict, ratio } from "@/lib/admin-utils";
describe("analytics helpers", () => {
  it("has all 14 Kerala districts on unique tiles", () => {
    expect(KERALA).toHaveLength(14);
    expect(new Set(KERALA.map(([, , c, r]) => `${c},${r}`)).size).toBe(14);
  });
  it("normalises district names and aliases", () => {
    expect(keralaDistrict(" kozhikode ")).toBe("Kozhikode");
    expect(keralaDistrict("Calicut")).toBe("Kozhikode");
    expect(keralaDistrict("Kochi")).toBe("Ernakulam");
    expect(keralaDistrict("Thrissur District")).toBe("Thrissur");
    expect(keralaDistrict("Dubai")).toBeNull();
    expect(keralaDistrict("")).toBeNull();
  });
  it("heatLevel buckets 0..4", () => {
    expect([0, 1, 25, 26, 100].map((v) => heatLevel(v, 100))).toEqual([0, 1, 1, 2, 4]);
    expect(heatLevel(5, 0)).toBe(0);
  });
  it("cohortMatrix: % per week, null for future weeks", () => {
    const now = new Date("2026-12-03T00:00:00Z");
    const m = cohortMatrix([{ cohort: "2026-11-23", n: 10 }, { cohort: "2026-11-30", n: 4 }], [
      { cohort: "2026-11-23", wk: 0, n: 8 }, { cohort: "2026-11-23", wk: 1, n: 3 }, { cohort: "2026-11-30", wk: 0, n: 2 },
    ], 3, now);
    expect(m[0]).toEqual({ cohort: "2026-11-23", size: 10, cells: [80, 30, null] });
    expect(m[1]).toEqual({ cohort: "2026-11-30", size: 4, cells: [50, null, null] });
  });
  it("ratio", () => { expect(ratio(1, 4)).toBe(25); expect(ratio(1, 0)).toBe(0); });
});
