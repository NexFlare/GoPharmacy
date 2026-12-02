"use client";

import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { StockPill } from "./controls";
import { ProductImage } from "./ProductImage";

export function ProductCard({ product: p, onOpen }: { product: Product; onOpen: (p: Product) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(p)}
      className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-surface text-left shadow-card transition hover:-translate-y-0.5 hover:border-brand/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
    >
      <div className="relative">
        <ProductImage product={p} className="aspect-[4/3] w-full" />
        <span className="absolute left-2 top-2">
          <StockPill inStock={p.inStock} compact />
        </span>
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-3.5">
        <p className="line-clamp-1 font-bold leading-snug text-text group-hover:text-brand">{p.brand}</p>
        <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-muted">{p.generic}</p>
        {p.pack && <p className="mt-1.5 text-[11.5px] font-medium text-muted/90">{p.pack}</p>}

        <div className="mt-auto pt-3">
          <div className="flex items-baseline justify-between gap-1">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-brand/80">PTC</span>
            <span className="tabular text-[17px] font-extrabold text-brand">{formatPrice(p.ptc)}</span>
          </div>
          <div className="mt-0.5 flex items-baseline justify-between gap-1 text-muted">
            <span className="text-[10.5px] font-bold uppercase tracking-wider">PTR</span>
            <span className="tabular text-[13px] font-semibold">{formatPrice(p.ptr)}</span>
          </div>
        </div>
      </div>
    </button>
  );
}
