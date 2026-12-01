// Storage groups and their compatibility rules.
// Source: EPA Chemical Segregation Chart (hosted by UAB EHS),
// https://www.uab.edu/ehs/images/docs/chem/EPA_Chemical_Segregation_Chart_2014-08-20.pdf
// Each group's "incompatibleWith" list copies the chart's "Common Incompatibles" column.
// The matrix used by the app is the symmetric closure of those lists.

export const GROUPS = ["FL", "FS", "IA", "OXA", "OA", "IB", "OB", "OX", "WR", "TX", "EX", "GN"] as const;
export type Group = (typeof GROUPS)[number];

export const UNIT_TYPES = ["flammables", "corrosives", "shelf"] as const;
export type UnitType = (typeof UNIT_TYPES)[number];

export const UNIT_TYPE_LABEL: Record<UnitType, string> = {
  flammables: "Flammables cabinet",
  corrosives: "Corrosives cabinet",
  shelf: "Open shelf",
};

export interface GroupInfo {
  code: Group;
  label: string;
  color: string;
  /** Where the EPA chart says this group belongs. */
  storage: string;
  /** Unit types this group may be stored in. Empty means: never store, call for disposal. */
  allowed: UnitType[];
  /** True if the group must not sit on metal shelving (acids). */
  noMetal?: boolean;
  /** Groups the EPA chart lists under "Common Incompatibles" for this group. */
  incompatibleWith: Group[];
  examples: string;
}

const ACIDS: Group[] = ["IA", "OA", "OXA"];
const BASES: Group[] = ["IB", "OB"];

export const GROUP_INFO: Record<Group, GroupInfo> = {
  FL: {
    code: "FL",
    label: "Flammable liquid",
    color: "#ff7a1a",
    storage: "Approved flammables cabinet",
    allowed: ["flammables"],
    incompatibleWith: ["OX", "OXA", "WR", ...ACIDS, ...BASES],
    examples: "acetone, ethanol, toluene",
  },
  FS: {
    code: "FS",
    label: "Flammable solid",
    color: "#ffb347",
    storage: "Cool, dry area away from oxidizers and corrosives",
    allowed: ["flammables", "shelf"],
    incompatibleWith: [...ACIDS, ...BASES, "OX"],
    examples: "sulfur, charcoal, paraformaldehyde",
  },
  IA: {
    code: "IA",
    label: "Inorganic acid",
    color: "#ff3b5c",
    storage: "Corrosives cabinet, or protected non-metal shelving in secondary containment",
    allowed: ["corrosives", "shelf"],
    noMetal: true,
    // Chart: flammable liquids, flammable solids, bases and oxidizers, organic acids, cyanides, sulfides.
    // Cyanides and sulfides live in TX.
    incompatibleWith: ["FL", "FS", ...BASES, "OX", "OA", "TX"],
    examples: "hydrochloric, sulfuric, phosphoric acid",
  },
  OXA: {
    code: "OXA",
    label: "Oxidizing acid",
    color: "#ff2fd0",
    storage: "By itself, in secondary containment",
    allowed: ["corrosives", "shelf"],
    noMetal: true,
    // Chart footnote: nitric acid "should be stored by itself". Treated as incompatible with every other group.
    incompatibleWith: GROUPS.filter((g) => g !== "OXA"),
    examples: "nitric, perchloric acid",
  },
  OA: {
    code: "OA",
    label: "Organic acid",
    color: "#ff6f91",
    storage: "Corrosives cabinet away from inorganic acids",
    allowed: ["corrosives", "shelf"],
    noMetal: true,
    incompatibleWith: ["FL", "FS", ...BASES, "OX", "IA", "TX"],
    examples: "acetic, formic, oxalic acid",
  },
  IB: {
    code: "IB",
    label: "Inorganic base",
    color: "#3fa9ff",
    storage: "Corrosives cabinet away from acids",
    allowed: ["corrosives", "shelf"],
    incompatibleWith: ["FL", ...ACIDS, "OX", "OB"],
    examples: "sodium hydroxide, ammonium hydroxide",
  },
  OB: {
    code: "OB",
    label: "Organic base",
    color: "#5ad1ff",
    storage: "Corrosives cabinet, separate from acids and inorganic bases",
    allowed: ["corrosives", "shelf"],
    // Chart: acids, oxidizers, hypochlorites (in OX), inorganic bases.
    incompatibleWith: [...ACIDS, "OX", "IB"],
    examples: "triethylamine, ethylenediamine",
  },
  OX: {
    code: "OX",
    label: "Oxidizer",
    color: "#ffe14d",
    storage: "Secondary containment, with non-combustible inorganics only",
    allowed: ["shelf"],
    // Chart: flammables, combustibles and organic materials.
    // General stock includes organics (sugars, glycerol, starch, agar), so it is kept apart too.
    incompatibleWith: ["FL", "FS", "OA", "OB", "GN"],
    examples: "potassium permanganate, nitrates, bleach",
  },
  WR: {
    code: "WR",
    label: "Water reactive",
    color: "#a77bff",
    storage: "Cool, dry, labelled area protected from sprinklers and water",
    allowed: ["shelf"],
    // Chart: aqueous solutions, oxidizers, water sources. Acids, bases and general stock are mostly aqueous here.
    incompatibleWith: [...ACIDS, ...BASES, "OX", "GN"],
    examples: "sodium metal, sodium borohydride",
  },
  TX: {
    code: "TX",
    label: "Toxic",
    color: "#7dff6b",
    storage: "Ventilated, dry, cool area in chemically resistant secondary containment",
    allowed: ["shelf"],
    incompatibleWith: ["FL", ...ACIDS, ...BASES, "WR", "OX"],
    examples: "chloroform, cyanides, mercury compounds",
  },
  EX: {
    code: "EX",
    label: "Explosive",
    color: "#ffffff",
    storage: "Do not store. Contact your hazmat or EHS contact for removal",
    allowed: [],
    incompatibleWith: GROUPS.filter((g) => g !== "EX"),
    examples: "picric acid (dry), DNPH (dry)",
  },
  GN: {
    code: "GN",
    label: "General stock",
    color: "#9fb4a8",
    storage: "Shelves with like chemicals",
    allowed: ["shelf"],
    incompatibleWith: [],
    examples: "sodium chloride, agar, sodium bicarbonate",
  },
};

