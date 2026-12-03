import { useEffect, useMemo, useState } from "react";
import { GroupChip, GroupDiamond } from "./components/Badge";
import { Graph } from "./components/Graph";
import { Replay } from "./components/Replay";
import { allocate, shoppingList } from "./lib/allocate";
import { audit, type Conflict } from "./lib/audit";
import { DEMO_INVENTORY, DEMO_UNITS } from "./lib/demo";
import { GROUPS, GROUP_INFO, UNIT_TYPES, UNIT_TYPE_LABEL, type Group, type UnitType } from "./lib/groups";
import { CHEMICALS, DATASET_DATE, normalize, parseInventory, toBottles } from "./lib/inventory";
import { countMoves, frozenSpots, frozenUnitWarning, heldBottles, heldItems, heldLine, heldTraceLine, spillDetail, type Held } from "./lib/frozen";
import { reasonCount, spotFor } from "./lib/moves";
import { lookupPubChem, type PubChemResult } from "./lib/pubchem";
import type { Bottle, Plan, Unit } from "./lib/types";

const EPA_CHART = "https://www.uab.edu/ehs/images/docs/chem/EPA_Chemical_Segregation_Chart_2014-08-20.pdf";
const NJ_SOURCE = "https://www.nj.gov/dep/enforcement/schoolchem.html";
const SHORT_TYPE: Record<UnitType, string> = { flammables: "Flammables", corrosives: "Corrosives", shelf: "Open shelf" };
const SHOWN_PER_LOCATION = 5;
const UNIT_NOUN: Record<UnitType, [string, string]> = {
  flammables: ["flammables cabinet", "flammables cabinets"],
  corrosives: ["corrosives cabinet", "corrosives cabinets"],
  shelf: ["open shelf", "open shelves"],
};

function usePersistent<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, setValue] as const;
}

type Lookup = { status: "loading" } | { status: "done"; result: PubChemResult } | { status: "missing" } | { status: "error"; message: string };
type Tab = "today" | "plan" | "graph" | "trace" | "map";

