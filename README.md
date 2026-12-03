# IGOR, the stockroom lab assistant

Paste a school's chemical inventory, list the cabinets it owns, and IGOR says which cabinet each bottle goes in so that no two incompatible chemicals share a shelf. When something can't fit, IGOR says what to buy.

Kiroween 2026 entry, **Frankenstein** category. Built with Kiro.

**Live demo:** https://oscar-chj.github.io/igor/?demo

## The problem
- New Jersey DEP inspectors found that **48% of inspected schools store incompatible chemicals together** ([NJ DEP School Chemical Management](https://www.nj.gov/dep/enforcement/schoolchem.html)).
- University safety offices name the cause: alphabetical shelving puts incompatible chemicals side by side ([U. Maryland EHS](https://www.umaryland.edu/ehs/research-safety/chemical-safety/chemical-segregation-storage-and-incompatible-chemicals/)).
- The rules exist as a PDF table ([EPA Chemical Segregation Chart](https://www.uab.edu/ehs/images/docs/chem/EPA_Chemical_Segregation_Chart_2014-08-20.pdf)). Applying it to 100 bottles and 5 cabinets by hand is a puzzle a busy teacher doesn't have time for.

Full write-up: [`docs/runs/20261201-2240/problem.md`](docs/runs/20261201-2240/problem.md).

## The Frankenstein stitch
IGOR stitches together three things that don't normally meet:

1. **A compiler's register allocator.** Bottles are variables, "incompatible" is interference, cabinets are registers, and a bottle that can't be placed is a *spill*. IGOR uses DSatur-ordered greedy coloring with seeded restarts. The Interference graph and Allocation trace tabs show this directly.
2. **PubChem** (NIH public data). It supplies the hazard codes for the 125 bundled chemicals and does live lookups for anything else from the browser.
3. **The EPA Chemical Segregation Chart**, encoded as a 12-group compatibility matrix in [`app/src/lib/groups.ts`](app/src/lib/groups.ts).

## Try it
```sh
docker compose up -d app        # first run builds the image and installs dependencies
# open http://localhost:5173/?demo
docker compose run --rm --no-deps -T app npm test         # 84 tests, incl. property tests
docker compose run --rm --no-deps -T app npm run build    # static site in app/dist
```
Demo flow: **Today** (78 dangerous pairs in an alphabetical stockroom) → **IGOR's plan** (where each bottle goes, what spilled, the shopping list, and "Try it") → **Interference graph** → **Allocation trace** → **Walk the moves** → Ask PubChem about "Zinc chloride" → Print.

## Safety design
- Storage groups come from a hand-checked table ([`app/scripts/curated.csv`](app/scripts/curated.csv)), never from hazard codes alone. H314 covers both acids and bases.
- An unknown chemical stays "unclassified" until the user picks a group. PubChem only suggests a group, and makes no suggestion when the codes are ambiguous.
- The safety contract is enforced by property-based tests ([`allocate.property.test.ts`](app/src/lib/allocate.property.test.ts), 300 random stockrooms per property). IGOR never puts incompatible groups together, never mixes a store-alone chemical with others, honours per-chemical keep-apart rules (ammonium chloride vs bases, thiosulfate vs acids), never exceeds capacity, never puts acids on metal shelves, accounts for every bottle, and never places explosives.
- IGOR gives advice. The SDS and the district safety officer decide.

## How Kiro was used
| Kiro feature | Where | What it did |
|---|---|---|
| Spec-driven development | [`.kiro/specs/igor/`](.kiro/specs/igor/) | EARS requirements (R1 to R7), a design that maps the compiler to the stockroom, and tasks that record each iteration |
| Steering | [`.kiro/steering/`](.kiro/steering/) | `product.md` (user, scope, keep the compiler visible), `tech.md` (Docker-only commands, determinism), `safety.md` (fileMatch on logic files: never guess groups from codes, "when unsure, separate") |
| Hooks | [`.kiro/hooks/igor.json`](.kiro/hooks/igor.json) | Saving the allocator, matrix or dataset reruns the property tests in Docker. Saving the CSV rebuilds the dataset from PubChem. Saving `App.tsx` triggers a review of safety copy |
| Custom agents | [`.kiro/agents/`](.kiro/agents/) | `igor-safety-reviewer` audited the table and matrix and found 5 critical issues, all fixed (tasks 11.1 to 11.3). It ran alongside the problem-finder, ideation and Frankenstein-reviewer agents that picked this idea |
| Property-based testing | `app/src/lib/*.test.ts` | fast-check properties drawn from requirement R5 |

The full agent trail, from the reviewed idea to the safety review, is in [`docs/runs/20261201-2240/`](docs/runs/20261201-2240/) and [`docs/review/`](docs/review/).

## Data and licenses
- Hazard statements: PubChem, NIH (public domain). Each chemical links to its PubChem page.
- Code: MIT, see [LICENSE](LICENSE).
- Music in the demo video: "Comfortable Mystery" by Kevin MacLeod (incompetech.com), licensed under [Creative Commons: By Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
- Narration in the demo video: Piper TTS with the en_US LJ Speech "high" voice. LJ Speech is public domain.
- 3D models: Mini Characters and Mini Shop by Kenney (www.kenney.nl), CC0.
