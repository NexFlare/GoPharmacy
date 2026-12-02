// Apply database migrations, then create the first admin login if asked to.
//   With DATABASE_URL: migrates that Postgres database (runs on every deploy, see amplify.yml).
//   Without: migrates the local embedded database in .data/pglite.
// First admin: if ADMIN_EMAIL and ADMIN_PASSWORD are set and no admin exists yet, one is created.
// It never changes an existing account; remove ADMIN_PASSWORD from the hosting settings after the first deploy.
import path from "node:path";
import { eq } from "drizzle-orm";
import { getDb, schema } from "../src/db";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/auth/password";

async function main() {
  // On a deploy (--require-url) never fall back to the embedded database: a missing DATABASE_URL must fail the build,
  // not quietly "migrate" a throwaway local database and report success.
  if (process.argv.includes("--require-url") && !process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set for this build. Add it to the app's environment variables (available at build time) and redeploy.");
  }
  const db = await getDb(); // the embedded database migrates itself on open
  if (process.env.DATABASE_URL) {
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  }
  console.log("Migrations applied.");

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;

  const existing = await db.query.users.findFirst({ where: eq(schema.users.role, "admin"), columns: { id: true } });
  if (existing) {
    console.log("An admin login already exists; ADMIN_PASSWORD was not used. You can remove it from the hosting settings.");
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("ADMIN_EMAIL is not a valid email address");
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters`);
  await db.insert(schema.users).values({ email, name: "Platform admin", role: "admin", passwordHash: await hashPassword(password) });
  console.log(`Created first admin login: ${email}. Remove ADMIN_PASSWORD from the hosting settings now.`);
}

main().then(
  () => process.exit(0),
  (err) => {
    // Show the database's own error (code + message), not just drizzle's "Failed query" wrapper.
    const e = err as { message?: string; code?: string; cause?: { message?: string; code?: string; severity?: string } };
    console.error(err instanceof Error ? err.message : err);
    if (e.cause) console.error(`Database error${e.cause.code ? ` ${e.cause.code}` : ""}: ${e.cause.message ?? String(e.cause)}`);
    else if (e.code) console.error(`Database error ${e.code}`);
    process.exit(1);
  },
);
