"use client";

import Link from "next/link";
import { useId } from "react";
import { setActivePharmacy } from "@/lib/admin/actions";

/** Platform admins pick which pharmacy they are editing. Submits as soon as a pharmacy is chosen. */
export function PharmacySwitcher({
  pharmacies,
  activeId,
  tone = "dark",
}: {
  pharmacies: { id: string; name: string }[];
  activeId: string | null;
  tone?: "dark" | "light";
}) {
  const dark = tone === "dark";
  const id = useId(); // rendered twice (sidebar + phone header), so ids must be unique
  return (
    <form action={setActivePharmacy} className="space-y-1.5">
      <label htmlFor={id} className={`block text-[11px] font-bold uppercase tracking-wider ${dark ? "text-white/55" : "text-muted"}`}>
        Pharmacy
      </label>
      <div className="relative">
        <select
          id={id}
          name="pharmacyId"
          defaultValue={activeId ?? ""}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className={`h-10 w-full appearance-none truncate rounded-xl pl-3 pr-8 text-sm font-semibold outline-none ${
            dark ? "bg-white/10 text-white ring-1 ring-white/15 focus:ring-white/40" : "border border-border bg-surface text-text focus:border-brand"
          }`}
        >
          {pharmacies.map((p) => (
            <option key={p.id} value={p.id} className="text-text">
              {p.name}
            </option>
          ))}
        </select>
        <svg aria-hidden viewBox="0 0 16 16" className={`pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 ${dark ? "text-white/70" : "text-muted"}`} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <noscript>
        <button type="submit" className="text-xs underline">
          Switch
        </button>
      </noscript>
      <Link href="/admin/pharmacies/new" className={`inline-block text-xs font-semibold underline-offset-2 hover:underline ${dark ? "text-accent" : "text-brand"}`}>
        + Add a pharmacy
      </Link>
    </form>
  );
}
