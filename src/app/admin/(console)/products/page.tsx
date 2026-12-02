import type { Metadata } from "next";
import Link from "next/link";
import { PendingButton } from "@/components/admin/ConfirmButton";
import { ButtonLink, Notice, PageHeader } from "@/components/admin/ui";
import { PackIllustration } from "@/components/PackIllustration";
import { toggleStock } from "@/lib/admin/actions";
import { loadAdminContext } from "@/lib/admin/context";
import { listProducts } from "@/lib/admin/queries";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Products & prices" };

type SP = { q?: string; category?: string; stock?: string; details?: string; page?: string; notice?: string };

const rupees = (paise: number | null) => (paise === null ? "—" : formatINR(paise / 100));
const needsDetails = (p: { generic: string; manufacturer: string; ptrPaise: number | null; ptcPaise: number | null }) =>
  !p.generic || !p.manufacturer || p.ptrPaise === null || p.ptcPaise === null;

function DetailsBadge() {
  return <span className="ml-1.5 inline-flex rounded-full bg-warn-soft px-2 py-0.5 align-middle text-[11px] font-bold text-warn">Details to add</span>;
}

function StockToggle({ id, inStock, brand }: { id: string; inStock: boolean; brand: string }) {
  return (
    <form action={toggleStock.bind(null, id)}>
      <PendingButton
        label={`${brand}: ${inStock ? "in stock" : "out of stock"}. Tap to change.`}
        className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition ${
          inStock ? "bg-ok-soft text-ok hover:bg-ok hover:text-white" : "bg-bad-soft text-bad hover:bg-bad hover:text-white"
        }`}
      >
        <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${inStock ? "bg-ok" : "bg-bad"}`} />
        {inStock ? "In stock" : "Out of stock"}
      </PendingButton>
    </form>
  );
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { pharmacy } = await loadAdminContext();
  const { rows, total, page, pages } = await listProducts(pharmacy.id, {
    q: sp.q,
    category: sp.category,
    stock: sp.stock,
    details: sp.details,
    page: Number(sp.page) || 1,
  });

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (sp.q) params.set("q", sp.q);
    if (sp.category) params.set("category", sp.category);
    if (sp.stock) params.set("stock", sp.stock);
    if (sp.details) params.set("details", sp.details);
    if (p > 1) params.set("page", String(p));
    const s = params.toString();
    return `/admin/products${s ? `?${s}` : ""}`;
  };
  const filtered = Boolean(sp.q || sp.category || sp.stock || sp.details);

  return (
    <>
      <PageHeader
        title="Products & prices"
        description="Prices and stock shown on your public page. Tap a stock badge to switch it."
        actions={
          <>
            <ButtonLink href="/admin/import/prices" variant="secondary">
              Price list from BUSY
            </ButtonLink>
            <ButtonLink href="/admin/import" variant="secondary">
              Update stock from BUSY
            </ButtonLink>
            <ButtonLink href="/admin/products/new">+ Add product</ButtonLink>
          </>
        }
      />
      <Notice code={sp.notice} />

      <form method="get" className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]" role="search">
        <label className="sr-only" htmlFor="q">
          Search products
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={sp.q}
          placeholder="Search brand, generic or manufacturer"
          className="h-11 rounded-xl border border-border bg-surface px-3.5 text-[15px] outline-none focus:border-brand focus:ring-4 focus:ring-brand/10"
        />
        <div className="grid grid-cols-2 gap-2 sm:contents">
          <select name="category" defaultValue={sp.category ?? ""} aria-label="Category" className="h-11 rounded-xl border border-border bg-surface px-3 text-sm">
            <option value="">All categories</option>
            <option value="medicine">Medicines</option>
            <option value="device">Devices</option>
            <option value="nutraceutical">Nutraceuticals</option>
          </select>
          <select name="stock" defaultValue={sp.stock ?? ""} aria-label="Stock" className="h-11 rounded-xl border border-border bg-surface px-3 text-sm">
            <option value="">Any stock</option>
            <option value="in">In stock</option>
            <option value="out">Out of stock</option>
          </select>
          <select name="details" defaultValue={sp.details ?? ""} aria-label="Details" className="col-span-2 h-11 rounded-xl border border-border bg-surface px-3 text-sm sm:col-span-1">
            <option value="">Any details</option>
            <option value="missing">Details to add</option>
          </select>
        </div>
        <button type="submit" className="h-11 rounded-xl bg-text px-5 text-sm font-bold text-white hover:bg-brand-ink">
          Search
        </button>
      </form>

      <div className="mb-3 flex items-center justify-between text-sm text-muted">
        <span>
          {total} {total === 1 ? "product" : "products"}
          {filtered && " match"}
        </span>
        {filtered && (
          <Link href="/admin/products" className="font-semibold text-brand underline underline-offset-2">
            Clear filters
          </Link>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
          <p className="font-display text-xl font-semibold">{filtered ? "No products match" : "No products yet"}</p>
          <p className="mt-1 text-sm text-muted">{filtered ? "Try a different search." : "Add your first product to publish the price list."}</p>
        </div>
      ) : (
        <>
          {/* Phones: cards */}
          <ul className="space-y-2.5 md:hidden">
            {rows.map((p) => (
              <li key={p.id} className="rounded-2xl border border-border/70 bg-surface p-3.5 shadow-card">
                <div className="flex gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-tint-medicine text-brand">
                    <PackIllustration form={p.form} className="h-9 w-9" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/products/${p.id}`} className="block truncate font-bold hover:text-brand">
                      {p.brand}
                    </Link>
                    {needsDetails(p) && <DetailsBadge />}
                    {p.generic && <p className="truncate text-[13px] text-muted">{p.generic}</p>}
                    {p.pack && <p className="text-xs text-muted">{p.pack}</p>}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <p className="tabular text-sm">
                    <span className="text-muted">PTR</span> <b>{rupees(p.ptrPaise)}</b> <span className="ml-2 text-muted">PTC</span>{" "}
                    <b className="text-brand">{rupees(p.ptcPaise)}</b>
                  </p>
                  <StockToggle id={p.id} inStock={p.inStock} brand={p.brand} />
                </div>
              </li>
            ))}
          </ul>

          {/* Tablet / desktop: table */}
          <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-surface shadow-card md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-muted text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">Product</th>
                  <th scope="col" className="px-4 py-3 font-bold">Manufacturer</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">PTR</th>
                  <th scope="col" className="px-4 py-3 text-right font-bold">PTC</th>
                  <th scope="col" className="px-4 py-3 font-bold">Stock</th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">Edit</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((p) => (
                  <tr key={p.id} className="align-middle">
                    <td className="px-4 py-3">
                      <span className="block font-semibold">
                        {p.brand}
                        {needsDetails(p) && <DetailsBadge />}
                      </span>
                      <span className="block text-xs text-muted">{[p.generic, p.pack].filter(Boolean).join(" · ")}</span>
                    </td>
                    <td className="px-4 py-3 text-muted">{p.manufacturer || "—"}</td>
                    <td className="tabular px-4 py-3 text-right">{rupees(p.ptrPaise)}</td>
                    <td className={`tabular px-4 py-3 text-right font-bold ${p.ptcPaise !== null && p.ptrPaise !== null && p.ptcPaise < p.ptrPaise ? "text-warn" : "text-brand"}`}>{rupees(p.ptcPaise)}</td>
                    <td className="px-4 py-3">
                      <StockToggle id={p.id} inStock={p.inStock} brand={p.brand} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/products/${p.id}`} className="font-semibold text-brand hover:underline" aria-label={`Edit ${p.brand}`}>
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pages > 1 && (
            <nav aria-label="Pages" className="mt-5 flex items-center justify-center gap-3 text-sm">
              {page > 1 ? (
                <Link href={pageHref(page - 1)} className="rounded-xl border border-border bg-surface px-4 py-2 font-semibold hover:border-brand/40">
                  ← Previous
                </Link>
              ) : null}
              <span className="text-muted">
                Page {page} of {pages}
              </span>
              {page < pages ? (
                <Link href={pageHref(page + 1)} className="rounded-xl border border-border bg-surface px-4 py-2 font-semibold hover:border-brand/40">
                  Next →
                </Link>
              ) : null}
            </nav>
          )}
        </>
      )}
    </>
  );
}
