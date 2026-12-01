// Audits the stockroom as it stands today: which incompatible chemicals share a location.
import { GROUP_INFO, UNIT_TYPE_LABEL, hazard, incompatible, unitAllows, type Group } from "./groups";
import type { Bottle, Unit } from "./types";

export interface PairConflict {
  kind: "pair";
  location: string;
  a: { name: string; group: Group };
  b: { name: string; group: Group };
  hazard: string;
}

export interface PlacementConflict {
  kind: "placement";
  location: string;
  bottle: { name: string; group: Group };
  hazard: string;
}

export type Conflict = PairConflict | PlacementConflict;

export function audit(bottles: Bottle[], units: Unit[]): Conflict[] {
  const byLocation = new Map<string, Map<string, Group>>();
  const solo = new Set(bottles.filter((b) => b.solo).map((b) => b.name));
  const avoid = new Map(bottles.filter((b) => b.avoid?.length).map((b) => [b.name, b]));
  const display = new Map<string, string>();
  for (const b of bottles) {
    if (!b.current || b.group === null) continue;
    const key = b.current.trim().toLowerCase();
    display.set(key, b.current.trim());
    if (!byLocation.has(key)) byLocation.set(key, new Map());
    byLocation.get(key)!.set(b.name, b.group);
  }

  const out: Conflict[] = [];
  for (const [key, chems] of byLocation) {
    const location = display.get(key)!;
    const list = [...chems.entries()].sort(([a], [b]) => a.localeCompare(b));
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const [an, ag] = list[i];
        const [bn, bg] = list[j];
        if (incompatible(ag, bg)) {
          out.push({ kind: "pair", location, a: { name: an, group: ag }, b: { name: bn, group: bg }, hazard: hazard(ag, bg) });
        } else if (avoid.get(an)?.avoid?.includes(bg) || avoid.get(bn)?.avoid?.includes(ag)) {
          const who = avoid.get(an)?.avoid?.includes(bg) ? avoid.get(an)! : avoid.get(bn)!;
          out.push({ kind: "pair", location, a: { name: an, group: ag }, b: { name: bn, group: bg }, hazard: who.note ?? `${who.name} must be kept apart.` });
        } else if (solo.has(an) || solo.has(bn)) {
          const alone = solo.has(an) ? an : bn;
          out.push({ kind: "pair", location, a: { name: an, group: ag }, b: { name: bn, group: bg }, hazard: `${alone} must be stored by itself.` });
        }
      }
    }
    const unit = units.find((u) => u.name.trim().toLowerCase() === key);
    if (unit) {
      for (const [name, g] of list) {
        if (!unitAllows(g, unit.type, !!unit.metal)) {
          const where = GROUP_INFO[g].allowed.length ? GROUP_INFO[g].storage : "Do not store";
          out.push({
            kind: "placement",
            location,
            bottle: { name, group: g },
            hazard: `${GROUP_INFO[g].label} kept in: ${UNIT_TYPE_LABEL[unit.type].toLowerCase()}${unit.metal ? " (metal)" : ""}. Needs: ${where}.`,
          });
        }
      }
    }
  }
  return out;
}
