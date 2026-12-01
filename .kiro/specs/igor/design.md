# Design: IGOR

## Architecture
A static single-page app. No backend, no accounts, no API keys.

```
curated.csv --(build-dataset.mjs, in Docker, PubChem PUG-REST)--> chemicals.json (bundled)
                                                                         |
textarea --parseInventory--> rows --toBottles(overrides)--> bottles ----+--> audit()    --> Today tab
units editor --------------------------------------------------> units -+--> allocate() --> Plan, Graph, Trace tabs
"Ask PubChem" --lookupPubChem--> suggestion --user picks--> overrides
```

| Module | Responsibility |
|---|---|
| `lib/groups.ts` | 12 EPA storage groups, the compatibility matrix (symmetric closure of the chart's "incompatibles" column), allowed unit types, hazard wording. |
| `lib/inventory.ts` | Parsing, label-spelling normalisation, lookup by name, alias or CAS. |
| `lib/audit.ts` | Conflicts in today's layout. |
| `lib/allocate.ts` | The register allocator. |
| `lib/pubchem.ts` | Live lookup and the cautious group suggestion. |
| `scripts/build-dataset.mjs` | Builds `chemicals.json`: group from the CSV, CID, title and H-codes from PubChem. |

## The Frankenstein stitch: register allocation
| Compiler | IGOR |
|---|---|
| virtual register | bottle |
| interference edge | the EPA chart says the two groups may not be stored together |
| physical register | cabinet or shelf, with a type and a capacity |
| register class | unit types a group may use (flammables only for flammable liquids) |
| spill | a bottle IGOR cannot place safely, with the reason and what to add |

Algorithm: greedy assignment over groups in DSatur-like order (fewest allowed units first, then most interference, then most bottles). Inside a group, bottles that already have a location go first so they can stay. Each bottle picks the best candidate unit by: already holds its group, is the group's preferred unit type, is where the bottle sits now, then pack or isolate. The search repeats with 300 seeded shuffles of the group order and both pack and isolate preferences, and keeps the run with the lowest `(spills, not-preferred placements, moves, units used)`.

Why greedy plus restarts and not an exact solver: the safety rules are checked on every single placement, so any run is safe; the search only affects quality. A stockroom has at most 12 groups and a few dozen units, so 600 runs take milliseconds.

## Classification
- Bundled chemicals: group hand-assigned in `curated.csv` from the EPA chart's examples and the chemical's PubChem GHS record. Multi-hazard chemicals follow the UC Merced priority order, except where the EPA chart names the chemical in a group (acetic acid is an organic acid, triethylamine an organic base).
- Unknown chemicals: suggestion only. Corrosive codes without an acid or base name give no suggestion.

## Error handling
- PubChem 404: "PubChem has no match. Check the label spelling."
- PubChem down: message with the HTTP status; the bottle stays unclassified.
- localStorage unavailable or corrupt: fall back to defaults.

## Testing strategy
- Property-based (fast-check, 300 runs each) in `allocate.property.test.ts`: R5.1 to R5.5 and R5.8, plus "every group gets a dedicated roomy unit means zero spills".
- Example tests: the matrix is symmetric and encodes the chart's headline rules; dataset rows have valid group, CAS and source; label spellings resolve; the PubChem suggestion refuses H314-only guesses; the demo stockroom's outcome is pinned.
