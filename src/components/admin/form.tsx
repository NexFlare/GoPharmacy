"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/admin/action-state";

export type { ActionState };

const inputBase =
  "w-full rounded-xl border border-border bg-surface px-3.5 text-[15px] text-text outline-none placeholder:text-muted/70 focus:border-brand focus:ring-4 focus:ring-brand/10 aria-[invalid=true]:border-bad";

export function Field({
  label,
  name,
  hint,
  error,
  children,
  className = "",
  lang,
}: {
  label: string;
  name: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
  lang?: string;
}) {
  return (
    <div className={className} lang={lang}>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-text">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="mt-1.5 text-[13px] font-medium text-bad">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput({ error, ...props }: ComponentProps<"input"> & { error?: string; name: string }) {
  return (
    <input
      id={props.name}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${props.name}-error` : undefined}
      {...props}
      className={`${inputBase} h-11 ${props.className ?? ""}`}
    />
  );
}

export function TextArea({ error, ...props }: ComponentProps<"textarea"> & { error?: string; name: string }) {
  return (
    <textarea
      id={props.name}
      rows={3}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${props.name}-error` : undefined}
      {...props}
      className={`${inputBase} py-2.5 leading-relaxed ${props.className ?? ""}`}
    />
  );
}

export function SelectInput({
  options,
  error,
  ...props
}: ComponentProps<"select"> & { name: string; error?: string; options: { value: string; label: string }[] }) {
  return (
    <div className="relative">
      <select
        id={props.name}
        aria-invalid={error ? true : undefined}
        {...props}
        className={`${inputBase} h-11 appearance-none pr-9 ${props.className ?? ""}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function SubmitButton({ children, pendingText = "Saving…", variant = "primary", className = "", disabled = false }: {
  children: ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "bg-brand text-white hover:bg-brand-strong",
    secondary: "border border-border bg-surface text-text hover:border-brand/40",
    danger: "border border-bad/30 bg-bad-soft text-bad hover:bg-bad hover:text-white",
  }[variant];
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-disabled={pending || disabled}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition disabled:opacity-60 ${styles} ${className}`}
    >
      {pending && (
        <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 animate-spin" fill="none" stroke="currentColor" strokeWidth="3">
          <path d="M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
        </svg>
      )}
      {pending ? pendingText : children}
    </button>
  );
}

export function FormMessage({ state }: { state: ActionState | undefined }) {
  if (!state?.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`rounded-xl px-4 py-3 text-sm font-medium ${state.ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}
    >
      {state.message}
    </p>
  );
}
