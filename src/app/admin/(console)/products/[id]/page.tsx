import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { deleteProduct, updateProduct } from "@/lib/admin/actions";
import { loadAdminContext } from "@/lib/admin/context";
import { getProduct } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Edit product" };

const toRupeesText = (paise: number | null) => (paise === null ? "" : (paise / 100).toFixed(2));

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { pharmacy } = await loadAdminContext();
  const p = await getProduct(pharmacy.id, id);
  if (!p) notFound();

  return (
    <>
      <PageHeader title={p.brand} description={p.generic} back={{ href: "/admin/products", label: "Products" }} />
      <ProductForm
        action={updateProduct.bind(null, p.id)}
        submitLabel="Save changes"
        initial={{
          brand: p.brand,
          generic: p.generic,
          manufacturer: p.manufacturer,
          pack: p.pack,
          category: p.category,
          form: p.form,
          ptr: toRupeesText(p.ptrPaise),
          ptc: toRupeesText(p.ptcPaise),
          inStock: p.inStock,
          imageUrl: p.imageUrl ?? "",
          busyName: p.busyName ?? "",
        }}
      />
      <form action={deleteProduct.bind(null, p.id)} className="mt-10 border-t border-border pt-6">
        <p className="mb-3 text-sm text-muted">Remove this product from your public price list.</p>
        <ConfirmButton confirmText={`Remove ${p.brand} from the price list?`}>Remove product</ConfirmButton>
      </form>
    </>
  );
}
