---
inclusion: fileMatch
fileMatchPattern: ["app/src/lib/**/*.ts", "app/scripts/**", "app/src/App.tsx"]
---
# Safety rules for IGOR code and copy

1. IGOR advises; the Safety Data Sheet and the district safety officer decide. Never write copy that says a layout is "certified", "compliant" or "guaranteed safe".
2. Every storage group comes from the hand-checked table `app/scripts/curated.csv`. Do not assign a group from GHS hazard codes alone. H314 covers acids and bases, so a code-only guess can put an acid next to a base.
3. A chemical outside the table is "unclassified" until the user picks a group. A PubChem suggestion is shown as a suggestion, with its reason, and is never applied automatically.
4. Every compatibility rule in `app/src/lib/groups.ts` must trace to the EPA Chemical Segregation Chart (link at the top of that file). If you add or change a rule, cite the chart line in a comment.
5. When unsure, separate. A false "incompatible" costs a shelf; a false "compatible" can cost a fire.
6. Explosives (dry picric acid, dry DNPH) are never placed. The only advice is: do not move it, call hazmat.
7. The allocator's safety properties live in `app/src/lib/allocate.property.test.ts`. A change that weakens one of them is a bug, not a trade-off.
