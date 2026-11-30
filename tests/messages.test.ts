import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import ml from "../messages/ml.json";

const keys = (o: object, p = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v, `${p}${k}.`) : [`${p}${k}`]));

describe("translations", () => {
  it("English and Malayalam have the same keys", () => expect(keys(ml).sort()).toEqual(keys(en).sort()));
  it("no empty strings", () => {
    const empty = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? (v.trim() ? [] : [k]) : empty(v)));
    expect([...empty(en), ...empty(ml)]).toEqual([]);
  });
});
