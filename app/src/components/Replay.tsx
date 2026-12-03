// The walkthrough: scroll through IGOR's moves like a chess score. Frame 0 is today as typed.
import { lazy, Suspense, useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { autoplayAction, buildSequence, describeSpot, NONE } from "../lib/moves";
import type { Bottle, Plan, Unit } from "../lib/types";
// three.js lives in its own chunk, loaded when the walkthrough opens.
const Room3D = lazy(() => import("./Room3D"));

// One walk in the 3D room takes WALK_MS (2400 ms, app/src/lib/room.ts), plus a short pause.
const TICK_MS = 2500;
const PROBLEM_LINES_SHOWN = 5;

interface Props {
  bottles: Bottle[];
  units: Unit[];
  plan: Plan;
}

export function Replay({ bottles, units, plan }: Props) {
  const seq = useMemo(() => buildSequence(bottles, units, plan), [bottles, units, plan]);
  const total = seq.steps.length;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  // Cabinets whose problem list is expanded past the first few lines.
  const [expandedSpots, setExpandedSpots] = useState<Set<string>>(new Set());

  useEffect(() => {
    setIndex(0);
    setPlaying(false);
    setExpandedSpots(new Set());
  }, [seq]);

  useEffect(() => {
    if (!playing) return;
    if (index >= total) {
      setPlaying(false);
      return;
    }
    // Play runs every move. The problem list below updates on each frame.
    if (autoplayAction(seq, index) === "end") {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setIndex((i) => i + 1), TICK_MS);
    return () => window.clearTimeout(timer);
  }, [playing, index, seq, total]);

  const go = (n: number) => {
    setPlaying(false);
    setIndex(Math.max(0, Math.min(total, n)));
  };

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (index >= total) setIndex(0);
    setPlaying(true);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT") return;
    const keys: Record<string, () => void> = {
      ArrowRight: () => go(index + 1),
      ArrowLeft: () => go(index - 1),
      Home: () => go(0),
      End: () => go(total),
    };
    const handler = keys[e.key];
    if (handler) {
      e.preventDefault();
      handler();
    }
  };

  if (seq.duplicate) {
    return (
      <div className="replay-warning" role="alert">
        Two units are named &quot;{seq.duplicate}&quot;. Rename one so each location is unique. The walkthrough needs unique names.
      </div>
    );
  }

  const frame = seq.frames[index];
  const step = index > 0 ? seq.steps[index - 1] : null;
  const label = (spot: string) => seq.labels.get(spot) ?? spot;
  const spotOf = (bottleId: string) => frame.at.get(bottleId) ?? NONE;

  const status =
    index === 0
      ? "Today, as typed"
      : index < total
        ? `${index}/${total} · ${step!.name}: ${label(step!.from)} → ${label(step!.to)}`
        : `Done · ${total} moves, ${seq.blocked.length} blocked`;

  // Problems on the current layout, in plain words, grouped by cabinet.
  const problemGroups = [...frame.problemSpots]
    .map((spot) => ({
      spot,
      lines: describeSpot(
        spot,
        bottles.filter((b) => frame.at.get(b.id) === spot),
        units,
      ).map((line) => `${label(spot)}: ${line}`),
    }))
    .filter((g) => g.lines.length > 0);

  const toggleSpot = (spot: string) => {
    setExpandedSpots((prev) => {
      const next = new Set(prev);
      if (next.has(spot)) next.delete(spot);
      else next.add(spot);
      return next;
    });
  };

  // Blocked moves in three groups: explosive spots first, then waits on another bottle, then the rest.
  const blockedGroups = [
    { heading: "Cannot move: explosive spot", items: seq.blocked.filter((b) => b.kind === "frozen") },
    { heading: "Cannot move yet: waits on another bottle", items: seq.blocked.filter((b) => b.kind === "waits") },
    { heading: "Cannot move: other reasons", items: seq.blocked.filter((b) => b.kind === "other") },
  ].filter((g) => g.items.length > 0);

  const offMap = bottles.filter((b) => {
    const s = spotOf(b.id);
    return s === NONE || !units.some((u) => u.id === s);
  });

  return (
    <div className="replay" onKeyDown={onKey} tabIndex={0} aria-label="Move replay. Use the arrow keys, Home and End.">
      <p className="replay-notice">
        Before you move any bottle, check its label, lid and age. IGOR does not know a bottle&apos;s age or condition. Peroxide
        formers, damaged or unlabeled containers: do not move. Call your hazmat or EHS contact.
      </p>

      <div className="toolbar" role="toolbar" aria-label="Replay controls">
        <button className="ghost small" onClick={() => go(0)} disabled={index === 0} aria-label="First: today">
          |&lt;
        </button>
        <button className="ghost small" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous move">
          &lt;
        </button>
        <button className="small" onClick={togglePlay} disabled={total === 0} aria-label={playing ? "Pause" : "Play"}>
          {playing ? "Pause" : "Play"}
        </button>
        <button className="ghost small" onClick={() => go(index + 1)} disabled={index >= total} aria-label="Next move">
          &gt;
        </button>
        <button className="ghost small" onClick={() => go(total)} disabled={index >= total} aria-label="Last: IGOR's plan">
          &gt;|
        </button>
        <input
          type="range"
          min={0}
          max={total}
          value={index}
          onChange={(e) => go(Number(e.target.value))}
          aria-label="Move number"
          aria-valuetext={status}
        />
      </div>

      <Suspense fallback={<p className="room3d-status">Loading the room…</p>}>
        <Room3D seq={seq} index={index} bottles={bottles} units={units} />
      </Suspense>
      <div className="replay-status-slot">
        <p className="replay-status" role="status" aria-live={playing ? "off" : "polite"}>
          {status}
        </p>

        {total === 0 && seq.blocked.length === 0 && (
          <p className="muted">Nothing to move. Every bottle is already where IGOR would put it.</p>
        )}
      </div>
      <p className="map-caption">
        Positions inside a unit are for display. IGOR picks the unit, not the shelf spot.
      </p>

      {problemGroups.length > 0 && (
        <div className="replay-problems">
          <h3>Problems on this layout</h3>
          {problemGroups.map(({ spot, lines }) => {
            const open = expandedSpots.has(spot);
            const shown = open ? lines : lines.slice(0, PROBLEM_LINES_SHOWN);
            const hidden = lines.length - PROBLEM_LINES_SHOWN;
            return (
              <div key={spot}>
                <ul>
                  {shown.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                {hidden > 0 && (
                  <button className="ghost small" aria-expanded={open} onClick={() => toggleSpot(spot)}>
                    {open ? "Show fewer" : `Show ${hidden} more`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {offMap.length > 0 && (
        <div className="replay-offmap">
          <h3>Not on the map</h3>
          <ul>
            {offMap.map((b) => (
              <li key={b.id}>
                {b.name}, {spotOf(b.id) === NONE ? "no location today" : `at ${label(spotOf(b.id))}`}.
              </li>
            ))}
          </ul>
        </div>
      )}

      {seq.blocked.length > 0 && (
        <div className="replay-blocked">
          <h3>
            Not moved: {seq.blocked.length === 1 ? "1 bottle stays where it is" : `${seq.blocked.length} bottles stay where they are`}
          </h3>
          {blockedGroups.map((g) => (
            <div key={g.heading}>
              <h4>{g.heading}</h4>
              <ul>
                {g.items.map((b) => (
                  <li key={b.bottleId}>
                    <strong>{b.name}</strong>. {b.reason}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {seq.blocked.some((b) => b.kind !== "frozen") && <p className="muted">After the other causes are fixed, rerun IGOR.</p>}
        </div>
      )}

      <h3>Moves</h3>
      <ol className="move-list" role="listbox" aria-label="Moves, in order">
        {seq.steps.map((s) => (
          <li
            key={s.n}
            role="option"
            aria-selected={s.n === index}
            className={s.n === index ? "move on" : "move"}
            onClick={() => go(s.n)}
            value={s.n}
            style={{ whiteSpace: "normal" }}
          >
            {s.name}: {label(s.from)} → {label(s.to)}
          </li>
        ))}
      </ol>
    </div>
  );
}
