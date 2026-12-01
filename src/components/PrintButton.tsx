"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-strong"
    >
      Print poster
    </button>
  );
}
