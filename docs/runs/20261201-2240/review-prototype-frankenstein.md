# Review: IGOR prototype (Frankenstein, round 2 of 3, 2026-12-01)

I read the code but did not run it. This session had no shell, so the README's "24 tests" claim and the running UI are not verified.

## Round-1 fixes
- **Curated table: partly landed.** There are 125 hand-checked rows, PubChem is used only for lookup, and unknown chemicals wait for a group the user picks (`pubchem.ts:39`, `App.tsx` UnknownRow). Rows still have no source for their group: the CSV header is `name,cas,group,aliases,note,solo` (`curated.csv:1`). The hook named `curated-table-needs-sources` only checks that each row resolves on PubChem (`.kiro/hooks/igor.json:15-23`). MCP is still unused (`igor-safety-reviewer.json`, `"mcpServers": {}`).
- **Compiler side visible: landed.** The graph tab and its register caption are in `Graph.tsx:89-94`, and the trace tab is in `App.tsx`. Stage 1 is no longer borderline.
- **Real teacher inventory: not landed.** The README has no quote and no real inventory.

## Stage 1: pass, with a condition
- Category: pass. The stitch is now on screen.
- Kiro use: pass. The repo has a spec with iteration tasks (6.2, 6.3, 11.x), three hooks, fileMatch steering, and a custom agent whose 5 critical findings led to fixes.
- Condition: there is no live URL and no video yet (`tasks.md` tasks 13 and 14). Both are required by brief section 4, so this is a fail if they are not done by 2026-12-04 14:00 PT.

## Stage 2

| Criterion | Score | Reason |
|---|---|---|
| Potential Impact | 6 | The problem is real and sourced, but no teacher has used IGOR or confirmed they would. |
| Technological Implementation | 7 | Agent review, then fixes, then a new property test is a strong iteration story. There is no MCP and no Crew, and the sources hook is misnamed. |
| Design | 6 | The full flow from inventory to plan, shopping list and print is built. It is not deployed, and the safety notes never reach the user (see below). |
| Innovation/Idea | 7 | The spill becomes a shopping list, and the graph makes the mapping legible. Graph coloring itself is still a textbook move. |
| Presentation | 5 | The README demo flow is clear and fits in 3 minutes, but there is no video to judge. |

Average: 6.2 / 10 (round 1: 6.0).

## Biggest weakness
IGOR cannot be submitted yet: there is no live URL and no video, with about 2.5 days left.

Safety risk you may not have seen: task 11.3 says "warnings added" for ammonium chloride and sodium thiosulfate, but those warnings exist only in the CSV `note` column. `Bottle` has no `note` field (`types.ts:18-26`), and nothing under `app/src` reads `.note`. GN still has no incompatibilities (`groups.ts:152`). As a result, the plan can put ammonium chloride next to sodium hydroxide, or thiosulfate next to hydrochloric acid, with no warning. The peroxide-former and HF notes are hidden too.

## Top 3 changes, ranked by score gain per hour (one student, by 2026-12-04 14:00 PT)
1. **Deploy today (about 1 hour).** Put `app/dist` on GitHub Pages, Netlify or Vercel. Set `?demo` as the README link. Tick task 13. This clears the stage 1 condition and lifts Design by 1.
2. **Record the video (about 3 hours, Presentation 5 to 8).** Follow the README flow: 48% hook, Today (78 pairs), Plan, shopping list "Try it", graph, trace, PubChem lookup, print. Give 40 seconds to Kiro: show the safety agent's report, the fix commits, and the property test going red then green.
3. **Make the notes count (about 1 hour, Impact and Design +1).** Mark ammonium chloride and sodium thiosulfate as `solo`, or move them out of GN. Also carry `note` onto `Bottle` and show it on the plan and the printout. Add one test that pins ammonium chloride away from sodium hydroxide. This also makes task 11.3 true.

Skip in round 3: OCR (task 15) and MCP retrofits. If time is left after these three, rename the hook to match what it checks, or add a `source` column.
