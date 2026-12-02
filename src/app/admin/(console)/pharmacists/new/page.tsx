import type { Metadata } from "next";
import { PharmacistForm } from "@/components/admin/PharmacistForm";
import { photoUploadsEnabled } from "@/lib/storage";
import { PageHeader } from "@/components/admin/ui";
import { createPharmacist } from "@/lib/admin/actions";
import { loadAdminContext } from "@/lib/admin/context";

export const metadata: Metadata = { title: "Add pharmacist" };

export default async function NewPharmacistPage() {
  await loadAdminContext();
  return (
    <>
      <PageHeader title="Add pharmacist" back={{ href: "/admin/pharmacists", label: "Pharmacists" }} />
      <PharmacistForm action={createPharmacist} submitLabel="Add pharmacist" photoUploads={photoUploadsEnabled()} />
    </>
  );
}
