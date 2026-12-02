import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PharmacistForm } from "@/components/admin/PharmacistForm";
import { PageHeader } from "@/components/admin/ui";
import { deletePharmacist, updatePharmacist } from "@/lib/admin/actions";
import { loadAdminContext } from "@/lib/admin/context";
import { getPharmacist } from "@/lib/admin/queries";
import { photoUploadsEnabled } from "@/lib/storage";

export const metadata: Metadata = { title: "Edit pharmacist" };

export default async function EditPharmacistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { pharmacy } = await loadAdminContext();
  const ph = await getPharmacist(pharmacy.id, id);
  if (!ph) notFound();
  return (
    <>
      <PageHeader title={ph.name} back={{ href: "/admin/pharmacists", label: "Pharmacists" }} />
      <PharmacistForm
        action={updatePharmacist.bind(null, ph.id)}
        submitLabel="Save changes"
        photoUploads={photoUploadsEnabled()}
        initial={{ name: ph.name, registrationNo: ph.registrationNo, role: ph.role ?? "", roleHi: ph.roleHi ?? "", photoUrl: ph.photoUrl ?? "" }}
      />
      <form action={deletePharmacist.bind(null, ph.id)} className="mt-10 border-t border-border pt-6">
        <p className="mb-3 text-sm text-muted">Remove this pharmacist from your public page, for example if they have left.</p>
        <ConfirmButton confirmText={`Remove ${ph.name} from the public page?`}>Remove pharmacist</ConfirmButton>
      </form>
    </>
  );
}
