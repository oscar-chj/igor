// The demo: a stockroom a new teacher inherited, shelved alphabetically (the habit university
// safety offices warn about), plus the storage units a typical school actually owns.
import type { Unit } from "./types";

const STOCK: [string, number][] = [
  ["Acetic acid", 1],
  ["Acetone", 3],
  ["Activated charcoal", 1],
  ["Ammonium hydroxide", 1],
  ["Ammonium nitrate", 1],
  ["Barium chloride", 1],
  ["Benzoic acid", 1],
  ["Calcium carbonate", 1],
  ["Calcium chloride", 1],
  ["Chloroform", 1],
  ["Citric acid", 1],
  ["Copper(II) nitrate", 1],
  ["Copper(II) sulfate", 1],
  ["Cyclohexane", 1],
  ["Ethanol", 3],
  ["Formaldehyde", 1],
  ["Glucose", 1],
  ["Hydrochloric acid", 2],
  ["Hydrogen peroxide", 1],
  ["Isopropyl alcohol", 2],
  ["Magnesium ribbon", 1],
  ["Methanol", 1],
  ["Nitric acid", 1],
  ["Phosphoric acid", 1],
  ["Picric acid", 1],
  ["Potassium hydroxide", 1],
  ["Potassium permanganate", 1],
  ["Sodium", 1],
  ["Sodium bicarbonate", 1],
  ["Sodium chloride", 2],
  ["Sodium hydroxide", 2],
  ["Sodium hypochlorite", 1],
  ["Starch", 1],
  ["Sulfur", 1],
  ["Sulfuric acid", 1],
  ["Triethylamine", 1],
  ["Zinc chloride", 1],
];

const SHELVES = ["Shelf A", "Shelf B", "Shelf C", "Shelf D", "Shelf E"];
const PER_SHELF = Math.ceil(STOCK.length / SHELVES.length);

export const DEMO_INVENTORY = [
  "name, current location, bottles",
  ...STOCK.map(([n, c], i) => `${n}, ${SHELVES[Math.floor(i / PER_SHELF)]}, ${c}`),
].join("\n");

export const DEMO_UNITS: Unit[] = [
  { id: "u1", name: "Flammables cabinet", type: "flammables", capacity: 14 },
  { id: "u2", name: "Corrosives cabinet, top", type: "corrosives", capacity: 6 },
  { id: "u3", name: "Corrosives cabinet, bottom", type: "corrosives", capacity: 6 },
  { id: "u4", name: "Shelf A", type: "shelf", capacity: 8 },
  { id: "u5", name: "Shelf B", type: "shelf", capacity: 8 },
  { id: "u6", name: "Shelf C", type: "shelf", capacity: 8 },
  { id: "u7", name: "Shelf D", type: "shelf", capacity: 8 },
  { id: "u8", name: "Shelf E", type: "shelf", capacity: 8, metal: true },
];
