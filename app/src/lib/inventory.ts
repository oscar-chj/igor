// Parses the pasted inventory and matches each line to the bundled, hand-checked dataset.
import data from "../data/chemicals.json";
import type { Group } from "./groups";
import type { Bottle, Chemical } from "./types";

export const CHEMICALS: Chemical[] = (data as { chemicals: Chemical[] }).chemicals;
export const DATASET_DATE: string = (data as { generated: string }).generated;

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/\(\s*(aq|s|l|solid|liquid|solution)\s*\)/g, " ")
    .replace(/\b\d+(\.\d+)?\s*(m|n|%|mol\/l)(?![a-z])/g, " ")
    .replace(/\b(conc(entrated)?|dilute|dil|glacial|solution|soln|reagent|acs|lab grade|anhydrous|crystals?|powder|pellets?|granules?)\b\.?/g, " ")
    .replace(/[^a-z0-9()]+/g, " ")
    .replace(/\(\s*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const INDEX = new Map<string, Chemical>();
for (const c of CHEMICALS) {
  for (const key of [c.name, c.pubchemTitle, c.cas, ...c.aliases]) {
    const k = normalize(key);
    if (k && !INDEX.has(k)) INDEX.set(k, c);
  }
}
// Keep the CAS number exact as well, since normalize() keeps digits and spaces.
for (const c of CHEMICALS) INDEX.set(c.cas, c);

export function findChemical(name: string): Chemical | undefined {
  const raw = name.trim();
  if (INDEX.has(raw)) return INDEX.get(raw);
  return INDEX.get(normalize(raw));
}

export interface InventoryRow {
  line: number;
  name: string;
  location?: string;
  count: number;
  chemical?: Chemical;
}

function splitCsv(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if ((ch === "," || ch === "\t" || ch === ";") && !quoted) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/** Each line: name[, location][, count]. A header line starting with "name" is skipped. */
export function parseInventory(text: string): InventoryRow[] {
  const rows: InventoryRow[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim() || line.trim().startsWith("#")) return;
    const [name, location, countText] = splitCsv(line);
    if (!name || /^(name|chemical)$/i.test(name)) return;
    const count = Math.max(1, Math.min(50, Number.parseInt(countText ?? "1", 10) || 1));
    rows.push({ line: i + 1, name, location: location || undefined, count, chemical: findChemical(name) });
  });
  return rows;
}

/** Expands rows into bottles. `overrides` holds groups the user chose for unknown chemicals. */
export function toBottles(rows: InventoryRow[], overrides: Record<string, Group>): Bottle[] {
  const bottles: Bottle[] = [];
  for (const r of rows) {
    const group = r.chemical?.group ?? overrides[normalize(r.name)] ?? null;
    const name = r.chemical?.name ?? r.name;
    for (let i = 0; i < r.count; i++) {
      bottles.push({ id: `L${r.line}-${i}`, name, group, solo: r.chemical?.solo, avoid: r.chemical?.avoid, note: r.chemical?.note, current: r.location });
    }
  }
  return bottles;
}
