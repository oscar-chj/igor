import { describe, expect, it } from "vitest";
import { allocate } from "./allocate";
import { parseInventory, toBottles } from "./inventory";
import type { Unit } from "./types";

describe("per-chemical rules from the safety review", () => {
  const shelves: Unit[] = [1, 2, 3].map((i) => ({ id: `s${i}`, name: `Shelf ${i}`, type: "shelf", capacity: 10 }));
  const corrosives: Unit = { id: "c", name: "Corrosives", type: "corrosives", capacity: 10 };
  const place = (text: string, units: Unit[]) => {
    const bottles = toBottles(parseInventory(text), {});
    const plan = allocate(bottles, units);
    const where = (name: string) => plan.units.find((u) => u.bottleIds.some((id) => bottles.find((b) => b.id === id)!.name === name))?.unitId;
    return { plan, where };
  };

  it("keeps ammonium chloride away from sodium hydroxide", () => {
    const { where } = place("Ammonium chloride\nSodium hydroxide\nSodium chloride", shelves);
    expect(where("Ammonium chloride")).toBeDefined();
    expect(where("Ammonium chloride")).not.toBe(where("Sodium hydroxide"));
  });

  it("keeps sodium thiosulfate away from acids", () => {
    const { where } = place("Sodium thiosulfate\nHydrochloric acid", [...shelves, corrosives]);
    expect(where("Sodium thiosulfate")).not.toBe(where("Hydrochloric acid"));
  });

  it("stores nitric acid alone even next to another oxidizing acid", () => {
    const { where } = place("Nitric acid\nPerchloric acid", [corrosives, ...shelves]);
    expect(where("Nitric acid")).not.toBe(where("Perchloric acid"));
  });

  it("keeps oxidizers away from sugar", () => {
    const { where } = place("Potassium permanganate\nSucrose", shelves);
    expect(where("Potassium permanganate")).not.toBe(where("Sucrose"));
  });
});
