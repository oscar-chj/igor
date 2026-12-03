// What the 3D room's label shows after a unit's name: the GHS pictogram for its unit type, or a
// neutral shelf icon (GHS has no pictogram for general storage), plus a tag for metal shelves.
import { UNIT_TYPE_LABEL } from "./groups";
import type { Unit } from "./types";

export type SymbolKind = "GHS02" | "GHS05" | "shelf" | "metal" | "explosive";

export interface UnitSymbol {
  kind: SymbolKind;
  /** Accessible name of the symbol. */
  label: string;
}

export function unitSymbols(unit: Pick<Unit, "type" | "metal">): UnitSymbol[] {
  switch (unit.type) {
    case "flammables":
      return [{ kind: "GHS02", label: UNIT_TYPE_LABEL.flammables }];
    case "corrosives":
      return [{ kind: "GHS05", label: UNIT_TYPE_LABEL.corrosives }];
    case "shelf": {
      const out: UnitSymbol[] = [{ kind: "shelf", label: UNIT_TYPE_LABEL.shelf }];
      // Acids are not stored on metal shelving.
      if (unit.metal) out.push({ kind: "metal", label: "metal, no acids" });
      return out;
    }
  }
}

/**
 * Adds an "explosive" tag after the other symbols when the unit, or the bench, holds an explosive.
 */
export function withFrozen(symbols: UnitSymbol[], frozen: boolean): UnitSymbol[] {
  return frozen ? [...symbols, { kind: "explosive", label: "explosive" }] : symbols;
}

/**
 * Name read out for a label: "Shelf A, open shelf". A symbol whose meaning the name already
 * carries ("Flammables cabinet") is not repeated.
 */
export function labelName(name: string, symbols: UnitSymbol[]): string {
  const lower = name.toLowerCase();
  const extra = symbols.map((s) => s.label.toLowerCase()).filter((l) => !lower.includes(l));
  return [name, ...extra].join(", ");
}
