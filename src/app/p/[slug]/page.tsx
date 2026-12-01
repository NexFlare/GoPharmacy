import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PharmacyView, pharmacyMetadata } from "@/components/PharmacyView";
import { getPharmacy, listPharmacies } from "@/lib/data";

// English page. The Hindi page lives at /hi/p/[slug].

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await listPharmacies()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPharmacy((await params).slug);
  return p ? pharmacyMetadata(p, "en") : {};
}

export default async function PharmacyPageEn({ params }: Props) {
  const p = await getPharmacy((await params).slug);
  if (!p) notFound();
  return <PharmacyView pharmacy={p} locale="en" />;
}
