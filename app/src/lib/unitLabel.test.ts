import { describe, expect, it } from "vitest";
import { DEMO_UNITS } from "./demo";
import { labelName, unitSymbols, withFrozen } from "./unitLabel";

describe("unit labels", () => {
  it("uses GHS02 for flammables, GHS05 for corrosives, and no GHS diamond for shelves", () => {
    expect(unitSymbols({ type: "flammables" }).map((s) => s.kind)).toEqual(["GHS02"]);
    expect(unitSymbols({ type: "corrosives" }).map((s) => s.kind)).toEqual(["GHS05"]);
    expect(unitSymbols({ type: "shelf" }).map((s) => s.kind)).toEqual(["shelf"]);
    expect(unitSymbols({ type: "shelf", metal: true }).map((s) => s.kind)).toEqual(["shelf", "metal"]);
  });

  it("reads the name, then what the symbols mean, without repeating the name", () => {
    const names = DEMO_UNITS.map((u) => labelName(u.name, unitSymbols(u)));
    expect(names).toContain("Shelf A, open shelf");
    expect(names).toContain("Shelf E, open shelf, metal, no acids");
    expect(names).toContain("Flammables cabinet");
    expect(names).toContain("Corrosives cabinet, top");
  });

  it("adds an explosive tag after the other symbols when the spot holds an explosive", () => {
    const symbols = withFrozen(unitSymbols({ type: "shelf", metal: true }), true);
    expect(symbols.map((s) => s.kind)).toEqual(["shelf", "metal", "explosive"]);
    expect(labelName("Shelf D", symbols)).toBe("Shelf D, open shelf, metal, no acids, explosive");
  });
});
