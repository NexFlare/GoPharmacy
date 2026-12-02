// Shapes mirror the planned database tables so mock data can be swapped for real queries.

export type PharmacyType = "hospital_inpatient" | "retail";

export type ItemCategory = "medicine" | "device" | "nutraceutical";

/** Dosage form / pack type. Drives the fallback illustration when a product has no photo. */
export type ProductForm = "tablet" | "vial" | "ampoule" | "infusion" | "syringe" | "device" | "jar" | "sachet";

export interface License {
  number: string;
  holderName: string;
  premisesAddress: string;
  validUpto?: string; // ISO date
}

export interface Pharmacist {
  id: string;
  name: string;
  registrationNo: string;
  photoUrl?: string; // optional until uploaded; UI falls back to initials
  role?: string;
  roleHi?: string;
}

/** Hindi versions of free-text fields the pharmacy enters. Any missing field falls back to English. */
export interface PharmacyHindi {
  name?: string;
  hospitalName?: string;
  district?: string;
  hours?: string;
  premisesAddress?: string;
}

export interface Product {
  id: string;
  brand: string;
  generic: string;
  manufacturer: string;
  pack: string; // e.g. "Strip of 10", "1 vial"
  category: ItemCategory;
  form: ProductForm;
  imageUrl?: string; // product photo (uploaded by the pharmacy or from the drug master); illustration shown if absent
  ptr: number | null; // Price to Retail: hospital pharmacy's purchase rate from manufacturer/marketer. Null until entered.
  ptc: number | null; // Price to Consumer: price fixed for sale to the patient. Null until entered.
  inStock: boolean; // from the weekly stock snapshot
}

export interface Pharmacy {
  id: string;
  slug: string;
  name: string;
  hospitalName: string;
  type: PharmacyType;
  district: string;
  phone?: string;
  hours?: string;
  hi?: PharmacyHindi;
  license: License;
  pharmacists: Pharmacist[];
  products: Product[];
  pricesUpdatedAt: string | null; // ISO datetime; null until first set
  stockUpdatedAt: string | null; // ISO datetime (weekly snapshot); null until first set
}
