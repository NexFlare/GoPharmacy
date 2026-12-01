import type { Metadata } from "next";
import Link from "next/link";
import { localizedText } from "@/lib/data";
import { freshness, initials } from "@/lib/format";
import { agoText, dictionaries, fmt, pharmacyPath, type Locale } from "@/lib/i18n";
import type { Pharmacy } from "@/lib/types";
import { Catalogue } from "./Catalogue";
import { LocaleProvider } from "./LocaleProvider";
import { SiteFooter } from "./SiteFooter";

const toneDot = { ok: "bg-[#5fd39a]", warn: "bg-accent", bad: "bg-[#ff7a6e]" };

export function pharmacyMetadata(p: Pharmacy, locale: Locale): Metadata {
  const text = localizedText(p, locale);
  return {
    title: text.name,
    description: fmt(dictionaries[locale].metaDescription, { name: text.name, district: text.district }),
    alternates: {
      canonical: pharmacyPath(locale, p.slug),
      languages: { en: pharmacyPath("en", p.slug), hi: pharmacyPath("hi", p.slug) },
    },
  };
}

/** The public pharmacy page, rendered in either language. */
export function PharmacyView({ pharmacy: p, locale }: { pharmacy: Pharmacy; locale: Locale }) {
  const t = dictionaries[locale];
  const text = localizedText(p, locale);
  const fresh = freshness(p.pricesUpdatedAt);
  const other: Locale = locale === "en" ? "hi" : "en";

  return (
    <LocaleProvider locale={locale}>
      <div lang={locale}>
        <header className="hero-surface text-white">
          <div className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6 sm:pb-20 sm:pt-6">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-white/90">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4 text-accent" fill="currentColor">
                    <path d="M8 3h4v5h5v4h-5v5H8v-5H3V8h5z" />
                  </svg>
                </span>
                <span className="hidden sm:inline">{t.publicDisclosure}</span>
              </span>

              <div className="flex items-center gap-1 whitespace-nowrap text-sm font-medium">
                <nav aria-label="Page" className="hidden gap-1 sm:flex">
                  <a href="#pharmacists" className="rounded-full px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white">
                    {t.navPharmacists}
                  </a>
                  <a href="#contact" className="rounded-full px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white">
                    {t.navContact}
                  </a>
                </nav>
                <Link
                  href={pharmacyPath(other, p.slug)}
                  hrefLang={other}
                  lang={other}
                  aria-label={t.switchToAria}
                  className="ml-1 inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 font-bold text-brand-ink hover:bg-accent-soft"
                >
                  <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <circle cx="10" cy="10" r="7.5" />
                    <path d="M2.5 10h15M10 2.5c2.2 2.2 3 4.7 3 7.5s-.8 5.3-3 7.5c-2.2-2.2-3-4.7-3-7.5s.8-5.3 3-7.5z" />
                  </svg>
                  {t.switchTo}
                </Link>
              </div>
            </div>

            <p className="mt-9 text-[12px] font-bold uppercase tracking-[0.16em] text-accent sm:mt-12">
              {fmt(t.eyebrow, { district: text.district })}
            </p>
            <h1 className="mt-2 max-w-3xl font-display text-[34px] font-semibold leading-[1.1] tracking-tight sm:text-5xl">{text.name}</h1>
            <p className="mt-2 text-white/75">{text.hospitalName}</p>

            <ul className="mt-6 flex flex-wrap gap-2 text-[13px] font-medium">
              <li className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
                <span aria-hidden className={`h-2 w-2 rounded-full ${toneDot[fresh.tone]}`} />
                {fresh.days === null ? t.pricesNotYet : fmt(t.pricesUpdatedAgo, { ago: agoText(t, fresh.days) })}
              </li>
              <li className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
                {fmt(t.productsListed, { n: p.products.length })}
              </li>
              <li className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
                {fmt(t.pharmacistsCount, { n: p.pharmacists.length })}
              </li>
            </ul>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 sm:px-6">
          <Catalogue products={p.products} pricesUpdatedAt={p.pricesUpdatedAt} stockUpdatedAt={p.stockUpdatedAt} />

          <section id="pharmacists" aria-labelledby="pharmacists-title" className="mt-16">
            <h2 id="pharmacists-title" className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">
              {t.pharmacistsTitle}
            </h2>
            <p className="mt-1 text-sm text-muted">{t.pharmacistsSubtitle}</p>

            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {p.pharmacists.map((ph) => {
                const role = locale === "hi" ? (ph.roleHi ?? ph.role) : ph.role;
                return (
                  <li key={ph.id} className="flex items-center gap-4 rounded-2xl border border-border/70 bg-surface p-4 shadow-card">
                    {ph.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={ph.photoUrl}
                        alt={fmt(t.photoOf, { name: ph.name })}
                        className="h-16 w-16 shrink-0 rounded-full object-cover ring-4 ring-brand-soft"
                      />
                    ) : (
                      <div
                        role="img"
                        aria-label={fmt(t.photoPending, { name: ph.name })}
                        className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-ink font-display text-xl font-semibold text-white ring-4 ring-brand-soft"
                      >
                        {initials(ph.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-bold">{ph.name}</p>
                      {role && <p className="text-sm text-muted">{role}</p>}
                      <p className="mt-1.5 inline-flex rounded-md bg-surface-muted px-2 py-0.5 text-xs">
                        <span className="text-muted">{t.regNo}&nbsp;</span>
                        <span className="tabular font-semibold">{ph.registrationNo}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </main>

        <SiteFooter pharmacy={p} locale={locale} />
      </div>
    </LocaleProvider>
  );
}
