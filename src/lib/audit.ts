import { schema, type DB } from "@/db";

type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];

/** Record who changed what. Call inside the same transaction as the change. */
export async function logAudit(
  db: DB | Tx,
  entry: { pharmacyId: string | null; userId: string | null; action: string; summary: string; details?: unknown },
) {
  await db.insert(schema.auditLog).values({
    pharmacyId: entry.pharmacyId,
    userId: entry.userId,
    action: entry.action,
    summary: entry.summary,
    details: entry.details ?? null,
  });
}
