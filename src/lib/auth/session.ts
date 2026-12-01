import { jwtVerify, SignJWT } from "jose";

// Session token: a signed JWT in an httpOnly cookie. No Node-only imports here, so middleware (edge) can use it.

export const SESSION_COOKIE = "gp_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionClaims = { sub: string; role: "admin" | "staff" };

const DEV_SECRET = "dev-only-insecure-secret-change-me-0123456789abcdef";

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be set in production (32+ random characters).");
    return new TextEncoder().encode(DEV_SECRET);
  }
  if (secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
  return new TextEncoder().encode(secret);
}

export async function signSession(claims: SessionClaims): Promise<string> {
  return new SignJWT({ role: claims.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || (payload.role !== "admin" && payload.role !== "staff")) return null;
    return { sub: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}
