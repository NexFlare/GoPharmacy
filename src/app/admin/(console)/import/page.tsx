import type { Metadata } from "next";
import Link from "next/link";
import { UploadStockForm } from "@/components/admin/UploadStockForm";
import { ButtonLink, Card, PageHeader } from "@/components/admin/ui";
import { loadAdminContext } from "@/lib/admin/context";
import { listStockImports } from "@/lib/admin/queries";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Update stock from BUSY" };

export default async function ImportPage() {
  const { pharmacy } = await loadAdminContext();
  const recent = await listStockImports(pharmacy.id);

  return (
    <>
      <PageHeader
        title="Update stock from BUSY"
        description="Upload BUSY's Stock Status report each week. Items with closing stock above zero are shown as in stock."
        back={{ href: "/admin/products", label: "Products" }}
      />

      <Card className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bold">Adding products or changing prices?</h2>
          <p className="mt-1 text-sm text-muted">
            Upload your item list with prices from BUSY. It adds new products
            and updates PTR, PTC and details.
          </p>
        </div>
        <ButtonLink href="/admin/import/prices" variant="secondary">
          Upload price list
        </ButtonLink>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr] [&>*]:min-w-0">
        <Card>
          <h2 className="font-bold">Export from BUSY</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
            <li>
              Open the <b>Stock Status</b> report (Display menu).
            </li>
            <li>
              Choose <b>All Items</b> and all material centres, with the period
              ending <b>today</b>.
            </li>
            <li>
              Export it to <b>Excel (.xlsx)</b> and save the file.
            </li>
            <li>Upload it here, check the preview, then apply.</li>
          </ol>
          <p className="mt-3 text-[13px] text-muted">
            Stock comes from <b>Cl. Qty</b>, PTR from <b>Price</b> and PTC from
            the average <b>Sale</b> price. Items not on your list are added.
            Generic name and manufacturer aren&apos;t in this report: add them
            on the Products page or with a price list upload.
          </p>
        </Card>

        <Card>
          <UploadStockForm />
        </Card>
      </div>

      {recent.length > 0 && (
        <Card className="mt-4">
          <h2 className="font-bold">Recent uploads</h2>
          <ul className="mt-2 divide-y divide-border text-sm">
            {recent.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/admin/import/${r.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 hover:text-brand"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {r.kind === "prices" ? "Price list · " : "Stock · "}
                      {r.fileName}
                    </span>
                    <span className="block text-xs text-muted">
                      {r.asOf ? `Stock as on ${formatDate(r.asOf)} · ` : ""}
                      uploaded {formatDate(r.createdAt.toISOString())}
                    </span>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${r.appliedAt ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"}`}
                  >
                    {r.appliedAt ? "Applied" : "Not applied"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
