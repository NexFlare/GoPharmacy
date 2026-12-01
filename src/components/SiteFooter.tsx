import { localizedText } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { dictionaries, fmt, type Locale } from "@/lib/i18n";
import type { Pharmacy } from "@/lib/types";

/** Contact and license details. The license block satisfies the order's "license details" requirement. */
export function SiteFooter({ pharmacy: p, locale }: { pharmacy: Pharmacy; locale: Locale }) {
  const t = dictionaries[locale];
  const text = localizedText(p, locale);

  return (
    <footer id="contact" aria-labelledby="contact-title" className="hero-surface mt-16 text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <h2 id="contact-title" className="font-display text-2xl font-semibold leading-tight text-white">
            {text.name}
          </h2>
          <p className="mt-1">
            {text.hospitalName}, {text.district}
          </p>

          {text.hours && (
            <p className="mt-5 flex items-center gap-2.5 text-sm">
              <svg aria-hidden viewBox="0 0 20 20" className="h-4.5 w-4.5 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="10" cy="10" r="7.5" />
                <path d="M10 6v4l2.5 1.5" strokeLinecap="round" />
              </svg>
              <span>{text.hours}</span>
            </p>
          )}

          {p.phone && (
            <a
              href={`tel:${p.phone.replace(/\s+/g, "")}`}
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-brand-ink hover:bg-accent-soft"
            >
              <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 3h3l1.5 4-2 1.3a10 10 0 0 0 5.2 5.2l1.3-2 4 1.5v3a1.5 1.5 0 0 1-1.6 1.5A14.5 14.5 0 0 1 2.5 4.6 1.5 1.5 0 0 1 4 3z" strokeLinejoin="round" />
              </svg>
              {fmt(t.call, { phone: p.phone })}
            </a>
          )}
        </div>

        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">{t.drugLicense}</h3>
          <dl className="mt-3 space-y-3 text-sm">
            <div>
              <dt className="text-white/55">{t.licenseNumber}</dt>
              <dd className="tabular font-semibold text-white">{p.license.number}</dd>
            </div>
            <div>
              <dt className="text-white/55">{t.licenseHolder}</dt>
              <dd className="font-semibold text-white">{p.license.holderName}</dd>
            </div>
            {p.license.validUpto && (
              <div>
                <dt className="text-white/55">{t.validUpto}</dt>
                <dd className="font-semibold text-white">{formatDate(p.license.validUpto, locale)}</dd>
              </div>
            )}
          </dl>
        </div>

        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">{t.premises}</h3>
          <address className="mt-3 text-sm not-italic leading-relaxed text-white">{text.premisesAddress}</address>
        </div>
      </div>

      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-4 py-6 text-xs leading-relaxed text-white/55 sm:px-6">{t.disclosure}</p>
      </div>
    </footer>
  );
}
