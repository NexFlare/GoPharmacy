"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/admin/action-state";
import type { PricePlan, PriceListRow } from "@/lib/busy/price-list";
import { formatINR } from "@/lib/format";
import { FormMessage, SubmitButton } from "./form";

const PREVIEW_ROWS = 50;

function rupees(paise: number) {
  return formatINR(paise / 100);
}

function ItemTable({ rows }: { rows: PriceListRow[] }) {
  return (
    <>
      {/* Phones: one stacked row per item, so prices aren't hidden off-screen. */}
      <ul className="mt-3 divide-y divide-border text-sm sm:hidden">
        {rows.slice(0, PREVIEW_ROWS).map((r) => (
          <li
            key={r.row}
            className="flex items-start justify-between gap-3 py-2.5"
          >
            <div className="min-w-0">
              <p className="break-words font-semibold">{r.name}</p>
              <p className="break-words text-[13px] text-muted">
                {r.generic} · {r.manufacturer}
                {r.pack ? ` · ${r.pack}` : ""}
              </p>
            </div>
            <div className="tabular shrink-0 text-right text-[13px]">
              <p
                className={`font-semibold ${r.ptcPaise < r.ptrPaise ? "text-warn" : ""}`}
              >
                PTC {rupees(r.ptcPaise)}
              </p>
              <p className="text-muted">PTR {rupees(r.ptrPaise)}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-3 hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="py-2 pr-3 font-bold">Brand</th>
              <th className="py-2 pr-3 font-bold">Generic</th>
              <th className="py-2 pr-3 font-bold">Manufacturer</th>
              <th className="py-2 pr-3 font-bold">Pack</th>
              <th className="py-2 pr-3 text-right font-bold">PTR</th>
              <th className="py-2 text-right font-bold">PTC</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.slice(0, PREVIEW_ROWS).map((r) => (
              <tr key={r.row}>
                <td className="py-2 pr-3 font-semibold">{r.name}</td>
                <td className="py-2 pr-3">{r.generic}</td>
                <td className="py-2 pr-3">{r.manufacturer}</td>
                <td className="py-2 pr-3 text-muted">{r.pack ?? "—"}</td>
                <td className="tabular py-2 pr-3 text-right">
                  {rupees(r.ptrPaise)}
                </td>
                <td
                  className={`tabular py-2 text-right font-semibold ${r.ptcPaise < r.ptrPaise ? "text-warn" : ""}`}
                >
                  {rupees(r.ptcPaise)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > PREVIEW_ROWS && (
        <p className="mt-2 text-[13px] text-muted">
          …and {rows.length - PREVIEW_ROWS} more.
        </p>
      )}
    </>
  );
}

/** Preview of a price list upload, with the button that applies it. The plan is computed on the server. */
export function PricePreview({
  plan,
  problems,
  blank,
  columns,
  action,
}: {
  plan: PricePlan;
  problems: { row: number; name: string; reason: string }[];
  /** Rows with only an item name: not filled in yet, skipped quietly. */
  blank: number;
  columns: Record<string, string>;
  action: (prev: ActionState) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, {});
  const nothing = plan.create.length === 0 && plan.update.length === 0;

  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />

      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {[
          { n: plan.create.length, l: "new products", tone: "text-brand" },
          { n: plan.update.length, l: "will be updated", tone: "text-brand" },
          { n: plan.unchanged, l: "already up to date", tone: "text-text" },
          {
            n: problems.length,
            l: "rows not imported",
            tone: problems.length ? "text-warn" : "text-text",
          },
        ].map((s) => (
          <div
            key={s.l}
            className="rounded-2xl border border-border/70 bg-surface p-4 shadow-card"
          >
            <p className={`tabular text-2xl font-extrabold ${s.tone}`}>{s.n}</p>
            <p className="text-[13px] font-semibold text-muted">{s.l}</p>
          </div>
        ))}
      </section>

      <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
        Read from the file&apos;s columns: brand from <b>{columns.name}</b>,
        generic from <b>{columns.generic}</b>, manufacturer from{" "}
        <b>{columns.manufacturer}</b>, PTR from <b>{columns.ptr}</b>, PTC from{" "}
        <b>{columns.ptc}</b>
        {columns.pack ? (
          <>
            , pack from <b>{columns.pack}</b>
          </>
        ) : columns.unit ? (
          <>
            , pack from <b>{columns.unit}</b>
          </>
        ) : null}
        . Check these are right before applying.
      </p>

      {blank > 0 && (
        <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
          {blank} item{blank === 1 ? " has" : "s have"} no details filled in yet and {blank === 1 ? "is" : "are"} skipped. Fill them in and upload the file again
          whenever you&apos;re ready; items already added are just checked for changes.
        </p>
      )}

      {problems.length > 0 && (
        <section className="rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
          <h2 className="font-bold">Rows not imported ({problems.length})</h2>
          <p className="mt-1 text-sm text-muted">
            These rows are missing details the order requires. Fill them in BUSY
            (or add the product by hand) and upload again.
          </p>
          <ul className="mt-3 max-h-72 divide-y divide-border overflow-y-auto text-sm">
            {problems.map((p) => (
              <li
                key={p.row}
                className="flex flex-wrap justify-between gap-x-3 py-2"
              >
                <span className="min-w-0 break-words font-semibold">
                  {p.name}
                </span>
                <span className="text-muted">
                  Row {p.row}: {p.reason}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {plan.ptcBelowPtr.length > 0 && (
        <p className="rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
          {plan.ptcBelowPtr.length} item
          {plan.ptcBelowPtr.length === 1 ? " has" : "s have"} a PTC lower than
          the PTR (shown in orange below). That&apos;s allowed, but check the
          price columns are the right way round.
        </p>
      )}

      {plan.create.length > 0 && (
        <section className="rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
          <h2 className="font-bold">New products ({plan.create.length})</h2>
          <p className="mt-1 text-sm text-muted">
            Added as out of stock. Upload the Stock Status report afterwards to
            set stock.
          </p>
          <ItemTable rows={plan.create} />
        </section>
      )}

      {plan.update.length > 0 && (
        <section className="rounded-2xl border border-border/70 bg-surface p-5 shadow-card">
          <h2 className="font-bold">
            Products that will change ({plan.update.length})
          </h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {plan.update.slice(0, PREVIEW_ROWS).map((u) => (
              <li key={u.productId} className="py-2">
                <span className="font-semibold">{u.item.name}</span>
                <span className="block text-muted">
                  {u.changes.join(" · ")}
                </span>
              </li>
            ))}
          </ul>
          {plan.update.length > PREVIEW_ROWS && (
            <p className="mt-2 text-[13px] text-muted">
              …and {plan.update.length - PREVIEW_ROWS} more.
            </p>
          )}
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton pendingText="Updating price list…">
          {nothing ? "Mark as checked" : "Update price list"}
        </SubmitButton>
        <p className="text-[13px] text-muted">
          Your public page shows the new prices straight away.
        </p>
      </div>
    </form>
  );
}
