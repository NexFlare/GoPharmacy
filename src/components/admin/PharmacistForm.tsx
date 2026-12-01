"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/admin/action-state";
import { Field, FormMessage, SubmitButton, TextInput } from "./form";

type Values = { name: string; registrationNo: string; role: string; roleHi: string; photoUrl: string };

export function PharmacistForm({
  action,
  initial,
  submitLabel,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  initial?: Values;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const v = (k: keyof Values) => state.values?.[k] ?? initial?.[k] ?? "";
  const e = state.fieldErrors ?? {};
  return (
    <form key={state.values ? JSON.stringify(state.values) : "initial"} action={formAction} noValidate className="space-y-6">
      <FormMessage state={state} />
      <section className="space-y-4 rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" name="name" error={e.name}>
            <TextInput name="name" defaultValue={v("name")} error={e.name} autoComplete="off" />
          </Field>
          <Field label="Registration number" name="registrationNo" error={e.registrationNo} hint="As on the State Pharmacy Council certificate">
            <TextInput name="registrationNo" defaultValue={v("registrationNo")} error={e.registrationNo} autoComplete="off" />
          </Field>
          <Field label="Role" name="role" error={e.role} hint="Optional, e.g. Pharmacist in charge">
            <TextInput name="role" defaultValue={v("role")} error={e.role} />
          </Field>
          <Field label="Role in Hindi" name="roleHi" error={e.roleHi} hint="Optional, e.g. प्रभारी फार्मासिस्ट" lang="hi">
            <TextInput name="roleHi" defaultValue={v("roleHi")} error={e.roleHi} lang="hi" />
          </Field>
          <Field
            label="Photo web address"
            name="photoUrl"
            error={e.photoUrl}
            hint="Optional for now. The order asks for a photo; until one is added, initials are shown."
            className="sm:col-span-2"
          >
            <TextInput name="photoUrl" type="url" inputMode="url" defaultValue={v("photoUrl")} error={e.photoUrl} placeholder="https://…" />
          </Field>
        </div>
      </section>
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
