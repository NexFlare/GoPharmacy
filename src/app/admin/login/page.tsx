import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current";
import { safeNext } from "@/lib/auth/redirect";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect(safeNext(next));
  return (
    <main className="hero-surface grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2.5 text-white">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
            <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5 text-accent" fill="currentColor">
              <path d="M8 3h4v5h5v4h-5v5H8v-5H3V8h5z" />
            </svg>
          </span>
          <span className="font-display text-2xl font-semibold">GoPharmacy</span>
        </div>
        <div className="rounded-3xl bg-surface p-6 shadow-float sm:p-8">
          <h1 className="font-display text-2xl font-semibold">Pharmacy admin</h1>
          <p className="mb-6 mt-1 text-sm text-muted">Sign in to update your prices, stock and pharmacy details.</p>
          <LoginForm next={next} />
        </div>
        <p className="mt-6 text-center text-xs text-white/60">Forgot your password? Ask your GoPharmacy administrator to reset it.</p>
      </div>
    </main>
  );
}
