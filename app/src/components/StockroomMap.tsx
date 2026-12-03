// The 2.5D stockroom: cabinets drawn as isometric boxes, bottles as group-colored circles.
// Each cabinet draws its own bottles, so nearer cabinets cover farther ones.
// Positions inside a unit are a display sort, not real shelf spots.
// Cabinet text lives in a legend column to the right. Leader lines join each cabinet to its entry.
import { useId } from "react";
import { GROUP_INFO } from "../lib/groups";
import { LEVEL_H, drawOrder, layoutUnits, project, slotPoint, type Box, type Point } from "../lib/iso";
import { describeSpot, type Frame } from "../lib/moves";
import type { Bottle, Unit } from "../lib/types";

const SCALE = 52;
const PAD = 70;
const OUTLINE_PAD = 6;
/** Gap between the drawing and the legend column. The leader lines run through it. */
const LEGEND_GAP = 56;
const LEGEND_W = 240;
/** Distance between legend lines, in SVG units. */
const LINE_H = 15;
/** Space above and below the text of one legend entry. */
const ENTRY_PAD = 6;
const ENTRY_GAP = 12;

type P3 = [number, number, number];

interface Props {
  units: Unit[];
  bottles: Bottle[];
  frame: Frame;
  frozen: Set<string>;
  /** The bottle that moved in the latest step. */
  highlightId?: string;
  /** Spot the current move leaves: a unit id, `none`, or `off:<text>`. Only unit ids are outlined. */
  highlightFrom?: string;
  /** Spot the current move enters: a unit id, `none`, or `off:<text>`. Only unit ids are outlined. */
  highlightTo?: string;
}

