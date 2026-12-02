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

import { hashPw, verifyHash } from "@/lib/staff-auth";
describe("stored password hash", () => {
  it("verifies only the right password, salts differ", () => {
    const h = hashPw("new-long-password-1");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(verifyHash("new-long-password-1", h)).toBe(true);
    expect(verifyHash("wrong-password-xx", h)).toBe(false);
    expect(hashPw("same-password-123")).not.toBe(hashPw("same-password-123"));
    expect(verifyHash("x", "garbage")).toBe(false);
  });
  it("stored hash replaces the env password", () => {
    const h = hashPw("changed-in-admin-1");
    expect(checkStaff("boss@traderoute.website", "changed-in-admin-1", env, h)).toBe(true);
    expect(checkStaff("boss@traderoute.website", "correct-horse-battery", env, h)).toBe(false);
  });
});
