// The move replay: today's layout to IGOR's plan, one move at a time.
// Every frame is checked with the rules the allocator uses. A move is accepted only if it adds
// no problem at its destination, so the number of problems in the layout never rises.
// When two moves tie on problem reduction, the one leaving the previous step's source goes first,
// so one cabinet is emptied before the next is opened. Remaining ties keep plan order.
// Spilled and unplaced bottles stay where they are. A spot that holds an explosive is frozen:
// nothing starts or ends there.
import { UNIT_TYPE_LABEL, hazard, incompatible, unitAllows, type Group } from "./groups";
import type { Bottle, Plan, Unit } from "./types";

/** A spot is a unit id, `off:<location text>`, or NONE for a bottle with no location. */
export const NONE = "none";

export function offSpot(text: string): string {
  return `off:${text.trim().toLowerCase()}`;
}

/** Location text matches a unit by name, ignoring case and surrounding spaces. Two units with one name are ambiguous. */
export function duplicateUnitName(units: Unit[]): string | null {
  const seen = new Set<string>();
  for (const u of units) {
    const key = u.name.trim().toLowerCase();
    if (seen.has(key)) return u.name.trim();
    seen.add(key);
  }
  return null;
}

/** The spot a bottle occupies today. */
export function spotFor(b: Bottle, units: Unit[]): string {
  const text = b.current?.trim();
  if (!text) return NONE;
  const key = text.toLowerCase();
  const unit = units.find((u) => u.name.trim().toLowerCase() === key);
  return unit ? unit.id : offSpot(text);
}

/** Two bottles that may not share a spot. An unclassified bottle is kept apart from everything. */
function clash(a: Bottle, b: Bottle): boolean {
  if (a.group === null || b.group === null) return true;
  if (incompatible(a.group, b.group)) return true;
  if ((a.solo || b.solo) && a.name !== b.name) return true;
  return !!(a.avoid?.includes(b.group) || b.avoid?.includes(a.group));
}

/**
 * Number of problems at one spot, counted per pair of bottles, per explosive, per bottle the
 * unit type does not allow, and per bottle beyond capacity. Zero means the spot is safe as it stands.
 * Off-map spots have no unit, so only pairs and explosives count there.
 */
export function violationsIn(spot: string, occupants: Bottle[], units: Unit[]): number {
  if (spot === NONE || occupants.length === 0) return 0;
  let n = 0;
  for (let i = 0; i < occupants.length; i++)
    for (let j = i + 1; j < occupants.length; j++) if (clash(occupants[i], occupants[j])) n++;
  if (occupants.some((b) => b.group === "EX")) n++;
  const unit = units.find((u) => u.id === spot);
  if (!unit) return n;
  for (const b of occupants) if (b.group && !unitAllows(b.group, unit.type, !!unit.metal)) n++;
  return n + Math.max(0, occupants.length - unit.capacity);
}

/** "1 problem", "3 problems". */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "a flammables cabinet", "an open shelf". The article follows the first letter of the label. */
function typePhrase(type: Unit["type"]): string {
  const label = UNIT_TYPE_LABEL[type].toLowerCase();
  return `${/^[aeiou]/.test(label) ? "an" : "a"} ${label}`;
}

/** Problem line for one pair: "A and B. Reason." The cabinet name is added in front by the caller. */
function pairReason(a: Bottle, b: Bottle): string {
  if (a.group === null || b.group === null) {
    const unknown = a.group === null ? a : b;
    return `${unknown.name}. It has no group yet, so choose one before it shares a spot.`;
  }
  if (incompatible(a.group, b.group)) return `${a.name} and ${b.name}. ${hazard(a.group, b.group)}`;
  if ((a.solo || b.solo) && a.name !== b.name) {
    const solo = a.solo ? a : b;
    return `${a.name} and ${b.name}. ${solo.name} must be stored by itself.`;
  }
  return `${a.name} and ${b.name}. They must be kept apart.`;
}

