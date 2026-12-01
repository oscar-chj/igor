// The demo stockroom is the story in the video, so its outcome is pinned here.
import { describe, expect, it } from "vitest";
import { allocate, shoppingList } from "./allocate";
import { audit } from "./audit";
import { DEMO_INVENTORY, DEMO_UNITS } from "./demo";
import { parseInventory, toBottles } from "./inventory";

const rows = parseInventory(DEMO_INVENTORY);
const bottles = toBottles(rows, {});
const plan = allocate(bottles, DEMO_UNITS);
const nameOf = (id: string) => bottles.find((b) => b.id === id)!.name;
const unitHolding = (name: string) => plan.units.find((u) => u.bottleIds.some((id) => nameOf(id) === name));

describe("demo stockroom", () => {
  it("knows every chemical except the one left for PubChem", () => {
    expect(rows.filter((r) => !r.chemical).map((r) => r.name)).toEqual(["Zinc chloride"]);
  });

  it("finds the classic alphabetical-shelf conflict", () => {
    const pairs = audit(bottles, DEMO_UNITS).filter((c) => c.kind === "pair");
    expect(pairs.some((c) => c.kind === "pair" && c.a.name === "Acetic acid" && c.b.name === "Ammonium hydroxide")).toBe(true);
    expect(pairs.length).toBeGreaterThan(20);
  });

  it("spills the explosive, the unknown, and the bottles that need more storage", () => {
    const spills = plan.spills.map((s) => [nameOf(s.bottleId), s.reason]);
    expect(spills).toContainEqual(["Picric acid", "never-store"]);
    expect(spills).toContainEqual(["Zinc chloride", "unclassified"]);
    expect(spills.filter(([, r]) => r === "conflict").length).toBeGreaterThan(0);
  });

  it("places everything storable once the teacher adds the shelves IGOR asks for", () => {
    const extra = [1, 2, 3, 4].map((i) => ({ id: `x${i}`, name: `New shelf ${i}`, type: "shelf" as const, capacity: 8 }));
    const fixed = allocate(bottles, [...DEMO_UNITS, ...extra]);
    expect(fixed.spills.map((s) => s.reason).sort()).toEqual(["never-store", "unclassified"]);
  });
  it("keeps nitric acid away from every other group", () => {
    const unit = unitHolding("Nitric acid");
    if (unit) expect(new Set(unit.bottleIds.map(nameOf))).toEqual(new Set(["Nitric acid"]));
    else expect(plan.spills.map((s) => nameOf(s.bottleId))).toContain("Nitric acid");
  });

  it("offers a shopping list that really fixes the demo", () => {
    const list = shoppingList(bottles, DEMO_UNITS);
    expect(list.length).toBeGreaterThan(0);
    const extra = list.flatMap(({ type, count }) => Array.from({ length: count }, (_, i) => ({ id: `s${type}${i}`, name: `S${type}${i}`, type, capacity: 8 })));
    expect(allocate(bottles, [...DEMO_UNITS, ...extra]).spills.map((s) => s.reason).sort()).toEqual(["never-store", "unclassified"]);
  });
});
