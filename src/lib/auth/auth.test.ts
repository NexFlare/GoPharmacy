import { describe, expect, it } from "vitest";
import { generatePassword, hashPassword, verifyPassword } from "./password";
import { hitRateLimit } from "./rate-limit";
import { safeNext } from "./redirect";
import { signSession, verifySession } from "./session";

describe("passwords", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("correct horse batterz", hash)).toBe(false);
  });

  it("salts each hash", async () => {
    expect(await hashPassword("same-password-123")).not.toBe(await hashPassword("same-password-123"));
  });

  it("rejects short passwords and malformed hashes", async () => {
    await expect(hashPassword("short")).rejects.toThrow();
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
  });

  it("generates passwords from the readable alphabet", () => {
    const p = generatePassword(20);
    expect(p).toHaveLength(20);
    expect(p).toMatch(/^[a-km-np-zA-HJ-NP-Z2-9]+$/);
  });
});

describe("sessions", () => {
  it("round-trips signed claims", async () => {
    const token = await signSession({ sub: "user-1", role: "staff" });
    expect(await verifySession(token)).toEqual({ sub: "user-1", role: "staff" });
  });

  it("rejects tampered or missing tokens", async () => {
    const token = await signSession({ sub: "user-1", role: "staff" });
    const [h, , s] = token.split(".");
    const forged = `${h}.${Buffer.from(JSON.stringify({ sub: "user-1", role: "admin" })).toString("base64url")}.${s}`;
    expect(await verifySession(forged)).toBeNull();
    expect(await verifySession(undefined)).toBeNull();
    expect(await verifySession("garbage")).toBeNull();
  });
});

describe("post-login redirect", () => {
  it("keeps admin paths", () => {
    expect(safeNext("/admin/products?stock=out")).toBe("/admin/products?stock=out");
  });
  it.each(["https://evil.example", "//evil.example", "/admin//evil.example", "/admin/login", "/p/x", "", null, undefined])(
    "falls back to /admin for %s",
    (n) => {
      expect(safeNext(n)).toBe("/admin");
    },
  );
});

describe("login rate limit", () => {
  it("blocks after the limit and resets after the window", () => {
    const key = `t-${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(hitRateLimit(key, 3, 1000, 0).allowed).toBe(true);
    expect(hitRateLimit(key, 3, 1000, 10).allowed).toBe(false);
    expect(hitRateLimit(key, 3, 1000, 1001).allowed).toBe(true);
  });
});
