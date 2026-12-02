import type { Metadata } from "next";
import { NewPharmacyForm } from "@/components/admin/NewPharmacyForm";
import { Card, PageHeader } from "@/components/admin/ui";
import { createPharmacy } from "@/lib/admin/actions";
import { requireUser } from "@/lib/auth/current";

export const metadata: Metadata = { title: "Add a pharmacy" };

export default async function NewPharmacyPage() {
  const user = await requireUser();
  if (user.role !== "admin") {
    return (
      <Card className="mx-auto max-w-md text-center">
        <h1 className="font-display text-2xl font-semibold">Not available</h1>
        <p className="mt-2 text-sm text-muted">Only GoPharmacy administrators can add pharmacies.</p>
      </Card>
    );
  }
  return (
    <>
      <PageHeader title="Add a pharmacy" description="Onboard a hospital pharmacy. You can complete the rest of the details after creating it." />
      <NewPharmacyForm action={createPharmacy} />
    </>
  );
}
