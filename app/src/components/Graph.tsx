// The interference graph: the compiler half of IGOR, drawn.
// Nodes are the storage groups in the inventory. A red edge means "may not share a unit".
// The ring around a node shows which unit(s) the allocator gave that group, like register colors.
import { GROUP_INFO, incompatible, type Group } from "../lib/groups";
import type { Bottle, Plan, Unit } from "../lib/types";

const UNIT_COLORS = ["#b6ff3b", "#3fe0c5", "#ffcf3b", "#c58bff", "#ff8a5c", "#5cb8ff", "#ff5ca8", "#e4e4e4", "#8affd2", "#ffa3a3"];

export function Graph({ bottles, plan, units }: { bottles: Bottle[]; plan: Plan; units: Unit[] }) {
  const counts = new Map<Group, number>();
  for (const b of bottles) if (b.group) counts.set(b.group, (counts.get(b.group) ?? 0) + 1);
  const groups = [...counts.keys()];
  const unitOf = new Map<string, number>();
  plan.units.forEach((u, i) => u.bottleIds.forEach((id) => unitOf.set(id, i)));
  const spilled = new Set(plan.spills.map((s) => s.bottleId));

  const W = 560;
  const H = 440;
  const cx = W / 2;
  const cy = H / 2;
  const R = 160;
  const pos = new Map(
    groups.map((g, i) => {
      const a = (i / groups.length) * Math.PI * 2 - Math.PI / 2;
      return [g, { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }];
    }),
  );

  const edges: [Group, Group][] = [];
  for (let i = 0; i < groups.length; i++)
    for (let j = i + 1; j < groups.length; j++) if (incompatible(groups[i], groups[j])) edges.push([groups[i], groups[j]]);

  return (
    <div className="graph">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Interference graph of storage groups">
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {edges.map(([a, b]) => {
          const p = pos.get(a)!;
          const q = pos.get(b)!;
          return <line key={a + b} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="edge" />;
        })}
        {groups.map((g) => {
          const p = pos.get(g)!;
          const ids = bottles.filter((b) => b.group === g).map((b) => b.id);
          const unitIdx = [...new Set(ids.filter((id) => unitOf.has(id)).map((id) => unitOf.get(id)!))];
          const anySpill = ids.some((id) => spilled.has(id));
          const r = 20 + Math.min(14, counts.get(g)! * 1.5);
          return (
            <g key={g} transform={`translate(${p.x} ${p.y})`}>
              {unitIdx.map((u, k) => (
                <circle key={u} r={r + 7 + k * 6} fill="none" stroke={UNIT_COLORS[u % UNIT_COLORS.length]} strokeWidth={4} opacity={0.9} />
              ))}
              {anySpill && <circle r={r + 7 + unitIdx.length * 6} fill="none" stroke="#ff3b5c" strokeWidth={3} strokeDasharray="4 4" />}
              <rect x={-r * 0.72} y={-r * 0.72} width={r * 1.44} height={r * 1.44} transform="rotate(45)" fill="#0d130f" stroke={GROUP_INFO[g].color} strokeWidth={3} filter="url(#glow)" />
              <text textAnchor="middle" dy="0.1em" className="node-code" fill={GROUP_INFO[g].color}>{g}</text>
              <text textAnchor="middle" dy="1.5em" className="node-count">{counts.get(g)}</text>
            </g>
          );
        })}
      </svg>
      <ul className="legend">
        {units.map((u, i) =>
          plan.units[i]?.bottleIds.length ? (
            <li key={u.id}>
              <span className="swatch" style={{ background: UNIT_COLORS[i % UNIT_COLORS.length] }} /> {u.name}
            </li>
          ) : null,
        )}
        {plan.spills.length > 0 && (
          <li>
            <span className="swatch spill" /> spilled
          </li>
        )}
      </ul>
      <p className="caption">
        This is a compiler's <b>register allocation</b> problem. Each storage group is a variable. A red line is an
        <i> interference</i>: the two may never share a unit. Each cabinet or shelf is a <i>register</i>, and the ring color shows
        which one IGOR picked. When no register is left, the bottle is <b>spilled</b> and IGOR tells you what to add.
      </p>
    </div>
  );
}
