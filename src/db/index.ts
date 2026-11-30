import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Lazy singleton so `next build` works without a database.
const g = globalThis as unknown as { _trDb?: NodePgDatabase<typeof schema>; _trPool?: Pool };

export function db() {
  if (!g._trDb) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    g._trPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
    g._trDb = drizzle(g._trPool, { schema });
  }
  return g._trDb;
}

export function pool() {
  db();
  return g._trPool!;
}
