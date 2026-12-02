"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import type { ActionState } from "@/lib/admin/action-state";
import {
  planStockImport,
  type LinkChoices,
  type MissingPolicy,
} from "@/lib/busy/plan";
import type { BusyStockItem } from "@/lib/busy/stock-status";
import { FormMessage, SubmitButton } from "./form";

type Product = {
  id: string;
  brand: string;
  pack: string;
  busyName: string | null;
  inStock: boolean;
  ptrPaise?: number | null;
  ptcPaise?: number | null;
};

const rupees = (paise: number | null) =>
  paise === null
    ? "—"
    : `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const label = (p: Product) => `${p.brand} · ${p.pack}`;

function Pill({ inStock }: { inStock: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${inStock ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}
    >
      {inStock ? "In stock" : "Out of stock"}
    </span>
  );
}

function qty(n: number) {
  return n.toLocaleString("en-IN", { maximumFractionDigits: 3 });
}

export function ImportPreview({
  items,
  products,
  action,
}: {
  items: BusyStockItem[];
  products: Product[];
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, {});
  // Link choices by item index (what's submitted) and the text typed in each box.
  const [linkIds, setLinkIds] = useState<Record<number, string>>({});
  const [typed, setTyped] = useState<Record<number, string>>({});
  const [missing, setMissing] = useState<MissingPolicy>("keep");
  // Add BUSY items that aren't on the price list as new products (details to be filled in later).
  const [createNew, setCreateNew] = useState(true);
  // Set PTR / PTC from the report's Price and average sale price columns, when the report has them.
  const hasPrices = useMemo(
    () => items.some((i) => i.ptrPaise != null || i.ptcPaise != null),
    [items],
  );
  const [updatePrices, setUpdatePrices] = useState(true);
  const usePrices = hasPrices && updatePrices;

  // Items that need a manual link: those the automatic matching can't place. Stable while choices change.
  const needsLink = useMemo(() => {
    const auto = planStockImport(items, products);
    const names = new Set(auto.unmatched.map((u) => u.name));
    return items
      .map((item, i) => ({ item, i }))
      .filter(({ item }) => names.has(item.name));
  }, [items, products]);

  const links: LinkChoices = useMemo(() => {
    const l: LinkChoices = {};
    for (const [i, id] of Object.entries(linkIds))
      if (id) l[items[Number(i)]!.name] = id;
    return l;
  }, [linkIds, items]);

  const plan = useMemo(
    () =>
      planStockImport(items, products, links, missing, createNew, usePrices),
    [items, products, links, missing, createNew, usePrices],
  );
  const byLabel = useMemo(
    () => new Map(products.map((p) => [label(p), p.id])),
    [products],
  );
  const changed = plan.matched.filter((m) => m.before !== m.after);
  const unchanged = plan.matched.filter((m) => m.before === m.after);
  const inAfter =
    plan.matched.filter((m) => m.after).length +
    plan.missing.filter((m) => m.after).length +
    plan.create.filter((c) => c.closingQty > 0).length;
  const totalAfter = products.length + plan.create.length;
  const missingIn = plan.missing.filter((m) => m.before).length;

  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />
      {Object.entries(linkIds).map(([i, id]) =>
        id ? (
          <input key={i} type="hidden" name={`link:${i}`} value={id} />
        ) : null,
      )}
      {createNew && <input type="hidden" name="create" value="on" />}
      {usePrices && <input type="hidden" name="prices" value="on" />}

      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {[
          createNew
            ? { n: plan.create.length, l: "new products", tone: "text-brand" }
            : {
                n: plan.unmatched.length,
                l: "BUSY items not added",
                tone: plan.unmatched.length ? "text-warn" : "text-text",
              },
          { n: plan.changes, l: "stock changes", tone: "text-brand" },
          { n: inAfter, l: "in stock after", tone: "text-ok" },
          {
            n: totalAfter - inAfter,
            l: "out of stock after",
            tone: "text-bad",
          },
        ].map((s) => (
          <div
            key={s.l}
            className="rounded-2xl border border-border/70 bg-surface p-4 shadow-card"
          >
            <p className={`tabular text-2xl font-extrabold ${s.tone}`}>{s.n}</p>
            <p className="text-[13px] font-semibold text-muted">{s.l}</p>
          </div>
        ))}
      </section>

      {hasPrices && (
        <section className="rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
          <h2 className="font-bold">Prices from this report</h2>
          <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl bg-surface-muted px-4 py-3 text-sm">
            <input
              type="checkbox"
              checked={updatePrices}
              onChange={(e) => setUpdatePrices(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--brand)]"
            />
            <span>
              <b>Update PTR and PTC</b>: PTR from the <b>Price</b> column, PTC
              from the average <b>Sale</b> price. Where BUSY shows 0 (no sales
              or no stock this period), the current price is kept.
            </span>
          </label>
          {usePrices && (
            <p className="mt-3 text-sm text-muted">
              {createNew && plan.create.length > 0
                ? `${plan.create.filter((c) => c.ptrPaise != null || c.ptcPaise != null).length} of the new products get prices. `
                : ""}
              {plan.priceChanges > 0
                ? `${plan.priceChanges} product${plan.priceChanges === 1 ? "" : "s"} on your list change price:`
                : products.length > 0
                  ? "No price changes for products already on your list."
                  : ""}
            </p>
          )}
          {usePrices && plan.priceChanges > 0 && (
            <ul className="mt-2 max-h-72 divide-y divide-border overflow-y-auto text-sm">
              {plan.matched
                .filter((m) => m.newPtrPaise !== null || m.newPtcPaise !== null)
                .map((m) => (
                  <li key={m.productId} className="py-2">
                    <span className="font-semibold">{m.brand}</span>
                    <span className="block text-muted">
                      {[
                        m.newPtrPaise !== null &&
                          `PTR ${rupees(m.oldPtrPaise)} → ${rupees(m.newPtrPaise)}`,
                        m.newPtcPaise !== null &&
                          `PTC ${rupees(m.oldPtcPaise)} → ${rupees(m.newPtcPaise)}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </section>
      )}

      {needsLink.length > 0 && (
        <section className="rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
          <h2 className="font-bold">
            {products.length === 0
              ? "Your products from BUSY"
              : "BUSY items not on your product list"}{" "}
            ({needsLink.length})
          </h2>
          <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl bg-surface-muted px-4 py-3 text-sm">
            <input
              type="checkbox"
              checked={createNew}
              onChange={(e) => setCreateNew(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--brand)]"
            />
            <span>
              <b>Add them as new products</b>, with their stock
              {usePrices ? " and prices" : ""}. Generic name and manufacturer
              {usePrices ? "" : " and prices"} stay blank (&quot;—&quot; on your
              public page) until you add them on the Products page.
            </span>
          </label>
          {products.length === 0 ? (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-semibold text-brand">
                Show the {needsLink.length} items
              </summary>
              <ul className="mt-2 columns-1 gap-6 text-muted sm:columns-2">
                {needsLink.map(({ item, i }) => (
                  <li key={i} className="break-inside-avoid py-0.5">
                    {item.name}:{" "}
                    {item.closingQty > 0 ? "in stock" : "out of stock"}
                  </li>
                ))}
              </ul>
            </details>
          ) : (
            <details className="mt-3" open={!createNew}>
              <summary className="cursor-pointer text-sm font-semibold text-brand">
                Some are already on your list under a different name? Link them
              </summary>
              <p className="mt-2 text-sm text-muted">
                Link an item to a product once and later uploads will match it
                automatically.{" "}
                {createNew
                  ? "Items you don't link are added as new products."
                  : "Items you don't link are skipped (services, consumables…)."}
              </p>
              <datalist id="catalog">
                {products.map((p) => (
                  <option key={p.id} value={label(p)} />
                ))}
              </datalist>
              <ul className="mt-4 divide-y divide-border">
                {needsLink.map(({ item, i }) => {
                  const chosen = linkIds[i];
                  const taken =
                    chosen &&
                    !plan.matched.some(
                      (m) => m.productId === chosen && m.busyName === item.name,
                    );
                  return (
                    <li
                      key={i}
                      className="grid gap-2 py-3 sm:grid-cols-[1fr_minmax(0,1.2fr)] sm:items-center sm:gap-4"
                    >
                      <div className="min-w-0">
                        <p className="break-words font-semibold">{item.name}</p>
                        <p className="text-xs text-muted">
                          Closing qty {qty(item.closingQty)}
                          {item.unit ? ` ${item.unit}` : ""} ·{" "}
                          {item.closingQty > 0 ? "in stock" : "out of stock"}
                        </p>
                      </div>
                      <div>
                        <label className="sr-only" htmlFor={`pick-${i}`}>
                          Link {item.name} to a product
                        </label>
                        <input
                          id={`pick-${i}`}
                          list="catalog"
                          autoComplete="off"
                          placeholder="Type to link to a product, or leave empty to skip"
                          value={typed[i] ?? ""}
                          onChange={(e) => {
                            const text = e.target.value;
                            setTyped((t) => ({ ...t, [i]: text }));
                            setLinkIds((l) => ({
                              ...l,
                              [i]: byLabel.get(text) ?? "",
                            }));
                          }}
                          className={`h-11 w-full rounded-xl border bg-surface px-3 text-[15px] outline-none focus:ring-4 focus:ring-brand/10 ${
                            chosen && !taken
                              ? "border-ok"
                              : typed[i]
                                ? "border-warn"
                                : "border-border focus:border-brand"
                          }`}
                        />
                        {chosen && !taken && (
                          <p className="mt-1 text-xs font-semibold text-ok">
                            Linked. Will be remembered
                          </p>
                        )}
                        {chosen && taken && (
                          <p className="mt-1 text-xs font-semibold text-warn">
                            That product is already matched to another BUSY item
                          </p>
                        )}
                        {!chosen && typed[i] && (
                          <p className="mt-1 text-xs text-warn">
                            Pick a product from the list
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </details>
          )}
        </section>
      )}

      {products.length > 0 && (
        <section className="rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
          <h2 className="font-bold">Stock changes ({changed.length})</h2>
          {changed.length === 0 ? (
            <p className="mt-1 text-sm text-muted">
              No matched product changes stock status.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {changed.map((m) => (
                <li
                  key={m.productId}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{m.brand}</p>
                    <p className="text-xs text-muted">
                      BUSY: {m.busyName} · qty {qty(m.closingQty)}
                      {m.newLink && " · new link"}
                    </p>
                  </div>
                  <span className="flex items-center gap-1.5">
                    <Pill inStock={m.before} />
                    <span aria-hidden>→</span>
                    <span className="sr-only">becomes</span>
                    <Pill inStock={m.after} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          {unchanged.length > 0 && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-semibold text-brand">
                {unchanged.length === 1
                  ? "1 matched product stays the same"
                  : `${unchanged.length} matched products stay the same`}
              </summary>
              <ul className="mt-2 columns-1 gap-6 text-muted sm:columns-2">
                {unchanged.map((m) => (
                  <li key={m.productId} className="break-inside-avoid py-0.5">
                    {m.brand}: {m.after ? "in stock" : "out of stock"}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}

      {plan.missing.length > 0 && (
        <section className="rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
          <h2 className="font-bold">
            Products not in this BUSY file ({plan.missing.length})
          </h2>
          <p className="mt-1 text-sm text-muted">
            BUSY may leave out items with no stock.{" "}
            {missingIn > 0
              ? `${missingIn} of these are currently shown as in stock.`
              : ""}
          </p>
          <fieldset className="mt-3 space-y-2">
            <legend className="sr-only">
              What to do with products not in the file
            </legend>
            {(
              [
                ["keep", "Leave them as they are"],
                ["out", "Mark them out of stock"],
              ] as [MissingPolicy, string][]
            ).map(([v, text]) => (
              <label
                key={v}
                className="flex cursor-pointer items-center gap-3 rounded-xl bg-surface-muted px-4 py-3 text-sm font-semibold"
              >
                <input
                  type="radio"
                  name="missing"
                  value={v}
                  checked={missing === v}
                  onChange={() => setMissing(v)}
                  className="h-4 w-4 accent-[var(--brand)]"
                />
                {text}
              </label>
            ))}
          </fieldset>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-semibold text-brand">
              Show these products
            </summary>
            <ul className="mt-2 columns-1 gap-6 text-muted sm:columns-2">
              {plan.missing.map((m) => (
                <li key={m.productId} className="break-inside-avoid py-0.5">
                  {m.brand}: {m.before ? "in stock" : "out of stock"}
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}

      <div className="sticky bottom-20 z-10 flex flex-wrap items-center gap-3 lg:bottom-4">
        <SubmitButton pendingText="Updating stock…" className="shadow-float">
          Apply stock update
        </SubmitButton>
        <Link
          href="/admin/import"
          className="text-sm font-semibold text-muted underline underline-offset-2"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
