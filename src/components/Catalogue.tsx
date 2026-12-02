"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { comparePrice, compact, formatDate, matchesQuery } from "@/lib/format";
import { fmt, type Dict } from "@/lib/i18n";
import type { ItemCategory, Product } from "@/lib/types";
import { Chip, Select } from "./controls";
import { useT } from "./LocaleProvider";
import { ProductCard } from "./ProductCard";
import { ProductDialog } from "./ProductDialog";
import { ProductTable } from "./ProductTable";
import { SearchBox, type SearchField } from "./SearchBox";

type Category = "all" | ItemCategory;
type Sort = "best" | "brand" | "ptc_asc" | "ptc_desc";
type View = "grid" | "table";

const PAGE = 24;

const fieldText: Record<SearchField, (p: Product) => string> = {
  all: (p) => `${p.brand} ${p.generic} ${p.manufacturer}`,
  brand: (p) => p.brand,
  generic: (p) => p.generic,
};

const categoryChips: [Category, keyof Dict][] = [
  ["all", "catAll"],
  ["medicine", "catMedicine"],
  ["device", "catDevice"],
  ["nutraceutical", "catNutraceutical"],
];

function bestMatchRank(p: Product, q: string): number {
  const cq = compact(q);
  if (compact(p.brand).startsWith(cq)) return 0;
  if (compact(p.generic).startsWith(cq)) return 1;
  return 2;
}

