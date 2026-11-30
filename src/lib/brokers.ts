// Broker referral helpers (Phase 4, active only with FEATURE_BROKERS=true).
export const BROKERS = ["exness", "vantage"] as const;
export type Broker = (typeof BROKERS)[number];

export type ReportRow = { broker: string; accountId: string; period: string; lots: number; commissionUsd: number };

// CSV columns: broker,account_id,period,lots,commission_usd (header row optional; comma or semicolon).
export function parseCommissionCsv(text: string): { rows: ReportRow[]; errors: string[] } {
  const rows: ReportRow[] = [], errors: string[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const raw = line.trim();
    if (!raw || /^broker[,;]/i.test(raw)) return;
    const [broker, accountId, period, lots, comm] = raw.split(/[;,]/).map((s) => s.trim().replace(/^"|"$/g, ""));
    const b = broker?.toLowerCase();
    if (!BROKERS.includes(b as Broker) || !accountId || !/^\d{4}-\d{2}$/.test(period ?? "") || isNaN(Number(lots)) || isNaN(Number(comm))) {
      errors.push(`line ${i + 1}: ${raw.slice(0, 60)}`);
      return;
    }
    rows.push({ broker: b, accountId, period, lots: Number(lots), commissionUsd: Number(comm) });
  });
  return { rows, errors };
}
