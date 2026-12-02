"use client";

import { useActionState } from "react";
import { uploadPriceList, uploadStockReport } from "@/lib/admin/import-actions";
import type { ActionState } from "@/lib/admin/action-state";
import { FormMessage, SubmitButton } from "./form";

const kinds = {
  stock: { action: uploadStockReport, label: "Choose the Stock Status Excel file" },
  prices: { action: uploadPriceList, label: "Choose the item list Excel file" },
};

/** Upload a BUSY export for preview: the weekly Stock Status report, or the item list with prices. */
export function UploadStockForm({ kind = "stock" }: { kind?: keyof typeof kinds }) {
  const [state, action] = useActionState<ActionState, FormData>(kinds[kind].action, {});
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <label
        htmlFor="file"
        className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-border bg-surface-muted/60 px-4 py-8 text-center hover:border-brand/50"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="h-8 w-8 text-brand" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="font-semibold">{kinds[kind].label}</span>
        <span className="text-[13px] text-muted">.xlsx, up to 5 MB</span>
        <input
          id="file"
          name="file"
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          required
          className="mt-2 block w-full max-w-xs text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-2 file:text-sm file:font-bold file:text-white"
        />
      </label>
      <SubmitButton pendingText="Reading file…">Upload and preview</SubmitButton>
      <p className="text-[13px] text-muted">Nothing changes until you check the preview and confirm.</p>
    </form>
  );
}
