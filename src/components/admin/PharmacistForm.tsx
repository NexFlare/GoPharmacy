"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { ActionState } from "@/lib/admin/action-state";
import { initials } from "@/lib/format";
import { Field, FormMessage, SubmitButton, TextInput } from "./form";

type Values = { name: string; registrationNo: string; role: string; roleHi: string; photoUrl: string };

const MAX_SIDE = 800;

/**
 * Shrink a phone photo before upload: at most 800 px on the long side, JPEG. Uploads stay small and fast, and
 * re-encoding drops the camera's metadata (EXIF, including location). Returns null if the browser can't do it,
 * in which case the original file is sent (the server still checks type and size).
 */
async function shrink(file: File): Promise<File | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : null;
  } catch {
    return null;
  }
}

export function PharmacistForm({
  action,
  initial,
  submitLabel,
  photoUploads,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  initial?: Values;
  submitLabel: string;
  /** False until S3 is connected: the picker is shown disabled with an explanation. */
  photoUploads: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  const v = (k: keyof Values) => state.values?.[k] ?? initial?.[k] ?? "";
  const e = state.fieldErrors ?? {};

  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [preparing, setPreparing] = useState(false);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const current = removing ? null : (preview ?? (initial?.photoUrl || null));
  const name = v("name");

  async function onPick(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    setRemoving(false);
    setPreparing(true);
    const small = await shrink(file);
    if (small && small.size < file.size) {
      const dt = new DataTransfer();
      dt.items.add(small);
      input.files = dt.files;
    }
    setPreview(URL.createObjectURL(input.files?.[0] ?? file));
    setPreparing(false);
  }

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
        </div>

        <div>
          <p className="mb-1.5 text-sm font-semibold text-text">Photo</p>
          <div className="flex flex-wrap items-center gap-4">
            {current ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={current} alt="" className="h-20 w-20 shrink-0 rounded-full object-cover ring-4 ring-brand-soft" />
            ) : (
              <div aria-hidden className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-surface-muted font-display text-2xl font-semibold text-muted">
                {name ? initials(name) : "?"}
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <label
                htmlFor="photo"
                className={`inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-bold ${
                  photoUploads ? "cursor-pointer hover:border-brand/40" : "cursor-not-allowed opacity-60"
                }`}
              >
                <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 7h3l2-2h6l2 2h3v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" strokeLinejoin="round" />
                </svg>
                {preparing ? "Preparing photo…" : current ? "Change photo" : "Add photo"}
              </label>
              <input
                ref={fileRef}
                id="photo"
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={!photoUploads}
                onChange={(ev) => void onPick(ev.currentTarget)}
                aria-describedby="photo-help"
                className="sr-only"
              />
              {initial?.photoUrl && !preview && photoUploads && (
                <label className="flex items-center gap-2 text-sm text-muted">
                  <input type="checkbox" name="removePhoto" checked={removing} onChange={(ev) => setRemoving(ev.target.checked)} className="h-4 w-4 accent-[var(--brand)]" />
                  Remove photo
                </label>
              )}
              <p id="photo-help" className={`text-[13px] ${e.photo ? "font-medium text-bad" : "text-muted"}`}>
                {e.photo ??
                  (photoUploads
                    ? "A clear face photo, as the order requires. JPG, PNG or WebP; it's resized before upload."
                    : "Photo upload isn't set up yet. Until a photo is added, initials are shown.")}
              </p>
            </div>
          </div>
        </div>
      </section>
      <SubmitButton disabled={preparing}>{submitLabel}</SubmitButton>
    </form>
  );
}
