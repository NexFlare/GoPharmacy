import path from "node:path";
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";
import { sessionModeUrl } from "./url";

/**
 * Database client.
 * - DATABASE_URL set (Supabase / RDS / any Postgres): connects with postgres.js. Run `npm run db:migrate` on deploy.
 * - Otherwise (local development): embedded Postgres (PGlite) stored in .data/pglite, migrated automatically.
 * Both expose the same Drizzle API, so the rest of the app doesn't care which one is in use.
 */
export type DB = PostgresJsDatabase<typeof schema>;

const MIGRATIONS_DIR = path.join(process.cwd(), "drizzle");

/** A postgres.js client and the Drizzle instance on top of it. */
interface PgHandle {
  db: DB;
  end: () => Promise<void>;
}

async function createPostgres(url: string): Promise<PgHandle> {
  const { default: postgres } = await import("postgres");
  // Tuned for short-lived serverless instances behind Supabase's pooler (see sessionModeUrl for the mode):
  // - prepare: false: also safe on a transaction-mode pooler, which doesn't support prepared statements.
  // - Small pool; idle connections close after 10s and every connection is renewed after 5 min.
  //   (Those timers stop while an instance is frozen; getDb() handles that case, see STALE_AFTER_MS.)
  // - connect_timeout: fail fast instead of hanging until the platform's 30s request limit.
  // - onnotice: silence harmless NOTICEs (e.g. "schema already exists") in build and server logs.
  const client = postgres(sessionModeUrl(url), {
    max: 3,
    prepare: false,
    idle_timeout: 10,
    max_lifetime: 60 * 5,
    connect_timeout: 8,
    onnotice: () => {},
  });
  return { db: drizzlePostgres(client, { schema }), end: () => client.end({ timeout: 5 }) };
}

async function createEmbedded(): Promise<DB> {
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

/**
 * Connections older than this many ms of idleness are not reused. On Amplify (as on Lambda) an instance is frozen
 * between requests: postgres.js's idle/lifetime timers don't run while frozen, and the pooler side of the sockets
 * is gone by the time it thaws, so a query sent on them gets no answer and hangs until the 30s platform limit.
 * Below idle_timeout (10s), so a live process loses nothing: its idle connections would already be closed.
 */
const STALE_AFTER_MS = 8_000;

// One client per process (survives Next.js dev hot reloads).
const globalForDb = globalThis as unknown as {
  __gpDb?: Promise<DB>;
  __gpPg?: { handle: Promise<PgHandle>; lastUsed: number };
};

function freshPostgres(url: string, now: number) {
  const handle = createPostgres(url);
  handle.catch(() => {
    if (globalForDb.__gpPg?.handle === handle) globalForDb.__gpPg = undefined;
  });
  globalForDb.__gpPg = { handle, lastUsed: now };
  return handle;
}

export async function getDb(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const now = Date.now();
    const current = globalForDb.__gpPg;
    if (!current) return (await freshPostgres(url, now)).db;
    if (now - current.lastUsed > STALE_AFTER_MS) {
      // Idle too long (likely frozen and resumed): start a new client. The old one is never closed explicitly:
      // a request may still hold it, and closing it under that request destroys its queries (seen on Amplify).
      // Its connections close by themselves (idle_timeout), after which it holds nothing and is garbage-collected.
      return (await freshPostgres(url, now)).db;
    }
    current.lastUsed = now;
    return (await current.handle).db;
  }

  globalForDb.__gpDb ??= createEmbedded().catch((err) => {
    globalForDb.__gpDb = undefined;
    throw err;
  });
  return globalForDb.__gpDb;
}

/** Drop the current postgres client so the next getDb() opens new connections (used to retry after a pooler error). */
export async function resetDb(): Promise<void> {
  const current = globalForDb.__gpPg;
  globalForDb.__gpPg = undefined;
  await current?.handle.then((h) => h.end()).catch(() => {});
}

export { schema };
