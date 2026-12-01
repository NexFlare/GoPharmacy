"use client";

import { createContext, useContext, type ReactNode } from "react";
import { dictionaries, type Dict, type Locale } from "@/lib/i18n";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** Current locale and its dictionary, for client components. */
export function useT(): { t: Dict; locale: Locale } {
  const locale = useContext(LocaleContext);
  return { t: dictionaries[locale], locale };
}
