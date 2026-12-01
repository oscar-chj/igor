# Review: idea 1 (Costume Contest), Hex Bay, round 1 of 3

Standard: `docs/kiroween-2026-brief.md` section 4 (rules) and section 6 (rubric). Idea source: `docs/runs/20261201-2147/idea-1-costume-contest-1.md`.

## Stage 1: PASS

- **Category fit: yes.** The spooky UI does the app's job. Each ghost is a validation error pinned to the line item that caused it, and the sealed "Lay to rest" button blocks a bad invoice. Removing the theme removes the error display, which matches the Costume Contest rule in brief section 8.
- **Visible Kiro use: yes.** Specs, steering, two hooks, property-based testing, and an MCP server are named, and the demo shows them for 20 seconds (beat 6). Brief section 4 lists all of these as write-up topics.

## Stage 2 scores

| Criterion | Score | Reason |
|---|---|---|
| Potential Impact | 4/10 | The user is plausible, but the pain is still unverified (`problem-1.md` lists no evidence), and a customer-facing invoice tool with a haunted skin may not be something a real shop adopts after October. |
| Technological Implementation | 6/10 | Several Kiro features are used with clear purposes (PBT on invoice math, hook on rule save), but the MCP server is misplaced: the app's ghost rules would query SQLite directly at runtime, so MCP adds nothing judges can see Kiro doing. No Crew and no plan to show iteration. |
| Design | 6/10 | Ghost-per-line-item and the breaking seal are deliberate and functional, but five features (handwriting OCR, estimate, rules, invoice PDF, board) in the 3 days left before the 2026-12-04 14:00 PT deadline (brief, "Deadlines") puts "finished, not a prototype" at risk. |
| Innovation/Idea | 5/10 | Repair-shop invoicing exists, and inline error badges are a standard pattern; recasting validation as hauntings is a fresh skin on a familiar mechanism, not a new combination of tech or data. |
| Presentation | 7/10 | The storyline runs start to finish in under 3 minutes and each beat ties the UI to the problem, but the live handwriting extraction in beat 2 is the riskiest step to demo, and the problem is asserted by a caption with no evidence. |

Weighted total: 5.6/10.

## Biggest weakness

Potential Impact rests on a problem with zero evidence, so judges have no reason to believe a real service writer loses time or money to re-keying errors.

## One concrete fix

Add one dated, linked source (a mechanic forum thread, Reddit post, or trade article) describing re-keying or invoice errors at a small shop, and quote it on screen in the 0:00 to 0:20 beat in place of the generic caption.

## Other risks for the ideation agent

- **MCP placement.** Move MCP to build time: let Kiro query the parts-catalog MCP server while writing ghost rules or seeding test data, and show that in beat 6. Keep the runtime lookup as plain SQLite.
- **Scope.** If time runs short, cut handwriting OCR first and capture from a typed or pre-scanned form. The ghosts are the costume; the OCR is not.
- **Invoice output.** Say whether the exported PDF is themed. A haunted PDF sent to a customer hurts adoption; a plain PDF keeps the theme where it supports the work.
