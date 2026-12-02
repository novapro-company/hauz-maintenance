import "server-only";
import path from "node:path";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type DB = ReturnType<typeof drizzlePostgres<typeof schema>>;

const g = globalThis as unknown as { __hauzDb?: Promise<DB> };

/**
 * DATABASE_URL set (e.g. Supabase Postgres) → postgres-js.
 * Not set → an embedded Postgres (PGlite) in ./.data, migrated and seeded on first use,
 * so the app runs locally with zero setup.
 */
export function getDb(): Promise<DB> {
  if (!g.__hauzDb) {
    g.__hauzDb = init().catch((err) => {
      g.__hauzDb = undefined; // allow a retry on the next request
      throw err;
    });
  }
  return g.__hauzDb;
}

async function init(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) {
    // prepare:false keeps it compatible with Supabase's transaction pooler.
    const client = postgres(url, { prepare: false, max: 5 });
    return drizzlePostgres(client, { schema });
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  const { mkdirSync } = await import("node:fs");
  mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  const { seedIfEmpty } = await import("./seed");
  if (await seedIfEmpty(db as unknown as DB)) {
    const { runServiceDueJob } = await import("@/lib/rules");
    await runServiceDueJob(db as unknown as DB);
  }
  return db as unknown as DB;
}
