import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ImportPreview } from "@/components/admin/ImportPreview";
import { PricePreview } from "@/components/admin/PricePreview";
import { ButtonLink, Card, PageHeader } from "@/components/admin/ui";
import { applyPriceList, applyStockImport } from "@/lib/admin/import-actions";
import { loadAdminContext } from "@/lib/admin/context";
import { catalogForImport, catalogForPriceImport, getStockImport } from "@/lib/admin/queries";
import { planPriceImport, type PriceListRow } from "@/lib/busy/price-list";
import type { BusyStockItem } from "@/lib/busy/stock-status";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Stock import preview" };

export default async function ImportPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { pharmacy } = await loadAdminContext();
  const imp = await getStockImport(pharmacy.id, id);
  if (!imp) notFound();

  if (imp.kind === "prices") return <PriceListImport imp={imp} pharmacy={pharmacy} />;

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
          <p className="mt-1 text-sm text-muted">
            Stock is updated for products on your price list, and this report has no manufacturer, generic name or prices to create them from. Upload your item
            list with prices from BUSY first, then upload this Stock Status report again.
          </p>
          <p className="mt-2 text-sm text-muted">
            If BUSY doesn&apos;t hold manufacturer and salt for your items, download a price list already filled with the {items.length} item names from this
            report, add the details in Excel, and upload it as your price list.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink href="/admin/import/prices">Upload price list</ButtonLink>
            {/* A file download from a route handler, so a plain link. */}
            <a
              href={`/admin/import/prices/template?from=${imp.id}`}
              download
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-bold text-text transition hover:border-brand/40"
            >
              Download price list with these {items.length} items
            </a>
          </div>
        </Card>
      ) : (
        <ImportPreview items={items} products={products} action={applyStockImport.bind(null, imp.id)} />
      )}
    </>
  );
}

type ImportRow = NonNullable<Awaited<ReturnType<typeof getStockImport>>>;

async function PriceListImport({ imp, pharmacy }: { imp: ImportRow; pharmacy: { id: string; slug: string } }) {
  const items = imp.items as PriceListRow[];
  const problems = imp.skipped as { row: number; name: string; reason: string }[];
  const meta = (imp.meta ?? {}) as { columns?: Record<string, string>; blank?: number };
  const columns = meta.columns ?? {};
  const blank = meta.blank ?? 0;
  const description = (
    <>
      {imp.fileName} · {items.length + problems.length + blank} rows
    </>
  );

  if (imp.appliedAt) {
    return (
      <>
        <PageHeader title="Price list updated" description={description} back={{ href: "/admin/import/prices", label: "Price list from BUSY" }} />
        <Card>
          <p role="status" className="flex items-start gap-2 font-semibold text-ok">
            <svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {imp.summary}
          </p>
          <p className="mt-2 text-sm text-muted">
            Applied {imp.appliedAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}. New products are out of stock
            until you upload this week&apos;s Stock Status report.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink href="/admin/import">Upload Stock Status</ButtonLink>
            <ButtonLink href="/admin/products" variant="secondary">
              View products
            </ButtonLink>
            <ButtonLink href={`/p/${pharmacy.slug}`} variant="secondary">
              Open public page
            </ButtonLink>
          </div>
        </Card>
      </>
    );
  }

  const plan = planPriceImport(items, await catalogForPriceImport(pharmacy.id));
  return (
    <>
      <PageHeader title="Check the price list" description={description} back={{ href: "/admin/import/prices", label: "Upload a different file" }} />
      <PricePreview plan={plan} problems={problems} blank={blank} columns={columns} action={applyPriceList.bind(null, imp.id)} />
    </>
  );
}
