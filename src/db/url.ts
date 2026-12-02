/**
 * Use Supabase's session-mode pooler (port 5432) instead of transaction mode (6543).
 *
 * In transaction mode the pooler may hand each protocol step to a different server connection. postgres.js runs a
 * query with parameters in two steps (describe, then bind and execute), and on Amplify the second step sometimes
 * never reached the server: the query stayed "active, waiting for the client" and the page hung until the 30s limit.
 * Session mode keeps one server connection per app connection, so every step lands on the same one. The app holds at
 * most 3 connections per instance and closes them after 10s idle, well within the pooler's session limits.
 *
 * Only a Supabase pooler address on port 6543 is changed; any other DATABASE_URL is returned as is.
 */
export function sessionModeUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!parsed.hostname.endsWith(".pooler.supabase.com") || parsed.port !== "6543") return url;
  parsed.port = "5432";
  return parsed.toString();
}
