import type { ProductForm } from "@/lib/types";

/** Line illustrations used when a product has no photo. Colour comes from `currentColor`. */
export function PackIllustration({ form, className = "" }: { form: ProductForm; className?: string }) {
  // fill "none" by default so open paths don't render as black shapes; filled parts set their own fill.
  const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const paper = "#ffffff";
  const soft = "currentColor";

  const art: Record<ProductForm, React.ReactNode> = {
    tablet: (
      <g {...stroke}>
        <rect x="16" y="32" width="88" height="56" rx="10" fill={paper} />
        {[38, 60, 82].map((cx) =>
          [50, 70].map((cy) => <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx="8.5" ry="6.5" fill={soft} fillOpacity=".14" />),
        )}
      </g>
    ),
    vial: (
      <g {...stroke}>
        <rect x="46" y="18" width="28" height="12" rx="3" fill={soft} fillOpacity=".75" />
        <rect x="50" y="30" width="20" height="8" fill={paper} />
        <path d="M44 38h32v54a8 8 0 0 1-8 8H52a8 8 0 0 1-8-8z" fill={paper} />
        <rect x="44" y="58" width="32" height="22" fill={soft} fillOpacity=".14" />
      </g>
    ),
    ampoule: (
      <g {...stroke}>
        <path d="M55 16c3-4 7-4 10 0v14c0 4-3 7-5 8 7 3 11 8 11 15v39a8 8 0 0 1-8 8H57a8 8 0 0 1-8-8V53c0-7 4-12 11-15-2-1-5-4-5-8z" fill={paper} />
        <path d="M54 34h12" />
        <rect x="49" y="64" width="22" height="18" fill={soft} fillOpacity=".14" />
      </g>
    ),
    infusion: (
      <g {...stroke}>
        <circle cx="60" cy="16" r="5" fill="none" />
        <path d="M40 24h40v58a10 10 0 0 1-10 10H50a10 10 0 0 1-10-10z" fill={paper} />
        <path d="M40 54h40v28a10 10 0 0 1-10 10H50a10 10 0 0 1-10-10z" fill={soft} fillOpacity=".16" />
        <path d="M68 34h8M70 42h6M68 50h8" />
        <path d="M55 92h10v10H55zM60 102v8" fill={paper} />
      </g>
    ),
    syringe: (
      <g {...stroke} transform="rotate(-38 60 60)">
        <path d="M18 60h12M24 52v16" />
        <rect x="30" y="52" width="52" height="16" rx="3" fill={paper} />
        <rect x="56" y="52" width="26" height="16" fill={soft} fillOpacity=".16" />
        <path d="M82 56h8v8h-8M90 60h20" />
        <path d="M40 52v5M48 52v5M56 52v5M64 52v5M72 52v5" />
      </g>
    ),
    device: (
      <g {...stroke}>
        <path d="M22 44l38-16 38 16v42L60 102 22 86z" fill={paper} />
        <path d="M22 44l38 16 38-16M60 60v42" />
        <path d="M37 64v12M31 70h12" strokeWidth="3" />
        <path d="M60 60l38-16v42L60 102z" fill={soft} fillOpacity=".12" />
      </g>
    ),
    jar: (
      <g {...stroke}>
        <rect x="38" y="20" width="44" height="16" rx="4" fill={soft} fillOpacity=".75" />
        <path d="M36 36h48c4 4 6 8 6 14v42a8 8 0 0 1-8 8H38a8 8 0 0 1-8-8V50c0-6 2-10 6-14z" fill={paper} />
        <rect x="30" y="56" width="60" height="26" fill={soft} fillOpacity=".16" />
      </g>
    ),
    sachet: (
      <g {...stroke}>
        <path d="M30 24l5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4v72l-5-4-5 4-5-4-5 4-5-4-5 4-5-4-5 4-5-4-5 4-5-4-5 4z" fill={paper} />
        <circle cx="60" cy="58" r="14" fill={soft} fillOpacity=".16" />
        <path d="M60 51v14M53 58h14" />
      </g>
    ),
  };

  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      {art[form]}
    </svg>
  );
}