export function StockroomMap({ units, bottles, frame, frozen, highlightId, highlightFrom, highlightTo }: Props) {
  const titleId = useId();
  const boxes = drawOrder(layoutUnits(units));
  const unitIds = new Set(units.map((u) => u.id));

  // Bottles per unit, sorted by group then name so each cabinet reads in a stable order.
  const perUnit = new Map<string, Bottle[]>();
  for (const b of bottles) {
    const spot = frame.at.get(b.id);
    if (!spot || !unitIds.has(spot)) continue;
    perUnit.set(spot, [...(perUnit.get(spot) ?? []), b]);
  }
  for (const list of perUnit.values())
    list.sort((a, b) => (a.group ?? "~").localeCompare(b.group ?? "~") || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));

  const glyphsFor = (box: Box) =>
    (perUnit.get(box.unit.id) ?? []).map((b, k) => {
      const s = slotPoint(box, k, box.unit.capacity);
      return { bottle: b, p: project(s.x, s.y, s.z + 0.12, SCALE) };
    });

  // Drawing bounds from every corner and every glyph.
  const points: Point[] = [];
  for (const box of boxes) {
    const { gx, gy, w, d, h } = box;
    for (const x of [gx, gx + w]) for (const y of [gy, gy + d]) for (const z of [0, h]) points.push(project(x, y, z, SCALE));
    points.push(project(gx + w, gy + d + 0.8, 0, SCALE));
    for (const g of glyphsFor(box)) points.push(g.p);
  }
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(0, ...xs) - PAD;
  const minY = Math.min(0, ...ys) - PAD;
  const drawBottom = Math.max(...ys, 0) + PAD;
  const legendX = Math.max(...xs, 0) + PAD + LEGEND_GAP;

  // Only a spot that names a unit gets an outline. `none` and `off:` spots are ignored.
  const fromBox = boxes.find((b) => b.unit.id === highlightFrom);
  const toBox = boxes.find((b) => b.unit.id === highlightTo);
  // A move that starts and ends in one cabinet keeps only the destination outline.
  const showFrom = fromBox && fromBox.unit.id !== toBox?.unit.id ? fromBox : undefined;

  // Legend rows, one per cabinet. Each leader starts at the cabinet's back-right top corner,
  // which is the part of the cabinet nearest the legend, so leaders run out of the drawing.
  const rows = boxes
    .map((box) => {
      const occupants = perUnit.get(box.unit.id) ?? [];
      const over = occupants.length - box.unit.capacity;
      const isFrozen = frozen.has(box.unit.id);
      const lines = 2 + (over > 0 ? 1 : 0) + (isFrozen ? 1 : 0);
      return {
        box,
        anchor: project(box.gx + box.w, box.gy, box.h, SCALE),
        occupants,
        issues: problemCount(box.unit.id, occupants, units),
        over,
        isFrozen,
        bad: frame.problemSpots.has(box.unit.id),
        role: showFrom?.unit.id === box.unit.id ? ("from" as const) : toBox?.unit.id === box.unit.id ? ("to" as const) : undefined,
        height: ENTRY_PAD * 2 + LINE_H * lines,
      };
    })
    .sort((a, b) => a.anchor.y - b.anchor.y || a.anchor.x - b.anchor.x);

  // Stack the entries from the top of the drawing, in the same order as the leaders' anchors.
  let cursor = Math.min(0, ...ys);
  const legend = rows.map((row) => {
    const top = cursor;
    cursor += row.height + ENTRY_GAP;
    return { ...row, top };
  });
  const legendBottom = legend.length > 0 ? cursor - ENTRY_GAP : Math.min(0, ...ys);

  const viewRight = legendX + LEGEND_W + PAD;
  const viewBottom = Math.max(drawBottom, legendBottom + PAD);

  return (
    <svg
      className="stockroom"
      viewBox={`${minX} ${minY} ${viewRight - minX} ${viewBottom - minY}`}
      role="group"
      aria-labelledby={titleId}
    >
      <title id={titleId}>{`Stockroom map: ${units.length} units. Red outlines mark units with a problem.`}</title>
      {boxes.map((box) => {
        const { gx, gy, w, d, h, levels } = box;
        const bad = frame.problemSpots.has(box.unit.id);
        const isFrozen = frozen.has(box.unit.id);
        const poly = (pts: P3[]) => pts.map(([x, y, z]) => {
          const p = project(x, y, z, SCALE);
          return `${p.x},${p.y}`;
        }).join(" ");
        const cls = `unit ${box.unit.type}${bad ? " problem" : ""}${isFrozen ? " frozen" : ""}`;
        const glyphs = glyphsFor(box);
        return (
          <g key={box.unit.id} className={cls}>
            <polygon className="wall back" points={poly([[gx, gy, 0], [gx + w, gy, 0], [gx + w, gy, h], [gx, gy, h]])} />
            <polygon className="wall left" points={poly([[gx, gy, 0], [gx, gy + d, 0], [gx, gy + d, h], [gx, gy, h]])} />
            <polygon className="floor" points={poly([[gx, gy, 0], [gx + w, gy, 0], [gx + w, gy + d, 0], [gx, gy + d, 0]])} />
            {Array.from({ length: levels - 1 }, (_, k) => (
              <polygon
                key={k}
                className="shelf-slab"
                points={poly([[gx, gy, (k + 1) * LEVEL_H], [gx + w, gy, (k + 1) * LEVEL_H], [gx + w, gy + d, (k + 1) * LEVEL_H], [gx, gy + d, (k + 1) * LEVEL_H]])}
              />
            ))}
            {glyphs.map(({ bottle, p }) => (
              <Glyph key={bottle.id} bottle={bottle} p={p} current={bottle.id === highlightId} />
            ))}
            <polygon className="wall glass" points={poly([[gx + w, gy, 0], [gx + w, gy + d, 0], [gx + w, gy + d, h], [gx + w, gy, h]])} />
            <polyline
              className="edges"
              points={poly([[gx, gy + d, h], [gx + w, gy + d, h], [gx + w, gy, h], [gx + w, gy, 0]])}
            />
          </g>
        );
      })}
      <g className="move-layer">
        {showFrom && <MoveOutline box={showFrom} role="from" />}
        {toBox && <MoveOutline box={toBox} role="to" />}
      </g>
      <g className="leader-layer">
        {legend.map((row) => {
          const nameY = row.top + ENTRY_PAD + 11;
          return (
            <g key={row.box.unit.id}>
              <line className="leader" x1={row.anchor.x} y1={row.anchor.y} x2={legendX - 4} y2={nameY - 4} />
              <circle className="leader-dot" cx={row.anchor.x} cy={row.anchor.y} r={2.5} />
            </g>
          );
        })}
      </g>
      <g className="legend-layer">
        {legend.map((row) => {
          const x = legendX;
          const nameY = row.top + ENTRY_PAD + 11;
          const detailY = nameY + LINE_H;
          const overY = detailY + LINE_H;
          const frozenY = row.over > 0 ? overY + LINE_H : overY;
          return (
            <g key={row.box.unit.id} className={`legend-entry${row.bad ? " problem" : ""}${row.isFrozen ? " frozen" : ""}`}>
              <text x={x} y={nameY} className="unit-name">
                {row.box.unit.name}
              </text>
              {row.role && (
                <text x={x + LEGEND_W} y={nameY} textAnchor="end" className={`legend-tag ${row.role}`}>
                  {row.role}
                </text>
              )}
              <text x={x} y={detailY}>
                <tspan className={`unit-issues${row.issues > 0 ? " has" : ""}`}>
                  {row.issues === 1 ? "1 problem" : `${row.issues} problems`}
                </tspan>
                <tspan className="unit-count">
                  {` · ${row.occupants.length} / ${row.box.unit.capacity}${row.box.unit.metal ? " · metal" : ""}`}
                </tspan>
              </text>
              {row.over > 0 && (
                <text x={x} y={overY} className="unit-over">
                  {`+${row.over} over capacity`}
                </text>
              )}
              {row.isFrozen && (
                <text x={x} y={frozenY} className="legend-frozen">
                  frozen: explosive inside
                </text>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/**
 * Problems counted on one cabinet. Provisional: this is the number of reason lines describeSpot
 * lists for the cabinet. Change this one function if the owner picks violation units instead.
 */
function problemCount(unitId: string, occupants: Bottle[], units: Unit[]): number {
  return describeSpot(unitId, occupants, units).length;
}

/** Dashed outline for the source cabinet, solid and thicker for the destination. The legend names the role. */
function MoveOutline({ box, role }: { box: Box; role: "from" | "to" }) {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const x of [box.gx, box.gx + box.w]) for (const y of [box.gy, box.gy + box.d]) for (const z of [0, box.h]) {
    const p = project(x, y, z, SCALE);
    xs.push(p.x);
    ys.push(p.y);
  }
  const x = Math.min(...xs) - OUTLINE_PAD;
  const y = Math.min(...ys) - OUTLINE_PAD;
  const width = Math.max(...xs) - Math.min(...xs) + OUTLINE_PAD * 2;
  const height = Math.max(...ys) - Math.min(...ys) + OUTLINE_PAD * 2;
  return (
    <g className={`move-outline ${role}`}>
      <rect x={x} y={y} width={width} height={height} rx={8} />
    </g>
  );
}

function Glyph({ bottle, p, current }: { bottle: Bottle; p: Point; current: boolean }) {
  const color = bottle.group ? GROUP_INFO[bottle.group].color : "#8a9a90";
  return (
    <g className={current ? "glyph current" : "glyph"} style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
      <title>{`${bottle.name}: ${bottle.group ? GROUP_INFO[bottle.group].label : "unclassified"}`}</title>
      {current && <circle r={12} className="ring" />}
      <circle r={8} fill="#0d130f" stroke={color} strokeWidth={2} />
      <text textAnchor="middle" dy="0.35em" fontSize={6} fill={color} className="glyph-code">
        {bottle.group ?? "??"}
      </text>
    </g>
  );
}
