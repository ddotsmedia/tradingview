// Feature flags read at request time from env.
// Both default to OFF until the legal opinion clears broker links and live-account championship entry.
const on = (v: string | undefined) => v === "true" || v === "1";

export function flags() {
  return {
    brokers: on(process.env.FEATURE_BROKERS),
    championshipJoin: on(process.env.FEATURE_CHAMPIONSHIP_JOIN),
  };
}

export type Flags = ReturnType<typeof flags>;
