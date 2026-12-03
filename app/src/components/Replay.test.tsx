// The walkthrough must tell the teacher why each blocked bottle stays put, with the 3D room in place.
// Rendered on the server, so three.js never runs here: the room is lazy and shows its fallback.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { allocate } from "../lib/allocate";
import { DEMO_INVENTORY, DEMO_UNITS } from "../lib/demo";
import { parseInventory, toBottles } from "../lib/inventory";
import { buildSequence } from "../lib/moves";
import { Replay } from "./Replay";

const unescape = (html: string) =>
  html
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

describe("Replay on the demo stockroom", () => {
  const bottles = toBottles(parseInventory(DEMO_INVENTORY), {});
  const plan = allocate(bottles, DEMO_UNITS);
  const seq = buildSequence(bottles, DEMO_UNITS, plan);
  const html = unescape(renderToStaticMarkup(<Replay bottles={bottles} units={DEMO_UNITS} plan={plan} />));

  it("lists every blocked bottle with its reason", () => {
    expect(seq.blocked.length).toBeGreaterThan(0);
    for (const b of seq.blocked) expect(html).toContain(b.reason);
  });

  it("shows the room's loading line while three.js loads", () => {
    expect(html).toContain("Loading the room…");
  });
});
