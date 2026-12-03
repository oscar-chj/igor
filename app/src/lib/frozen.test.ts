// The plan view must freeze the same spots as the replay, and its move count must leave them out.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { allocate } from "./allocate";
import { countMoves, frozenSpots } from "./frozen";
import { GROUPS, UNIT_TYPES } from "./groups";
import { buildSequence } from "./moves";
import type { Bottle, Unit } from "./types";

// Random stockroom, same style as moves.test.ts. The explosive group is drawn often so frozen spots appear.
const groupArb = fc.oneof(fc.constant("EX" as const), fc.option(fc.constantFrom(...GROUPS), { nil: null, freq: 10 }));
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
        place: fc.option(fc.oneof(fc.integer({ min: 0, max: Math.max(0, units.length - 1) }).map((i) => `Unit ${i}`), fc.constant("Bench")), {
          nil: undefined,
        }),
      }),
      { minLength: 0, maxLength: 30 },
    )
    .map((bs) => ({
      units,
      bottles: bs.map((b, i): Bottle => ({ id: `b${i}`, name: `Chemical ${b.name}`, group: b.group, current: b.place })),
    })),
);
const RUNS = { numRuns: 300 };

describe("frozenSpots", () => {
  it("equals the replay's frozen spots", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = allocate(bottles, units, { restarts: 4 });
        expect([...frozenSpots(bottles, units)].sort()).toEqual([...buildSequence(bottles, units, plan).frozen].sort());
      }),
      RUNS,
    );
  });

  it("countMoves equals the plan's count with nothing frozen, and never exceeds it", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const plan = allocate(bottles, units, { restarts: 4 });
        expect(countMoves(bottles, units, plan, new Set())).toBe(plan.moves);
        expect(countMoves(bottles, units, plan, frozenSpots(bottles, units))).toBeLessThanOrEqual(plan.moves);
      }),
      RUNS,
    );
  });
});
