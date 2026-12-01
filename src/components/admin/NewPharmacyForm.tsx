"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { ActionState } from "@/lib/admin/action-state";
import { CopyButton } from "./CopyButton";
import { Field, FormMessage, SubmitButton, TextArea, TextInput } from "./form";

export function NewPharmacyForm({ action }: { action: (prev: ActionState, fd: FormData) => Promise<ActionState> }) {
  const [state, formAction] = useActionState(action, {});
  const v = (k: string) => state.values?.[k] ?? "";
  const e = state.fieldErrors ?? {};

  if (state.ok) {
    return (
      <div className="space-y-5 rounded-2xl border border-border/70 bg-surface p-6 shadow-card">
        <FormMessage state={state} />
        {state.credentials && (
          <div className="rounded-xl border border-accent/40 bg-accent-soft p-4">
            <p className="font-bold">Staff login, shown only once</p>
            <p className="mt-1 text-sm text-muted">Share it privately with the pharmacy. They sign in at /admin/login.</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <dt className="w-20 text-muted">Email</dt>
                <dd className="font-semibold">{state.credentials.email}</dd>
              </div>
              <div className="flex items-center gap-2">
                <dt className="w-20 text-muted">Password</dt>
                <dd className="tabular font-mono font-semibold">{state.credentials.password}</dd>
                <CopyButton text={state.credentials.password} label="Copy" />
              </div>
            </dl>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/profile" className="inline-flex h-11 items-center rounded-xl bg-brand px-5 text-sm font-bold text-white hover:bg-brand-strong">
            Complete pharmacy details
          </Link>
          <Link href="/admin/pharmacists/new" className="inline-flex h-11 items-center rounded-xl border border-border bg-surface px-5 text-sm font-bold">
            Add a pharmacist
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form key={state.values ? JSON.stringify(state.values) : "initial"} action={formAction} noValidate className="space-y-6">
      <FormMessage state={state} />
      <section className="space-y-4 rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
        <h2 className="font-bold">Pharmacy</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pharmacy name" name="name" error={e.name}>
            <TextInput name="name" defaultValue={v("name")} error={e.name} />
          </Field>
          <Field label="Hospital name" name="hospitalName" error={e.hospitalName}>
            <TextInput name="hospitalName" defaultValue={v("hospitalName")} error={e.hospitalName} />
          </Field>
          <Field label="District" name="district" error={e.district}>
            <TextInput name="district" defaultValue={v("district")} error={e.district} />
          </Field>
          <Field label="Public page address" name="slug" error={e.slug} hint="Used in the link and QR code: /p/your-address. Can't be changed later.">
            <TextInput name="slug" defaultValue={v("slug")} error={e.slug} placeholder="city-hospital-lucknow" autoCapitalize="none" spellCheck={false} />
          </Field>
        </div>
      </section>
      <section className="space-y-4 rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
        <h2 className="font-bold">Drug license</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="License number" name="licenseNumber" error={e.licenseNumber}>
            <TextInput name="licenseNumber" defaultValue={v("licenseNumber")} error={e.licenseNumber} />
          </Field>
          <Field label="License holder" name="licenseHolder" error={e.licenseHolder}>
            <TextInput name="licenseHolder" defaultValue={v("licenseHolder")} error={e.licenseHolder} />
          </Field>
          <Field label="Licensed premises address" name="premisesAddress" error={e.premisesAddress} className="sm:col-span-2">
            <TextArea name="premisesAddress" defaultValue={v("premisesAddress")} error={e.premisesAddress} />
          </Field>
        </div>
      </section>
      <section className="space-y-4 rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
        <div>
          <h2 className="font-bold">
            Staff login <span className="font-normal text-muted">(optional)</span>
          </h2>
          <p className="text-sm text-muted">Creates a login for the pharmacy with a random password, shown once after saving.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Staff name" name="staffName" error={e.staffName}>
            <TextInput name="staffName" defaultValue={v("staffName")} error={e.staffName} />
          </Field>
          <Field label="Staff email" name="staffEmail" error={e.staffEmail}>
            <TextInput name="staffEmail" type="email" inputMode="email" defaultValue={v("staffEmail")} error={e.staffEmail} autoCapitalize="none" />
          </Field>
        </div>
      </section>
      <SubmitButton pendingText="Creating…">Create pharmacy</SubmitButton>
    </form>
  );
}