export function Catalogue({
  products,
  pricesUpdatedAt,
  stockUpdatedAt,
}: {
  products: Product[];
  pricesUpdatedAt: string | null;
  stockUpdatedAt: string | null;
}) {
  const { t, locale } = useT();
  const [query, setQuery] = useState("");
  const [field, setField] = useState<SearchField>("all");
  const [category, setCategory] = useState<Category>("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<Sort>("best");
  const [view, setView] = useState<View>("grid");
  const [limit, setLimit] = useState(PAGE);
  const [selected, setSelected] = useState<Product | null>(null);

  // Give the sticky search bar a background only once it is actually stuck.
  const sentinel = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e!.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const searched = useMemo(() => {
    const q = query.trim();
    return products.filter((p) => (!q || matchesQuery(fieldText[field](p), q)) && (!inStockOnly || p.inStock));
  }, [products, query, field, inStockOnly]);

  const counts = useMemo(() => {
    const c: Record<Category, number> = { all: searched.length, medicine: 0, device: 0, nutraceutical: 0 };
    for (const p of searched) c[p.category]++;
    return c;
  }, [searched]);

  const visible = useMemo(() => {
    const list = category === "all" ? searched.slice() : searched.filter((p) => p.category === category);
    const q = query.trim();
    const byBrand = (a: Product, b: Product) => a.brand.localeCompare(b.brand);
    switch (sort) {
      case "ptc_asc":
        return list.sort((a, b) => comparePrice(a.ptc, b.ptc, "asc"));
      case "ptc_desc":
        return list.sort((a, b) => comparePrice(a.ptc, b.ptc, "desc"));
      case "brand":
        return list.sort(byBrand);
      default:
        return q ? list.sort((a, b) => bestMatchRank(a, q) - bestMatchRank(b, q) || byBrand(a, b)) : list.sort(byBrand);
    }
  }, [searched, category, sort, query]);

  const shown = visible.slice(0, limit);
  const resetPaging = () => setLimit(PAGE);
  const q = query.trim();

  return (
    <section id="products" aria-labelledby="products-title">
      <div ref={sentinel} aria-hidden className="h-px" />
      <div
        className={`sticky top-0 z-20 -mx-4 -mt-10 px-4 pb-3 pt-3 transition-[background-color,box-shadow] sm:-mx-6 sm:px-6 ${
          stuck ? "bg-bg/90 shadow-[0_8px_24px_-16px_rgb(8_44_39/0.35)] backdrop-blur-md" : ""
        }`}
      >
        <div className="mx-auto max-w-6xl">
          <SearchBox
            products={products}
            value={query}
            onChange={(v) => {
              setQuery(v);
              resetPaging();
            }}
            field={field}
            onFieldChange={(f) => {
              setField(f);
              resetPaging();
            }}
            onPickProduct={setSelected}
            onPickGeneric={(g) => {
              setQuery(g);
              setField("generic");
              setSort("ptc_asc");
              resetPaging();
            }}
          />
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {categoryChips.map(([value, key]) => (
              <Chip
                key={value}
                active={category === value}
                count={counts[value]}
                onClick={() => {
                  setCategory(value);
                  resetPaging();
                }}
              >
                {t[key]}
              </Chip>
            ))}
            <span aria-hidden className="mx-1 w-px shrink-0 self-stretch bg-border" />
            <Chip
              active={inStockOnly}
              onClick={() => {
                setInStockOnly((v) => !v);
                resetPaging();
              }}
            >
              <span aria-hidden className={`h-2 w-2 rounded-full ${inStockOnly ? "bg-white" : "bg-ok"}`} />
              {t.inStockOnly}
            </Chip>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="products-title" className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">
            {t.productsTitle}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {pricesUpdatedAt || stockUpdatedAt
              ? fmt(t.productsMeta, {
                  prices: pricesUpdatedAt ? formatDate(pricesUpdatedAt, locale) : t.notYet,
                  stock: stockUpdatedAt ? formatDate(stockUpdatedAt, locale) : t.notYet,
                })
              : t.productsMetaEmpty}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            label={t.sortLabel}
            value={sort}
            onChange={setSort}
            options={[
              { value: "best", label: t.sortBest },
              { value: "brand", label: t.sortBrand },
              { value: "ptc_asc", label: t.sortPriceAsc },
              { value: "ptc_desc", label: t.sortPriceDesc },
            ]}
          />
          <div role="group" aria-label={t.viewLabel} className="flex rounded-full border border-border bg-surface p-0.5">
            {(
              [
                ["grid", t.viewCards, "M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM11 11h6v6h-6z"],
                ["table", t.viewTable, "M3 4h14M3 8h14M3 12h14M3 16h14"],
              ] as [View, string, string][]
            ).map(([v, label, d]) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                aria-label={label}
                title={label}
                onClick={() => setView(v)}
                className={`grid h-8 w-9 place-items-center rounded-full ${view === v ? "bg-brand text-white" : "text-muted hover:text-text"}`}
              >
                <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d={d} />
                </svg>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-surface/70 px-3.5 py-2.5 text-[12.5px] text-muted ring-1 ring-border/70">
        <span>
          <b className="font-bold text-brand">PTC</b> {t.legendPtc}
        </span>
        <span>
          <b className="font-bold text-text">PTR</b> {t.legendPtr}
        </span>
      </div>

      {q && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2" aria-live="polite">
          <p className="text-sm">
            <b>{visible.length === 1 ? fmt(t.resultsOne, { q }) : fmt(t.resultsOther, { n: visible.length, q })}</b>
            {field !== "all" && <span className="text-muted"> · {field === "brand" ? t.inBrandNames : t.inGenericNames}</span>}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setField("all");
              setSort("best");
              resetPaging();
            }}
            className="text-sm font-semibold text-brand underline underline-offset-4"
          >
            {t.clearSearch}
          </button>
        </div>
      )}

      <div className="mt-4">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
            <p className="font-display text-xl font-semibold">{t.noResultsTitle}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">{t.noResultsHint}</p>
          </div>
        ) : view === "grid" ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {shown.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} onOpen={setSelected} />
              </li>
            ))}
          </ul>
        ) : (
          <ProductTable products={shown} onOpen={setSelected} />
        )}

        {shown.length < visible.length && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setLimit((l) => l + PAGE)}
              className="h-11 rounded-full border border-border bg-surface px-6 text-sm font-semibold text-brand shadow-card hover:border-brand/40"
            >
              {fmt(t.showMore, { n: visible.length - shown.length })}
            </button>
          </div>
        )}
      </div>

      <ProductDialog
        product={selected}
        allProducts={products}
        stockUpdatedAt={stockUpdatedAt}
        onClose={() => setSelected(null)}
        onSelect={setSelected}
      />
    </section>
  );
}
