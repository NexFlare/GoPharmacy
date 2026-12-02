import path from "node:path";
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

/**
 * Database client.
 * - DATABASE_URL set (Supabase / RDS / any Postgres): connects with postgres.js. Run `npm run db:migrate` on deploy.
 * - Otherwise (local development): embedded Postgres (PGlite) stored in .data/pglite, migrated automatically.
 * Both expose the same Drizzle API, so the rest of the app doesn't care which one is in use.
 */
export type DB = PostgresJsDatabase<typeof schema>;

const MIGRATIONS_DIR = path.join(process.cwd(), "drizzle");

async function createDb(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    // Tuned for short-lived serverless instances behind a transaction-mode pooler (Supabase, port 6543):
    // - prepare: false: transaction poolers don't support prepared statements.
    // - Small pool; idle connections close after 10s and every connection is renewed after 5 min, so an instance
    //   that was frozen and resumed doesn't keep sending queries down a connection that died meanwhile.
    // - connect_timeout: fail fast instead of hanging until the platform's 30s request limit.
    // - onnotice: silence harmless NOTICEs (e.g. "schema already exists") in build and server logs.
    const client = postgres(url, {
      max: 3,
      prepare: false,
      idle_timeout: 10,
      max_lifetime: 60 * 5,
      connect_timeout: 8,
      onnotice: () => {},
    });
    return drizzlePostgres(client, { schema });
  }

  if (process.env.NODE_ENV === "production" && !process.env.ALLOW_EMBEDDED_DB) {
    throw new Error("DATABASE_URL is not set. Set it to a Postgres connection string (or ALLOW_EMBEDDED_DB=1 for a demo).");
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle: drizzlePglite } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dataDir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  const { mkdirSync } = await import("node:fs");
  mkdirSync(path.dirname(dataDir), { recursive: true });
  const client = new PGlite(dataDir);
  const db = drizzlePglite(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_DIR });
  return db as unknown as DB;
}

// One client per process (survives Next.js dev hot reloads).
const globalForDb = globalThis as unknown as { __gpDb?: Promise<DB> };

export function getDb(): Promise<DB> {
  globalForDb.__gpDb ??= createDb().catch((err) => {
    globalForDb.__gpDb = undefined;
    throw err;
  });
  return globalForDb.__gpDb;
}

export { schema };
