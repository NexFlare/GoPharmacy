import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-semibold">Pharmacy not found</h1>
      <p className="mt-2 text-muted">Check the address, or scan the QR code at the pharmacy counter again.</p>
      <p lang="hi" className="mt-4 text-muted">
        फार्मेसी नहीं मिली। पता जाँचें, या फार्मेसी काउंटर पर लगा QR कोड दोबारा स्कैन करें।
      </p>
      <Link href="/" className="mt-6 inline-block font-semibold text-brand underline underline-offset-2">
        Home · होम
      </Link>
    </main>
  );
}