/** Plain-language lines for each problem at one spot. Used under the map and in the summary. */
export function describeSpot(spot: string, occupants: Bottle[], units: Unit[]): string[] {
  if (spot === NONE || occupants.length === 0) return [];
  const lines: string[] = [];
  for (let i = 0; i < occupants.length; i++)
    for (let j = i + 1; j < occupants.length; j++)
      if (clash(occupants[i], occupants[j])) lines.push(pairReason(occupants[i], occupants[j]));
  for (const b of occupants) if (b.group === "EX") lines.push(`${b.name} is an explosive. Do not move it. Call hazmat.`);
  const unit = units.find((u) => u.id === spot);
  if (unit) {
    for (const b of occupants)
      if (b.group && !unitAllows(b.group, unit.type, !!unit.metal))
        lines.push(`${b.name}. It does not belong in ${typePhrase(unit.type)}.`);
    if (occupants.length > unit.capacity)
      lines.push(`${plural(occupants.length, "bottle")}. The capacity is ${unit.capacity}.`);
  }
  return [...new Set(lines)];
}

/**
 * Reason lines summed over the given spots, in the layout `at` (each bottle's spot).
 * This is the count the UI shows. It equals the number of lines in the "Problems on this layout" list.
 */
export function reasonCount(spots: Iterable<string>, bottles: Bottle[], units: Unit[], at: Map<string, string>): number {
  let n = 0;
  for (const spot of new Set(spots)) {
    const occupants = bottles.filter((b) => at.get(b.id) === spot);
    n += describeSpot(spot, occupants, units).length;
  }
  return n;
}

export interface Step {
  /** 1-based, like a move number in a chess score. */
  n: number;
  bottleId: string;
  name: string;
  group: Group | null;
  from: string;
  to: string;
  kind: "move" | "shelve";
  /** Problems in the whole layout after this step. */
  problemsAfter: number;
}

export type BlockKind = "frozen" | "waits" | "other";

export interface Blocked {
  bottleId: string;
  name: string;
  /** Sentence case, no bottle name. The UI puts the name in front. */
  reason: string;
  /** Which group the UI lists it under. */
  kind: BlockKind;
}

export interface Frame {
  at: Map<string, string>;
  problems: number;
  problemSpots: Set<string>;
}

export interface Sequence {
  /** Set when two units share a name. The replay does not run in that case. */
  duplicate: string | null;
  labels: Map<string, string>;
  frozen: Set<string>;
  /** frames[0] is today as typed. frames[n] is the layout after step n. */
  frames: Frame[];
  steps: Step[];
  blocked: Blocked[];
}

/**
 * Builds the replay. Each step takes the pending move that reduces the problem count most,
 * among moves that add no problem at their destination. When two moves tie on that count, the one
 * whose source is the previous step's source goes first, so a cabinet is emptied before the next
 * one is opened. Any remaining tie goes to plan order.
 * Moves that never pass that test are blocked, and each blocked bottle stays where it is.
 */
