import Link from "next/link";
import { PendingButton } from "@/components/admin/ConfirmButton";
import { CopyButton } from "@/components/admin/CopyButton";
import { Card, StatusDot } from "@/components/admin/ui";
import { confirmCurrent } from "@/lib/admin/actions";
import { loadAdminContext } from "@/lib/admin/context";
import { dashboardStats, recentActivity } from "@/lib/admin/queries";
import { siteUrl } from "@/lib/data";
import { daysSince, formatDate, freshness } from "@/lib/format";
import { agoText, dictionaries, pharmacyPath } from "@/lib/i18n";

const en = dictionaries.en;

function ago(d: Date | null) {
  if (!d) return "never";
  return agoText(en, daysSince(d.toISOString()));
}

function WeeklyCheck({ title, updatedAt, what, help }: { title: string; updatedAt: Date | null; what: "stock" | "prices"; help: string }) {
  const f = freshness(updatedAt?.toISOString() ?? null);
  const status =
    f.days === null ? "Not published yet" : f.tone === "ok" ? "Up to date" : f.tone === "warn" ? "Due for review" : "Overdue: please update";
  return (
    <Card className="flex flex-col">
      <div className="flex items-center gap-2">
        <StatusDot tone={f.tone} />
        <h2 className="font-bold">{title}</h2>
      </div>
      <p className={`mt-2 text-2xl font-extrabold ${f.tone === "ok" ? "text-ok" : f.tone === "warn" ? "text-warn" : "text-bad"}`}>{status}</p>
      <p className="mt-1 text-sm text-muted">
        Last updated {ago(updatedAt)}
        {updatedAt && ` (${formatDate(updatedAt.toISOString())})`}
      </p>
      <p className="mt-3 text-[13px] text-muted">{help}</p>
      {what === "stock" && (
        <Link
          href="/admin/import"
          className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-strong"
        >
          Update stock from BUSY
        </Link>
      )}
      <form action={confirmCurrent.bind(null, what)} className={what === "stock" ? "pt-2" : "mt-auto pt-4"}>
        <PendingButton className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-border bg-surface-muted px-4 text-sm font-bold text-text hover:border-brand/40">
          {what === "stock" ? "Nothing changed, confirm stock is current" : "Nothing changed, confirm prices are current"}
        </PendingButton>
      </form>
    </Card>
  );
}

