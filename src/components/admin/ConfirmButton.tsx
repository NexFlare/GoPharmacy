"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** Submit button that asks for confirmation first (for deletes). */
export function ConfirmButton({ children, confirmText, className = "" }: { children: ReactNode; confirmText: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
      className={`inline-flex h-11 items-center justify-center rounded-xl border border-bad/30 bg-bad-soft px-4 text-sm font-bold text-bad transition hover:bg-bad hover:text-white disabled:opacity-60 ${className}`}
    >
      {pending ? "Removing…" : children}
    </button>
  );
}

/** Small submit button that shows a pending state (for one-click actions like toggles). */
export function PendingButton({ children, className = "", label }: { children: ReactNode; className?: string; label?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-label={label} className={`${className} disabled:opacity-60`}>
      {children}
    </button>
  );
}
