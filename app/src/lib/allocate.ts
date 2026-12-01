// IGOR's allocator: chemical storage as register allocation.
//   bottles      = virtual registers (values to keep somewhere)
//   incompatible = interference (two values that may not share a register)
//   storage unit = physical register (with a capacity and a type)
//   spill        = a bottle that cannot be placed safely; IGOR says why
// Strategy: greedy, DSatur-style ordering (most constrained group first), run over several
// seeded group orders and two packing preferences. The best run wins: fewest spilled
// bottles, then fewest bottles outside their preferred unit type (acids in the corrosives
// cabinet, not on a shelf), then fewest moves, then fewest units used. Every run respects
// the safety rules, so the search only changes how good the plan is, never whether it is safe.

import { GROUP_INFO, UNIT_TYPES, UNIT_TYPE_LABEL, incompatible, unitAllows, type Group, type UnitType } from "./groups";
import type { Bottle, Plan, Spill, Unit } from "./types";

const SAME_LOCATION = (a?: string, b?: string) =>
  !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Preference = "pack" | "isolate";

interface Run {
  assignment: Map<string, string>;
  spills: Spill[];
  trace: string[];
}

function runOnce(order: Group[], byGroup: Map<Group, Bottle[]>, units: Unit[], pref: Preference): Run {
  const groupsIn = new Map<string, Set<Group>>(units.map((u) => [u.id, new Set()]));
  const used = new Map<string, number>(units.map((u) => [u.id, 0]));
  // Names of chemicals in each unit, and whether a "store alone" chemical is there.
  const namesIn = new Map<string, Set<string>>(units.map((u) => [u.id, new Set()]));
  const soloIn = new Map<string, boolean>(units.map((u) => [u.id, false]));
  // Groups that some bottle already in the unit must be kept away from (per-chemical rules).
  const avoidIn = new Map<string, Set<Group>>(units.map((u) => [u.id, new Set()]));
  const assignment = new Map<string, string>();
  const spills: Spill[] = [];
  const trace: string[] = [];

  for (const g of order) {
    const bottles = byGroup.get(g) ?? [];
    for (const b of bottles) {
      const allowedUnits = units.filter((u) => unitAllows(g, u.type, !!u.metal));
      const soloOk = (u: Unit) => {
        const names = namesIn.get(u.id)!;
        const onlyMe = [...names].every((n) => n === b.name);
        if (b.avoid?.some((h) => groupsIn.get(u.id)!.has(h))) return false;
        if (avoidIn.get(u.id)!.has(g)) return false;
        return b.solo ? onlyMe : !soloIn.get(u.id) || onlyMe;
      };
      const candidates = allowedUnits.filter(
        (u) => used.get(u.id)! < u.capacity && ![...groupsIn.get(u.id)!].some((h) => incompatible(g, h)) && soloOk(u),
      );
      if (candidates.length === 0) {
        const spill = explainSpill(b, g, allowedUnits, groupsIn, used, soloOk);
        spills.push(spill);
        trace.push(`spill  ${b.name} [${g}]  ${spill.detail}`);
        continue;
      }
      let best = candidates[0];
      let bestScore = -Infinity;
      for (const u of candidates) {
        const set = groupsIn.get(u.id)!;
        const same = set.has(g) ? 1 : 0;
        const empty = set.size === 0 ? 1 : 0;
        const here = SAME_LOCATION(b.current, u.name) ? 1 : 0;
        const preferred = GROUP_INFO[g].allowed[0] === u.type ? 1 : 0;
        const score =
          same * 16 + preferred * 8 + here * 4 + (pref === "pack" ? 1 - empty : empty) * 2;
        if (score > bestScore) {
          bestScore = score;
          best = u;
        }
      }
      groupsIn.get(best.id)!.add(g);
      namesIn.get(best.id)!.add(b.name);
      if (b.solo) soloIn.set(best.id, true);
      b.avoid?.forEach((h) => avoidIn.get(best.id)!.add(h));
      used.set(best.id, used.get(best.id)! + 1);
      assignment.set(b.id, best.id);
      trace.push(`alloc  ${b.name} [${g}]  -> ${best.name}`);
    }
  }
  return { assignment, spills, trace };
}