export default async function DashboardPage() {
  const { user, pharmacy } = await loadAdminContext();
  const [stats, activity] = await Promise.all([dashboardStats(pharmacy.id), recentActivity(pharmacy.id)]);

  const licenseDays = pharmacy.licenseValidUpto ? Math.floor((Date.parse(pharmacy.licenseValidUpto) - Date.now()) / 86_400_000) : null;
  const checklist: { ok: boolean; label: string; href: string }[] = [
    { ok: stats.pharmacists > 0, label: "At least one registered pharmacist listed", href: "/admin/pharmacists" },
    { ok: stats.products > 0, label: "Price list published", href: "/admin/products" },
    {
      ok: licenseDays !== null && licenseDays > 60,
      label:
        licenseDays === null
          ? "Add the license validity date"
          : licenseDays < 0
            ? "License validity date has passed. Check and update it"
            : licenseDays <= 60
              ? `License expires in ${licenseDays} days`
              : "License validity date recorded",
      href: "/admin/profile",
    },
    { ok: Boolean(pharmacy.phone), label: "Phone number shown to patients", href: "/admin/profile" },
    { ok: Boolean(pharmacy.nameHi && pharmacy.premisesAddressHi), label: "Hindi name and address added", href: "/admin/profile" },
  ];

  const base = await siteUrl();
  const links = [
    { label: "English", url: `${base}${pharmacyPath("en", pharmacy.slug)}` },
    { label: "हिंदी", url: `${base}${pharmacyPath("hi", pharmacy.slug)}` },
  ];

  return (
    <>
      <div className="mb-6">
        <p className="text-sm font-semibold text-muted">Namaste, {user.name.split(" ")[0]}</p>
        <h1 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-tight">{pharmacy.name}</h1>
      </div>

      <section aria-label="Weekly checks" className="grid gap-4 md:grid-cols-2">
        <WeeklyCheck
          title="Price list (PTR / PTC)"
          updatedAt={pharmacy.pricesUpdatedAt}
          what="prices"
          help="Changing any price updates this automatically."
        />
        <WeeklyCheck
          title="Weekly stock"
          updatedAt={pharmacy.stockUpdatedAt}
          what="stock"
          help="The order asks for stock details every week. Mark items in or out of stock on the Products page."
        />
      </section>

      <section aria-label="Summary" className="mt-4 grid grid-cols-3 gap-3">
        {[
          { n: stats.products, label: "Products", href: "/admin/products" },
          { n: stats.outOfStock, label: "Out of stock", href: "/admin/products?stock=out", warn: stats.outOfStock > 0 },
          { n: stats.pharmacists, label: "Pharmacists", href: "/admin/pharmacists", warn: stats.pharmacists === 0 },
        ].map((s) => (
          <Link key={s.label} href={s.href} className="rounded-2xl border border-border/70 bg-surface p-4 shadow-card hover:border-brand/40">
            <p className={`tabular text-2xl font-extrabold ${s.warn ? "text-bad" : "text-text"}`}>{s.n}</p>
            <p className="text-[13px] font-semibold text-muted">{s.label}</p>
          </Link>
        ))}
      </section>

      {stats.missingDetails > 0 && (
        <Link href="/admin/products?details=missing" className="mt-4 block rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn hover:underline">
          <b>{stats.missingDetails}</b> product{stats.missingDetails === 1 ? " needs" : "s need"} generic name, manufacturer or prices. They show
          &quot;—&quot; on your public page until you add them. See the list →
        </Link>
      )}

      {stats.ptcBelowPtr > 0 && (
        <p className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
          <b>{stats.ptcBelowPtr}</b> product{stats.ptcBelowPtr === 1 ? " has" : "s have"} a PTC below the PTR. That&apos;s allowed, but check
          it isn&apos;t a typo.
        </p>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_1fr] [&>*]:min-w-0">
        <Card>
          <h2 className="font-bold">Compliance checklist</h2>
          <ul className="mt-3 divide-y divide-border">
            {checklist.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className="flex items-center gap-3 py-2.5 text-sm hover:text-brand">
                  <span
                    aria-hidden
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${c.ok ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn"}`}
                  >
                    {c.ok ? "✓" : "!"}
                  </span>
                  <span className="flex-1">{c.label}</span>
                  <span className="sr-only">{c.ok ? "done" : "needs attention"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="font-bold">Public page &amp; counter poster</h2>
          <p className="mt-1 text-sm text-muted">Share these links, and print the poster for the counter.</p>
          <ul className="mt-3 space-y-2">
            {links.map((l) => (
              <li key={l.label} className="flex items-center gap-2 rounded-xl bg-surface-muted px-3 py-2">
                <span className="w-14 shrink-0 text-xs font-bold text-muted">{l.label}</span>
                <a href={l.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-sm font-semibold text-brand hover:underline">
                  {l.url.replace(/^https?:\/\//, "")}
                </a>
                <CopyButton text={l.url} label="Copy" />
              </li>
            ))}
          </ul>
          <a
            href={`/p/${pharmacy.slug}/poster`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-strong"
          >
            Open printable QR poster
          </a>
        </Card>
      </div>

      <Card className="mt-4">
        <h2 className="font-bold">Recent activity</h2>
        {activity.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No changes yet.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {activity.map((a) => (
              <li key={a.id} className="flex gap-3 text-sm">
                <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand/40" />
                <div className="min-w-0">
                  <p className="break-words">{a.summary}</p>
                  <p className="text-xs text-muted">
                    {a.userName ?? "Someone"} ·{" "}
                    {a.createdAt.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </>
  );
}
