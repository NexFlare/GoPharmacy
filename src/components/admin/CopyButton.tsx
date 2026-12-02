"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copy link" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          window.prompt("Copy this link:", text);
        }
      }}
      className="inline-flex h-9 shrink-0 items-center rounded-lg border border-border bg-surface px-3 text-xs font-bold text-brand hover:border-brand/40"
    >
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}