export function buildSequence(bottles: Bottle[], units: Unit[], plan: Plan): Sequence {
  const labels = new Map<string, string>([[NONE, "no location today"]]);
  for (const u of units) labels.set(u.id, u.name);
  const at = new Map<string, string>();
  for (const b of bottles) {
    const spot = spotFor(b, units);
    at.set(b.id, spot);
    if (!labels.has(spot)) labels.set(spot, b.current!.trim());
  }
  const labelOf = (spot: string) => labels.get(spot) ?? spot;

  const dup = duplicateUnitName(units);
  if (dup) return { duplicate: dup, labels, frozen: new Set(), frames: [], steps: [], blocked: [] };

  const byId = new Map(bottles.map((b) => [b.id, b]));
  const frozen = new Set<string>();
  for (const b of bottles) {
    const spot = at.get(b.id)!;
    if (b.group === "EX" && spot !== NONE) frozen.add(spot);
  }

  const state = new Map(at);
  const occupants = (spot: string) => bottles.filter((b) => state.get(b.id) === spot);
  const spotProblems = (spot: string) => violationsIn(spot, occupants(spot), units);
  const snapshot = (): Frame => {
    let problems = 0;
    const problemSpots = new Set<string>();
    for (const spot of new Set(state.values())) {
      const n = spotProblems(spot);
      if (n > 0) {
        problems += n;
        problemSpots.add(spot);
      }
    }
    return { at: new Map(state), problems, problemSpots };
  };

  const pending: { bottleId: string; to: string }[] = [];
  for (const p of plan.units)
    for (const id of p.bottleIds) if (at.get(id) !== p.unitId) pending.push({ bottleId: id, to: p.unitId });

  const frames: Frame[] = [snapshot()];
  const steps: Step[] = [];
  for (;;) {
    const prevFrom = steps.length > 0 ? steps[steps.length - 1].from : null;
    let pick = -1;
    let pickDelta = Infinity;
    let pickFrom = "";
    for (let i = 0; i < pending.length; i++) {
      const { bottleId, to } = pending[i];
      const from = state.get(bottleId)!;
      if (frozen.has(from) || frozen.has(to)) continue;
      const toBefore = spotProblems(to);
      const fromBefore = spotProblems(from);
      state.set(bottleId, to);
      const toAfter = spotProblems(to);
      const fromAfter = spotProblems(from);
      state.set(bottleId, from);
      if (toAfter > toBefore) continue;
      const delta = toAfter - toBefore + (fromAfter - fromBefore);
      const tieToPrevious = delta === pickDelta && from === prevFrom && pickFrom !== prevFrom;
      if (delta < pickDelta || tieToPrevious) {
        pick = i;
        pickDelta = delta;
        pickFrom = from;
      }
    }
    if (pick < 0) break;

    const [{ bottleId, to }] = pending.splice(pick, 1);
    const b = byId.get(bottleId)!;
    const from = state.get(bottleId)!;
    state.set(bottleId, to);
    const frame = snapshot();
    frames.push(frame);
    steps.push({
      n: steps.length + 1,
      bottleId,
      name: b.name,
      group: b.group,
      from,
      to,
      kind: from === NONE ? "shelve" : "move",
      problemsAfter: frame.problems,
    });
  }

  const pendingIds = new Set(pending.map((p) => p.bottleId));
  const reasonFor = (bottleId: string, to: string): { kind: BlockKind; reason: string } => {
    const b = byId.get(bottleId)!;
    const from = state.get(bottleId)!;
    const fixed = [from, to].find((spot) => frozen.has(spot));
    if (fixed)
      return { kind: "frozen", reason: `Do not open or move anything in ${labelOf(fixed)}. It holds an explosive. Call hazmat.` };
    const unit = units.find((u) => u.id === to)!;
    if (!b.group || !unitAllows(b.group, unit.type, !!unit.metal))
      return { kind: "other", reason: `It cannot go in ${unit.name}. Add a unit of the right type.` };
    const others = occupants(to).filter((x) => x.id !== bottleId);
    if (others.length >= unit.capacity) return { kind: "other", reason: `${unit.name} is full. Add space or reduce stock.` };
    const clashing = others.filter((x) => clash(b, x));
    if (clashing.length === 0) return { kind: "other", reason: `It is not safe in ${unit.name} right now. Leave it where it is.` };
    const names = [...new Set(clashing.map((x) => x.name))].join(", ");
    const many = new Set(clashing.map((x) => x.name)).size > 1;
    if (clashing.some((x) => pendingIds.has(x.id)))
      return {
        kind: "waits",
        reason: `It waits on ${names}, which ${many ? "are" : "is"} still on ${unit.name}. Fix the blocker first.`,
      };
    if (clashing.some((x) => x.group === null))
      return { kind: "other", reason: `An unclassified bottle is on ${unit.name}. Choose its group first.` };
    return { kind: "other", reason: `${names} ${many ? "are" : "is"} on ${unit.name}. Leave all of them where they are.` };
  };
  const blocked: Blocked[] = pending.map((p) => {
    const { kind, reason } = reasonFor(p.bottleId, p.to);
    return { bottleId: p.bottleId, name: byId.get(p.bottleId)!.name, reason, kind };
  });

  return { duplicate: null, labels, frozen, frames, steps, blocked };
}

/**
 * Autoplay rule: run every step, then end. The problem list under the room updates on each frame,
 * so the teacher still sees every problem. Stopping before each problem step made Play look broken,
 * because in a messy room nearly every step starts or ends at a spot with a problem.
 * No step touches a frozen (explosive) spot; buildSequence never schedules one.
 */
export function autoplayAction(seq: Sequence, index: number): "step" | "end" {
  return index >= seq.steps.length ? "end" : "step";
}
