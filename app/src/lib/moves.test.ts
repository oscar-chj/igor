// Tests for the move replay. The replay must never show a layout with more problems than before,
// never move a bottle into a spot that gets worse, and never touch a frozen spot.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { allocate } from "./allocate";
import { DEMO_INVENTORY, DEMO_UNITS } from "./demo";
import { GROUPS, UNIT_TYPES, type Group } from "./groups";
import { parseInventory, toBottles } from "./inventory";
import { autoplayAction, buildSequence, describeSpot, duplicateUnitName, spotFor, violationsIn, NONE, offSpot, reasonCount } from "./moves";
import type { Bottle, Plan, Unit } from "./types";

const unit = (id: string, name: string, type: Unit["type"], capacity: number, metal = false): Unit => ({ id, name, type, capacity, metal });
const bottle = (id: string, name: string, group: Group | null, current?: string, extra: Partial<Bottle> = {}): Bottle => ({
  id,
  name,
  group,
  current,
  ...extra,
});
const planOf = (units: Unit[], placed: Record<string, string[]>): Plan => ({
  units: units.map((u) => ({ unitId: u.id, bottleIds: placed[u.id] ?? [] })),
  spills: [],
  moves: 0,
  trace: [],
});

describe("violationsIn: one bad state per rule", () => {
  const shelf = unit("s", "Shelf", "shelf", 4);

  it("flags an incompatible pair", () => {
    const bs = [bottle("a", "HCl", "IA"), bottle("b", "NaOH", "IB")];
    expect(violationsIn("s", bs, [shelf])).toBe(1);
  });

  it("flags a store-alone chemical beside a different chemical", () => {
    const bs = [bottle("a", "Sodium", "GN", undefined, { solo: true }), bottle("b", "Salt", "GN")];
    expect(violationsIn("s", bs, [shelf])).toBe(1);
  });

  it("flags an avoid pair, whichever way it points", () => {
    const bs = [bottle("a", "Sulfur", "FS", undefined, { avoid: ["GN"] }), bottle("b", "Sugar", "GN")];
    expect(violationsIn("s", bs, [shelf])).toBe(1);
  });

  it("flags a group the unit type does not allow", () => {
    expect(violationsIn("s", [bottle("a", "Acetone", "FL")], [shelf])).toBe(1);
  });

  it("flags an acid on a metal shelf", () => {
    const metal = unit("m", "Metal shelf", "shelf", 4, true);
    expect(violationsIn("m", [bottle("a", "HCl", "IA")], [metal])).toBe(1);
  });

  it("counts one problem per bottle beyond capacity", () => {
    const small = unit("s", "Small", "shelf", 1);
    const bs = [bottle("a", "Salt", "GN"), bottle("b", "Salt", "GN"), bottle("c", "Salt", "GN")];
    expect(violationsIn("s", bs, [small])).toBe(2);
  });

  it("flags an unclassified bottle that shares a spot with anything", () => {
    expect(violationsIn("s", [bottle("a", "Mystery", null), bottle("b", "Salt", "GN")], [shelf])).toBe(1);
  });

  it("flags a pair at an off-map location, which has no unit to check", () => {
    const bs = [bottle("a", "HCl", "IA", "Bench"), bottle("b", "NaOH", "IB", "Bench")];
    expect(violationsIn(offSpot("Bench"), bs, [shelf])).toBe(1);
  });

  it("flags an explosive wherever it sits", () => {
    expect(violationsIn(offSpot("Bench"), [bottle("a", "Picric acid", "EX", "Bench")], [shelf])).toBeGreaterThan(0);
  });

  it("counts two same-name bottles beside a base as two problems, not zero", () => {
    const bs = [bottle("a", "HCl", "IA"), bottle("b", "HCl", "IA"), bottle("c", "NaOH", "IB")];
    expect(violationsIn("s", bs, [shelf])).toBe(2);
  });

  it("finds nothing wrong with a safe pair", () => {
    expect(violationsIn("s", [bottle("a", "Salt", "GN"), bottle("b", "Sugar", "GN")], [shelf])).toBe(0);
  });
});

