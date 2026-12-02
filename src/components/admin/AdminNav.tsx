"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "Dashboard", short: "Home", icon: "M3 10.5 10 4l7 6.5V17a1 1 0 0 1-1 1h-4v-5H8v5H4a1 1 0 0 1-1-1z" },
  { href: "/admin/products", label: "Products & prices", short: "Products", icon: "M3 7l7-4 7 4v7l-7 4-7-4zM3 7l7 4 7-4M10 11v7" },
  { href: "/admin/import", label: "Update stock from BUSY", short: "Import", icon: "M10 3v9m0 0-3.5-3.5M10 12l3.5-3.5M4 14v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2", sideOnly: true },
  { href: "/admin/pharmacists", label: "Pharmacists", short: "Pharmacists", icon: "M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 17c0-3 2.7-5 6-5s6 2 6 5" },
  { href: "/admin/profile", label: "Pharmacy & license", short: "Details", icon: "M5 3h7l4 4v10H5zM12 3v4h4M8 11h5M8 14h5" },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} />
    </svg>
  );
}

/** Sidebar links on large screens. */
export function SideNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="space-y-1">
      {items.map((it) => {
        const active = isActive(pathname, it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
              active ? "bg-white text-brand-ink" : "text-white/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon d={it.icon} />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar on phones. */
export function BottomNav() {
  const pathname = usePathname();
  const tabs = items.filter((it) => !("sideOnly" in it));
  return (
    <nav
      aria-label="Admin"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="grid grid-cols-4">
        {tabs.map((it) => {
          const active = isActive(pathname, it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${active ? "text-brand" : "text-muted"}`}
              >
                <span className={`grid h-7 w-12 place-items-center rounded-full ${active ? "bg-brand-soft" : ""}`}>
                  <Icon d={it.icon} />
                </span>
                {it.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
