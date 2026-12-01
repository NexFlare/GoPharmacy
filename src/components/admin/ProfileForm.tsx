"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/admin/action-state";
import { Field, FormMessage, SubmitButton, TextArea, TextInput } from "./form";

export type ProfileValues = {
  name: string;
  hospitalName: string;
  district: string;
  phone: string;
  hours: string;
  licenseNumber: string;
  licenseHolder: string;
  premisesAddress: string;
  licenseValidUpto: string;
  nameHi: string;
  hospitalNameHi: string;
  districtHi: string;
  hoursHi: string;
  premisesAddressHi: string;
};

export function ProfileForm({ action, initial }: { action: (prev: ActionState, fd: FormData) => Promise<ActionState>; initial: ProfileValues }) {
  const [state, formAction] = useActionState(action, {});
  const v = (k: keyof ProfileValues) => state.values?.[k] ?? initial[k];
  const e = state.fieldErrors ?? {};

  const pair = (enKey: keyof ProfileValues, hiKey: keyof ProfileValues, label: string, opts?: { area?: boolean; enHint?: string }) => {
    const Input = opts?.area ? TextArea : TextInput;
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={label} name={enKey} error={e[enKey]} hint={opts?.enHint}>
          <Input name={enKey} defaultValue={v(enKey)} error={e[enKey]} />
        </Field>
        <Field label={`${label}, in Hindi`} name={hiKey} error={e[hiKey]} hint="Optional. English is shown if left empty." lang="hi">
          <Input name={hiKey} defaultValue={v(hiKey)} error={e[hiKey]} lang="hi" />
        </Field>
      </div>
    );
  };

  return (
    <form key={state.values ? JSON.stringify(state.values) : "initial"} action={formAction} noValidate className="space-y-6">
      <FormMessage state={state} />

      <section className="space-y-4 rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
        <div>
          <h2 className="font-bold">Pharmacy</h2>
          <p className="text-sm text-muted">Shown at the top of your public page. Hindi versions appear on the Hindi page.</p>
        </div>
        {pair("name", "nameHi", "Pharmacy name")}
        {pair("hospitalName", "hospitalNameHi", "Hospital name")}
        {pair("district", "districtHi", "District")}
        {pair("hours", "hoursHi", "Opening hours", { enHint: "e.g. Open 24 hours, all days" })}
        <Field label="Phone number" name="phone" error={e.phone} hint="Patients can tap to call" className="sm:max-w-sm">
          <TextInput name="phone" type="tel" inputMode="tel" defaultValue={v("phone")} error={e.phone} />
        </Field>
      </section>

      <section className="space-y-4 rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
        <div>
          <h2 className="font-bold">Drug license</h2>
          <p className="text-sm text-muted">Required by the order: pharmacy name, license number, license holder and licensed premises.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="License number" name="licenseNumber" error={e.licenseNumber}>
            <TextInput name="licenseNumber" defaultValue={v("licenseNumber")} error={e.licenseNumber} />
          </Field>
          <Field label="Valid up to" name="licenseValidUpto" error={e.licenseValidUpto}>
            <TextInput name="licenseValidUpto" type="date" defaultValue={v("licenseValidUpto")} error={e.licenseValidUpto} />
          </Field>
          <Field label="License holder" name="licenseHolder" error={e.licenseHolder} className="sm:col-span-2">
            <TextInput name="licenseHolder" defaultValue={v("licenseHolder")} error={e.licenseHolder} />
          </Field>
        </div>
        {pair("premisesAddress", "premisesAddressHi", "Licensed premises address", { area: true })}
      </section>

      <div className="sticky bottom-20 z-10 lg:bottom-4">
        <SubmitButton className="w-full shadow-float sm:w-auto">Save details</SubmitButton>
      </div>
    </form>
  );
}