export default function App() {
  const [text, setText] = usePersistent("igor.inventory", "");
  const [units, setUnits] = usePersistent<Unit[]>("igor.units", DEMO_UNITS);
  const [overrides, setOverrides] = usePersistent<Record<string, Group>>("igor.overrides", {});
  const [lookups, setLookups] = useState<Record<string, Lookup>>({});
  const [tab, setTab] = useState<Tab>(() => {
    const t = new URLSearchParams(location.search).get("tab");
    return t === "plan" || t === "graph" || t === "trace" || t === "map" ? t : "today";
  });

  // ?demo opens the inherited stockroom directly, for links in the README and the video.
  useEffect(() => {
    if (new URLSearchParams(location.search).has("demo")) {
      setText(DEMO_INVENTORY);
      setUnits(DEMO_UNITS);
      setOverrides({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = useMemo(() => parseInventory(text), [text]);
  const bottles = useMemo(() => toBottles(rows, overrides), [rows, overrides]);
  const conflicts = useMemo(() => audit(bottles, units), [bottles, units]);
  const plan = useMemo(() => allocate(bottles, units), [bottles, units]);
  const shopping = useMemo(() => (plan.spills.length ? shoppingList(bottles, units) : []), [plan, bottles, units]);
  const unknown = useMemo(() => {
    const seen = new Map<string, string>();
    for (const r of rows) if (!r.chemical && !seen.has(normalize(r.name))) seen.set(normalize(r.name), r.name);
    return [...seen.entries()];
  }, [rows]);

  async function look(key: string, name: string) {
    setLookups((l) => ({ ...l, [key]: { status: "loading" } }));
    try {
      const result = await lookupPubChem(name);
      setLookups((l) => ({ ...l, [key]: result ? { status: "done", result } : { status: "missing" } }));
    } catch (e) {
      setLookups((l) => ({ ...l, [key]: { status: "error", message: (e as Error).message } }));
    }
  }

  const loadDemo = () => {
    setText(DEMO_INVENTORY);
    setUnits(DEMO_UNITS);
    setOverrides({});
    setLookups({});
    setTab("today");
  };

  // The typed layout, counted the way the replay's frame 0 counts it: one per reason line.
  const typedAt = useMemo(() => new Map(bottles.map((b) => [b.id, spotFor(b, units)])), [bottles, units]);
  const reasonTotal = useMemo(() => reasonCount(typedAt.values(), bottles, units, typedAt), [typedAt, bottles, units]);
  const placed = bottles.length - plan.spills.length;
  // Spots holding an explosive. The plan, like the replay, never moves anything into or out of them.
  const frozen = useMemo(() => frozenSpots(bottles, units), [bottles, units]);
  const held = useMemo(() => heldBottles(bottles, units, plan, frozen), [bottles, units, plan, frozen]);

  return (
    <div className="app">
      <header className="hero">
        <div className="brand">
          <span className="logo" aria-hidden>
            <span />
          </span>
          <div>
            <h1>IGOR</h1>
            <p className="kicker">the stockroom lab assistant</p>
          </div>
        </div>
        <p className="pitch">
          Paste your chemical inventory. List the cabinets you own. IGOR tells you where every bottle goes so that no two
          incompatible chemicals share a shelf.
        </p>
        <a className="stat" href={NJ_SOURCE} target="_blank" rel="noreferrer">
          <strong>48%</strong>
          <span>of schools inspected by New Jersey DEP were storing incompatible chemicals together.</span>
        </a>
      </header>

      <main className="grid">
        <section className="col inputs">
          <div className="panel">
            <div className="panel-head">
              <h2>
                <em>1</em> Inventory
              </h2>
              <div className="actions">
                <button className="ghost" onClick={loadDemo}>
                  Load an inherited stockroom
                </button>
                {text && (
                  <button className="ghost" onClick={() => setText("")}>
                    Clear
                  </button>
                )}
              </div>
            </div>
            <p className="hint">One bottle type per line: name, where it is now, how many. CAS numbers work too.</p>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={"Acetic acid, Shelf A, 1\nAmmonium hydroxide, Shelf A, 2\n67-64-1, Shelf B, 3"}
              spellCheck={false}
              aria-label="Inventory"
            />
            <p className="meta">
              {rows.length} lines · {bottles.length} bottles · {rows.length - rows.filter((r) => !r.chemical).length} matched to IGOR's{" "}
              {CHEMICALS.length} hand-checked chemicals
            </p>
            {unknown.length > 0 && (
              <div className="unknowns">
                <h3>IGOR doesn't know these yet</h3>
                {unknown.map(([key, name]) => (
                  <UnknownRow
                    key={key}
                    name={name}
                    lookup={lookups[key]}
                    chosen={overrides[key]}
                    onLook={() => look(key, name)}
                    onChoose={(g) =>
                      setOverrides((o) => {
                        const next = { ...o };
                        if (g) next[key] = g;
                        else delete next[key];
                        return next;
                      })
                    }
                  />
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>
                <em>2</em> Storage you own
              </h2>
              <button
                className="ghost"
                onClick={() =>
                  setUnits((us) => [...us, { id: `u${Date.now()}`, name: `Unit ${us.length + 1}`, type: "shelf", capacity: 8 }])
                }
              >
                + Add unit
              </button>
            </div>
            <UnitsEditor units={units} setUnits={setUnits} plan={plan} />
          </div>
        </section>

        <section className="col results">
          <nav className="tabs" role="tablist">
            <TabButton id="today" tab={tab} setTab={setTab} label="Today" badge={reasonTotal || undefined} danger />
            <TabButton id="plan" tab={tab} setTab={setTab} label="IGOR's plan" badge={plan.spills.length || undefined} />
            <TabButton id="graph" tab={tab} setTab={setTab} label="Interference graph" />
            <TabButton id="trace" tab={tab} setTab={setTab} label="Allocation trace" />
            <TabButton id="map" tab={tab} setTab={setTab} label="Walk the moves" />
          </nav>

          {bottles.length === 0 ? (
            <div className="empty">
              <p>The stockroom is quiet. Too quiet.</p>
              <button onClick={loadDemo}>Load an inherited stockroom</button>
            </div>
          ) : (
            <>
              {tab === "today" && <Today conflicts={conflicts} onPlan={() => setTab("plan")} />}
              {tab === "plan" && (
                <PlanView
                  bottles={bottles}
                  units={units}
                  plan={plan}
                  placed={placed}
                  frozen={frozen}
                  held={held}
                  shopping={shopping}
                  onBuy={() =>
                    setUnits((us) => [
                      ...us,
                      ...shopping.flatMap(({ type, count }) =>
                        Array.from({ length: count }, (_, i) => ({ id: `n${Date.now()}-${type}-${i}`, name: `New ${SHORT_TYPE[type].toLowerCase()} ${i + 1}`, type, capacity: 8 })),
                      ),
                    ])
                  }
                />
              )}
              {tab === "graph" && <Graph bottles={bottles} plan={plan} units={units} />}
              {tab === "map" && <Replay bottles={bottles} units={units} plan={plan} />}
              {tab === "trace" && (
                <pre className="trace">
                  {`; igor allocate: ${bottles.length} bottles, ${units.length} units\n`}
                  {plan.trace.map((l) => l + (heldTraceLine(l, held, bottles, units, plan) ? "  (not moved: explosive spot)" : "") + "\n")}
                  {`; ${placed} placed, ${plan.spills.length} spilled, ${countMoves(bottles, units, plan, frozen)} moves`}
                </pre>
              )}
            </>
          )}
        </section>
      </main>

      <PrintPlan bottles={bottles} units={units} plan={plan} frozen={frozen} held={held} />

      <footer>
        <p>
          IGOR gives advice, not certification. The Safety Data Sheet and your district's safety officer have the final word.
        </p>
        <p>
          Rules: <a href={EPA_CHART}>EPA Chemical Segregation Chart</a>. Hazard codes:{" "}
          <a href="https://pubchem.ncbi.nlm.nih.gov/">PubChem</a> (NIH), dataset built {DATASET_DATE}. Built with Kiro for
          Kiroween 2026.
        </p>
      </footer>
    </div>
  );
}

function TabButton(props: { id: Tab; tab: Tab; setTab: (t: Tab) => void; label: string; badge?: number; danger?: boolean }) {
  return (
    <button role="tab" aria-selected={props.tab === props.id} className={props.tab === props.id ? "tab on" : "tab"} onClick={() => props.setTab(props.id)}>
      {props.label}
      {props.badge !== undefined && <span className={props.danger ? "count danger" : "count"}>{props.badge}</span>}
    </button>
  );
}

function UnknownRow(props: {
  name: string;
  lookup?: Lookup;
  chosen?: Group;
  onLook: () => void;
  onChoose: (g: Group | null) => void;
}) {
  const { lookup } = props;
  const suggestion = lookup?.status === "done" ? lookup.result.suggestion : null;
  return (
    <div className={props.chosen ? "unknown chosen" : "unknown"}>
      <div className="unknown-top">
        <GroupDiamond group={props.chosen ?? null} size={22} />
        <strong>{props.name}</strong>
        {!lookup && (
          <button className="small" onClick={props.onLook}>
            Ask PubChem
          </button>
        )}
        {lookup?.status === "loading" && <span className="muted">asking PubChem…</span>}
        {lookup?.status === "missing" && <span className="muted">PubChem has no match. Check the label spelling.</span>}
        {lookup?.status === "error" && <span className="muted">PubChem is unreachable ({lookup.message}).</span>}
      </div>
      {lookup?.status === "done" && (
        <div className="pubchem">
          <a href={lookup.result.source} target="_blank" rel="noreferrer">
            {lookup.result.title} · CID {lookup.result.cid} · {lookup.result.formula}
          </a>
          <div className="hcodes">{lookup.result.hCodes.length ? lookup.result.hCodes.join(" ") : "No GHS hazard statements"}</div>
          <p className="why">
            {suggestion ? <>Suggests <b>{GROUP_INFO[suggestion].label}</b>. </> : <b>No guess. </b>}
            {lookup.result.why}
          </p>
        </div>
      )}
      <label className="choose">
        Storage group
        <select
          value={props.chosen ?? ""}
          onChange={(e) => props.onChoose((e.target.value || null) as Group | null)}
        >
          <option value="">Choose before IGOR places it…</option>
          {GROUPS.map((g) => (
            <option key={g} value={g}>
              {g} · {GROUP_INFO[g].label}
              {g === suggestion ? " (PubChem suggestion)" : ""}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function UnitsEditor({ units, setUnits, plan }: { units: Unit[]; setUnits: (f: (u: Unit[]) => Unit[]) => void; plan: Plan }) {
  const update = (id: string, patch: Partial<Unit>) => setUnits((us) => us.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  return (
    <div className="units">
      {units.map((u, i) => {
        const used = plan.units[i]?.bottleIds.length ?? 0;
        return (
          <div className="unit-row" key={u.id}>
            <input value={u.name} onChange={(e) => update(u.id, { name: e.target.value })} aria-label="Unit name" />
            <select value={u.type} onChange={(e) => update(u.id, { type: e.target.value as UnitType })} aria-label="Unit type">
              {UNIT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {SHORT_TYPE[t]}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              max={200}
              value={u.capacity}
              onChange={(e) => update(u.id, { capacity: Math.max(0, Math.min(200, Number(e.target.value) || 0)) })}
              aria-label="Capacity in bottles"
            />
            <label className={u.type === "shelf" ? "metal" : "metal off"} title="Acids may not sit on metal shelving">
              <input type="checkbox" checked={!!u.metal} disabled={u.type !== "shelf"} onChange={(e) => update(u.id, { metal: e.target.checked })} />
              metal
            </label>
            <span className="fill" title={`${used} of ${u.capacity} bottles`}>
              <span style={{ width: `${u.capacity ? Math.min(100, (used / u.capacity) * 100) : 0}%` }} />
            </span>
            <button className="x" onClick={() => setUnits((us) => us.filter((x) => x.id !== u.id))} aria-label={`Remove ${u.name}`}>
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}

function Today({ conflicts, onPlan }: { conflicts: Conflict[]; onPlan: () => void }) {
  if (conflicts.length === 0)
    return (
      <div className="ok-box">
        <p>No conflicts among the groups IGOR knows. Add a "current location" column to audit a real stockroom.</p>
        <button onClick={onPlan}>See IGOR's plan</button>
      </div>
    );
  const byLoc = new Map<string, Conflict[]>();
  for (const c of conflicts) byLoc.set(c.location, [...(byLoc.get(c.location) ?? []), c]);
  const pairs = conflicts.filter((c) => c.kind === "pair").length;
  return (
    <div className="today">
      <div className="alarm">
        <strong>{pairs}</strong>
        <span>dangerous pairs share a shelf right now{conflicts.length > pairs ? `, plus ${conflicts.length - pairs} chemicals in the wrong kind of storage` : ""}.</span>
        <button onClick={onPlan}>Fix it</button>
      </div>
      {[...byLoc.entries()].map(([loc, list]) => (
        <Location key={loc} loc={loc} list={list} />
      ))}
    </div>
  );
}

function Location({ loc, list }: { loc: string; list: Conflict[] }) {
  const [open, setOpen] = useState(false);
  const shown = open ? list : list.slice(0, SHOWN_PER_LOCATION);
  return (
        <div className="loc">
          <h3>
            {loc} <span className="muted">{list.length} problems</span>
          </h3>
          <ul>
            {shown.map((c, i) =>
              c.kind === "pair" ? (
                <li key={i}>
                  <span className="pair">
                    <GroupDiamond group={c.a.group} size={18} /> {c.a.name}
                    <span className="x-mark">✕</span>
                    <GroupDiamond group={c.b.group} size={18} /> {c.b.name}
                  </span>
                  <span className="hz">{c.hazard}</span>
                </li>
              ) : (
                <li key={i}>
                  <span className="pair">
                    <GroupDiamond group={c.bottle.group} size={18} /> {c.bottle.name}
                  </span>
                  <span className="hz">{c.hazard}</span>
                </li>
              ),
            )}
          </ul>
          {list.length > SHOWN_PER_LOCATION && (
            <button className="ghost small more" onClick={() => setOpen(!open)}>
              {open ? "Show fewer" : `Show ${list.length - SHOWN_PER_LOCATION} more`}
            </button>
          )}
        </div>
  );
}

function summarize(ids: string[], byId: Map<string, Bottle>) {
  const m = new Map<string, { name: string; group: Group | null; n: number; from: Set<string>; note?: string }>();
  for (const id of ids) {
    const b = byId.get(id)!;
    const e = m.get(b.name) ?? { name: b.name, group: b.group, n: 0, from: new Set<string>(), note: b.note };
    e.n++;
    if (b.current) e.from.add(b.current);
    m.set(b.name, e);
  }
  return [...m.values()];
}

/** Bottles held by an explosive spot leave the cabinet lists and go to one "Not moved" list. */
function HeldList({ items }: { items: ReturnType<typeof heldItems> }) {
  if (items.length === 0) return null;
  return (
    <div className="held">
      <h3>Not moved: explosive spot</h3>
      <ul>
        {items.map((x) => (
          <li key={x.key}>
            <GroupDiamond group={x.group} size={20} />
            <strong>
              {x.name}
              {x.n > 1 ? ` ×${x.n}` : ""}
            </strong>
            <span>
              {x.now ? `Stays in ${x.now}. ` : ""}
              {heldLine(x.frozenName)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PlanView(props: {
  bottles: Bottle[];
  units: Unit[];
  plan: Plan;
  placed: number;
  frozen: Set<string>;
  held: Held[];
  shopping: { type: UnitType; count: number }[];
  onBuy: () => void;
}) {
  const { bottles, units, plan, placed, frozen, held, shopping, onBuy } = props;
  const byId = new Map(bottles.map((b) => [b.id, b]));
  const heldIds = new Set(held.map((h) => h.bottleId));
  return (
    <div className="plan">
      <div className="plan-head">
        <p>
          <strong>{placed}</strong> of {bottles.length} bottles placed by IGOR's rules · <strong>{countMoves(bottles, units, plan, frozen)}</strong> moves ·{" "}
          <strong className={plan.spills.length ? "bad" : ""}>{plan.spills.length}</strong> need your attention
        </p>
        <button onClick={() => window.print()}>Print the plan</button>
      </div>
      {plan.spills.length > 0 && (
        <div className="spills">
          <h3>Spilled: IGOR could not place these by its rules</h3>
          {shopping.length > 0 && (
            <div className="shopping">
              <span>
                IGOR&apos;s shopping list: add{" "}
                <b>{shopping.map((s) => `${s.count} ${UNIT_NOUN[s.type][s.count > 1 ? 1 : 0]}`).join(" and ")}</b>{" "}
                and every storable bottle fits.
              </span>
              <button className="small" onClick={onBuy}>
                Try it
              </button>
            </div>
          )}
          <ul>
            {plan.spills.map((s) => {
              const b = byId.get(s.bottleId)!;
              return (
                <li key={s.bottleId} className={`spill ${s.reason}`}>
                  <GroupDiamond group={b.group} size={20} />
                  <strong>{b.name}</strong>
                  <span>{spillDetail(s.detail, b, units, frozen)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <HeldList items={heldItems(held, bottles, units, frozen)} />
      <div className="cabinets">
        {units.map((u, i) => {
          const ids = (plan.units[i]?.bottleIds ?? []).filter((id) => !heldIds.has(id));
          const items = summarize(ids, byId);
          const groups = [...new Set(items.map((x) => x.group))];
          return (
            <div className={`cabinet ${u.type}`} key={u.id}>
              <div className="cab-head">
                <h4>{u.name}</h4>
                <span className="muted">
                  {UNIT_TYPE_LABEL[u.type]}
                  {u.metal ? ", metal" : ""} · {ids.length}/{u.capacity}
                </span>
              </div>
              {frozen.has(u.id) && <p className="frozen-warn">{frozenUnitWarning(u.name)}</p>}
              <div className="cab-groups">
                {groups.map((g) => (
                  <GroupChip key={g ?? "x"} group={g} />
                ))}
                {groups.length === 0 && <span className="muted">empty</span>}
              </div>
              {u.type === "shelf" && groups.some((g) => g && GROUP_INFO[g].noMetal) && (
                <p className="contain">Acids on an open shelf: use a secondary containment tray.</p>
              )}
              <ul>
                {items.map((x) => {
                  const moved = [...x.from].filter((f) => f.trim().toLowerCase() !== u.name.trim().toLowerCase());
                  return (
                    <li key={x.name}>
                      <span>
                        {x.name}
                        {x.n > 1 ? ` ×${x.n}` : ""}
                      </span>
                      {moved.length > 0 ? <span className="move">from {moved.join(", ")}</span> : x.from.size > 0 ? <span className="stay">stays</span> : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PrintPlan({ bottles, units, plan, frozen, held }: { bottles: Bottle[]; units: Unit[]; plan: Plan; frozen: Set<string>; held: Held[] }) {
  const byId = new Map(bottles.map((b) => [b.id, b]));
  const heldIds = new Set(held.map((h) => h.bottleId));
  const heldList = heldItems(held, bottles, units, frozen);
  return (
    <div className="print-only">
      <h1>IGOR shelving plan</h1>
      <p>
        {bottles.length} bottles · {countMoves(bottles, units, plan, frozen)} moves · {plan.spills.length} need attention. Rules: EPA Chemical Segregation Chart. Check each SDS.
      </p>
      {units.map((u, i) => (
        <section key={u.id}>
          <h2>
            {u.name} ({UNIT_TYPE_LABEL[u.type]})
          </h2>
          {frozen.has(u.id) && <p>{frozenUnitWarning(u.name)}</p>}
          <ul>
            {summarize((plan.units[i]?.bottleIds ?? []).filter((id) => !heldIds.has(id)), byId).map((x) => (
              <li key={x.name}>
                [{x.group}] {x.name}
                {x.n > 1 ? ` ×${x.n}` : ""} {x.from.size ? `(now: ${[...x.from].join(", ")})` : ""}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {heldList.length > 0 && (
        <section>
          <h2>Not moved: explosive spot</h2>
          <ul>
            {heldList.map((x) => (
              <li key={x.key}>
                [{x.group}] {x.name}
                {x.n > 1 ? ` ×${x.n}` : ""}: {x.now ? `Stays in ${x.now}. ` : ""}
                {heldLine(x.frozenName)}
              </li>
            ))}
          </ul>
        </section>
      )}
      {plan.spills.length > 0 && (
        <section>
          <h2>Needs attention</h2>
          <ul>
            {plan.spills.map((s) => (
              <li key={s.bottleId}>
                {byId.get(s.bottleId)!.name}: {spillDetail(s.detail, byId.get(s.bottleId)!, units, frozen)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