describe("spots and names", () => {
  it("matches location text to a unit name ignoring case and spaces", () => {
    const units = [unit("u1", "Shelf C", "shelf", 4)];
    expect(spotFor(bottle("a", "x", "GN", "  shelf c "), units)).toBe("u1");
  });

  it("treats no location as NONE", () => {
    expect(spotFor(bottle("a", "x", "GN"), [])).toBe(NONE);
  });

  it("detects two units with one name", () => {
    expect(duplicateUnitName([unit("a", "Shelf C", "shelf", 1), unit("b", " shelf c ", "shelf", 1)])).toBe("shelf c");
    expect(duplicateUnitName([unit("a", "Shelf C", "shelf", 1), unit("b", "Shelf D", "shelf", 1)])).toBeNull();
  });
});

describe("reasonCount: the number the UI shows", () => {
  const units = [unit("a", "Shelf A", "shelf", 4), unit("b", "Shelf B", "shelf", 4)];

  it("sums one line per problem reason over the spots", () => {
    const bs = [bottle("1", "HCl", "IA"), bottle("2", "NaOH", "IB"), bottle("3", "Salt", "GN")];
    const at = new Map([
      ["1", "a"],
      ["2", "a"],
      ["3", "b"],
    ]);
    expect(reasonCount(["a", "b"], bs, units, at)).toBe(1);
  });

  it("counts a line once when two pairs give the same text, so it can be below the violation count", () => {
    const bs = [bottle("1", "Mystery", null), bottle("2", "Mystery", null), bottle("3", "Salt", "GN")];
    const at = new Map([
      ["1", "a"],
      ["2", "a"],
      ["3", "a"],
    ]);
    expect(violationsIn("a", bs, units)).toBe(3);
    expect(reasonCount(["a"], bs, units, at)).toBe(1);
  });

  it("gives 0 for a bottle with no spot and for a spot with no problem", () => {
    const bs = [bottle("1", "Salt", "GN"), bottle("2", "Sugar", "GN")];
    const at = new Map([
      ["1", NONE],
      ["2", "a"],
    ]);
    expect(reasonCount([NONE, "a"], bs, units, at)).toBe(0);
  });

  it("writes a pair problem as the two names, a period, then one sentence of reason", () => {
    const bs = [bottle("1", "Acetic acid", "IA"), bottle("2", "Acetone", "FL")];
    const lines = describeSpot("a", bs, units);
    const pair = lines.find((l) => l.startsWith("Acetic acid and Acetone. "));
    expect(pair).toBeDefined();
    expect(pair).toMatch(/^Acetic acid and Acetone\. [A-Z][^.]*\.$/);
  });
});

describe("buildSequence: the demo stockroom", () => {
  const bottles = toBottles(parseInventory(DEMO_INVENTORY), {});
  const plan = allocate(bottles, DEMO_UNITS);
  const seq = buildSequence(bottles, DEMO_UNITS, plan);

  it("gives one frame before any step and one after each step", () => {
    expect(seq.duplicate).toBeNull();
    expect(seq.frames.length).toBe(seq.steps.length + 1);
  });

  it("never raises the problem count from one frame to the next", () => {
    for (let i = 1; i < seq.frames.length; i++) expect(seq.frames[i].problems).toBeLessThanOrEqual(seq.frames[i - 1].problems);
  });

  it("accounts for every bottle that must move: stepped or blocked", () => {
    const target = new Map<string, string>();
    plan.units.forEach((p) => p.bottleIds.forEach((id) => target.set(id, p.unitId)));
    const pending = bottles.filter((b) => target.has(b.id) && spotFor(b, DEMO_UNITS) !== target.get(b.id)).length;
    expect(seq.steps.length + seq.blocked.length).toBe(pending);
  });

  it("ends at the plan for every bottle that was not blocked", () => {
    const last = seq.frames[seq.frames.length - 1].at;
    const blockedIds = new Set(seq.blocked.map((b) => b.bottleId));
    const target = new Map<string, string>();
    plan.units.forEach((p) => p.bottleIds.forEach((id) => target.set(id, p.unitId)));
    for (const b of bottles) {
      if (blockedIds.has(b.id)) continue;
      expect(last.get(b.id)).toBe(target.get(b.id) ?? spotFor(b, DEMO_UNITS));
    }
  });

  it("gives every blocked bottle a sentence-case reason ending in a period, with no repeated Blocked label", () => {
    for (const b of seq.blocked) {
      expect(b.reason).toMatch(/^[A-Z].*\.$/);
      expect(b.reason).not.toMatch(/Blocked/);
    }
  });

  it("autoplay from today runs every move of the demo, then ends", () => {
    // The owner saw Play stop after one move: the old rule stopped before every problem step.
    let index = 0;
    while (autoplayAction(seq, index) === "step") index++;
    expect(seq.steps.length).toBeGreaterThan(1);
    expect(index).toBe(seq.steps.length);
    expect(autoplayAction(seq, index)).toBe("end");
  });

  it("no autoplayed step touches a frozen spot", () => {
    for (const s of seq.steps) {
      expect(seq.frozen.has(s.from)).toBe(false);
      expect(seq.frozen.has(s.to)).toBe(false);
    }
  });
});

