import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ImportPreview } from "@/components/admin/ImportPreview";
import { ButtonLink, Card, PageHeader } from "@/components/admin/ui";
import { applyStockImport } from "@/lib/admin/import-actions";
import { loadAdminContext } from "@/lib/admin/context";
import { catalogForImport, getStockImport } from "@/lib/admin/queries";
import type { BusyStockItem } from "@/lib/busy/stock-status";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Stock import preview" };

export default async function ImportPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { pharmacy } = await loadAdminContext();
  const imp = await getStockImport(pharmacy.id, id);
  if (!imp) notFound();

  const items = imp.items as BusyStockItem[];
  const skipped = imp.skipped as { row: number; name: string; reason: string }[];
  const description = (
    <>
      {imp.fileName} · {items.length} items{imp.asOf ? ` · stock as on ${formatDate(imp.asOf)}` : ""}
    </>
  );

  if (imp.appliedAt) {
    return (
      <>
        <PageHeader title="Stock updated" description={description} back={{ href: "/admin/import", label: "Update stock from BUSY" }} />
        <Card>
          <p role="status" className="flex items-start gap-2 font-semibold text-ok">
            <svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {imp.summary}
          </p>
          <p className="mt-2 text-sm text-muted">Applied {imp.appliedAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}. The public page is updated.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink href="/admin/products">View products</ButtonLink>
            <ButtonLink href={`/p/${pharmacy.slug}`} variant="secondary">
              Open public page
            </ButtonLink>
          </div>
        </Card>
      </>
    );
  }

  const products = await catalogForImport(pharmacy.id);
  return (
    <>
      <PageHeader title="Check before updating" description={description} back={{ href: "/admin/import", label: "Upload a different file" }} />
      {imp.periodFrom === null && imp.asOf === null && (
        <p className="mb-4 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">The report date wasn&apos;t found in the file. Make sure it&apos;s this week&apos;s export.</p>
      )}
      {skipped.length > 0 && (
        <p className="mb-4 rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
          {skipped.length} row{skipped.length === 1 ? " was" : "s were"} skipped because they had no closing quantity (usually group headings):{" "}
          {skipped
            .slice(0, 5)
            .map((s) => s.name)
            .join(", ")}
          {skipped.length > 5 ? "…" : ""}
        </p>
      )}
      {products.length === 0 ? (
        <Card>
          <p className="font-semibold">Your price list is empty.</p>
          <p className="mt-1 text-sm text-muted">Stock can only be updated for products on your price list. Add products first, then upload again.</p>
          <Link href="/admin/products/new" className="mt-3 inline-block font-semibold text-brand underline underline-offset-2">
            Add a product
          </Link>
        </Card>
      ) : (
        <ImportPreview items={items} products={products} action={applyStockImport.bind(null, imp.id)} />
      )}
    </>
  );
}
