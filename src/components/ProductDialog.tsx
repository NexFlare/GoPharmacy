"use client";

import { useEffect, useRef } from "react";
import { comparePrice, compact, formatDate, formatPrice } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import type { ItemCategory, Product } from "@/lib/types";
import { StockPill } from "./controls";
import { useT } from "./LocaleProvider";

const categoryKey: Record<ItemCategory, keyof Dict> = {
  medicine: "labelMedicine",
  device: "labelDevice",
  nutraceutical: "labelNutraceutical",
};
import { ProductImage } from "./ProductImage";

/** Product details. Bottom sheet on phones, centred dialog on larger screens. */
export function ProductDialog({
  product,
  allProducts,
  stockUpdatedAt,
  onClose,
  onSelect,
}: {
  product: Product | null;
  allProducts: Product[];
  stockUpdatedAt: string | null;
  onClose: () => void;
  onSelect: (p: Product) => void;
}) {
  const { t, locale } = useT();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (product && !d.open) d.showModal();
    if (!product && d.open) d.close();
  }, [product]);

  useEffect(() => {
    ref.current?.querySelector("[data-scroll]")?.scrollTo({ top: 0 });
  }, [product?.id]);

  const alternatives = product
    ? compact(product.generic)
      ? allProducts.filter((p) => p.id !== product.id && compact(p.generic) === compact(product.generic)).sort((a, b) => comparePrice(a.ptc, b.ptc, "asc"))
      : [] // generic name not entered yet: no comparison
    : [];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="product-dialog-title"
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-surface p-0 text-text shadow-float sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      {product && (
        <div data-scroll className="max-h-[90dvh] overflow-y-auto">
          <div className="relative">
            <ProductImage product={product} size="large" className="aspect-[16/10] w-full" />
            <span aria-hidden className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-black/15 sm:hidden" />
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-surface/90 text-text shadow-card hover:bg-surface"
            >
              <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m4 4 8 8M12 4l-8 8" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <StockPill inStock={product.inStock} />
              <span className="rounded-full bg-surface-muted px-2.5 py-1 text-xs font-semibold text-muted">{t[categoryKey[product.category]]}</span>
            </div>
            <h2 id="product-dialog-title" className="mt-3 font-display text-2xl font-semibold leading-tight">
              {product.brand}
            </h2>
            {product.generic && <p className="mt-1 text-muted">{product.generic}</p>}

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted">{t.manufacturer}</dt>
              <dd className="font-medium">{product.manufacturer || "—"}</dd>
              <dt className="text-muted">{t.pack}</dt>
              <dd className="font-medium">{product.pack || "—"}</dd>
              <dt className="text-muted">{t.stockAsOf}</dt>
              <dd className="font-medium">{formatDate(stockUpdatedAt, locale)}</dd>
            </dl>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-surface-muted p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">PTR</p>
                <p className="tabular mt-1 text-xl font-bold">{product.ptr === null ? t.priceNotYet : formatPrice(product.ptr)}</p>
                <p className="mt-1 text-xs leading-snug text-muted">{t.ptrDesc}</p>
              </div>
              <div className="rounded-2xl bg-brand p-3.5 text-white">
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/75">PTC</p>
                <p className="tabular mt-1 text-xl font-bold">{product.ptc === null ? t.priceNotYet : formatPrice(product.ptc)}</p>
                <p className="mt-1 text-xs leading-snug text-white/80">{t.ptcDesc}</p>
              </div>
            </div>

            {alternatives.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-bold">{t.otherBrands}</h3>
                <ul className="mt-2 divide-y divide-border rounded-2xl border border-border">
                  {alternatives.map((a) => (
                    <li key={a.id}>
                      <button type="button" onClick={() => onSelect(a)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-surface-muted/60">
                        <ProductImage product={a} size="thumb" className="h-10 w-10 shrink-0 rounded-lg" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{a.brand}</span>
                          <span className="block truncate text-xs text-muted">
                            {a.manufacturer ? `${a.manufacturer} · ` : ""}
                            {a.inStock ? t.inStock : t.outOfStock}
                          </span>
                        </span>
                        <span className="tabular shrink-0 font-bold text-brand">{formatPrice(a.ptc)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mt-6 text-xs text-muted">{t.dialogNote}</p>
          </div>
        </div>
      )}
    </dialog>
  );
}
