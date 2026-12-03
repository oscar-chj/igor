// The plan tab and the print view must never tell the teacher to open the explosive's spot (Shelf D on the demo).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import App, { PlanView, PrintPlan } from "./App";
import { allocate } from "./lib/allocate";
import { DEMO_INVENTORY, DEMO_UNITS } from "./lib/demo";
import { countMoves, frozenSpots, frozenUnitWarning, heldBottles } from "./lib/frozen";
import { parseInventory, toBottles } from "./lib/inventory";

const unescape = (html: string) =>
  html
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

describe("Plan tab on the demo stockroom", () => {
  const bottles = toBottles(parseInventory(DEMO_INVENTORY), {});
  const units = DEMO_UNITS;
  const plan = allocate(bottles, units);
  const frozen = frozenSpots(bottles, units);
  const held = heldBottles(bottles, units, plan, frozen);
  const shelfD = units.find((u) => u.name === "Shelf D")!;
  const placed = bottles.length - plan.spills.length;
  const views = {
    plan: unescape(
      renderToStaticMarkup(
        <PlanView bottles={bottles} units={units} plan={plan} placed={placed} frozen={frozen} held={held} shopping={[]} onBuy={() => {}} />,
      ),
    ),
    print: unescape(renderToStaticMarkup(<PrintPlan bottles={bottles} units={units} plan={plan} frozen={frozen} held={held} />)),
  };

  it("freezes Shelf D", () => {
    expect(frozen.has(shelfD.id)).toBe(true);
  });

  for (const [view, html] of Object.entries(views)) {
    it(`${view}: no move out of Shelf D, and the frozen warning is shown`, () => {
      expect(html).not.toContain("from Shelf D");
      expect(html).not.toContain("now: Shelf D");
      expect(html).toContain(frozenUnitWarning("Shelf D"));
    });

    it(`${view}: Copper(II) nitrate is not listed under Shelf D`, () => {
      // Shelf D's card or section runs from its heading to the next unit's heading.
      const start = html.indexOf(">Shelf D");
      const next = html.indexOf(">Shelf E", start);
      expect(start).toBeGreaterThan(-1);
      expect(html.slice(start, next < 0 ? undefined : next)).not.toContain("Copper(II) nitrate");
    });
  }

  it("the summary counts only moves that avoid the frozen spot", () => {
    const n = countMoves(bottles, units, plan, frozen);
    expect(n).toBeLessThan(plan.moves);
    expect(views.plan).toContain(`<strong>${n}</strong> moves`);
  });
});

describe("Allocation trace footer on the demo stockroom", () => {
  const bottles = toBottles(parseInventory(DEMO_INVENTORY), {});
  const units = DEMO_UNITS;
  const plan = allocate(bottles, units);
  const frozen = frozenSpots(bottles, units);
  const placed = bottles.length - plan.spills.length;

  it("shows the same reduced move count as the plan summary", () => {
    // App reads the tab from location and the inventory from localStorage, so stub both for a server render.
    vi.stubGlobal("location", { search: "?tab=trace" });
    vi.stubGlobal("localStorage", { getItem: (key: string) => (key === "igor.inventory" ? JSON.stringify(DEMO_INVENTORY) : null) });
    try {
      const html = unescape(renderToStaticMarkup(<App />));
      const n = countMoves(bottles, units, plan, frozen);
      expect(n).toBeLessThan(plan.moves);
      expect(html).toContain(`; ${placed} placed, ${plan.spills.length} spilled, ${n} moves`);
      expect(html).not.toContain(`${plan.moves} moves`);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
