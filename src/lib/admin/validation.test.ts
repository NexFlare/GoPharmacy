import { describe, expect, it } from "vitest";
import { fieldErrors, NewPharmacyInput, PharmacistInput, ProductInput, ProfileInput } from "./validation";

const product = {
  brand: " Paramol 650 ",
  generic: "Paracetamol 650 mg Tablet",
  manufacturer: "Sample Pharma",
  pack: "Strip of 15",
  category: "medicine",
  form: "tablet",
  ptrPaise: "14",
  ptcPaise: "₹1,033.50",
  inStock: "on",
  imageUrl: "",
};

describe("ProductInput", () => {
  it("parses rupees to paise and trims text", () => {
    const r = ProductInput.parse(product);
    expect(r.brand).toBe("Paramol 650");
    expect(r.ptrPaise).toBe(1400);
    expect(r.ptcPaise).toBe(103350);
    expect(r.inStock).toBe(true);
    expect(r.imageUrl).toBeNull();
  });

  it("treats a missing checkbox as out of stock", () => {
    expect(ProductInput.parse({ ...product, inStock: undefined }).inStock).toBe(false);
  });

  it.each(["", "abc", "-5", "1.234", "12345678"])("rejects price %s", (price) => {
    const r = ProductInput.safeParse({ ...product, ptrPaise: price });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).ptrPaise).toBeTruthy();
  });

  it("avoids floating-point drift", () => {
    expect(ProductInput.parse({ ...product, ptrPaise: "0.29" }).ptrPaise).toBe(29);
    expect(ProductInput.parse({ ...product, ptrPaise: "1.15" }).ptrPaise).toBe(115);
  });

  it("accepts http(s) links and paths on this site, nothing else", () => {
    expect(ProductInput.parse({ ...product, imageUrl: "https://cdn.example.com/a.png" }).imageUrl).toBe("https://cdn.example.com/a.png");
    expect(ProductInput.parse({ ...product, imageUrl: "/demo-products/cefrix.svg" }).imageUrl).toBe("/demo-products/cefrix.svg");
    for (const bad of ["javascript:alert(1)", "data:image/png;base64,AAAA", "//evil.example/x.png", "cefrix.svg"]) {
      expect(ProductInput.safeParse({ ...product, imageUrl: bad }).success).toBe(false);
    }
  });

  it("rejects unknown categories", () => {
    expect(ProductInput.safeParse({ ...product, category: "food" }).success).toBe(false);
  });
});

describe("PharmacistInput", () => {
  it("requires name and registration number; empty optionals become null", () => {
    // The photo is a file, handled by the action (lib/storage), so the text fields ignore it.
    const r = PharmacistInput.parse({ name: "Asha", registrationNo: "UPPC/1", role: "", roleHi: "  ", photo: "ignored" });
    expect(r).toEqual({ name: "Asha", registrationNo: "UPPC/1", role: null, roleHi: null });
    expect(PharmacistInput.safeParse({ name: "", registrationNo: "" }).success).toBe(false);
  });
});

describe("ProfileInput", () => {
  const base = {
    name: "P",
    hospitalName: "H",
    district: "Lucknow",
    licenseNumber: "L-1",
    licenseHolder: "Holder",
    premisesAddress: "Address",
  };
  it("accepts optional fields empty", () => {
    const r = ProfileInput.parse({ ...base, phone: "", licenseValidUpto: "" });
    expect(r.phone).toBeNull();
    expect(r.licenseValidUpto).toBeNull();
  });
  it("validates phone and date", () => {
    expect(ProfileInput.safeParse({ ...base, phone: "call me" }).success).toBe(false);
    expect(ProfileInput.safeParse({ ...base, licenseValidUpto: "31/03/2029" }).success).toBe(false);
    expect(ProfileInput.parse({ ...base, phone: "+91 98765 43210", licenseValidUpto: "2029-03-31" }).licenseValidUpto).toBe("2029-03-31");
  });
});

describe("NewPharmacyInput", () => {
  const base = {
    slug: "City-Hospital-Lucknow",
    name: "P",
    hospitalName: "H",
    district: "D",
    licenseNumber: "L",
    licenseHolder: "LH",
    premisesAddress: "A",
  };
  it("lower-cases a valid slug", () => {
    expect(NewPharmacyInput.parse(base).slug).toBe("city-hospital-lucknow");
  });
  it.each(["ab", "has space", "double--hyphen", "-leading", "trailing-", "ünïcode"])("rejects slug %s", (slug) => {
    expect(NewPharmacyInput.safeParse({ ...base, slug }).success).toBe(false);
  });
  it("needs a staff name when a staff email is given", () => {
    const r = NewPharmacyInput.safeParse({ ...base, staffEmail: "a@b.in" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).staffName).toBeTruthy();
  });
});
