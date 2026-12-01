# Review: idea 1 (Resurrection), Carbon Copy, round 1 of 3

Standard: `docs/kiroween-2026-brief.md` section 4 (rules) and section 6 (rubric). Idea source: `docs/runs/20261201-2147/idea-1-resurrection-1.md` lines 1 to 40.

## Stage 1: PASS

- **Category fit: pass.** The carbonless triplicate repair order is a specific old technology, and the idea rebuilds it to fix a new problem (copying between paper and billing software). That matches the second clause of the rule, "rebuild old tech to solve new problems" (brief section 8). It is not "dead" tech, since the idea itself says many small shops still use paper, so do not pitch it as a revival.
- **Visible Kiro use: pass.** Specs, steering, two concrete hooks, an MCP server, and property-based tests are each tied to a named part of the app, and demo beat 6 shows them on screen (brief section 4 and section 6, criterion 2).

## Stage 2 scores

| Criterion | Score | Reason |
|---|---|---|
| Potential Impact | 5/10 | The user and the job flow are concrete, but the pain is still unverified (`problem-1.md` lines 4 to 6), and the "nobody types it into billing again" claim is not shown: the writer still types the order once, and the CSV goes to an unnamed "billing tool." |
| Technological Implementation | 7/10 | Several features with specific jobs, and the four cross-copy invariants are well suited to property-based testing. The MCP server only wraps one public REST API, Crew is not used, and the spec-change hook that "regenerates the field mapping" is vague about what it outputs. |
| Design | 6/10 | The layered white/yellow/pink sheets with a tear-off are a deliberate visual idea that supports the function. The scope (customer link, signature, per-line approval, add-on re-approval, tablet view, form-layout PDF, CSV) is large for a build that must ship by 2026-12-04 14:00 PT (brief, Deadlines), so the risk is a prototype, not a finished product. |
| Innovation/Idea | 6/10 | Pairing the NCR form metaphor with property tests that enforce "the copies always agree" is an original combination, and NHTSA vPIC is a public dataset. Digital estimates with customer approval by link already exist in shop-management software (reviewer opinion, not sourced), so the workflow itself is not new. |
| Presentation | 7/10 | The story covers the whole flow on one car, and the moment where a test catches a declined line leaking onto the invoice is memorable. Seven beats in three minutes is tight, and the opening caption "typed three times" invites the question of why typing once into this app beats typing once into billing. |

Weighted total: 6.2/10.

## Biggest weakness

The core promise, zero retyping, is never proven. The service writer still types the whole order into Carbon Copy, and the invoice export targets a billing tool the idea does not name, so a judge cannot see where the saved work comes from.

## One concrete fix

Name one billing destination (for example, QuickBooks Online) and show the exported pink invoice landing in it during demo beat 5. If you cannot confirm that tool's invoice import format today, cut the CSV export and pitch the pink copy as the shop's final bill, which also shrinks the scope.
