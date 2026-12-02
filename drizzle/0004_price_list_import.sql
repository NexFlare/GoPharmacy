ALTER TABLE "stock_imports" ADD COLUMN "kind" text DEFAULT 'stock' NOT NULL;--> statement-breakpoint
ALTER TABLE "stock_imports" ADD COLUMN "meta" jsonb;