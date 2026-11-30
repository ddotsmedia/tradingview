import { describe, expect, it } from "vitest";
import { parseCommissionCsv } from "@/lib/brokers";

describe("commission CSV import", () => {
  it("parses rows, skips header and bad lines", () => {
    const { rows, errors } = parseCommissionCsv("broker,account_id,period,lots,commission_usd\nExness,123456,2027-01,12.5,40\nvantage;9988;2027-01;3;9.6\nfoo,1,2027-01,1,1\nexness,77,Jan,1,1\n");
    expect(rows).toEqual([
      { broker: "exness", accountId: "123456", period: "2027-01", lots: 12.5, commissionUsd: 40 },
      { broker: "vantage", accountId: "9988", period: "2027-01", lots: 3, commissionUsd: 9.6 },
    ]);
    expect(errors).toHaveLength(2);
  });
});
