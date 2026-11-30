import { afterEach, describe, expect, it } from "vitest";
import { flags } from "@/lib/flags";

const keys = ["FEATURE_BROKERS", "FEATURE_CHAMPIONSHIP_JOIN"] as const;
afterEach(() => keys.forEach((k) => delete process.env[k]));

describe("feature flags", () => {
  it("default to off", () => expect(flags()).toEqual({ brokers: false, championshipJoin: false }));
  it("turn on with true or 1", () => {
    process.env.FEATURE_BROKERS = "true";
    process.env.FEATURE_CHAMPIONSHIP_JOIN = "1";
    expect(flags()).toEqual({ brokers: true, championshipJoin: true });
  });
  it("ignore other values", () => {
    process.env.FEATURE_BROKERS = "yes";
    expect(flags().brokers).toBe(false);
  });
});
