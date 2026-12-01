# GoPharmacy

Public disclosure websites for hospital in-patient pharmacies in Uttar Pradesh, built for the UPFSDA order dated 01 Oct 2026. Under that order every pharmacy must publish its license details, pharmacists, weekly stock and, for hospital pharmacies, a PTR/PTC price list, with the website URL and a QR code displayed at the counter.

## What's here

- **Public pharmacy page**: `/p/<slug>` (English) and `/hi/p/<slug>` (Hindi)
  - Product catalogue with price (PTR / PTC) and weekly stock status
  - Search by brand or generic name, with suggestions; compare all brands of a generic
  - Card view, or a table in the exact column format the order prescribes
  - Product detail sheet with other brands of the same generic
  - Registered pharmacists; license, hours, phone and premises in the footer
- **Counter poster**: `/p/<slug>/poster`, a printable A4 poster with a QR code, in English and Hindi
- Mobile-first layout; product photos by URL, with drawn fallbacks per dosage form

All data is currently **fictional demo data** in `src/lib/mock-data.ts`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000/p/demo-city-hospital
```

Production build: `npm run build && npm start`. Set `NEXT_PUBLIC_SITE_URL` to the public URL, which is used in the poster's QR code.

## Code map

| Path | What it does |
|---|---|
| `src/lib/types.ts` | Data model (pharmacy, product, pharmacist) |
| `src/lib/data.ts` | Data access. Swap the mock data for the database here; pages depend only on this |
| `src/lib/i18n.ts` | English and Hindi UI strings |
| `src/components/PharmacyView.tsx` | The public page, shared by both languages |
| `src/components/Catalogue.tsx` | Search, filters, sorting, card and table views |

## Not built yet

- Admin login and editing for pharmacies
- Importing prices and stock from BUSY exports
- Database and hosting
- Product photos (the data model already takes an image URL)
