"use server";

import { eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { logAudit } from "@/lib/audit";
import { ACTIVE_PHARMACY_COOKIE } from "@/lib/auth/current";
import { verifyPassword } from "@/lib/auth/password";
import { countLoginFailures, failureWindowStart, LOGIN_MAX_FAILURES, recordLoginFailure } from "@/lib/auth/rate-limit";
import { safeNext } from "@/lib/auth/redirect";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, signSession } from "@/lib/auth/session";

export type LoginState = { error?: string; email?: string };

const LoginInput = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
  next: z.string().optional(),
});

// Used when the email is unknown, so a failed login takes the same time either way.
const DUMMY_HASH = "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$" + "A".repeat(86) + "==";

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = LoginInput.safeParse(Object.fromEntries(formData));
  const emailRaw = String(formData.get("email") ?? "");
  if (!parsed.success) return { error: "Enter your email and password.", email: emailRaw };
  const { email, password, next } = parsed.data;

  const db = await getDb();
  const user = await db.query.users.findFirst({ where: eq(sql`lower(${schema.users.email})`, email) });

  const failures = await countLoginFailures(db, email, failureWindowStart(new Date(), user?.lastLoginAt));
  if (failures >= LOGIN_MAX_FAILURES) {
    return { error: "Too many failed attempts for this email. Wait 15 minutes and try again.", email };
  }

  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    await recordLoginFailure(db, email, user);
    return { error: "Email or password is incorrect.", email };
  }

  await db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, user.id));
  await logAudit(db, { pharmacyId: user.pharmacyId, userId: user.id, action: "auth.login", summary: `${user.name} signed in` });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession({ sub: user.id, role: user.role }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  redirect(safeNext(next));
}

export async function logout() {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  jar.set(ACTIVE_PHARMACY_COOKIE, "", { path: "/admin", maxAge: 0 });
  redirect("/admin/login");
}
