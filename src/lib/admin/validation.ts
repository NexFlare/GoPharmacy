import { z } from "zod";

// Input rules for admin forms. Pure functions, so they can be unit-tested without a database.

const text = (max: number, label: string) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

/** Optional text: empty becomes null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters`)
    .optional()
    .transform((v) => (v ? v : null));

const httpUrl = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .transform((v) => (v ? v : null))
  // Full http(s) link, or a path on this site ("/demo-products/x.svg"). Not "//host" or other schemes.
  .refine((v) => v === null || /^https?:\/\/\S+$/i.test(v) || /^\/(?!\/)\S*$/.test(v), "Must be a web address starting with https:// (or a path on this site starting with /)");

/** Rupees as typed ("58", "58.5", "1,250.00") → integer paise. */
export const rupeesToPaiseField = (label: string) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .transform((v) => v.replace(/[,\s₹]/g, ""))
    .refine((v) => /^\d{1,7}(\.\d{1,2})?$/.test(v), `${label} must be an amount in rupees, e.g. 58 or 58.50`)
    .transform((v) => Math.round(Number(v) * 100));

const checkbox = z
  .union([z.literal("on"), z.literal("true"), z.literal("1")])
  .optional()
  .transform((v) => v !== undefined);

export const ProductInput = z.object({
  brand: text(120, "Brand name"),
  generic: text(200, "Generic name"),
  manufacturer: text(120, "Manufacturer"),
  pack: text(60, "Pack"),
  category: z.enum(["medicine", "device", "nutraceutical"], { message: "Choose a category" }),
  form: z.enum(["tablet", "vial", "ampoule", "infusion", "syringe", "device", "jar", "sachet"], { message: "Choose a form" }),
  ptrPaise: rupeesToPaiseField("PTR"),
  ptcPaise: rupeesToPaiseField("PTC"),
  inStock: checkbox,
  imageUrl: httpUrl,
  busyName: optionalText(200),
});
export type ProductInput = z.infer<typeof ProductInput>;

export const PharmacistInput = z.object({
  name: text(120, "Name"),
  registrationNo: text(60, "Registration number"),
  role: optionalText(80),
  roleHi: optionalText(80),
  photoUrl: httpUrl,
});
export type PharmacistInput = z.infer<typeof PharmacistInput>;

const isoDate = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), "Enter a valid date");

export const ProfileInput = z.object({
  name: text(160, "Pharmacy name"),
  hospitalName: text(160, "Hospital name"),
  district: text(80, "District"),
  phone: optionalText(30).refine((v) => v === null || /^[+\d][\d\s-]{5,}$/.test(v), "Enter a valid phone number"),
  hours: optionalText(120),
  licenseNumber: text(80, "License number"),
  licenseHolder: text(160, "License holder"),
  premisesAddress: text(400, "Premises address"),
  licenseValidUpto: isoDate,
  nameHi: optionalText(160),
  hospitalNameHi: optionalText(160),
  districtHi: optionalText(80),
  hoursHi: optionalText(120),
  premisesAddressHi: optionalText(400),
});
export type ProfileInput = z.infer<typeof ProfileInput>;

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const NewPharmacyInput = z
  .object({
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, "Web address must be at least 3 characters")
      .max(60)
      .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens, e.g. city-hospital-lucknow"),
    name: text(160, "Pharmacy name"),
    hospitalName: text(160, "Hospital name"),
    district: text(80, "District"),
    licenseNumber: text(80, "License number"),
    licenseHolder: text(160, "License holder"),
    premisesAddress: text(400, "Premises address"),
    staffName: optionalText(120),
    staffEmail: z
      .string()
      .trim()
      .toLowerCase()
      .optional()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || z.string().email().safeParse(v).success, "Enter a valid email"),
  })
  .refine((v) => !v.staffEmail || v.staffName, { message: "Enter the staff member's name", path: ["staffName"] });
export type NewPharmacyInput = z.infer<typeof NewPharmacyInput>;

export const Uuid = z.string().uuid();

/** First error message per field, for showing next to inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_form");
    out[key] ??= issue.message;
  }
  return out;
}