const MATRIX: Record<Group, Set<Group>> = Object.fromEntries(GROUPS.map((g) => [g, new Set<Group>()])) as Record<
  Group,
  Set<Group>
>;
for (const g of GROUPS) {
  for (const h of GROUP_INFO[g].incompatibleWith) {
    if (h === g) continue;
    MATRIX[g].add(h);
    MATRIX[h].add(g);
  }
}

export function incompatible(a: Group, b: Group): boolean {
  return a !== b && MATRIX[a].has(b);
}

export function incompatibleGroups(g: Group): Group[] {
  return GROUPS.filter((h) => MATRIX[g].has(h));
}

/** A short, plain statement of what can happen if a and b meet. */
export function hazard(a: Group, b: Group): string {
  const has = (x: Group, y: Group) => (a === x && b === y) || (a === y && b === x);
  const either = (gs: Group[]) => gs.includes(a) || gs.includes(b);
  const both = (xs: Group[], ys: Group[]) => (xs.includes(a) && ys.includes(b)) || (xs.includes(b) && ys.includes(a));
  if (either(["EX"])) return "Shock or heat can set off a detonation.";
  if (both(["WR"], ["FL"])) return "A fire that water cannot put out.";
  if (either(["WR"])) return "Contact with water releases flammable hydrogen and heat.";
  if (both(ACIDS, ["TX"])) return "Acids can free toxic gas from cyanides and sulfides, and corrode toxic containers.";
  if (both(ACIDS, BASES)) return "Acid meets base: violent heat and spattering.";
  if (both(["OX", "OXA"], ["FL", "FS", "OA", "OB"])) return "Oxidizer plus fuel: fire or explosion.";
  if (both(["OX"], ["GN"])) return "Oxidizers can ignite organic stock such as sugars, glycerol and starch.";
  if (has("IA", "OA")) return "Mixed acids can react and give off fumes.";
  if (either(["OXA"])) return "Strong oxidizing acid: the EPA chart says store by itself.";
  if (both(["FL", "FS"], [...ACIDS, ...BASES])) return "Corrosives eat containers and feed a fire.";
  if (both(["TX"], ["FL"])) return "A solvent fire would spread toxic material.";
  if (both(["TX"], ["OX", ...BASES])) return "Can react and release toxic material.";
  if (has("IB", "OB")) return "The EPA chart says keep organic and inorganic bases apart.";
  return "The EPA chart lists these as incompatible.";
}

export function unitAllows(group: Group, type: UnitType, metal: boolean): boolean {
  const info = GROUP_INFO[group];
  if (!info.allowed.includes(type)) return false;
  if (info.noMetal && type === "shelf" && metal) return false;
  return true;
}
