# Requirements: IGOR, the stockroom lab assistant

Problem and evidence: `docs/runs/20261201-2240/problem.md`. Rules source: EPA Chemical Segregation Chart.

## R1 Inventory input
**User story:** As a teacher, I want to paste my inventory as plain lines, so that I don't need a special file format.

1. WHEN the user pastes lines of `name, location, count` THE SYSTEM SHALL create one bottle per counted item.
2. WHEN a line has no location or count THE SYSTEM SHALL treat the location as unknown and the count as 1.
3. WHEN a name, alias, label spelling (for example "HCl 6M", "glacial acetic acid") or CAS number matches the bundled table THE SYSTEM SHALL use that table row's storage group.
4. WHEN the user clicks "Load an inherited stockroom", or opens the app with `?demo`, THE SYSTEM SHALL load the demo inventory and storage units.
5. THE SYSTEM SHALL keep the inventory, units and chosen groups in the browser between visits.

## R2 Unknown chemicals
**User story:** As a teacher, I want IGOR to look up a chemical it doesn't know, without guessing on my behalf.

1. WHEN a line matches no table row THE SYSTEM SHALL mark its bottles "unclassified" and list the chemical under "IGOR doesn't know these yet".
2. WHEN the user clicks "Ask PubChem" THE SYSTEM SHALL fetch the compound title, formula and GHS hazard statements from PubChem and show a suggested group with its reason.
3. IF the hazard codes include H314 or H290 and the name does not show acid or base THE SYSTEM SHALL make no suggestion and say why.
4. THE SYSTEM SHALL NOT place an unclassified bottle until the user chooses a group.
5. IF PubChem is unreachable or has no match THE SYSTEM SHALL say so and leave the bottle unclassified.

## R3 Audit of today's layout
**User story:** As a teacher, I want to see what is dangerous about my stockroom right now.

1. WHEN two bottles with incompatible groups share a location THE SYSTEM SHALL list the pair, the location, and a plain-language hazard.
2. WHEN a location matches a storage unit's name and a bottle's group is not allowed in that unit's type THE SYSTEM SHALL list it as a placement problem.
3. THE SYSTEM SHALL show the total number of dangerous pairs as the headline.

## R4 Storage units
**User story:** As a teacher, I want to describe the cabinets and shelves I actually own.

1. THE SYSTEM SHALL let the user add, rename, retype (flammables cabinet, corrosives cabinet, open shelf), resize and remove units, and mark a shelf as metal.
2. WHEN the units change THE SYSTEM SHALL recompute the plan immediately.

## R5 Allocation (the safety contract)
**User story:** As a teacher, I want a plan that tells me where each bottle goes, and what to buy or remove when it can't fit.

1. THE SYSTEM SHALL NOT place two bottles with incompatible groups in the same unit.
2. THE SYSTEM SHALL NOT place more bottles in a unit than its capacity.
3. THE SYSTEM SHALL place a bottle only in a unit type its group allows, and SHALL NOT place an acid on a metal shelf.
4. THE SYSTEM SHALL either place or spill every bottle, exactly once, and every spill SHALL carry a reason.
5. WHEN a bottle is an explosive THE SYSTEM SHALL spill it with "Do not store. Contact your hazmat or EHS contact."
6. WHEN no safe unit is left THE SYSTEM SHALL say which unit type to add, or that space is full.
7. THE SYSTEM SHALL prefer, in order: fewer spills, groups in their preferred unit type, fewer moves from today's location, fewer units used.
8. THE SYSTEM SHALL return the same plan for the same input.
9. WHEN a chemical is marked "store alone" THE SYSTEM SHALL NOT place it in a unit with any other chemical.
10. WHEN bottles are spilled for lack of space or conflicts THE SYSTEM SHALL suggest the fewest extra units that fit every storable bottle.

## R6 Show the compiler
**User story:** As a judge or curious teacher, I want to see why the plan looks the way it does.

1. THE SYSTEM SHALL draw the interference graph of the groups present, with a ring per assigned unit and a dashed ring for spilled groups.
2. THE SYSTEM SHALL show an allocation trace, one line per bottle, in compiler style.

## R7 Print and provenance
1. WHEN the user clicks "Print the plan" THE SYSTEM SHALL print a plain, one-unit-per-section plan with the spills.
2. THE SYSTEM SHALL link every bundled chemical to its PubChem page and name the EPA chart as the rule source.
3. THE SYSTEM SHALL state that IGOR advises and the SDS and safety officer decide.
