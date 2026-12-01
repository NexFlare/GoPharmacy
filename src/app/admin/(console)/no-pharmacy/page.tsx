import { Card } from "@/components/admin/ui";

export default function NoPharmacyPage() {
  return (
    <Card className="mx-auto max-w-md text-center">
      <h1 className="font-display text-2xl font-semibold">No pharmacy linked</h1>
      <p className="mt-2 text-sm text-muted">Your login isn&apos;t linked to a pharmacy yet. Ask your GoPharmacy administrator to link it.</p>
    </Card>
  );
}
