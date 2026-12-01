// Property-based tests for the allocator. These are the safety contract:
// whatever the inventory and whatever the cabinets, IGOR never produces an unsafe plan.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { allocate } from "./allocate";
import { GROUPS, GROUP_INFO, UNIT_TYPES, incompatible, unitAllows, type Group } from "./groups";
import type { Bottle, Unit } from "./types";

const groupArb = fc.option(fc.constantFrom(...GROUPS), { nil: null, freq: 12 });

const unitsArb = fc
  .array(
    fc.record({
      type: fc.constantFrom(...UNIT_TYPES),
      capacity: fc.integer({ min: 0, max: 12 }),
      metal: fc.boolean(),
    }),
    { minLength: 0, maxLength: 9 },
  )
  .map((us) => us.map((u, i): Unit => ({ id: `u${i}`, name: `Unit ${i}`, ...u })));

const bottlesArb = (unitCount: number) =>
  fc
    .array(
      fc.record({
        group: groupArb,
        solo: fc.boolean(),
        avoid: fc.option(fc.subarray([...GROUPS], { maxLength: 3 }), { nil: undefined }),
        current: fc.option(fc.integer({ min: 0, max: Math.max(0, unitCount) }), { nil: undefined }),
      }),
      { minLength: 0, maxLength: 60 },
    )
    .map((bs) =>
      bs.map(
        (b, i): Bottle => ({
          id: `b${i}`,
          name: `Chemical ${i % 17}`,
          group: b.group,
          solo: b.solo && i % 17 < 4,
          avoid: i % 17 >= 4 && i % 17 < 8 ? b.avoid : undefined,
          current: b.current === undefined ? undefined : `Unit ${b.current}`,
        }),
      ),
    );

const scenario = unitsArb.chain((units) => bottlesArb(units.length).map((bottles) => ({ units, bottles })));
const RUNS = { numRuns: 300 };
const run = (bottles: Bottle[], units: Unit[]) => allocate(bottles, units, { restarts: 8 });

describe("allocate: safety properties", () => {
  it("never puts two incompatible groups in the same unit", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = run(bottles, units);
        const byId = new Map(bottles.map((b) => [b.id, b]));
        for (const u of plan.units) {
          const groups = [...new Set(u.bottleIds.map((id) => byId.get(id)!.group as Group))];
          for (const a of groups) for (const b of groups) expect(incompatible(a, b)).toBe(false);
        }
      }),
      RUNS,
    );
  });

  it("never lets a store-alone chemical share a unit with a different chemical", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = run(bottles, units);
        const byId = new Map(bottles.map((b) => [b.id, b]));
        for (const u of plan.units) {
          const inUnit = u.bottleIds.map((id) => byId.get(id)!);
          if (inUnit.some((b) => b.solo)) expect(new Set(inUnit.map((b) => b.name)).size).toBe(1);
        }
      }),
      RUNS,
    );
  });

  it("never puts a chemical in a unit with a group it must avoid", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = run(bottles, units);
        const byId = new Map(bottles.map((b) => [b.id, b]));
        for (const u of plan.units) {
          const inUnit = u.bottleIds.map((id) => byId.get(id)!);
          for (const a of inUnit) for (const b of inUnit) if (a !== b) expect(a.avoid?.includes(b.group!) ?? false).toBe(false);
        }
      }),
      RUNS,
    );
  });

  it("never exceeds a unit's capacity", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = run(bottles, units);
        plan.units.forEach((p, i) => expect(p.bottleIds.length).toBeLessThanOrEqual(units[i].capacity));
      }),
      RUNS,
    );
  });

  it("only places a bottle in a unit type its group allows (and never acids on metal)", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = run(bottles, units);
        const byId = new Map(bottles.map((b) => [b.id, b]));
        plan.units.forEach((p, i) => {
          for (const id of p.bottleIds) {
            const g = byId.get(id)!.group!;
            expect(unitAllows(g, units[i].type, !!units[i].metal)).toBe(true);
          }
        });
      }),
      RUNS,
    );
  });

  it("accounts for every bottle exactly once: placed or spilled with a reason", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = run(bottles, units);
        const seen = [...plan.units.flatMap((u) => u.bottleIds), ...plan.spills.map((s) => s.bottleId)];
        expect(seen.sort()).toEqual(bottles.map((b) => b.id).sort());
        for (const s of plan.spills) expect(s.detail.length).toBeGreaterThan(0);
      }),
      RUNS,
    );
  });

  it("always spills explosives and unclassified bottles", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = run(bottles, units);
        const spilled = new Map(plan.spills.map((s) => [s.bottleId, s.reason]));
        for (const b of bottles) {
          if (b.group === null) expect(spilled.get(b.id)).toBe("unclassified");
          else if (GROUP_INFO[b.group].allowed.length === 0) expect(spilled.get(b.id)).toBe("never-store");
        }
      }),
      RUNS,
    );
  });

  it("is deterministic", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        expect(run(bottles, units)).toEqual(run(bottles, units));
      }),
      { numRuns: 100 },
    );
  });

  it("places everything when each group has its own empty, roomy, allowed unit", () => {
    fc.assert(
      fc.property(fc.array(fc.constantFrom(...GROUPS.filter((g) => GROUP_INFO[g].allowed.length > 0)), { maxLength: 40 }), (groups) => {
        const present = [...new Set(groups)];
        const units: Unit[] = present.map((g, i) => ({
          id: `u${i}`,
          name: `Unit ${i}`,
          type: GROUP_INFO[g].allowed[0],
          capacity: groups.length,
        }));
        const bottles: Bottle[] = groups.map((g, i) => ({ id: `b${i}`, name: `C${i}`, group: g }));
        expect(allocate(bottles, units).spills).toEqual([]);
      }),
      RUNS,
    );
  });
});
