// Floor plan for the 3D storage room: where each unit stands, where the aisles run, and the path
// the teacher walks for one move. Pure geometry, no React and no three.js.
// Units stand in rows facing +z. In front of each row runs an aisle; a side aisle on the left joins
// them all and passes the bench by the door, where bottles with no unit wait.
import { NONE } from "./moves";
import type { Unit } from "./types";

export interface Point {
  x: number;
  z: number;
}

export interface Footprint {
  /** Unit id, or BENCH. */
  spot: string;
  /** Centre of the footprint. */
  x: number;
  z: number;
  /** Width along x and depth along z. */
  w: number;
  d: number;
  /** Rotation about the vertical axis, in radians. 0 faces +z. */
  facing: number;
  /** Where the teacher stands to reach it. Always on an aisle. */
  front: Point;
}

export interface Segment {
  a: Point;
  b: Point;
}

export interface RoomLayout {
  units: Map<string, Footprint>;
  bench: Footprint;
  aisles: Segment[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Centre of the door in the left wall. */
  door: Point;
}

export interface Walk {
  points: Point[];
  /** Index in `points` of the front of the source, where the bottle is picked up. */
  pickup: number;
}

/** Spot id of the bench by the door. Bottles at NONE or at an `off:` location are drawn there. */
export const BENCH = "bench";
/** One walk in the 3D room, in milliseconds: walk to the source, pick up, carry, set down. */
export const WALK_MS = 2400;
export const PICK_MS = 450;
export const DROP_MS = 350;

const CELL = 1.4; // x pitch between unit centres
const ROW = 2.2; // z pitch between rows: unit depth 1, aisle 1.2
const SIZE = 1; // unit footprint, square
const SIDE_X = -CELL; // the side aisle and the bench column
const MARGIN = 0.8;
const EPS = 1e-9;

const aisleZ = (row: number) => row * ROW + SIZE / 2 + (ROW - SIZE) / 2;

/** Units per row: about twice as wide as deep, at most 6. */
function perRow(n: number): number {
  return Math.max(1, Math.min(6, Math.ceil(Math.sqrt(2 * n))));
}

export function roomLayout(units: Unit[]): RoomLayout {
  const cols = perRow(units.length);
  const rows = Math.max(1, Math.ceil(units.length / cols));
  const map = new Map<string, Footprint>();
  units.forEach((u, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = c * CELL;
    map.set(u.id, { spot: u.id, x, z: r * ROW, w: SIZE, d: SIZE, facing: 0, front: { x, z: aisleZ(r) } });
  });
  const bench: Footprint = { spot: BENCH, x: SIDE_X, z: 0, w: SIZE, d: SIZE, facing: 0, front: { x: SIDE_X, z: aisleZ(0) } };
  const lastX = (cols - 1) * CELL;
  const aisles: Segment[] = [];
  for (let r = 0; r < rows; r++) aisles.push({ a: { x: SIDE_X, z: aisleZ(r) }, b: { x: lastX, z: aisleZ(r) } });
  aisles.push({ a: { x: SIDE_X, z: aisleZ(0) }, b: { x: SIDE_X, z: aisleZ(rows - 1) } });
  const bounds = { minX: SIDE_X - MARGIN, maxX: lastX + MARGIN, minZ: -SIZE / 2 - MARGIN / 2, maxZ: aisleZ(rows - 1) + MARGIN };
  return { units: map, bench, aisles, bounds, door: { x: bounds.minX, z: aisleZ(0) } };
}

/** Footprint drawn for a spot: its unit, or the bench for NONE, `off:` locations and unknown ids. */
export function footprintOf(layout: RoomLayout, spot: string): Footprint {
  return layout.units.get(spot) ?? layout.bench;
}

export function frontOf(layout: RoomLayout, spot: string): Point {
  return footprintOf(layout, spot).front;
}

/** True for a spot that is drawn on the bench. */
export function onBench(layout: RoomLayout, spot: string): boolean {
  return spot === NONE || !layout.units.has(spot);
}

const same = (p: Point, q: Point) => Math.abs(p.x - q.x) < EPS && Math.abs(p.z - q.z) < EPS;

function onSegment(p: Point, s: Segment): boolean {
  const [x0, x1] = [Math.min(s.a.x, s.b.x), Math.max(s.a.x, s.b.x)];
  const [z0, z1] = [Math.min(s.a.z, s.b.z), Math.max(s.a.z, s.b.z)];
  return p.x >= x0 - EPS && p.x <= x1 + EPS && p.z >= z0 - EPS && p.z <= z1 + EPS;
}

/** True if the point lies on one of the aisles. Aisles are axis-aligned, so a box test is exact. */
export function onAisle(layout: RoomLayout, p: Point): boolean {
  return layout.aisles.some((s) => onSegment(p, s));
}

/** True if the whole segment p-q lies on a single aisle. */
export function segmentOnAisle(layout: RoomLayout, p: Point, q: Point): boolean {
  return layout.aisles.some((s) => onSegment(p, s) && onSegment(q, s));
}

/** Axis-aligned route between two aisle points: along the row aisle, or via the side aisle. */
function route(a: Point, b: Point): Point[] {
  if (Math.abs(a.z - b.z) < EPS) return [b];
  return [
    { x: SIDE_X, z: a.z },
    { x: SIDE_X, z: b.z },
    b,
  ];
}

/**
 * Waypoints for one move: start, the front of `from`, the front of `to`, along the aisles.
 * `start` should be on an aisle (the teacher always rests at a front). If it is not, the first
 * leg steps to the nearest row aisle along z, then continues.
 */
export function walkPath(layout: RoomLayout, from: string, to: string, start: Point): Walk {
  const src = frontOf(layout, from);
  const dst = frontOf(layout, to);
  const raw: Point[] = [start];
  let cur = start;
  if (!onAisle(layout, start)) {
    const rows = layout.aisles.filter((s) => Math.abs(s.a.z - s.b.z) < EPS);
    const near = rows.reduce((best, s) => (Math.abs(s.a.z - start.z) < Math.abs(best.a.z - start.z) ? s : best));
    cur = { x: start.x, z: near.a.z };
    raw.push(cur);
    // Slide along that aisle into its x range.
    const x = Math.min(Math.max(cur.x, Math.min(near.a.x, near.b.x)), Math.max(near.a.x, near.b.x));
    cur = { x, z: cur.z };
    raw.push(cur);
  }
  raw.push(...route(cur, src));
  const pickRaw = raw.length - 1;
  raw.push(...route(src, dst));

  // Drop repeated points, keeping track of where the pickup lands.
  const points: Point[] = [];
  let pickup = 0;
  raw.forEach((p, i) => {
    if (points.length === 0 || !same(points[points.length - 1], p)) points.push(p);
    if (i === pickRaw) pickup = points.length - 1;
  });
  return { points, pickup };
}

// Bottle slots, in a unit's local frame (the unit model's origin, front facing +z).
// Surfaces come from the Kenney models: shelf-end boards at y 0.175 and 0.55 inside z -0.4..0,
// the freezers-standing top at y 0.9 over x -0.5..0.5, z -0.5..-0.02, and the bench box drawn by Room3D.
export type SlotKind = "shelf" | "cabinet" | "bench";

export interface Point3 {
  x: number;
  y: number;
  z: number;
}

export const BOTTLE_RADIUS = 0.05;
export const BOTTLE_HEIGHT = 0.16;
/** Centre-to-centre distance between neighbouring bottles: two radii plus a 4 cm gap. */
export const BOTTLE_PITCH = 0.14;

export interface Surface {
  /** Heights of the surfaces bottles stand on, top first. */
  levels: number[];
  /** Area of each surface: bottles stay inside it. */
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Front edge of the unit along z. Overflow stands on the floor just in front of it. */
  front: number;
}

export const SURFACES: Record<SlotKind, Surface> = {
  shelf: { levels: [0.55, 0.175], minX: -0.36, maxX: 0.36, minZ: -0.4, maxZ: 0, front: 0 },
  cabinet: { levels: [0.9], minX: -0.5, maxX: 0.5, minZ: -0.5, maxZ: -0.02, front: -0.02 },
  bench: { levels: [0.45], minX: -0.45, maxX: 0.45, minZ: -0.35, maxZ: 0.15, front: 0.15 },
};

/** Evenly spaced centres that keep a bottle (and a small margin) inside [min, max]. */
function centres(min: number, max: number): number[] {
  const lo = min + BOTTLE_RADIUS + 0.02;
  const hi = max - BOTTLE_RADIUS - 0.02;
  const n = Math.max(1, Math.floor((hi - lo) / BOTTLE_PITCH + EPS) + 1);
  const start = (lo + hi) / 2 - ((n - 1) * BOTTLE_PITCH) / 2;
  return Array.from({ length: n }, (_, i) => start + i * BOTTLE_PITCH);
}

const GRID = new Map<SlotKind, { xs: number[]; zs: number[] }>();
function grid(kind: SlotKind) {
  let g = GRID.get(kind);
  if (!g) {
    const s = SURFACES[kind];
    g = { xs: centres(s.minX, s.maxX), zs: centres(s.minZ, s.maxZ) };
    GRID.set(kind, g);
  }
  return g;
}

/** Number of bottles that fit on a unit's surfaces before the rest go to the floor. */
export function slotCount(kind: SlotKind): number {
  const { xs, zs } = grid(kind);
  return SURFACES[kind].levels.length * xs.length * zs.length;
}

/**
 * Where the i-th bottle of a unit stands, base centre in the unit's frame. Bottles fill the top
 * surface front row first, then rows behind, then lower levels. Overflow stands on the floor in
 * rows in front of the unit.
 */
export function bottleSlot(kind: SlotKind, i: number): Point3 {
  const s = SURFACES[kind];
  const { xs, zs } = grid(kind);
  const perLevel = xs.length * zs.length;
  if (i < slotCount(kind)) {
    const level = Math.floor(i / perLevel);
    const k = i % perLevel;
    return { x: xs[k % xs.length], y: s.levels[level], z: zs[zs.length - 1 - Math.floor(k / xs.length)] };
  }
  const j = i - slotCount(kind);
  const row = Math.floor(j / xs.length);
  return { x: xs[j % xs.length], y: 0, z: s.front + BOTTLE_RADIUS + 0.04 + row * BOTTLE_PITCH };
}

/** Length of a polyline. */
export function pathLength(points: Point[]): number {
  let n = 0;
  for (let i = 1; i < points.length; i++) n += Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].z - points[i - 1].z);
  return n;
}

/** Point at distance `d` along an axis-aligned polyline, and the direction of that leg. */
export function pointAlong(points: Point[], d: number): { p: Point; dir: Point } {
  let left = Math.max(0, d);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = Math.abs(b.x - a.x) + Math.abs(b.z - a.z);
    const dir = { x: Math.sign(b.x - a.x), z: Math.sign(b.z - a.z) };
    if (left <= len || i === points.length - 1) {
      const t = len === 0 ? 1 : Math.min(1, left / len);
      return { p: { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, dir };
    }
    left -= len;
  }
  return { p: points[points.length - 1] ?? { x: 0, z: 0 }, dir: { x: 0, z: 0 } };
}
