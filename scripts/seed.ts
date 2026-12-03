// Loads the sample data into the database at DATABASE_URL (only if it has no properties yet).
// Usage: npm run db:seed
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { seedIfEmpty } from "../src/db/seed";
import type { DB } from "../src/db";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL first (see .env.example).");
  const client = postgres(url, { prepare: false, max: 1 });
  const db = drizzle(client, { schema }) as DB;
  const seeded = await seedIfEmpty(db);
  console.log(seeded ? "Sample data added." : "Database already has properties, nothing to do.");
  await client.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
