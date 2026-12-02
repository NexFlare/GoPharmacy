-- The app connects as the table owner, which bypasses row-level security.
-- Enabling RLS with no policies blocks every other role, e.g. Supabase's public Data API (anon / authenticated keys),
-- so data such as password hashes can never be read through it. Add the same line for every new table.
ALTER TABLE "pharmacies" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pharmacists" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "audit_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- On Supabase, also remove the API roles' table privileges (these roles don't exist on plain Postgres).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON "pharmacies", "pharmacists", "products", "users", "audit_log" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "pharmacies", "pharmacists", "products", "users", "audit_log" FROM authenticated;
  END IF;
END $$;
