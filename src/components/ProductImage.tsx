"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import { PackIllustration } from "./PackIllustration";

const tint: Record<Product["category"], string> = {
  medicine: "bg-tint-medicine text-brand",
  device: "bg-tint-device text-[#2f4f7a]",
  nutraceutical: "bg-tint-nutraceutical text-[#9a5a1c]",
};

/** Product photo on a category-tinted backdrop; falls back to a form illustration if there is no photo or it fails to load. */
export function ProductImage({
  product,
  className = "",
  size = "card",
}: {
  product: Pick<Product, "imageUrl" | "brand" | "category" | "form">;
  className?: string;
  size?: "card" | "large" | "thumb";
}) {
  const [failed, setFailed] = useState(false);
  const showPhoto = product.imageUrl && !failed;
  const pad = size === "thumb" ? "p-1" : size === "large" ? "p-6" : "p-3";

  return (
    <div className={`relative grid place-items-center overflow-hidden ${tint[product.category]} ${className}`}>
      {showPhoto ? (
        // Images come from the pharmacy's uploads / CDN; plain <img> keeps any host working without config.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.imageUrl}
          alt={size === "large" ? `${product.brand} pack` : "" /* name is already in the adjacent text */}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-contain ${pad} mix-blend-multiply`}
        />
      ) : (
        <PackIllustration form={product.form} className={size === "thumb" ? "h-4/5 w-4/5" : "h-3/5 w-3/5"} />
      )}
    </div>
  );
}
