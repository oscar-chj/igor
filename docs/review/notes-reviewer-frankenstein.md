# Frankenstein reviewer notes

## Run 20261201-2147

### Idea 1, Frankenstein 1: Bay Stitch (round 1 of 3, 2026-12-01)

- Output: `docs/runs/20261201-2147/review-idea-1-frankenstein-1.md`.
- Stage 1 pass. Scores: Impact 4, Tech 7, Design 5, Innovation 7, Presentation 7. Total 6.0.
- Biggest weakness: the BLE OBD dongle link and browser support (no Web Bluetooth or Web Serial on iOS; Classic-only dongles). Reviewer knowledge, not fetched.
- Fix asked for: a one-hour Android Chrome plus BLE dongle spike before specs; print-to-PDF fallback.
- Watch in round 2: spike result, scope cut to fit the 2026-12-04 14:00 PT deadline, whether the problem gained evidence, whether runtime MCP is dropped or justified.

## Run 20261201-2240

### IGOR, chemical stockroom allocator (round 1 of 3, 2026-12-01)

- Output: `docs/runs/20261201-2240/review-idea-frankenstein.md`. Also targets Best Student Project (no separate rubric, brief section 7).
- Stage 1 pass, borderline on category: the compiler side is invisible in the UI. Scores: Impact 6, Tech 6, Design 5, Innovation 6, Presentation 7. Average 6.0.
- Biggest weakness: GHS H-codes cannot assign EPA reactivity groups (H314 covers both acids and bases). Reviewer knowledge, not checked against PubChem.
- Fix asked for: a curated table of about 100 chemicals with a source per row; PubChem only for name lookup; unknowns need a user-chosen group.
- Top 3 changes: curated table built with MCP during development plus a provenance hook; an interference-graph panel; one real teacher inventory.
- Watch in round 2: whether the classification fix landed, the scope cut, whether MCP is used for a real job, and whether the "graph coloring is a textbook example" originality risk is addressed.

### IGOR prototype (round 2 of 3, 2026-12-01)

- Output: `docs/runs/20261201-2240/review-prototype-frankenstein.md`. Code read, not run (no shell this session).
- Round-1 fixes: curated table partial (no per-row source, no MCP); graph and trace panels landed; teacher inventory not landed.
- Stage 1 pass, conditional on the live URL and video (tasks 13 and 14 open). Scores: Impact 6, Tech 7, Design 6, Innovation 7, Presentation 5. Average 6.2.
- Found: CSV `note` warnings never reach the UI (`types.ts` Bottle has no note; nothing in app/src reads `.note`). GN is compatible with IB and acids, so NH4Cl can sit with NaOH. Task 11.3's "warnings added" claim is not true in the UI.
- Top 3: deploy (1 h), video (3 h), solo flag or regroup for NH4Cl and thiosulfate plus visible notes (1 h).
- Watch in round 3: the live URL works, the video is under 3 min with a Kiro segment, the NH4Cl/NaOH test exists, and the tests actually pass.

## Standing checks for every idea

- Deadline is 2026-12-04 14:00 PT (brief, "Deadlines"). Score Design against what can be finished by then.
- Live app URL is required (brief section 4). Hardware-dependent ideas need a judge-usable path.
