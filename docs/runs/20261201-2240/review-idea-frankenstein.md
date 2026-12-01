# Review: IGOR (Frankenstein, round 1 of 3, 2026-12-01)

Also checked against Best Student Project. That award has no separate rubric (brief section 7), so the stage 2 scores below are what count.

## Stage 1: pass, borderline on category
- Category: pass. Compiler register allocation plus PubChem plus the EPA chart is an unusual combination. Risk: DSatur is plain graph coloring, and the UI never shows the compiler side. Judges may then see an inventory app that calls an API.
- Kiro use: pass. Specs, property-based tests, hooks and steering are all visible. There is no MCP or Crew, so Kiro use is moderate rather than deep.

## Stage 2

| Criterion | Score | Reason |
|---|---|---|
| Potential Impact | 6 | The user is real and the NJ DEP 48% figure is sourced (problem.md). No teacher has confirmed they would use it, and stockrooms get reshelved rarely. |
| Technological Implementation | 6 | Property tests on the allocator fit Kiro's PBT feature well. There is no MCP, no Crew, and no plan to show iteration. |
| Design | 5 | Six steps plus a shelf map, animation, printing and labels is too much for one student by 2026-12-04 14:00 PT. Expect an unfinished, prototype-level result. |
| Innovation/Idea | 6 | The spill-equals-"buy a cabinet" mapping is clever. Graph coloring for chemical storage is, as far as I know, a standard textbook exercise (not verified), which weakens originality. |
| Presentation | 7 | The demo has a sourced hook, a visible before and after, and a live lookup, all inside 3 minutes. The Kiro segment is 20 seconds, which is too short for the feature that carries 20% of the score. |

Average: 6.0 / 10.

## Biggest weakness
Live PubChem data cannot sort chemicals into the reactivity groups the EPA chart needs. GHS H-codes describe hazards, not chemistry. For example, H314 (causes severe burns) applies to both acetic acid and ammonium hydroxide, so H-codes cannot separate an acid from a base. The demo's headline conflict depends on that separation. This is my own knowledge of GHS; I have not checked it against PubChem records. If classification is wrong, the allocator can confidently put incompatible chemicals together, which is a safety failure.

## One concrete fix
Bundle a hand-checked table of about 80 to 100 common school chemicals. Each row gives CAS number, EPA group, and a source URL (the SDS or the chart row). Use PubChem only to match names to CAS numbers and to display H-codes. Any chemical outside the table is marked "group unknown: choose one," and the allocator does not place it until a group is chosen.

## Top 3 changes that would most raise the score (one student, by 2026-12-04 14:00 PT)
1. **Curated table, built in Kiro with MCP during development** (raises Impact, Tech). Do the fix above. Build the table in Kiro with a fetch or PubChem MCP server and log every source. Add a hook that fails when any row has no source URL. This gives MCP a real job and leaves visible iteration in the repo. About 4 hours.
2. **Show the compiler side in the UI** (raises Innovation, Presentation, and secures stage 1). Add an interference-graph panel next to the shelf map: nodes are bottles, edges are conflicts, colors are cabinets, and spilled nodes are marked. In the video, say "this is how a compiler assigns registers" in one sentence. Pay for it by dropping animation and cabinet labels. About 3 hours.
3. **One real inventory from one real teacher or lab tech** (raises Impact, Presentation). Today, email a former chemistry teacher or your university's lab tech. Run their inventory, or an anonymized copy, through IGOR. Put one quoted sentence from them in the video and README. If nobody answers by 2026-12-03, say so and keep the demo stockroom. About 1 hour of your time.

Cut list if time runs short: drop cabinet labels, the CSV "current shelf" column (use the demo stockroom only), and any animation. Keep audit, allocate and print.
