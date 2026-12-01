import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { PrintButton } from "@/components/PrintButton";
import { getPharmacy, listPharmacies, siteUrl } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Counter poster", robots: { index: false } };

export async function generateStaticParams() {
  return (await listPharmacies()).map((p) => ({ slug: p.slug }));
}

export default async function PosterPage({ params }: Props) {
  const p = await getPharmacy((await params).slug);
  if (!p) notFound();

  const url = `${siteUrl()}/p/${p.slug}`;
  const qrSvg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#13201c", light: "#ffffff" } });

  return (
    <main className="mx-auto max-w-[210mm] p-4 print:p-0">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Print on A4 and place at the counter where patients can see it.</p>
        <PrintButton />
      </div>

      <article className="flex flex-col sm:min-h-[270mm] items-center justify-between rounded-2xl border-4 border-brand bg-white p-8 text-center print:min-h-[285mm] print:rounded-none sm:p-12">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-brand">Hospital in-patient pharmacy</p>
          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl">{p.name}</h1>
        </div>

        <div className="my-8">
          <p className="text-2xl font-bold sm:text-3xl">Check medicine prices &amp; stock</p>
          <p lang="hi" className="mt-2 text-xl font-semibold text-text/80 sm:text-2xl">
            दवाओं का मूल्य और स्टॉक देखें
          </p>
          <div
            className="mx-auto mt-6 w-64 max-w-full sm:w-80 [&>svg]:h-auto [&>svg]:w-full"
            role="img"
            aria-label={`QR code linking to ${url}`}
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <p className="mt-4 text-sm text-muted">Scan with your phone camera, or visit</p>
          <p className="mt-1 break-all text-lg font-semibold text-brand">{url}</p>
        </div>

        <div className="space-y-1 text-sm text-muted">
          <p>
            Price list (PTR / PTC) · Weekly stock · Pharmacists · License details
          </p>
          <p className="font-medium text-text">
            Available in English and <span lang="hi">हिंदी</span>
          </p>
          <p>Drug license no. {p.license.number}</p>
          <p>Displayed as per UPFSDA order dated 01 Oct 2026.</p>
        </div>
      </article>
    </main>
  );
}
