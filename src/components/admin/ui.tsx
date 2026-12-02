import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, description, actions, back }: { title: string; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-brand">
          <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10 4 6 8l4 4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-border/70 bg-surface p-5 shadow-card ${className}`}>{children}</div>;
}

export function ButtonLink({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" }) {
  return (
    <Link
      href={href}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
        variant === "primary" ? "bg-brand text-white hover:bg-brand-strong" : "border border-border bg-surface text-text hover:border-brand/40"
      }`}
    >
      {children}
    </Link>
  );
}

const notices: Record<string, string> = {
  created: "Added. The public page is updated.",
  updated: "Saved. The public page is updated.",
  deleted: "Removed. The public page is updated.",
};

/** Confirmation banner after a redirect (?notice=created|updated|deleted). Only known codes are shown. */
export function Notice({ code }: { code?: string }) {
  const text = code ? notices[code] : undefined;
  if (!text) return null;
  return (
    <p role="status" className="mb-5 flex items-center gap-2 rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">
      <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {text}
    </p>
  );
}

export function StatusDot({ tone }: { tone: "ok" | "warn" | "bad" }) {
  const c = { ok: "bg-ok", warn: "bg-accent", bad: "bg-bad" }[tone];
  return <span aria-hidden className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${c}`} />;
}
