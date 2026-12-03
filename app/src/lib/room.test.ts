// Tests for the 3D room floor plan: units never overlap, every unit can be reached from an aisle,
// and the teacher's walk visits the source and then the destination along the aisles.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { allocate } from "./allocate";
import { DEMO_UNITS } from "./demo";
import { GROUPS, UNIT_TYPES } from "./groups";
import { buildSequence, NONE, offSpot } from "./moves";
import {
  BENCH,
  BOTTLE_RADIUS,
  SURFACES,
  bottleSlot,
  frontOf,
  onAisle,
  onBench,
  pointAlong,
  roomLayout,
  segmentOnAisle,
  slotCount,
  walkPath,
  type Footprint,
  type Point,
  type SlotKind,
} from "./room";
import type { Bottle, Unit } from "./types";

const unitsArb = fc
  .array(
    fc.record({ type: fc.constantFrom(...UNIT_TYPES), capacity: fc.integer({ min: 0, max: 6 }), metal: fc.boolean() }),
    { minLength: 0, maxLength: 14 },
  )
  .map((us) => us.map((u, i): Unit => ({ id: `u${i}`, name: `Unit ${i}`, ...u })));

const overlap = (a: Footprint, b: Footprint) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2;
const same = (p: Point, q: Point) => Math.abs(p.x - q.x) < 1e-9 && Math.abs(p.z - q.z) < 1e-9;
const RUNS = { numRuns: 300 };

describe("roomLayout", () => {
  it("lays out the demo units and the bench without overlap", () => {
    const layout = roomLayout(DEMO_UNITS);
    expect(layout.units.size).toBe(DEMO_UNITS.length);
    const all = [...layout.units.values(), layout.bench];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i], all[j])).toBe(false);
  });

  it("no two footprints overlap, and every front is on an aisle outside every footprint", () => {
    fc.assert(
      fc.property(unitsArb, (units) => {
        const layout = roomLayout(units);
        const all = [...layout.units.values(), layout.bench];
        for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(overlap(all[i], all[j])).toBe(false);
        for (const f of all) {
          expect(onAisle(layout, f.front)).toBe(true);
          for (const g of all) expect(Math.abs(f.front.x - g.x) < g.w / 2 && Math.abs(f.front.z - g.z) < g.d / 2).toBe(false);
        }
      }),
      RUNS,
    );
  });

  it("draws bottles with no unit on the bench", () => {
    const layout = roomLayout(DEMO_UNITS);
    expect(onBench(layout, NONE)).toBe(true);
    expect(onBench(layout, offSpot("Fume hood"))).toBe(true);
    expect(onBench(layout, "u1")).toBe(false);
    expect(frontOf(layout, NONE)).toEqual(layout.bench.front);
  });
});

describe("walkPath", () => {
  const scenario = unitsArb.chain((units) => {
    const spots = fc.constantFrom(...units.map((u) => u.id), NONE, offSpot("Bench"), BENCH);
    return fc.record({ units: fc.constant(units), from: spots, to: spots, start: spots });
  });

  it("starts at the start, passes the source, ends at the destination, and stays on axis-aligned aisles", () => {
    fc.assert(
      fc.property(scenario, ({ units, from, to, start }) => {
        const layout = roomLayout(units);
        const s = frontOf(layout, start);
        const { points, pickup } = walkPath(layout, from, to, s);
        expect(same(points[0], s)).toBe(true);
        expect(same(points[pickup], frontOf(layout, from))).toBe(true);
        expect(same(points[points.length - 1], frontOf(layout, to))).toBe(true);
        for (let i = 1; i < points.length; i++) {
          const [a, b] = [points[i - 1], points[i]];
          expect(Math.abs(a.x - b.x) < 1e-9 || Math.abs(a.z - b.z) < 1e-9).toBe(true);
          expect(segmentOnAisle(layout, a, b)).toBe(true);
        }
      }),
      RUNS,
    );
  });

  it("keeps every segment axis-aligned even from a start off the aisles", () => {
    fc.assert(
      fc.property(
        scenario,
        fc.double({ min: -5, max: 10, noNaN: true }),
        fc.double({ min: -5, max: 10, noNaN: true }),
        ({ units, from, to }, x, z) => {
          const layout = roomLayout(units);
          const { points, pickup } = walkPath(layout, from, to, { x, z });
          expect(same(points[0], { x, z })).toBe(true);
          expect(same(points[pickup], frontOf(layout, from))).toBe(true);
          expect(same(points[points.length - 1], frontOf(layout, to))).toBe(true);
          for (let i = 1; i < points.length; i++)
            expect(Math.abs(points[i - 1].x - points[i].x) < 1e-9 || Math.abs(points[i - 1].z - points[i].z) < 1e-9).toBe(true);
        },
      ),
      RUNS,
    );
  });

  it("pointAlong walks from the first point to the last", () => {
    const pts = [
      { x: 0, z: 0 },
      { x: 2, z: 0 },
      { x: 2, z: 3 },
    ];
    expect(pointAlong(pts, 0).p).toEqual({ x: 0, z: 0 });
    expect(pointAlong(pts, 3).p).toEqual({ x: 2, z: 1 });
    expect(pointAlong(pts, 99).p).toEqual({ x: 2, z: 3 });
  });
});

describe("bottleSlot", () => {
  const kinds: SlotKind[] = ["shelf", "cabinet", "bench"];

  it("stands every bottle on a surface inside the unit, or on the floor in front, with gaps", () => {
    for (const kind of kinds) {
      const s = SURFACES[kind];
      const n = slotCount(kind) + 20;
      const slots = Array.from({ length: n }, (_, i) => bottleSlot(kind, i));
      slots.forEach((p, i) => {
        if (i < slotCount(kind)) {
          expect(s.levels).toContain(p.y);
          expect(p.x - BOTTLE_RADIUS).toBeGreaterThanOrEqual(s.minX);
          expect(p.x + BOTTLE_RADIUS).toBeLessThanOrEqual(s.maxX);
          expect(p.z - BOTTLE_RADIUS).toBeGreaterThanOrEqual(s.minZ);
          expect(p.z + BOTTLE_RADIUS).toBeLessThanOrEqual(s.maxZ);
        } else {
          expect(p.y).toBe(0);
          expect(p.z - BOTTLE_RADIUS).toBeGreaterThan(s.front);
        }
      });
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const [a, b] = [slots[i], slots[j]];
          if (a.y !== b.y) continue;
          expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(2 * BOTTLE_RADIUS + 0.02);
        }
    }
  });

  it("fills the top surface front row first", () => {
    expect(bottleSlot("cabinet", 0).y).toBe(0.9);
    expect(bottleSlot("cabinet", 0).z).toBeGreaterThan(bottleSlot("cabinet", slotCount("cabinet") - 1).z);
    expect(bottleSlot("shelf", 0).y).toBe(0.55);
    expect(bottleSlot("shelf", slotCount("shelf") - 1).y).toBe(0.175);
  });
});

describe("the teacher never walks to a frozen spot", () => {
  const groupArb = fc.option(fc.constantFrom(...GROUPS), { nil: null, freq: 10 });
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

  it("no step starts or ends in seq.frozen", () => {
    fc.assert(
      fc.property(scenario, ({ units, bottles }) => {
        const seq = buildSequence(bottles, units, allocate(bottles, units, { restarts: 8 }));
        for (const s of seq.steps) {
          expect(seq.frozen.has(s.from)).toBe(false);
          expect(seq.frozen.has(s.to)).toBe(false);
        }
      }),
      RUNS,
    );
  });
});
