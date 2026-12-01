# Idea: IGOR, the lab assistant that shelves your stockroom

## One-sentence pitch
Paste your chemical inventory and list your cabinets; IGOR looks up every bottle's hazards on PubChem and uses a compiler's register allocator to tell you which cabinet each bottle goes in, so no two incompatible chemicals share a shelf.

## Target user
A high-school chemistry teacher who inherited a stockroom shelved alphabetically (see problem.md: 48% of NJ inspected schools store incompatibles together).

## Category fit: Frankenstein
Three things that never meet:
1. **Compiler register allocation.** Chemicals are variables, "incompatible" is interference, cabinets are registers. DSatur graph coloring assigns bottles to cabinets. Bottles that cannot fit are "spilled", exactly like a register spill, with a reason ("buy a second corrosives cabinet").
2. **PubChem PUG-REST/PUG-View** (public NIH data, CORS-enabled) for GHS hazard statements of any chemical not in the bundled set.
3. **The EPA Chemical Segregation Chart**, encoded as a typed compatibility matrix, plus the UC Merced priority rule for multi-hazard chemicals.

Theme: Victor Frankenstein's lab. The stockroom is the monster; IGOR keeps it from waking up.

## First working version
1. Load an inventory: paste names/CAS numbers or CSV with an optional "current shelf" column. A demo "inherited, alphabetical stockroom" is one click.
2. Resolve each chemical: bundled dataset first, PubChem live lookup second. Show hazard group, H-codes, and source.
3. Audit: show every incompatible pair sharing a current shelf, with the reason from the EPA chart.
4. Describe cabinets: flammables cabinet, acid cabinet, corrosives cabinet, open shelves, with capacity.
5. Allocate: DSatur coloring with cabinet-type rules and capacity. Show the new layout as a shelf map and a spill list.
6. Print: a one-page shelving plan and cabinet labels.

## Kiro features
- Spec-driven: requirements, design, tasks in `.kiro/specs/igor/`.
- Property-based tests (fast-check) on the allocator: no incompatible pair ever shares a unit, capacity never exceeded, every bottle is placed or spilled with a reason, type rules always hold.
- Hooks: run the allocator property tests when allocator or matrix files are saved.
- Steering: safety wording (IGOR advises, the SDS decides), data provenance rule (every hazard shows its source), tech conventions.
- MCP: none at runtime. PubChem is called from the browser.

## Demo storyline (under 3 min)
0:00 the NJ 48% stat over a dark stockroom. 0:20 load the alphabetical demo stockroom: 14 red conflicts light up (acetic acid next to ammonium hydroxide, sodium metal near water-based solutions). 0:50 add the cabinets the school actually owns. 1:10 press "Allocate": bottles fly into cabinets, spill list says one more corrosives cabinet is needed. 1:40 type an unknown chemical, PubChem fills it in live. 2:10 print the plan. 2:30 Kiro: specs, the property tests, the hook firing. 2:50 close.
