// Apply database migrations.
// With DATABASE_URL: migrates that Postgres database (run on each deploy).
// Without: migrates the local embedded database in .data/pglite.
import path from "node:path";

async function main() {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const client = postgres(url, { max: 1, prepare: false });
    await migrate(drizzle(client), { migrationsFolder });
    await client.end();
  } else {
    const { getDb } = await import("../src/db");
    await getDb(); // embedded database migrates on open
  }
  console.log("Migrations applied.");
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
