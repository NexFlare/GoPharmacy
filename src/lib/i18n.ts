// UI strings for English and Hindi. Product data (brand / generic / manufacturer) stays as entered,
// since drug names are printed in English on packs and in billing software.

export const locales = ["en", "hi"] as const;
export type Locale = (typeof locales)[number];

/** BCP-47 tag used for dates. Both use Latin digits, which patients read on bills and packs. */
export const intlLocale: Record<Locale, string> = { en: "en-IN", hi: "hi-IN" };

export function pharmacyPath(locale: Locale, slug: string): string {
  return locale === "hi" ? `/hi/p/${slug}` : `/p/${slug}`;
}

/** Replace {name} placeholders. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

const en = {
  langName: "English",
  switchTo: "हिंदी",
  switchToAria: "यह पेज हिंदी में पढ़ें",
  publicDisclosure: "Public disclosure",
  navPharmacists: "Pharmacists",
  navContact: "License & contact",
  eyebrow: "In-patient pharmacy · {district}",
  pricesUpdatedAgo: "Prices updated {ago}",
  pricesNotYet: "Prices not yet published",
  agoToday: "today",
  agoYesterday: "yesterday",
  agoDays: "{n} days ago",
  productsListed: "{n} products listed",
  pharmacistsCount: "{n} registered pharmacists",

  searchAria: "Search medicines",
  placeholderAll: "Search brand or generic",
  placeholderBrand: "Type a brand name",
  placeholderGeneric: "Type a generic name, e.g. Paracetamol",
  clearSearchAria: "Clear search",
  searchIn: "Search in",
  fieldAll: "All",
  fieldBrand: "Brand",
  fieldGeneric: "Generic",
  suggBrands: "Brands",
  suggGenerics: "Generic names",
  brandsAvailableOne: "1 brand available · compare prices",
  brandsAvailableOther: "{n} brands available · compare prices",

  catAll: "All",
  catMedicine: "Medicines",
  catDevice: "Devices",
  catNutraceutical: "Nutraceuticals",
  labelMedicine: "Medicine",
  labelDevice: "Medical device",
  labelNutraceutical: "Nutraceutical",
  inStockOnly: "In stock only",
  inStock: "In stock",
  outOfStock: "Out of stock",

  productsTitle: "Medicines & products",
  productsMeta: "Prices updated {prices} · Stock as of {stock}",
  productsMetaEmpty: "Prices and stock not published yet",
  notYet: "not yet",
  sortLabel: "Sort by",
  sortBest: "Best match",
  sortBrand: "Brand A–Z",
  sortPriceAsc: "Price: low to high",
  sortPriceDesc: "Price: high to low",
  viewLabel: "View",
  viewCards: "Cards view",
  viewTable: "Table view",
  legendPtc: "Price to Consumer, what the patient pays",
  legendPtr: "Price to Retail, what the pharmacy paid the manufacturer",
  resultsOne: "1 result for “{q}”",
  resultsOther: "{n} results for “{q}”",
  inBrandNames: "in brand names",
  inGenericNames: "in generic names",
  clearSearch: "Clear search",
  noResultsTitle: "No matching products",
  noResultsHint: "Try a shorter word, the generic name, or search in “All”.",
  showMore: "Show more · {n} remaining",

  thManufacturer: "Manufacturer name",
  thBrand: "Brand name",
  thGeneric: "Generic drug name",
  thPtrSub: "Price to Retail (Hospital)",
  thPtcSub: "Price to Consumer",

  close: "Close",
  manufacturer: "Manufacturer",
  pack: "Pack",
  stockAsOf: "Stock as of",
  ptrDesc: "Price the pharmacy paid the manufacturer",
  ptcDesc: "Price charged to the patient",
  priceNotYet: "Not yet published",
  otherBrands: "Other brands of the same generic",
  dialogNote: "Check the pack and price on your bill. Availability can change during the week.",

  pharmacistsTitle: "Our registered pharmacists",
  pharmacistsSubtitle: "Pharmacists employed at this pharmacy, with their registration numbers.",
  regNo: "Reg. no.",
  photoOf: "Photo of {name}",
  photoPending: "Photo of {name} not yet uploaded",

  drugLicense: "Drug license",
  licenseNumber: "License number",
  licenseHolder: "License holder",
  validUpto: "Valid up to",
  premises: "Licensed premises",
  call: "Call {phone}",
  disclosure:
    "Published by the pharmacy as a self-disclosure under the order of the Commissioner, Food Safety & Drug Administration, Uttar Pradesh, dated 01 Oct 2026. This is not a price-control notice. Prices are per pack shown; check the pack and price on your bill.",

  metaDescription: "Medicine prices (PTR/PTC), weekly stock, pharmacists and license of {name}, {district}.",
};

export type Dict = typeof en;

const hi: Dict = {
  langName: "हिंदी",
  switchTo: "English",
  switchToAria: "Read this page in English",
  publicDisclosure: "सार्वजनिक प्रकटीकरण",
  navPharmacists: "फार्मासिस्ट",
  navContact: "लाइसेंस व संपर्क",
  eyebrow: "इन-पेशेंट फार्मेसी · {district}",
  pricesUpdatedAgo: "मूल्य {ago} अपडेट किए गए",
  pricesNotYet: "मूल्य अभी प्रकाशित नहीं",
  agoToday: "आज",
  agoYesterday: "कल",
  agoDays: "{n} दिन पहले",
  productsListed: "{n} उत्पाद सूचीबद्ध",
  pharmacistsCount: "{n} पंजीकृत फार्मासिस्ट",

  searchAria: "दवाएँ खोजें",
  placeholderAll: "ब्रांड या जेनेरिक नाम खोजें",
  placeholderBrand: "ब्रांड का नाम लिखें",
  placeholderGeneric: "जेनेरिक नाम लिखें, जैसे Paracetamol",
  clearSearchAria: "खोज साफ़ करें",
  searchIn: "इसमें खोजें",
  fieldAll: "सभी",
  fieldBrand: "ब्रांड",
  fieldGeneric: "जेनेरिक",
  suggBrands: "ब्रांड",
  suggGenerics: "जेनेरिक नाम",
  brandsAvailableOne: "1 ब्रांड उपलब्ध · मूल्य तुलना करें",
  brandsAvailableOther: "{n} ब्रांड उपलब्ध · मूल्य तुलना करें",

  catAll: "सभी",
  catMedicine: "दवाएँ",
  catDevice: "चिकित्सा उपकरण",
  catNutraceutical: "न्यूट्रास्युटिकल्स",
  labelMedicine: "दवा",
  labelDevice: "चिकित्सा उपकरण",
  labelNutraceutical: "न्यूट्रास्युटिकल",
  inStockOnly: "केवल स्टॉक में",
  inStock: "स्टॉक में",
  outOfStock: "स्टॉक में नहीं",

  productsTitle: "दवाएँ और उत्पाद",
  productsMeta: "मूल्य अपडेट: {prices} · स्टॉक: {stock} तक",
  productsMetaEmpty: "मूल्य और स्टॉक अभी प्रकाशित नहीं",
  notYet: "अभी नहीं",
  sortLabel: "क्रम",
  sortBest: "सबसे उपयुक्त",
  sortBrand: "ब्रांड A–Z",
  sortPriceAsc: "मूल्य: कम से अधिक",
  sortPriceDesc: "मूल्य: अधिक से कम",
  viewLabel: "दृश्य",
  viewCards: "कार्ड दृश्य",
  viewTable: "तालिका दृश्य",
  legendPtc: "उपभोक्ता मूल्य, जो मरीज़ चुकाता है",
  legendPtr: "खुदरा मूल्य, जिस पर फार्मेसी ने निर्माता से खरीदा",
  resultsOne: "“{q}” के लिए 1 परिणाम",
  resultsOther: "“{q}” के लिए {n} परिणाम",
  inBrandNames: "ब्रांड नामों में",
  inGenericNames: "जेनेरिक नामों में",
  clearSearch: "खोज साफ़ करें",
  noResultsTitle: "कोई उत्पाद नहीं मिला",
  noResultsHint: "छोटा शब्द या जेनेरिक नाम आज़माएँ। दवा का नाम अंग्रेज़ी अक्षरों में लिखें, जैसे Paracetamol।",
  showMore: "और देखें · {n} शेष",

  thManufacturer: "निर्माता का नाम",
  thBrand: "ब्रांड नाम",
  thGeneric: "जेनेरिक दवा का नाम",
  thPtrSub: "खुदरा मूल्य (अस्पताल)",
  thPtcSub: "उपभोक्ता मूल्य",

  close: "बंद करें",
  manufacturer: "निर्माता",
  pack: "पैक",
  stockAsOf: "स्टॉक की तारीख",
  ptrDesc: "फार्मेसी द्वारा निर्माता को दिया गया मूल्य",
  ptcDesc: "मरीज़ से लिया जाने वाला मूल्य",
  priceNotYet: "अभी प्रकाशित नहीं",
  otherBrands: "इसी जेनेरिक के अन्य ब्रांड",
  dialogNote: "अपने बिल पर पैक और मूल्य जाँच लें। सप्ताह के दौरान उपलब्धता बदल सकती है।",

  pharmacistsTitle: "हमारे पंजीकृत फार्मासिस्ट",
  pharmacistsSubtitle: "इस फार्मेसी में नियुक्त फार्मासिस्ट, उनकी पंजीकरण संख्या सहित।",
  regNo: "पंजीकरण सं.",
  photoOf: "{name} की फोटो",
  photoPending: "{name} की फोटो अभी अपलोड नहीं हुई",

  drugLicense: "ड्रग लाइसेंस",
  licenseNumber: "लाइसेंस संख्या",
  licenseHolder: "लाइसेंस धारक",
  validUpto: "वैधता",
  premises: "लाइसेंसी परिसर",
  call: "कॉल करें {phone}",
  disclosure:
    "यह जानकारी फार्मेसी द्वारा आयुक्त, खाद्य सुरक्षा एवं औषधि प्रशासन, उत्तर प्रदेश के दिनांक 01 अक्टूबर 2026 के आदेश के अंतर्गत स्व-प्रकटीकरण के रूप में प्रकाशित की गई है। यह मूल्य नियंत्रण सूचना नहीं है। मूल्य दर्शाए गए पैक के अनुसार हैं; अपने बिल पर पैक और मूल्य जाँच लें।",

  metaDescription: "{name}, {district} के दवा मूल्य (PTR/PTC), साप्ताहिक स्टॉक, फार्मासिस्ट और लाइसेंस विवरण।",
};

export const dictionaries: Record<Locale, Dict> = { en, hi };

export function agoText(t: Dict, days: number): string {
  return days <= 0 ? t.agoToday : days === 1 ? t.agoYesterday : fmt(t.agoDays, { n: days });
}
