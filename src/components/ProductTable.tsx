"use client";

import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useT } from "./LocaleProvider";
import { ProductImage } from "./ProductImage";

/** The price list in the exact column format prescribed by the UPFSDA order. Scrolls sideways on small screens. */
export function ProductTable({ products, onOpen }: { products: Product[]; onOpen: (p: Product) => void }) {
  const { t } = useT();
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-card">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-surface-muted text-[11px] uppercase tracking-wider text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-bold">{t.thManufacturer}</th>
            <th scope="col" className="px-4 py-3 font-bold">{t.thBrand}</th>
            <th scope="col" className="px-4 py-3 font-bold">{t.thGeneric}</th>
            <th scope="col" className="px-4 py-3 text-right font-bold">
              PTR
              <span className="block font-medium normal-case tracking-normal">{t.thPtrSub}</span>
            </th>
            <th scope="col" className="px-4 py-3 text-right font-bold">
              PTC
              <span className="block font-medium normal-case tracking-normal">{t.thPtcSub}</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {products.map((p) => (
            <tr key={p.id} onClick={() => onOpen(p)} className="cursor-pointer align-middle hover:bg-brand-soft/30">
              <td className="px-4 py-3 text-muted">{p.manufacturer || "—"}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <ProductImage product={p} size="thumb" className="h-10 w-10 shrink-0 rounded-lg" />
                  <button type="button" className="text-left" onClick={() => onOpen(p)}>
                    <span className="block font-semibold hover:text-brand">{p.brand}</span>
                    <span className="block text-xs text-muted">{p.pack}</span>
                  </button>
                </div>
              </td>
              <td className="px-4 py-3">{p.generic || "—"}</td>
              <td className="tabular px-4 py-3 text-right">{formatPrice(p.ptr)}</td>
              <td className="tabular px-4 py-3 text-right font-bold text-brand">{formatPrice(p.ptc)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
