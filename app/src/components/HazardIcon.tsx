// Small inline symbols for the 3D room labels: GHS-style diamonds (white fill, red border, black
// symbol) for cabinet types, a neutral grey icon for open shelves, and a "metal" tag.
import type { ReactNode } from "react";
import type { UnitSymbol } from "../lib/unitLabel";

const DIAMOND = "50,4 96,50 50,96 4,50";

function Diamond({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg className="ghs" viewBox="0 0 100 100" role="img" aria-label={label}>
      <title>{label}</title>
      <polygon points={DIAMOND} fill="#fff" stroke="#e3001b" strokeWidth="9" strokeLinejoin="miter" />
      <g fill="#000">{children}</g>
    </svg>
  );
}

export function UnitSymbolIcon({ symbol }: { symbol: UnitSymbol }) {
  switch (symbol.kind) {
    case "GHS02":
      // Flame over a bar.
      return (
        <Diamond label={symbol.label}>
          <path d="M51 20c3 10 13 15 13 29 0 4-1 7-3 9 0-6-3-9-6-11 1 6-2 10-5 12-2-4-6-5-6-11-4 4-6 8-6 12-3-3-5-7-5-12 0-13 15-17 18-28z" />
          <rect x="30" y="66" width="40" height="6" />
        </Diamond>
      );
    case "GHS05":
      // Simplified for small sizes: two tubes tipped toward the middle, one drop under each,
      // a slab under each with a bite eaten out of it, and the base bar.
      return (
        <Diamond label={symbol.label}>
          <path d="M22 26l20 6" stroke="#000" strokeWidth="9" strokeLinecap="round" />
          <path d="M78 26l-20 6" stroke="#000" strokeWidth="9" strokeLinecap="round" />
          <path d="M43 40l4 9a4 4 0 1 1-8 0z" />
          <path d="M57 40l4 9a4 4 0 1 1-8 0z" />
          <path d="M24 58h22v12H36l-3-5-3 5h-6z" />
          <path d="M54 58h22v12h-6l-3-5-3 5H54z" />
          <rect x="22" y="74" width="56" height="6" />
        </Diamond>
      );
    case "shelf":
      return (
        <svg className="shelf-icon" viewBox="0 0 20 20" role="img" aria-label={symbol.label}>
          <title>{symbol.label}</title>
          <path d="M3 2v16M17 2v16M3 7h14M3 12.5h14M3 18h14" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case "metal":
      return (
        <span className="metal-tag" role="img" aria-label={symbol.label} title={symbol.label}>
          metal
        </span>
      );
    case "explosive":
      return (
        <span className="explosive-tag" role="img" aria-label={symbol.label} title={symbol.label}>
          explosive
        </span>
      );
  }
}
