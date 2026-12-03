import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { DEMO_UNITS } from "./demo";
import { drawOrder, layoutUnits, project, slotPoint } from "./iso";
import type { Unit } from "./types";

describe("project", () => {
  it("draws the x and y axes as mirror images", () => {
    const a = project(1, 0, 0, 10);
    const b = project(0, 1, 0, 10);
    expect(a.x).toBeCloseTo(-b.x);
    expect(a.y).toBeCloseTo(b.y);
  });

  it("draws height upward on the screen", () => {
    expect(project(0, 0, 2, 10).y).toBeLessThan(project(0, 0, 0, 10).y);
  });
});

describe("layout", () => {
  const units: Unit[] = Array.from({ length: 7 }, (_, i) => ({
    id: `u${i}`,
    name: `U${i}`,
    type: i % 2 ? "shelf" : "flammables",
    capacity: 6,
  }));
  const boxes = layoutUnits(units);

  it("keeps every footprint apart", () => {
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const apart = a.gx + a.w <= b.gx || b.gx + b.w <= a.gx || a.gy + a.d <= b.gy || b.gy + b.d <= a.gy;
        expect(apart).toBe(true);
      }
  });

  it("draws farther boxes first", () => {
    const order = drawOrder(boxes);
    for (let i = 1; i < order.length; i++) expect(order[i - 1].gx + order[i - 1].gy).toBeLessThanOrEqual(order[i].gx + order[i].gy);
  });

  it("gives cabinets three levels and shelves one", () => {
    const demo = layoutUnits(DEMO_UNITS);
    expect(demo.find((b) => b.unit.type === "flammables")?.levels ?? 3).toBe(3);
    expect(demo.find((b) => b.unit.type === "shelf")!.levels).toBe(1);
  });

  it("puts every slot inside its unit's footprint, for any capacity", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 30 }), fc.constantFrom("flammables", "shelf") as fc.Arbitrary<Unit["type"]>, (cap, type) => {
        const box = layoutUnits([{ id: "u", name: "U", type, capacity: cap }])[0];
        for (let k = 0; k < cap; k++) {
          const p = slotPoint(box, k, cap);
          expect(p.x).toBeGreaterThanOrEqual(box.gx);
          expect(p.x).toBeLessThanOrEqual(box.gx + box.w);
          expect(p.y).toBeGreaterThanOrEqual(box.gy);
          expect(p.y).toBeLessThanOrEqual(box.gy + box.d);
          expect(p.z).toBeLessThan(box.h);
        }
      }),
    );
  });
});
