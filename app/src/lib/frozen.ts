// Explosive spots, for the plan and print views. The replay (moves.ts) freezes any spot that holds
// an explosive: nothing starts or ends there. The plan must say the same, so it never tells the
// teacher to open that spot. frozenSpots repeats the replay's rule; frozen.test.ts pins them equal.
import { NONE, spotFor } from "./moves";
import type { Bottle, Plan, Unit } from "./types";

/** Spots holding an EX bottle. Same rule as buildSequence in moves.ts. */
export function frozenSpots(bottles: Bottle[], units: Unit[]): Set<string> {
  const frozen = new Set<string>();
  for (const b of bottles) {
    const spot = spotFor(b, units);
    if (b.group === "EX" && spot !== NONE) frozen.add(spot);
  }
  return frozen;
}

export const frozenUnitWarning = (name: string) => `Do not open or move anything in ${name}. It holds an explosive. Call hazmat.`;
export const heldLine = (name: string) => `Do not move. ${name} holds an explosive. Call hazmat.`;
export const FROZEN_SPILL_DETAIL = "Do not move it. Call hazmat.";

/** A placed bottle the plan would move into or out of a frozen spot. It stays where it is. */
export interface Held {
  bottleId: string;
  /** The frozen spot that holds it back: its current spot if frozen, else the planned unit. */
  frozenSpot: string;
}

/** Placed bottles whose current spot or planned unit is frozen, in plan order. */
export function heldBottles(bottles: Bottle[], units: Unit[], plan: Plan, frozen: Set<string>): Held[] {
  const byId = new Map(bottles.map((b) => [b.id, b]));
  const held: Held[] = [];
  for (const p of plan.units)
    for (const id of p.bottleIds) {
      const spot = spotFor(byId.get(id)!, units);
      if (frozen.has(spot)) held.push({ bottleId: id, frozenSpot: spot });
      else if (frozen.has(p.unitId)) held.push({ bottleId: id, frozenSpot: p.unitId });
    }
  return held;
}

/** Display name of a spot: the unit's name, or the location text a bottle there was typed with. */
export function spotLabel(spot: string, bottles: Bottle[], units: Unit[]): string {
  const unit = units.find((u) => u.id === spot);
  if (unit) return unit.name;
  const b = bottles.find((x) => x.current?.trim() && spotFor(x, units) === spot);
  return b ? b.current!.trim() : spot;
}

export interface HeldItem {
  key: string;
  name: string;
  group: Bottle["group"];
  n: number;
  /** The frozen spot's name, for "Do not move. <name> holds an explosive." */
  frozenName: string;
  /** Where the bottle sits today, only when that spot is not frozen. */
  now?: string;
}

/** Held bottles grouped by chemical, frozen spot, and current spot. */
export function heldItems(held: Held[], bottles: Bottle[], units: Unit[], frozen: Set<string>): HeldItem[] {
  const byId = new Map(bottles.map((b) => [b.id, b]));
  const m = new Map<string, HeldItem>();
  for (const h of held) {
    const b = byId.get(h.bottleId)!;
    const spot = spotFor(b, units);
    const now = frozen.has(spot) || spot === NONE ? undefined : spotLabel(spot, bottles, units);
    const key = `${b.name}|${h.frozenSpot}|${now ?? ""}`;
    const e = m.get(key) ?? { key, name: b.name, group: b.group, n: 0, frozenName: spotLabel(h.frozenSpot, bottles, units), now };
    e.n++;
    m.set(key, e);
  }
  return [...m.values()];
}

/** A spilled bottle in a frozen spot must not be moved, so its advice is hazmat only. Explosives keep their own line. */
export function spillDetail(detail: string, b: Bottle, units: Unit[], frozen: Set<string>): string {
  return b.group !== "EX" && frozen.has(spotFor(b, units)) ? FROZEN_SPILL_DETAIL : detail;
}

/**
 * Trace lines "alloc  <name> [<group>]  -> <unit>" for a held bottle. The trace names bottles, not ids,
 * so a same-named bottle going to the same unit from a free spot is flagged too (when unsure, flag).
 */
export function heldTraceLine(line: string, held: Held[], bottles: Bottle[], units: Unit[], plan: Plan): boolean {
  const m = /^alloc {2}(.+) \[[^\]]+\] {2}-> (.+)$/.exec(line);
  if (!m) return false;
  const byId = new Map(bottles.map((b) => [b.id, b]));
  const unitOf = new Map<string, string>();
  for (const p of plan.units) for (const id of p.bottleIds) unitOf.set(id, units.find((u) => u.id === p.unitId)?.name ?? "");
  return held.some((h) => byId.get(h.bottleId)!.name === m[1] && unitOf.get(h.bottleId) === m[2]);
}

/** Placed bottles that change spot, leaving out every move that starts or ends at a frozen spot. */
export function countMoves(bottles: Bottle[], units: Unit[], plan: Plan, frozen: Set<string>): number {
  const byId = new Map(bottles.map((b) => [b.id, b]));
  let n = 0;
  for (const p of plan.units)
    for (const id of p.bottleIds) {
      const b = byId.get(id)!;
      const spot = spotFor(b, units);
      if (b.current?.trim() && spot !== p.unitId && !frozen.has(spot) && !frozen.has(p.unitId)) n++;
    }
  return n;
}
