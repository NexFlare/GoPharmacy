import { sql } from "drizzle-orm";
import { getDb } from "@/db";

// Uptime check: is the app up and can it reach the database? Reveals no data.
// Answers within ~8s even if the database hangs, and logs the reason on the server.
export const dynamic = "force-dynamic";

const TIMEOUT_MS = 8000;

export async function GET() {
  const started = Date.now();
  const headers = { "cache-control": "no-store" };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const check = (async () => {
      const db = await getDb();
      await db.execute(sql`select 1`);
    })();
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`database did not answer within ${TIMEOUT_MS} ms`)), TIMEOUT_MS);
    });
    await Promise.race([check, timeout]);
    return Response.json({ ok: true, db: "up", ms: Date.now() - started }, { headers });
  } catch (err) {
    const e = err as { message?: string; code?: string; cause?: { message?: string; code?: string } };
    console.error("[health] database check failed:", e.cause?.code ?? e.code ?? "", e.cause?.message ?? e.message ?? String(err));
    const timedOut = /did not answer/.test(e.message ?? "");
    return Response.json({ ok: false, db: timedOut ? "timeout" : "down" }, { status: 503, headers });
  } finally {
    clearTimeout(timer);
  }
}
