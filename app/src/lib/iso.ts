// 2.5D geometry for the stockroom map: a true isometric projection of cabinets on a floor grid.
// Pure functions only, so the layout can be tested in node. The SVG drawing lives in components/.
import type { Unit } from "./types";

const COS30 = Math.sqrt(3) / 2;
/** Height of one shelf level, in floor units. */
export const LEVEL_H = 0.9;
/** Space between unit footprints, in floor units. */
export const GAP = 0.7;
/** Floor footprint of every unit. */
export const FOOT_W = 2;
export const FOOT_D = 1;

export interface Point {
  x: number;
  y: number;
}

/** Projects floor coordinates (x, y) and height z onto the screen. `scale` is pixels per floor unit. */
export function project(x: number, y: number, z: number, scale: number): Point {
  return { x: (x - y) * scale * COS30, y: ((x + y) / 2 - z) * scale };
}

export interface Box {
  unit: Unit;
  /** Front-left-floor corner of the footprint. */
  gx: number;
  gy: number;
  w: number;
  d: number;
  levels: number;
  h: number;
}

/** Cabinets have three shelf levels. Shelves have one. Units are placed three to a row. */
export function layoutUnits(units: Unit[], cols = 3): Box[] {
  return units.map((unit, i) => {
    const levels = unit.type === "shelf" ? 1 : 3;
    return {
      unit,
      gx: (i % cols) * (FOOT_W + GAP),
      gy: Math.floor(i / cols) * (FOOT_D + GAP),
      w: FOOT_W,
      d: FOOT_D,
      levels,
      h: levels * LEVEL_H + 0.25,
    };
  });
}

/**
 * Painter's order. The viewer sits at the (+x, +y) corner, so a box with a smaller gx + gy is
 * farther away and is drawn first.
 */
export function drawOrder(boxes: Box[]): Box[] {
  return [...boxes].sort((a, b) => a.gx + a.gy - (b.gx + b.gy) || a.gx - b.gx);
}

/**
 * Where bottle number `index` in a unit is drawn, as floor-space coordinates. Slots fill the
 * shelves left to right, bottom shelf first. Bottles beyond the shelves stand in a row in front.
 */
export function slotPoint(box: Box, index: number, capacity: number): { x: number; y: number; z: number } {
  const perLevel = Math.max(1, Math.ceil(Math.max(capacity, 1) / box.levels));
  const level = Math.floor(index / perLevel);
  if (level < box.levels) {
    const col = index % perLevel;
    return {
      x: box.gx + 0.2 + (col + 0.5) * ((box.w - 0.4) / perLevel),
      y: box.gy + box.d * 0.5,
      z: level * LEVEL_H,
    };
  }
  const over = index - perLevel * box.levels;
  return { x: box.gx + 0.2 + over * 0.3, y: box.gy + box.d + 0.35, z: 0 };
}
