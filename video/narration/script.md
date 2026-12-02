# IGOR demo narration

Scene order, start times and targets come from `video/src/IgorDemo.tsx` (the `D` frame table, 30 fps, `Series` order). Numbers come from the on-screen captions and `video/public/shots/facts.json`. Estimates use 2.4 words per second. Total runtime of the video is 4500 frames, 2:30.

## 1. Title (00:00)

Target: 5 s (150 frames)

> IGOR is for teachers with no safety officer on site.

Words: 10. Estimate: 4.2 s, ends at 4.6 s with the fade-in. Fits.

## 2. User (00:05)

Target: 11 s (330 frames)

> They inherited the stockroom. New Jersey's environmental department, the D. E. P., found forty-eight percent of inspected schools storing incompatible chemicals together.

Words: 23. Estimate: 9.6 s, ends at 10.0 s. Fits.

## 3. Problem: alphabetical shelving (00:16)

Target: 8 s (240 frames)

> University safety offices blame alphabetical shelving. Here, acetic acid sits beside a base, one of twenty problems.

Words: 17. Estimate: 7.1 s, ends at 7.5 s. Fits.

## 4. The app (00:24)

Target: 9 s (270 frames)

> You paste in the forty-five bottles and list the storage you own. IGOR answers in four tabs.

Words: 18. Estimate: 7.5 s, ends at 7.9 s. Fits.

## 5. Today (00:33)

Target: 12 s (360 frames)

> The Today tab finds seventy-eight incompatible pairs sharing shelves, plus seven chemicals in the wrong kind of storage. It gives the reason for every pair.

Words: 26. Estimate: 10.8 s, ends at 11.2 s. Fits.

## 6. IGOR's plan (00:45)

Target: 19 s (570 frames)

> The plan places thirty-nine of forty-five bottles safely, in thirty-three moves. For the other six, it explains why. Its shopping list adds two corrosives cabinets and two open shelves. Each cabinet lists its bottles and which shelf they come from.

Words: 43. Estimate: 17.9 s, ends at 18.3 s. Fits.

## 7. Try it (01:04)

Target: 13 s (390 frames)

> Click Try it, and IGOR plans again with those four units and fits forty-three. Your hazmat contact should remove the picric acid, and zinc chloride needs a group.

Words: 29. Estimate: 12.1 s, ends at 12.5 s. Fits.

## 8. Interference graph (01:17)

Target: 15 s (450 frames)

> This comes from compilers, which put variables into a few slots and separate clashing pairs. Here, chemical groups are variables and cabinets are slots. A bottle with no safe cabinet is a spill.

Words: 33. Estimate: 13.8 s, ends at 14.2 s. Fits.

## 9. Allocation trace (01:32)

Target: 10 s (300 frames)

> The trace logs every decision, starting with the two bottles IGOR refuses to place. You get the same plan on each run.

Words: 22. Estimate: 9.2 s, ends at 9.6 s. Fits.

## 10. Safety: no guessing (01:42)

Target: 13 s (390 frames)

> Zinc chloride isn't among the hundred and twenty-five I grouped by hand. PubChem says corrosive, which covers acids and bases, so IGOR won't guess. You choose the group.

Words: 29. Estimate: 12.1 s, ends at 12.5 s. Fits.

## 11. Safety: property-based tests (01:55)

Target: 10 s (300 frames)

> I test each safety rule against three hundred random stockrooms, and all twenty-nine tests pass. No chemist has checked my groups.

Words: 22. Estimate: 9.2 s, ends at 9.6 s. Fits.

## 12. Print (02:05)

Target: 7 s (210 frames)

> You print the plan on a plain page and take it into the stockroom.

Words: 14. Estimate: 5.8 s, ends at 6.2 s. Fits.

## 13. Why this fits (02:12)

Target: 7 s (210 frames)

> I chose the compiler method because a teacher needs every bottle placed or explained.

Words: 14. Estimate: 5.8 s, ends at 6.2 s. Fits.

## 14. Close (02:19)

Target: 11 s (330 frames)

> I built it with Kiro specs, steering, hooks and agents. Please try the free live demo. It's linked in the README.

Words: 22. Estimate: 9.2 s, ends at 9.6 s. Fits.

## Totals

Words: 322. Estimate: 134.2 s (2:14) of narration in a 2:30 video. No scene runs over its target. The tightest scenes are Title, Allocation trace and Property-based tests, each with 0.43 s to spare.

Counting rule: hyphenated numbers count as two words ("forty-eight"), each spoken letter counts as one ("D. E. P." is three), and "README" counts as two ("read me").

## Notes for the narrator

- Read "D. E. P." as three letters and "README" as "read me".
- Start each line after the 0.4 s fade-in. Each scene also fades out over its last 0.4 s.
- No URL is spoken. The close points to the README, which matches the on-screen text.

## Open checks (human review before recording)

- "No chemist has checked my groups" comes from the owner's brief, not from a caption or `facts.json`. The README calls the table "hand-checked". Confirm the wording.
- "New Jersey's environmental department" expands D. E. P. (Department of Environmental Protection) from general knowledge. The docs only say "New Jersey DEP".
- "University safety offices blame alphabetical shelving" paraphrases the U. Maryland EHS source in `docs/runs/20261201-2240/problem.md`.
- "Your hazmat contact should remove the picric acid" paraphrases "Do not store. Contact your hazmat or EHS contact for removal."
- Scene 8 says "slots" instead of "registers" so a teacher can follow. The on-screen table still says "register".
