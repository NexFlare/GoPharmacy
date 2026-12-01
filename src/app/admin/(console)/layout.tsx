import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { BottomNav, SideNav } from "@/components/admin/AdminNav";
import { PharmacySwitcher } from "@/components/admin/PharmacySwitcher";
import { listAllPharmacies } from "@/lib/admin/queries";
import { getActivePharmacy, requireUser } from "@/lib/auth/current";
import { logout } from "../login/actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Admin", template: "%s · GoPharmacy admin" }, robots: { index: false } };

function Brand() {
  return (
    <Link href="/admin" className="inline-flex items-center gap-2 text-white">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 ring-1 ring-white/15">
        <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4 text-accent" fill="currentColor">
          <path d="M8 3h4v5h5v4h-5v5H8v-5H3V8h5z" />
        </svg>
      </span>
      <span className="font-display text-lg font-semibold">GoPharmacy</span>
    </Link>
  );
}

function LogoutButton({ className = "" }: { className?: string }) {
  return (
    <form action={logout}>
      <button type="submit" className={`text-sm font-semibold underline-offset-2 hover:underline ${className}`}>
        Sign out
      </button>
    </form>
  );
}

export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const pharmacy = await getActivePharmacy(user);
  const pharmacies = user.role === "admin" ? await listAllPharmacies() : [];

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* Sidebar (large screens) */}
      <aside className="hero-surface sticky top-0 hidden h-dvh flex-col gap-8 p-5 lg:flex">
        <Brand />
        {user.role === "admin" ? (
          <PharmacySwitcher pharmacies={pharmacies} activeId={pharmacy?.id ?? null} />
        ) : (
          pharmacy && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/55">Pharmacy</p>
              <p className="mt-1 font-semibold leading-snug text-white">{pharmacy.name}</p>
            </div>
          )
        )}
        {pharmacy && <SideNav />}
        <div className="mt-auto border-t border-white/10 pt-4 text-white/75">
          <p className="truncate text-sm font-semibold text-white">{user.name}</p>
          <p className="truncate text-xs">{user.email}</p>
          <LogoutButton className="mt-3 text-accent" />
        </div>
      </aside>

      <div className="min-w-0">
        {/* Top bar (phones / tablets) */}
        <header className="hero-surface px-4 pb-4 pt-3 lg:hidden">
          <div className="flex items-center justify-between">
            <Brand />
            <LogoutButton className="text-white/80" />
          </div>
          <div className="mt-3">
            {user.role === "admin" ? (
              <PharmacySwitcher pharmacies={pharmacies} activeId={pharmacy?.id ?? null} />
            ) : (
              pharmacy && <p className="truncate text-sm font-semibold text-white/90">{pharmacy.name}</p>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12 lg:pt-10">{children}</main>
        {pharmacy && <BottomNav />}
      </div>
    </div>
  );
}
