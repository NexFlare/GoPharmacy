import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, Notice, PageHeader } from "@/components/admin/ui";
import { loadAdminContext } from "@/lib/admin/context";
import { listPharmacists } from "@/lib/admin/queries";
import { initials } from "@/lib/format";

export const metadata: Metadata = { title: "Pharmacists" };

export default async function PharmacistsPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const { notice } = await searchParams;
  const { pharmacy } = await loadAdminContext();
  const rows = await listPharmacists(pharmacy.id);

  return (
    <>
      <PageHeader
        title="Pharmacists"
        description="Registered pharmacists employed at this pharmacy. Name, registration number and photo are shown publicly."
        actions={<ButtonLink href="/admin/pharmacists/new">+ Add pharmacist</ButtonLink>}
      />
      <Notice code={notice} />
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
          <p className="font-display text-xl font-semibold">No pharmacists listed</p>
          <p className="mt-1 text-sm text-muted">The order requires the registered pharmacist&apos;s details on your public page.</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {rows.map((ph) => (
            <li key={ph.id}>
              <Link
                href={`/admin/pharmacists/${ph.id}`}
                className="flex items-center gap-4 rounded-2xl border border-border/70 bg-surface p-4 shadow-card hover:border-brand/40"
              >
                {ph.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={ph.photoUrl} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand font-display text-lg font-semibold text-white">
                    {initials(ph.name)}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{ph.name}</span>
                  {ph.role && <span className="block truncate text-sm text-muted">{ph.role}</span>}
                  <span className="mt-1 block text-xs">
                    <span className="text-muted">Reg. no.</span> <b className="tabular">{ph.registrationNo}</b>
                  </span>
                  {!ph.photoUrl && <span className="mt-1 block text-xs font-semibold text-warn">Photo not added</span>}
                </span>
                <span aria-hidden className="text-muted">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
