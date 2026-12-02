import { describe, expect, it } from "vitest";
import { sessionModeUrl } from "./url";

describe("sessionModeUrl", () => {
  it("switches a Supabase transaction-pooler URL to session mode, keeping everything else", () => {
    const url = "postgresql://postgres.abcd:p%40ss%2Fw0rd@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require";
    expect(sessionModeUrl(url)).toBe(
      "postgresql://postgres.abcd:p%40ss%2Fw0rd@aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=require",
    );
  });

  it("leaves session-mode, direct and non-Supabase URLs alone", () => {
    for (const url of [
      "postgresql://postgres.abcd:pw@aws-0-ap-south-1.pooler.supabase.com:5432/postgres",
      "postgresql://postgres:pw@db.abcd.supabase.co:5432/postgres",
      "postgres://gp_app:pw@localhost:6543/gopharmacy",
      "not a url",
    ]) {
      expect(sessionModeUrl(url)).toBe(url);
    }
  });
});
