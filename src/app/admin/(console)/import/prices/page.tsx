import type { Metadata } from "next";
import { UploadStockForm } from "@/components/admin/UploadStockForm";
import { Card, PageHeader } from "@/components/admin/ui";
import { loadAdminContext } from "@/lib/admin/context";
import { listStockImports } from "@/lib/admin/queries";
import { PRICE_LIST_HEADERS } from "@/lib/busy/price-list";

export const metadata: Metadata = { title: "Price list from BUSY" };

const shown = (field: keyof typeof PRICE_LIST_HEADERS, n = 4) =>
  PRICE_LIST_HEADERS[field]
    .slice(0, n)
    .map((h) => `“${h.replace(/\b\w/g, (c) => c.toUpperCase())}”`)
    .join(", ");

export default async function PriceListImportPage() {
  const { pharmacy } = await loadAdminContext();
  const lastStock = (await listStockImports(pharmacy.id, 10)).find((r) => r.kind === "stock");
  return (
    <>
      <PageHeader
        title="Price list from BUSY"
        description="Add all your products at once, or update their prices. Upload again whenever prices change."
        back={{ href: "/admin/import", label: "Update from BUSY" }}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr] [&>*]:min-w-0">
        <Card>
          <h2 className="font-bold">Export your item list from BUSY</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
            <li>
              Open the list of <b>items</b> (item master) in BUSY.
            </li>
            <li>
              Include these columns: <b>item name</b>, <b>company</b> (manufacturer), <b>salt</b> (generic name), <b>purchase price</b> (PTR) and <b>MRP</b>{" "}
              (PTC). Packing is optional.
            </li>
            <li>
              Export it to <b>Excel (.xlsx)</b> and upload it here. You&apos;ll see a preview before anything changes.
            </li>
          </ol>
          <h3 className="mt-5 text-sm font-bold">Column headings we recognise</h3>
          <dl className="mt-2 space-y-1.5 text-[13px]">
            {(
              [
                ["Item name", "name"],
                ["Manufacturer", "manufacturer"],
                ["Generic name", "generic"],
                ["PTR", "ptr"],
                ["PTC", "ptc"],
                ["Pack (optional)", "pack"],
              ] as const
            ).map(([label, field]) => (
              <div key={field} className="grid grid-cols-[7.5rem_1fr] gap-2">
                <dt className="font-semibold">{label}</dt>
                <dd className="text-muted">{shown(field)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[13px] text-muted">
            BUSY&apos;s export doesn&apos;t fit?{" "}
            {/* A file download from a route handler, not a page: a plain link with download, not next/link. */}
            <a href="/admin/import/prices/template" download className="font-semibold text-brand underline underline-offset-2">
              Download the template
            </a>
            , copy your items into it and upload that instead. Rows missing any required detail are listed and skipped.
          </p>
          {lastStock && (
            <p className="mt-3 rounded-xl bg-surface-muted px-4 py-3 text-[13px]">
              BUSY doesn&apos;t have manufacturer and salt for your items?{" "}
              <a href={`/admin/import/prices/template?from=${lastStock.id}`} download className="font-semibold text-brand underline underline-offset-2">
                Download a price list already filled with the item names
              </a>{" "}
              from your last Stock Status upload ({lastStock.fileName}), add the details in Excel and upload it here.
            </p>
          )}
        </Card>

        <Card>
          <UploadStockForm kind="prices" />
        </Card>
      </div>
    </>
  );
}
