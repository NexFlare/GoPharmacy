import type { ItemCategory, Pharmacy, Product, ProductForm } from "@/lib/types";

// Demo data only. Hospital, brands, manufacturers and people are fictional;
// generic names are real so the layout can be judged with realistic content.

type Row = [
  brand: string,
  generic: string,
  manufacturer: string,
  pack: string,
  category: ItemCategory,
  form: ProductForm,
  ptr: number,
  ptc: number,
  inStock: boolean,
  imageUrl?: string,
];

const rows: Row[] = [
  ["Cefrix 1g", "Ceftriaxone 1 g Injection", "Demo Lifesciences Ltd", "1 vial", "medicine", "vial", 28.5, 64, true, "/demo-products/cefrix.svg"],
  ["Triaxo 1g", "Ceftriaxone 1 g Injection", "Sample Pharma Pvt Ltd", "1 vial", "medicine", "vial", 24, 52, true],
  ["Pantodem 40", "Pantoprazole 40 mg Injection", "Demo Lifesciences Ltd", "1 vial", "medicine", "vial", 9.2, 49.5, true],
  ["Pantosafe IV", "Pantoprazole 40 mg Injection", "Placeholder Healthcare", "1 vial", "medicine", "vial", 11, 44, false],
  ["Ondamet 4", "Ondansetron 2 mg/ml Injection", "Sample Pharma Pvt Ltd", "2 ml ampoule", "medicine", "ampoule", 3.1, 14.8, true],
  ["Paramol IV", "Paracetamol 1 g/100 ml Infusion", "Sample Pharma Pvt Ltd", "100 ml bottle", "medicine", "infusion", 42, 115, true],
  ["NS Flex 500", "Sodium Chloride 0.9% Infusion", "Example Parenterals", "500 ml bottle", "medicine", "infusion", 14.5, 32, true],
  ["RL Flex 500", "Ringer Lactate Infusion", "Example Parenterals", "500 ml bottle", "medicine", "infusion", 16, 35, true],
  ["Metrodem IV", "Metronidazole 500 mg/100 ml Infusion", "Example Parenterals", "100 ml bottle", "medicine", "infusion", 11.4, 26.6, false],
  ["Amoxclav 1.2", "Amoxicillin + Clavulanic Acid 1.2 g Injection", "Placeholder Healthcare", "1 vial", "medicine", "vial", 58, 189, true],
  ["Enoxa 40", "Enoxaparin 40 mg Injection", "Placeholder Healthcare", "0.4 ml prefilled syringe", "medicine", "syringe", 165, 349, true],
  ["Mero 1g", "Meropenem 1 g Injection", "Placeholder Healthcare", "1 vial", "medicine", "vial", 410, 1250, true],
  ["Piptaz 4.5", "Piperacillin + Tazobactam 4.5 g Injection", "Demo Lifesciences Ltd", "1 vial", "medicine", "vial", 185, 520, false],
  ["Insudem R", "Human Insulin Regular 40 IU/ml", "Sample Pharma Pvt Ltd", "10 ml vial", "medicine", "vial", 98, 145, true],
  ["Dexona 8", "Dexamethasone 8 mg/2 ml Injection", "Sample Pharma Pvt Ltd", "2 ml vial", "medicine", "vial", 4.6, 12.5, true],
  ["Tramadem 50", "Tramadol 50 mg/ml Injection", "Demo Lifesciences Ltd", "1 ml ampoule", "medicine", "ampoule", 5.5, 19, true],
  ["Paramol 650", "Paracetamol 650 mg Tablet", "Sample Pharma Pvt Ltd", "Strip of 15", "medicine", "tablet", 14, 33.5, true, "/demo-products/paramol-650.svg"],
  ["Pyrexo 650", "Paracetamol 650 mg Tablet", "Demo Lifesciences Ltd", "Strip of 15", "medicine", "tablet", 11.5, 29, true],
  ["Azidem 500", "Azithromycin 500 mg Tablet", "Demo Lifesciences Ltd", "Strip of 3", "medicine", "tablet", 22, 71.4, true],
  ["IV Cannula 20G", "Intravenous Cannula 20G", "Example Meditech", "1 piece", "device", "device", 9.8, 65, true],
  ["IV Set Adult", "Infusion Set (Adult)", "Example Meditech", "1 piece", "device", "device", 7.2, 48, true],
  ["Syringe 5 ml", "Disposable Syringe 5 ml with Needle", "Example Meditech", "1 piece", "device", "syringe", 2.1, 9, true],
  ["Foley 16Fr", "Foley Catheter 2-way 16Fr", "Example Meditech", "1 piece", "device", "device", 24, 110, false],
  ["Gloves 7.0", "Sterile Surgical Gloves Size 7", "Example Meditech", "1 pair", "device", "device", 11, 40, true],
  ["ProNutri", "Protein Supplement Powder (Vanilla)", "Placeholder Nutrition", "200 g jar", "nutraceutical", "jar", 210, 450, true, "/demo-products/pronutri.svg"],
  ["Zincovit-D", "Multivitamin + Zinc Tablet", "Placeholder Nutrition", "Strip of 15", "nutraceutical", "tablet", 38, 110, true],
  ["ORS Demo", "Oral Rehydration Salts (WHO)", "Placeholder Nutrition", "21.8 g sachet", "nutraceutical", "sachet", 6.2, 21, true],
];

const products: Product[] = rows.map(([brand, generic, manufacturer, pack, category, form, ptr, ptc, inStock, imageUrl], i) => ({
  id: `prd${i + 1}`,
  brand,
  generic,
  manufacturer,
  pack,
  category,
  form,
  ptr,
  ptc,
  inStock,
  imageUrl,
}));

/** Demo pharmacy used by `npm run db:seed`. Ids are ignored; the database assigns its own. */
export const seedPharmacies: Omit<Pharmacy, "id">[] = [
  {
    slug: "demo-city-hospital",
    name: "Demo City Hospital In-Patient Pharmacy",
    hospitalName: "Demo City Hospital",
    type: "hospital_inpatient",
    district: "Lucknow",
    phone: "+91 00000 00000",
    hours: "Open 24 hours, all days",
    hi: {
      name: "डेमो सिटी हॉस्पिटल इन-पेशेंट फार्मेसी",
      hospitalName: "डेमो सिटी हॉस्पिटल",
      district: "लखनऊ",
      hours: "24 घंटे खुला, सभी दिन",
      premisesAddress: "भूतल, ब्लॉक A, डेमो सिटी हॉस्पिटल, सैंपल रोड, लखनऊ, उत्तर प्रदेश 226001",
    },
    license: {
      number: "UP32-20B/21B-000000",
      holderName: "Demo City Hospital Pvt Ltd",
      premisesAddress: "Ground Floor, Block A, Demo City Hospital, Sample Road, Lucknow, Uttar Pradesh 226001",
      validUpto: "2029-03-31",
    },
    pharmacists: [
      { id: "ph1", name: "Asha Verma", registrationNo: "UPPC/00000", role: "Pharmacist in charge", roleHi: "प्रभारी फार्मासिस्ट" },
      { id: "ph2", name: "Rahul Singh", registrationNo: "UPPC/00001", role: "Pharmacist", roleHi: "फार्मासिस्ट" },
      { id: "ph3", name: "Neha Gupta", registrationNo: "UPPC/00002", role: "Pharmacist, night shift", roleHi: "फार्मासिस्ट, रात्रि पाली" },
    ],
    products,
    pricesUpdatedAt: "2026-11-28T10:30:00+05:30",
    stockUpdatedAt: "2026-11-28T10:30:00+05:30",
  },
];
