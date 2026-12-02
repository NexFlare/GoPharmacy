"use client";

import { useActionState, useState } from "react";
import type { ActionState } from "@/lib/admin/action-state";
import { Field, FormMessage, SelectInput, SubmitButton, TextInput } from "./form";

export type ProductFormValues = {
  brand: string;
  generic: string;
  manufacturer: string;
  pack: string;
  category: string;
  form: string;
  ptr: string;
  ptc: string;
  inStock: boolean;
  imageUrl: string;
  busyName: string;
};

const categories = [
  { value: "medicine", label: "Medicine" },
  { value: "device", label: "Medical device" },
  { value: "nutraceutical", label: "Nutraceutical" },
];

const forms = [
  { value: "tablet", label: "Tablet / capsule strip" },
  { value: "vial", label: "Vial (injection)" },
  { value: "ampoule", label: "Ampoule" },
  { value: "infusion", label: "Infusion bottle / IV fluid" },
  { value: "syringe", label: "Syringe / prefilled syringe" },
  { value: "device", label: "Device / consumable" },
  { value: "jar", label: "Jar / bottle" },
  { value: "sachet", label: "Sachet" },
];

const toNum = (s: string) => Number(s.replace(/[,\s₹]/g, ""));

function MoneyInput({ name, defaultValue, error }: { name: string; defaultValue: string; error?: string }) {
  return (
    <div className="relative">
      <span aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-muted">
        ₹
      </span>
      <TextInput name={name} inputMode="decimal" autoComplete="off" placeholder="0.00" defaultValue={defaultValue} error={error} className="pl-8 tabular" />
    </div>
  );
}

export function ProductForm({
  action,
  initial,
  submitLabel,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  initial?: ProductFormValues;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const sent = state.values;
  const v = (k: Exclude<keyof ProductFormValues, "inStock">) => sent?.[k] ?? initial?.[k] ?? "";
  const ptrDefault = sent?.ptrPaise ?? initial?.ptr ?? "";
  const ptcDefault = sent?.ptcPaise ?? initial?.ptc ?? "";
  const inStockDefault = sent ? sent.inStock === "on" : (initial?.inStock ?? true);
  const e = state.fieldErrors ?? {};

  const [prices, setPrices] = useState({ ptr: ptrDefault, ptc: ptcDefault });
  const ptcBelow = prices.ptr !== "" && prices.ptc !== "" && toNum(prices.ptc) < toNum(prices.ptr);

  return (
    <form
      key={sent ? JSON.stringify(sent) : "initial"}
      action={formAction}
      noValidate
      onChange={(ev) => {
        const f = ev.currentTarget.elements;
        setPrices({
          ptr: (f.namedItem("ptrPaise") as HTMLInputElement).value,
          ptc: (f.namedItem("ptcPaise") as HTMLInputElement).value,
        });
      }}
      className="space-y-6"
    >
      <FormMessage state={state} />

      <section className="space-y-4 rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
        <h2 className="font-bold">Product</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Brand name" name="brand" error={e.brand}>
            <TextInput name="brand" defaultValue={v("brand")} error={e.brand} placeholder="e.g. Paramol 650" />
          </Field>
          <Field label="Generic name (with strength)" name="generic" error={e.generic}>
            <TextInput name="generic" defaultValue={v("generic")} error={e.generic} placeholder="e.g. Paracetamol 650 mg Tablet" />
          </Field>
          <Field label="Manufacturer / marketer" name="manufacturer" error={e.manufacturer}>
            <TextInput name="manufacturer" defaultValue={v("manufacturer")} error={e.manufacturer} />
          </Field>
          <Field label="Pack" name="pack" error={e.pack} hint="The unit the prices are for, e.g. Strip of 15, 1 vial">
            <TextInput name="pack" defaultValue={v("pack")} error={e.pack} />
          </Field>
          <Field label="Category" name="category" error={e.category}>
            <SelectInput name="category" options={categories} defaultValue={v("category") || "medicine"} error={e.category} />
          </Field>
          <Field label="Form" name="form" error={e.form} hint="Used for the picture when there is no photo">
            <SelectInput name="form" options={forms} defaultValue={v("form") || "tablet"} error={e.form} />
          </Field>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
        <h2 className="font-bold">Price and stock</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="PTR: Price to Retail" name="ptrPaise" error={e.ptrPaise} hint="What the pharmacy paid the manufacturer / marketer, per pack">
            <MoneyInput name="ptrPaise" defaultValue={ptrDefault} error={e.ptrPaise} />
          </Field>
          <Field label="PTC: Price to Consumer" name="ptcPaise" error={e.ptcPaise} hint="What the patient is charged, per pack">
            <MoneyInput name="ptcPaise" defaultValue={ptcDefault} error={e.ptcPaise} />
          </Field>
        </div>
        {ptcBelow && (
          <p role="status" className="rounded-xl bg-warn-soft px-4 py-2.5 text-sm text-warn">
            PTC is lower than PTR. That&apos;s allowed, but please check it isn&apos;t a typo.
          </p>
        )}
        <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-surface-muted px-4 py-3">
          <input type="checkbox" name="inStock" defaultChecked={inStockDefault} className="h-5 w-5 accent-[var(--brand)]" />
          <span>
            <span className="block text-sm font-semibold">In stock</span>
            <span className="block text-[13px] text-muted">Untick when this item is not available this week</span>
          </span>
        </label>
      </section>

      <section className="space-y-4 rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
        <h2 className="font-bold">
          BUSY link <span className="font-normal text-muted">(optional)</span>
        </h2>
        <Field
          label="Item name in BUSY"
          name="busyName"
          error={e.busyName}
          hint="Used to match this product when you import stock from BUSY. Filled in automatically when you link it during an import."
        >
          <TextInput name="busyName" defaultValue={v("busyName")} error={e.busyName} placeholder="e.g. PARAMOL 650 TAB" autoComplete="off" />
        </Field>
      </section>

      <section className="space-y-4 rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
        <h2 className="font-bold">
          Photo <span className="font-normal text-muted">(optional)</span>
        </h2>
        <Field label="Photo web address" name="imageUrl" error={e.imageUrl} hint="Leave empty to show a drawing based on the form">
          <TextInput name="imageUrl" type="url" inputMode="url" defaultValue={v("imageUrl")} error={e.imageUrl} placeholder="https://…" />
        </Field>
      </section>

      <div className="sticky bottom-20 z-10 flex gap-3 lg:bottom-4">
        <SubmitButton className="flex-1 shadow-float sm:flex-none">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
