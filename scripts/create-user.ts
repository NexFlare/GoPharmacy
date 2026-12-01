// Create a login, or reset an existing user's password.
//   npm run user:create -- --email asha@hospital.in --name "Asha Verma" --role staff --pharmacy demo-city-hospital
//   npm run user:create -- --email admin@example.com --name "Admin" --role admin
//   npm run user:create -- --email asha@hospital.in --reset          (new random password)
// Add --password <value> to choose the password instead of generating one.
import { parseArgs } from "node:util";
import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "../src/db";
import { generatePassword, hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/auth/password";

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      name: { type: "string" },
      role: { type: "string", default: "staff" },
      pharmacy: { type: "string" },
      password: { type: "string" },
      reset: { type: "boolean", default: false },
    },
  });

  const email = values.email?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("--email is required and must be a valid address");
  if (values.password && values.password.length < MIN_PASSWORD_LENGTH) throw new Error(`--password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  const password = values.password ?? generatePassword();

  const db = await getDb();
  const existing = await db.query.users.findFirst({ where: eq(sql`lower(${schema.users.email})`, email) });

  if (values.reset) {
    if (!existing) throw new Error(`No user with email ${email}`);
    await db.update(schema.users).set({ passwordHash: await hashPassword(password) }).where(eq(schema.users.id, existing.id));
    console.log(`Password reset for ${email}\n  new password: ${password}`);
    return;
  }

  if (existing) throw new Error(`User ${email} already exists (use --reset to set a new password)`);
  if (!values.name) throw new Error("--name is required");
  const role = values.role === "admin" ? "admin" : values.role === "staff" ? "staff" : null;
  if (!role) throw new Error("--role must be admin or staff");

  let pharmacyId: string | null = null;
  if (role === "staff") {
    if (!values.pharmacy) throw new Error("--pharmacy <slug> is required for staff");
    const ph = await db.query.pharmacies.findFirst({ where: eq(schema.pharmacies.slug, values.pharmacy) });
    if (!ph) throw new Error(`No pharmacy with slug ${values.pharmacy}`);
    pharmacyId = ph.id;
  }

  await db.insert(schema.users).values({ email, name: values.name, role, pharmacyId, passwordHash: await hashPassword(password) });
  console.log(`Created ${role} ${email}${values.pharmacy ? ` for ${values.pharmacy}` : ""}\n  password: ${password}`);
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  },
);
