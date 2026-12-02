import { describe, expect, it } from "vitest";
import { checkStaff, clearFails, locked, recordFail, staffConfig } from "@/lib/staff-auth";

const env = { ADMIN_EMAIL: "Boss@TradeRoute.website", ADMIN_PASSWORD: "correct-horse-battery" } as unknown as NodeJS.ProcessEnv;

describe("staff auth", () => {
  it("disabled without email or with short password", () => {
    expect(staffConfig({ ADMIN_PASSWORD: "x".repeat(20) } as unknown as NodeJS.ProcessEnv).enabled).toBe(false);
    expect(staffConfig({ ADMIN_EMAIL: "a@b.c", ADMIN_PASSWORD: "short" } as unknown as NodeJS.ProcessEnv).enabled).toBe(false);
  });
  it("accepts right email (any case) + password only", () => {
    expect(checkStaff(" boss@traderoute.website ", "correct-horse-battery", env)).toBe(true);
    expect(checkStaff("boss@traderoute.website", "wrong-password-here", env)).toBe(false);
    expect(checkStaff("other@x.com", "correct-horse-battery", env)).toBe(false);
  });
  it("locks after 5 failures for 15 minutes", () => {
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) recordFail("ip1", t);
    expect(locked("ip1", t + 1000)).toBe(true);
    expect(locked("ip1", t + 16 * 60_000)).toBe(false);
    clearFails("ip1");
    expect(locked("ip1", t)).toBe(false);
  });
});
