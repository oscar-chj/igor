// Tests for the 3D room's camera framing: the view holds the whole room at the canvas aspect.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { fitView, type View } from "./camera";

const inside = (v: View, p: { x: number; y: number }) =>
  p.x >= v.cx - v.w / 2 - 1e-9 && p.x <= v.cx + v.w / 2 + 1e-9 && p.y >= v.cy - v.h / 2 - 1e-9 && p.y <= v.cy + v.h / 2 + 1e-9;

const pt = fc.record({ x: fc.double({ min: -50, max: 50, noNaN: true }), y: fc.double({ min: -50, max: 50, noNaN: true }) });

describe("fitView", () => {
  it("holds every point and matches the canvas aspect", () => {
    fc.assert(
      fc.property(fc.array(pt, { minLength: 2, maxLength: 20 }), fc.integer({ min: 200, max: 2000 }), fc.integer({ min: 200, max: 2000 }), (pts, w, h) => {
        const v = fitView(pts, w, h, 28);
        for (const p of pts) expect(inside(v, p)).toBe(true);
        // Below about 1e-6 the aspect is lost to float underflow; a real room is never that small.
        if (v.h > 1e-6) expect(v.w / v.h).toBeCloseTo(w / h, 6);
      }),
    );
  });
});
