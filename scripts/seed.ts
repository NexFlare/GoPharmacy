// Load the demo pharmacy and create first logins. Safe to re-run: existing pharmacies and users are left alone.
//   npm run db:seed
// Optional env: SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_STAFF_PASSWORD
import { eq, sql } from "drizzle-orm";
import { getDb, schema } from "../src/db";
import { seedPharmacies } from "../src/db/seed-data";
import { generatePassword, hashPassword } from "../src/lib/auth/password";

async function ensureUser(opts: { email: string; name: string; role: "admin" | "staff"; pharmacyId: string | null; password?: string }) {
  const db = await getDb();
  const existing = await db.query.users.findFirst({ where: eq(sql`lower(${schema.users.email})`, opts.email.toLowerCase()) });
  if (existing) {
    console.log(`  user exists: ${opts.email} (password unchanged)`);
    return;
  }
  const password = opts.password ?? generatePassword();
  await db.insert(schema.users).values({
    email: opts.email.toLowerCase(),
    name: opts.name,
    role: opts.role,
    pharmacyId: opts.pharmacyId,
    passwordHash: await hashPassword(password),
  });
  console.log(`  created ${opts.role}: ${opts.email}  password: ${password}`);
}

async function main() {
  const db = await getDb();
  let demoPharmacyId: string | null = null;

  for (const p of seedPharmacies) {
    const existing = await db.query.pharmacies.findFirst({ where: eq(schema.pharmacies.slug, p.slug) });
    if (existing) {
      console.log(`pharmacy exists: ${p.slug}`);
      demoPharmacyId ??= existing.id;
      continue;
    }
    await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(schema.pharmacies)
        .values({
          slug: p.slug,
          type: p.type,
          name: p.name,
          hospitalName: p.hospitalName,
          district: p.district,
          phone: p.phone,
          hours: p.hours,
          nameHi: p.hi?.name,
          hospitalNameHi: p.hi?.hospitalName,
          districtHi: p.hi?.district,
          hoursHi: p.hi?.hours,
          premisesAddressHi: p.hi?.premisesAddress,
          licenseNumber: p.license.number,
          licenseHolder: p.license.holderName,
          premisesAddress: p.license.premisesAddress,
          licenseValidUpto: p.license.validUpto,
          pricesUpdatedAt: p.pricesUpdatedAt ? new Date(p.pricesUpdatedAt) : null,
          stockUpdatedAt: p.stockUpdatedAt ? new Date(p.stockUpdatedAt) : null,
        })
        .returning({ id: schema.pharmacies.id });
      const pharmacyId = row!.id;
      demoPharmacyId ??= pharmacyId;
      if (p.pharmacists.length) {
        await tx.insert(schema.pharmacists).values(
          p.pharmacists.map((ph) => ({
            pharmacyId,
            name: ph.name,
            registrationNo: ph.registrationNo,
            role: ph.role,
            roleHi: ph.roleHi,
            photoUrl: ph.photoUrl,
          })),
        );
      }
      if (p.products.length) {
        await tx.insert(schema.products).values(
          p.products.map((pr) => ({
            pharmacyId,
            brand: pr.brand,
            generic: pr.generic,
            manufacturer: pr.manufacturer,
            pack: pr.pack,
            category: pr.category,
            form: pr.form,
            imageUrl: pr.imageUrl,
            ptrPaise: pr.ptr === null ? null : Math.round(pr.ptr * 100),
            ptcPaise: pr.ptc === null ? null : Math.round(pr.ptc * 100),
            inStock: pr.inStock,
          })),
        );
      }
    });
    console.log(`seeded pharmacy: ${p.slug} (${p.products.length} products, ${p.pharmacists.length} pharmacists)`);
  }

  console.log("logins:");
  await ensureUser({
    email: process.env.SEED_ADMIN_EMAIL ?? "admin@gopharmacy.local",
    name: "Platform admin",
    role: "admin",
    pharmacyId: null,
    password: process.env.SEED_ADMIN_PASSWORD,
  });
  if (demoPharmacyId) {
    await ensureUser({
      email: "staff@demo-city-hospital.local",
      name: "Demo pharmacy staff",
      role: "staff",
      pharmacyId: demoPharmacyId,
      password: process.env.SEED_STAFF_PASSWORD,
    });
  }
  console.log("Save any new passwords now; they are not shown again.");
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
