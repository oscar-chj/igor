# Review: idea 1 (Skeleton Crew), Bonepile, round 1 of 3

Standard: `docs/kiroween-2026-brief.md` section 4 (rules, lines 39-46) and section 6 (rubric, lines 59-71). Idea file: `docs/runs/20261201-2147/idea-1-skeleton-crew-1.md`.

## Stage 1: PASS

- **Category fit: pass, with a risk.** One `core/` plus two packs deployed as two apps at two URLs matches "one lean, reusable template that supports two separate apps" (brief line 81). The risk is that the idea file itself says the apps "differ only in their config pack and theme." Auto and bike repair run the same workflow, so a judge may see one app with two skins rather than two separate apps.
- **Kiro use: pass.** Specs, steering, hooks, property-based testing, MCP, and a custom agent are each tied to a concrete artifact, and the demo shows them (2:05-3:00).

## Stage 2 scores

| Criterion | Score | Reason |
|---|---|---|
| Potential Impact | 5/10 | The user and the re-keying pain are concrete and the demo is tied to them, but the problem is still unverified (idea line 10), and existing shop software already sends estimate approval links (reviewer opinion, not sourced). |
| Technological Implementation | 7/10 | Six Kiro features with real jobs, and the property tests that run against every pack are a strong proof of the skeleton; MCP is used only during development, Crew is unused, and there is no plan to show iteration. |
| Design | 4/10 | The scope (vision extraction, pricing, PDF, approval links, CSV, two deploys) is large for a finished product, and the idea says nothing about UI, so it risks shipping as a prototype. |
| Innovation/Idea | 4/10 | Photo-to-invoice for repair shops is a familiar product type, and the second app repeats the first in a new trade; the free NHTSA vPIC dataset is the only unusual ingredient. |
| Presentation | 6/10 | The greasy ticket, the phone approval, and the live third pack are memorable beats, but three apps plus Kiro proof in 3:00 is tight, and the problem claim has no evidence on screen. |

Weighted total: 5.2/10.

## Biggest weakness

The two apps are the same workflow with different settings. That weakens the Skeleton Crew fit ("two separate apps") and the Innovation score at the same time.

## One concrete fix

Give SpokeBones one step that BayBones does not have, added through a core extension point rather than a fork. For example, check the frame serial against the Bike Index stolen-bike registry at intake and block the estimate if it matches. This makes the apps visibly different, adds a second public dataset, and gives MCP a runtime job. Before committing, confirm that Bike Index has a public API and check its terms; the reviewer did not verify this.

## Other risks for the ideation agent

- **Labor-hour data:** "1.8 book hours" needs a labor-time source, and the common labor guides are commercial products (reviewer knowledge, not verified). Say where the hours come from, or let the shop enter them.
- **NHTSA vPIC:** the idea's author did not check that the API is available (idea, final line). The reviewer did not fetch it either. Call it once before building on it.
- **Handwriting extraction:** the live demo depends on a vision model reading a messy ticket correctly. Record the demo with a known-good ticket, and show the editable form fixing one wrong field so the step looks deliberate.
