import { sql, type SQL } from "drizzle-orm";
import type { AnyColumn } from "drizzle-orm";

// Timestamps are stored as UTC wall-clock (timestamp without time zone). Convert to IST wall-clock for grouping.
export const ist = (c: AnyColumn | SQL) => sql`((${c} at time zone 'UTC') at time zone 'Asia/Kolkata')`;
export const istDay = (c: AnyColumn | SQL) => sql<string>`to_char(${ist(c)}::date, 'YYYY-MM-DD')`;

// Learner activity = lesson completions + quiz attempts (user_id, ts UTC).
export const EVENTS = sql.raw(`(select user_id, completed_at as ts from lesson_progress union all select user_id, at as ts from quiz_attempts)`);
