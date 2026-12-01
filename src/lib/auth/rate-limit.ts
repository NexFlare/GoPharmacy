import { and, count, eq, gt, sql } from "drizzle-orm";
import { schema, type DB } from "@/db";

// Login throttling stored in the database (audit_log), so it holds across serverless instances.
// Counts failed attempts for an email in the window, ignoring failures before the last successful login.

export const LOGIN_MAX_FAILURES = 8;
export const LOGIN_WINDOW_MS = 15 * 60_000;

/** Start of the counting window: the later of (now − window) and the last successful login. */
export function failureWindowStart(now: Date, lastLoginAt: Date | null | undefined): Date {
  const windowStart = new Date(now.getTime() - LOGIN_WINDOW_MS);
  return lastLoginAt && lastLoginAt > windowStart ? lastLoginAt : windowStart;
}

export async function countLoginFailures(db: DB, email: string, since: Date): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(schema.auditLog)
    .where(and(eq(schema.auditLog.action, "auth.failed"), eq(sql`${schema.auditLog.details}->>'email'`, email), gt(schema.auditLog.createdAt, since)));
  return row?.n ?? 0;
}

export async function recordLoginFailure(db: DB, email: string, user: { id: string; pharmacyId: string | null } | undefined) {
  await db.insert(schema.auditLog).values({
    pharmacyId: user?.pharmacyId ?? null,
    userId: user?.id ?? null,
    action: "auth.failed",
    summary: "Failed sign-in attempt",
    details: { email },
  });
}