describe("buildSequence: rules", () => {
  it("refuses to run when two units share a name", () => {
    const units = [unit("a", "Shelf C", "shelf", 1), unit("b", "shelf c", "shelf", 1)];
    const seq = buildSequence([], units, planOf(units, {}));
    expect(seq.duplicate).toBe("shelf c");
    expect(seq.frames).toEqual([]);
  });

  it("never starts or ends a step at a frozen spot, and blocks the bottles there", () => {
    const units = [unit("u1", "Shelf C", "shelf", 4), unit("u2", "Shelf D", "shelf", 4)];
    const bottles = [bottle("b1", "Picric acid", "EX", "Shelf C"), bottle("b2", "Salt", "GN", "Shelf C")];
    const plan = planOf(units, { u2: ["b2"] });
    const seq = buildSequence(bottles, units, plan);
    expect(seq.frozen.has("u1")).toBe(true);
    expect(seq.steps).toEqual([]);
    expect(seq.blocked).toHaveLength(1);
    expect(seq.blocked[0].reason).toContain("Call hazmat");
    expect(seq.blocked[0].kind).toBe("frozen");
  });

  it("blocks a move into a full unit and says so", () => {
    const units = [unit("u1", "Shelf A", "shelf", 1), unit("u2", "Shelf B", "shelf", 4)];
    const bottles = [bottle("b1", "Salt", "GN", "Shelf A"), bottle("b2", "Sugar", "GN", "Shelf B")];
    const plan = planOf(units, { u1: ["b1", "b2"] });
    const seq = buildSequence(bottles, units, plan);
    expect(seq.steps).toEqual([]);
    expect(seq.blocked[0].reason).toContain("full");
  });

  it("breaks an equal-delta tie toward the previous step's source cabinet", () => {
    const units = [unit("u1", "Shelf A", "shelf", 4), unit("u2", "Shelf B", "shelf", 4), unit("u3", "Shelf C", "shelf", 4)];
    const bottles = [bottle("b1", "Salt", "GN", "Shelf A"), bottle("b2", "Sugar", "GN", "Shelf B"), bottle("b3", "Glucose", "GN", "Shelf A")];
    const plan = planOf(units, { u3: ["b1", "b2", "b3"] });
    const seq = buildSequence(bottles, units, plan);
    expect(seq.steps.map((s) => s.bottleId)).toEqual(["b1", "b3", "b2"]);
    expect(seq.steps.map((s) => s.from)).toEqual(["u1", "u1", "u2"]);
  });

  it("is deterministic", () => {
    const bottles = toBottles(parseInventory(DEMO_INVENTORY), {});
    const a = buildSequence(bottles, DEMO_UNITS, allocate(bottles, DEMO_UNITS));
    const b = buildSequence(bottles, DEMO_UNITS, allocate(bottles, DEMO_UNITS));
    expect(JSON.stringify(a.steps)).toBe(JSON.stringify(b.steps));
  });
});

