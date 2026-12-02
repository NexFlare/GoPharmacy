import Link from "next/link";
import { listPharmacies } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const pharmacies = await listPharmacies();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-16">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand">Pharmacy Disclosure</p>
      <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">Hospital pharmacy prices, stock and licenses, in one place</h1>
      <p className="mt-3 text-lg text-muted">
        Public disclosure pages for hospital in-patient pharmacies in Uttar Pradesh, as required by the UPFSDA order dated 01 Oct 2026.
      </p>

      <h2 className="mt-10 text-lg font-semibold">Pharmacies</h2>
      <ul className="mt-3 space-y-3">
        {pharmacies.map((p) => (
          <li key={p.slug} className="rounded-xl border border-border bg-surface p-4">
            <Link href={`/p/${p.slug}`} className="text-lg font-semibold text-brand hover:underline">
              {p.name}
            </Link>
            <p className="text-sm text-muted">
              {p.hospitalName}, {p.district}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
              <Link href={`/hi/p/${p.slug}`} lang="hi" className="text-text underline underline-offset-2">
                हिंदी में देखें
              </Link>
              <Link href={`/p/${p.slug}/poster`} className="text-text underline underline-offset-2">
                Counter poster with QR code
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
