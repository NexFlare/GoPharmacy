/** Where to go after login: only paths inside the admin area (no open redirects to other sites). */
export function safeNext(next: string | undefined | null): string {
  if (!next) return "/admin";
  if (!/^\/admin(\/[\w\-/?=&%.]*)?$/.test(next)) return "/admin";
  if (next.startsWith("/admin/login") || next.includes("//")) return "/admin";
  return next;
}