function explainSpill(
  b: Bottle,
  g: Group,
  allowedUnits: Unit[],
  groupsIn: Map<string, Set<Group>>,
  used: Map<string, number>,
  soloOk: (u: Unit) => boolean,
): Spill {
  const info = GROUP_INFO[g];
  if (allowedUnits.length === 0) {
    const types = info.allowed.map((t) => UNIT_TYPE_LABEL[t].toLowerCase());
    const detail = info.noMetal && info.allowed.includes("shelf")
      ? `No ${types.join(" or non-metal ")} in your list. Add one.`
      : `No ${types.join(" or ")} in your list. Add one.`;
    return { bottleId: b.id, reason: "no-unit-type", detail, blockers: [] };
  }
  const blockers = new Set<Group>();
  let compatibleButFull = false;
  for (const u of allowedUnits) {
    const clash = [...groupsIn.get(u.id)!].filter((h) => incompatible(g, h));
    clash.forEach((h) => blockers.add(h));
    if (clash.length === 0 && soloOk(u) && used.get(u.id)! >= u.capacity) compatibleButFull = true;
  }
  if (blockers.size === 0 && !compatibleButFull) {
    return {
      bottleId: b.id,
      reason: "conflict",
      detail: b.solo
        ? `${b.name} must be stored by itself, and every allowed unit is taken. Free up one ${info.allowed.map((t) => UNIT_TYPE_LABEL[t].toLowerCase()).join(" or ")}.`
        : `Every allowed unit holds a chemical that must be stored by itself. Add one more ${info.allowed.map((t) => UNIT_TYPE_LABEL[t].toLowerCase()).join(" or ")}.`,
      blockers: [],
    };
  }
  if (compatibleButFull) {
    return {
      bottleId: b.id,
      reason: "full",
      detail: `Every safe unit for ${info.label.toLowerCase()}s is full. Add space or reduce stock.`,
      blockers: [...blockers],
    };
  }
  return {
    bottleId: b.id,
    reason: "conflict",
    detail: `Every allowed unit already holds an incompatible group (${[...blockers].join(", ")}). Add one more ${info.allowed
      .map((t) => UNIT_TYPE_LABEL[t].toLowerCase())
      .join(" or ")}.`,
    blockers: [...blockers],
  };
}

type Score = [spilled: number, notPreferred: number, moves: number, unitsUsed: number];

function score(run: Run, bottles: Map<string, Bottle>, units: Map<string, Unit>): Score {
  let notPreferred = 0;
  let moves = 0;
  for (const [bid, uid] of run.assignment) {
    const b = bottles.get(bid)!;
    if (GROUP_INFO[b.group!].allowed[0] !== units.get(uid)!.type) notPreferred++;
    if (b.current && !SAME_LOCATION(b.current, units.get(uid)!.name)) moves++;
  }
  const unitsUsed = new Set(run.assignment.values()).size;
  return [run.spills.length, notPreferred, moves, unitsUsed];
}

const less = (a: number[], b: number[]) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
};

export interface AllocateOptions {
  /** Number of extra seeded group orders to try. */
  restarts?: number;
  seed?: number;
}

