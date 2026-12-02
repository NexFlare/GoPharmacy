import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { createProduct } from "@/lib/admin/actions";
import { loadAdminContext } from "@/lib/admin/context";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  await loadAdminContext();
  return (
    <>
      <PageHeader title="Add product" back={{ href: "/admin/products", label: "Products" }} />
      <ProductForm action={createProduct} submitLabel="Add product" />
    </>
  );
}
