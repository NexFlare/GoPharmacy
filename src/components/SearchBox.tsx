"use client";

import { useId, useMemo, useRef, useState } from "react";
import { compact, matchesQuery } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import type { Product } from "@/lib/types";
import { Highlight } from "./controls";
import { useT } from "./LocaleProvider";
import { ProductImage } from "./ProductImage";

export type SearchField = "all" | "brand" | "generic";

type Suggestion =
  | { kind: "brand"; product: Product }
  | { kind: "generic"; generic: string; count: number };

export function SearchBox({
  products,
  value,
  onChange,
  field,
  onFieldChange,
  onPickProduct,
  onPickGeneric,
}: {
  products: Product[];
  value: string;
  onChange: (v: string) => void;
  field: SearchField;
  onFieldChange: (f: SearchField) => void;
  onPickProduct: (p: Product) => void;
  onPickGeneric: (generic: string) => void;
}) {
  const { t } = useT();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const suggestions = useMemo<Suggestion[]>(() => {
    const q = value.trim();
    if (!q) return [];
    const out: Suggestion[] = [];
    if (field !== "generic") {
      products
        .filter((p) => matchesQuery(p.brand, q))
        .sort((a, b) => Number(!compact(a.brand).startsWith(compact(q))) - Number(!compact(b.brand).startsWith(compact(q))) || a.brand.localeCompare(b.brand))
        .slice(0, 5)
        .forEach((product) => out.push({ kind: "brand", product }));
    }
    if (field !== "brand") {
      const counts = new Map<string, number>();
      for (const p of products) if (p.generic && matchesQuery(p.generic, q)) counts.set(p.generic, (counts.get(p.generic) ?? 0) + 1);
      [...counts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 4)
        .forEach(([generic, count]) => out.push({ kind: "generic", generic, count }));
    }
    return out;
  }, [products, value, field]);

  const showList = open && suggestions.length > 0;

  function pick(s: Suggestion) {
    setOpen(false);
    setActive(-1);
    inputRef.current?.blur();
    if (s.kind === "brand") onPickProduct(s.product);
    else onPickGeneric(s.generic);
  }

  const firstGeneric = suggestions.findIndex((s) => s.kind === "generic");

  return (
    <div className="relative">
      <div className="flex h-14 items-center rounded-2xl border border-border bg-surface shadow-float focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
        <svg aria-hidden viewBox="0 0 20 20" className="ml-4 h-5 w-5 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="9" r="6" />
          <path d="m14 14 4 4" strokeLinecap="round" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          role="combobox"
          aria-label={t.searchAria}
          aria-expanded={showList}
          aria-controls={`${id}-list`}
          aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
          value={value}
          placeholder={field === "brand" ? t.placeholderBrand : field === "generic" ? t.placeholderGeneric : t.placeholderAll}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (!showList) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => (a + 1) % suggestions.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => (a <= 0 ? suggestions.length - 1 : a - 1));
            } else if (e.key === "Enter") {
              if (active >= 0) {
                e.preventDefault();
                pick(suggestions[active]!);
              } else {
                setOpen(false);
              }
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            aria-label={t.clearSearchAria}
            onClick={() => {
              onChange("");
              inputRef.current?.focus();
            }}
            className="mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted hover:bg-surface-muted"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m4 4 8 8M12 4l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        )}
        <label className="relative mr-2 flex shrink-0 items-center border-l border-border pl-2">
          <span className="sr-only">{t.searchIn}</span>
          <select
            value={field}
            onChange={(e) => onFieldChange(e.target.value as SearchField)}
            className="h-9 appearance-none rounded-lg bg-transparent pl-1.5 pr-6 text-[13px] font-semibold text-brand outline-none hover:bg-surface-muted"
          >
            <option value="all">{t.fieldAll}</option>
            <option value="brand">{t.fieldBrand}</option>
            <option value="generic">{t.fieldGeneric}</option>
          </select>
          <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-brand" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </label>
      </div>

      {showList && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-[60vh] overflow-y-auto rounded-2xl border border-border bg-surface p-1.5 shadow-float"
        >
          {suggestions.map((s, i) => (
            <li key={s.kind === "brand" ? s.product.id : `g-${s.generic}`} role="presentation">
              {(i === 0 && s.kind === "brand") || i === firstGeneric ? (
                <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                  {s.kind === "brand" ? t.suggBrands : t.suggGenerics}
                </p>
              ) : null}
              <div
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(s)}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 ${i === active ? "bg-brand-soft/60" : ""}`}
              >
                {s.kind === "brand" ? (
                  <>
                    <ProductImage product={s.product} size="thumb" className="h-10 w-10 shrink-0 rounded-lg" />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">
                        <Highlight text={s.product.brand} query={value} />
                      </span>
                      <span className="block truncate text-xs text-muted">{s.product.generic}</span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-surface-muted text-brand">
                      <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <rect x="3" y="7" width="14" height="6" rx="3" />
                        <path d="M10 7v6" />
                      </svg>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">
                        <Highlight text={s.generic} query={value} />
                      </span>
                      <span className="block text-xs text-muted">
                        {s.count === 1 ? t.brandsAvailableOne : fmt(t.brandsAvailableOther, { n: s.count })}
                      </span>
                    </span>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