export function allocate(bottles: Bottle[], units: Unit[], opts: AllocateOptions = {}): Plan {
  const restarts = opts.restarts ?? 300;
  const rand = mulberry32(opts.seed ?? 42);
  const fixedSpills: Spill[] = [];
  const fixedTrace: string[] = [];
  const byGroup = new Map<Group, Bottle[]>();

  for (const b of bottles) {
    if (b.group === null) {
      const s: Spill = { bottleId: b.id, reason: "unclassified", detail: "Choose a storage group first.", blockers: [] };
      fixedSpills.push(s);
      fixedTrace.push(`spill  ${b.name} [??]  ${s.detail}`);
    } else if (GROUP_INFO[b.group].allowed.length === 0) {
      const s: Spill = { bottleId: b.id, reason: "never-store", detail: GROUP_INFO[b.group].storage + ".", blockers: [] };
      fixedSpills.push(s);
      fixedTrace.push(`spill  ${b.name} [${b.group}]  ${s.detail}`);
    } else {
      if (!byGroup.has(b.group)) byGroup.set(b.group, []);
      byGroup.get(b.group)!.push(b);
    }
  }
  // Bottles that already sit somewhere go first inside their group, so they keep their spot.
  for (const list of byGroup.values()) list.sort((a, b) => (a.current ? 0 : 1) - (b.current ? 0 : 1));

  const present = [...byGroup.keys()];
  const allowedCount = (g: Group) => units.filter((u) => unitAllows(g, u.type, !!u.metal)).length;
  const degree = (g: Group) => present.filter((h) => incompatible(g, h)).length;
  const base = [...present].sort(
    (a, b) =>
      allowedCount(a) - allowedCount(b) ||
      degree(b) - degree(a) ||
      byGroup.get(b)!.length - byGroup.get(a)!.length ||
      a.localeCompare(b),
  );

  const orders: Group[][] = [base];
  for (let i = 0; i < restarts; i++) {
    const o = [...base];
    for (let j = o.length - 1; j > 0; j--) {
      const k = Math.floor(rand() * (j + 1));
      [o[j], o[k]] = [o[k], o[j]];
    }
    orders.push(o);
  }

  const bottleMap = new Map(bottles.map((b) => [b.id, b]));
  const unitMap = new Map(units.map((u) => [u.id, u]));
  let best: Run | null = null;
  let bestScore: Score = [Infinity, Infinity, Infinity, Infinity];
  for (const order of orders) {
    for (const pref of ["pack", "isolate"] as Preference[]) {
      const run = runOnce(order, byGroup, units, pref);
      const s = score(run, bottleMap, unitMap);
      if (less(s, bestScore)) {
        best = run;
        bestScore = s;
      }
    }
  }
  best ??= { assignment: new Map(), spills: [], trace: [] };

  const unitPlans = units.map((u) => ({ unitId: u.id, bottleIds: [] as string[] }));
  const idx = new Map(units.map((u, i) => [u.id, i]));
  for (const b of bottles) {
    const uid = best.assignment.get(b.id);
    if (uid) unitPlans[idx.get(uid)!].bottleIds.push(b.id);
  }
  return {
    units: unitPlans,
    spills: [...fixedSpills, ...best.spills],
    moves: Number.isFinite(bestScore[2]) ? bestScore[2] : 0,
    trace: [...fixedTrace, ...best.trace],
  };
}

const FIXABLE = new Set(["conflict", "full", "no-unit-type"]);

/**
 * The teacher's next question after a spill: "what do I need to buy?"
 * Greedily adds one unit at a time (the type that removes the most spills) until every
 * storable bottle fits, or `max` units have been added.
 */
export function shoppingList(bottles: Bottle[], units: Unit[], max = 10): { type: UnitType; count: number }[] {
  const fixable = (p: Plan) => p.spills.filter((s) => FIXABLE.has(s.reason)).length;
  let current = [...units];
  let left = fixable(allocate(bottles, current, { restarts: 30 }));
  const added: UnitType[] = [];
  while (left > 0 && added.length < max) {
    let bestType: UnitType | null = null;
    let bestLeft = left;
    for (const type of UNIT_TYPES) {
      const trial = [...current, { id: `buy${added.length}-${type}`, name: `New ${type}`, type, capacity: 8 }];
      const n = fixable(allocate(bottles, trial, { restarts: 30 }));
      if (n < bestLeft) {
        bestLeft = n;
        bestType = type;
      }
    }
    if (!bestType) break;
    added.push(bestType);
    current = [...current, { id: `buy${added.length}`, name: `New ${bestType}`, type: bestType, capacity: 8 }];
    left = bestLeft;
  }
  if (left > 0) return [];
  return UNIT_TYPES.map((type) => ({ type, count: added.filter((t) => t === type).length })).filter((x) => x.count > 0);
}
