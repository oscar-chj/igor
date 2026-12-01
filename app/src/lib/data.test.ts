// Checks on the compatibility matrix and the bundled dataset.
import { describe, expect, it } from "vitest";
import { GROUPS, GROUP_INFO, hazard, incompatible } from "./groups";
import { CHEMICALS, findChemical, normalize } from "./inventory";
import { suggestGroup } from "./pubchem";

describe("compatibility matrix", () => {
  it("is symmetric and never marks a group incompatible with itself", () => {
    for (const a of GROUPS) {
      expect(incompatible(a, a)).toBe(false);
      for (const b of GROUPS) expect(incompatible(a, b)).toBe(incompatible(b, a));
    }
  });

  it("has a plain-language hazard for every incompatible pair", () => {
    for (const a of GROUPS) for (const b of GROUPS) if (incompatible(a, b)) expect(hazard(a, b)).toMatch(/\.$/);
  });

  it("encodes the EPA chart's headline rules", () => {
    expect(incompatible("IA", "IB")).toBe(true); // acids vs bases
    expect(incompatible("OA", "IA")).toBe(true); // organic vs inorganic acids
    expect(incompatible("FL", "OX")).toBe(true); // flammables vs oxidizers
    expect(incompatible("WR", "IA")).toBe(true); // water reactives vs aqueous
    expect(incompatible("TX", "IA")).toBe(true); // cyanides and sulfides vs acids
    expect(incompatible("OXA", "IA")).toBe(true); // nitric acid by itself
    expect(incompatible("GN", "TX")).toBe(false);
    expect(incompatible("FL", "FS")).toBe(false);
  });
});

describe("bundled dataset", () => {
  it("has a valid group, CAS number and source for every row", () => {
    expect(CHEMICALS.length).toBeGreaterThan(100);
    for (const c of CHEMICALS) {
      expect(GROUPS).toContain(c.group);
      expect(c.cas).toMatch(/^\d{2,7}-\d{2}-\d$/);
      expect(c.source).toMatch(/^https:\/\/pubchem\.ncbi\.nlm\.nih\.gov\//);
    }
  });

  it("has no duplicate CAS numbers", () => {
    const cas = CHEMICALS.map((c) => c.cas);
    expect(new Set(cas).size).toBe(cas.length);
  });

  it("puts every explosive in a group that is never stored", () => {
    expect(CHEMICALS.some((c) => c.group === "EX")).toBe(true);
    expect(GROUP_INFO.EX.allowed).toEqual([]);
  });

  it("matches common label spellings", () => {
    expect(findChemical("Hydrochloric acid 6M")?.group).toBe("IA");
    expect(findChemical("glacial acetic acid")?.group).toBe("OA");
    expect(findChemical("NaOH pellets")?.group).toBe("IB");
    expect(findChemical("64-17-5")?.name).toBe("Ethanol");
    expect(findChemical("bleach")?.group).toBe("OX");
    expect(normalize("Sulfuric Acid (conc.)")).toBe("sulfuric acid");
  });
});

describe("PubChem group suggestion", () => {
  it("refuses to guess acid vs base from H314 alone", () => {
    expect(suggestGroup(["H314"], "Zinc chloride", "Cl2Zn").group).toBeNull();
  });
  it("prefers flammable over toxic", () => {
    expect(suggestGroup(["H225", "H301"], "Something", "C3H8O").group).toBe("FL");
  });
  it("tells organic from inorganic acids by formula", () => {
    expect(suggestGroup(["H314"], "Propanoic acid", "C3H6O2").group).toBe("OA");
    expect(suggestGroup(["H314"], "Hydroiodic acid", "HI").group).toBe("IA");
  });
});