// Random stockroom: unit names are unique, some bottles are unclassified, spilled or off-map.
const groupArb = fc.option(fc.constantFrom(...GROUPS), { nil: null, freq: 10 });
const unitsArb = fc
  .array(
    fc.record({ type: fc.constantFrom(...UNIT_TYPES), capacity: fc.integer({ min: 0, max: 6 }), metal: fc.boolean() }),
    { minLength: 0, maxLength: 6 },
  )
  .map((us) => us.map((u, i): Unit => ({ id: `u${i}`, name: `Unit ${i}`, ...u })));
const scenario = unitsArb.chain((units) =>
  fc
    .array(
      fc.record({
        group: groupArb,
        name: fc.integer({ min: 0, max: 8 }),
        solo: fc.boolean(),
        avoid: fc.option(fc.subarray([...GROUPS], { maxLength: 2 }), { nil: undefined }),
        place: fc.option(fc.oneof(fc.integer({ min: 0, max: Math.max(0, units.length - 1) }).map((i) => `Unit ${i}`), fc.constant("Bench")), {
          nil: undefined,
        }),
      }),
      { minLength: 0, maxLength: 30 },
    )
    .map((bs) => ({
      units,
      bottles: bs.map(
        (b, i): Bottle => ({
          id: `b${i}`,
          name: `Chemical ${b.name}`,
          group: b.group,
          solo: b.solo && b.name < 3,
          avoid: b.avoid,
          current: b.place,
        }),
      ),
    })),
);
const RUNS = { numRuns: 300 };

describe("buildSequence: properties", () => {
  it("the problem count never rises, and each move's destination never gets worse", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const seq = buildSequence(bottles, units, allocate(bottles, units, { restarts: 8 }));
        for (let i = 1; i < seq.frames.length; i++) {
          expect(seq.frames[i].problems).toBeLessThanOrEqual(seq.frames[i - 1].problems);
          const s = seq.steps[i - 1];
          const occ = (f: number) => bottles.filter((b) => seq.frames[f].at.get(b.id) === s.to);
          expect(violationsIn(s.to, occ(i), units)).toBeLessThanOrEqual(violationsIn(s.to, occ(i - 1), units));
          expect(seq.frozen.has(s.from) || seq.frozen.has(s.to)).toBe(false);
          expect(s.group).not.toBe("EX");
        }
      }),
      RUNS,
    );
  });

  it("the last frame reaches the plan for every bottle that was not blocked", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = allocate(bottles, units, { restarts: 8 });
        const seq = buildSequence(bottles, units, plan);
        const last = seq.frames[seq.frames.length - 1].at;
        const blockedIds = new Set(seq.blocked.map((b) => b.bottleId));
        const target = new Map<string, string>();
        plan.units.forEach((p) => p.bottleIds.forEach((id) => target.set(id, p.unitId)));
        for (const b of bottles) {
          if (blockedIds.has(b.id)) continue;
          expect(last.get(b.id)).toBe(target.get(b.id) ?? spotFor(b, units));
        }
      }),
      RUNS,
    );
  });

  it("the allocator's own plan has no problems under the replay's checker", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = allocate(bottles, units, { restarts: 8 });
        const byId = new Map(bottles.map((b) => [b.id, b]));
        for (const p of plan.units) {
          const u = units.find((x) => x.id === p.unitId)!;
          const occ = p.bottleIds.map((id) => byId.get(id)!);
          expect(violationsIn(u.id, occ, units)).toBe(0);
        }
      }),
      RUNS,
    );
  });

  it("steps plus blocked equals the bottles the plan moves or shelves", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = allocate(bottles, units, { restarts: 8 });
        const seq = buildSequence(bottles, units, plan);
        const target = new Map<string, string>();
        plan.units.forEach((p) => p.bottleIds.forEach((id) => target.set(id, p.unitId)));
        const pending = bottles.filter((b) => target.has(b.id) && spotFor(b, units) !== target.get(b.id)).length;
        expect(seq.steps.length + seq.blocked.length).toBe(pending);
      }),
      RUNS,
    );
  });
});
