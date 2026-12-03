# IGOR demo narration

Scene order, start times and targets come from `video/src/IgorDemo.tsx` (the `D` frame table, 30 fps, `Series` order). Numbers come from the on-screen captions and `video/public/shots/facts.json`. "Audio" is the measured length of `video/public/audio/narration/scene-NN.wav`; each clip starts 0.4 s into its scene. Total runtime of the video is 4500 frames, 2:30.

## 1. Title (00:00)

Target: 5 s (150 frames)

> IGOR is for teachers with no safety officer on site.

Audio: 3.6 s, ends at 4.0 s. Fits.

## 2. User (00:05)

Target: 11 s (330 frames)

> They inherited the stockroom. New Jersey's environmental department, the D. E. P., found forty-eight percent of inspected schools storing incompatible chemicals together.

Audio: 10.2 s, ends at 10.6 s. Fits.

## 3. Problem: alphabetical shelving (00:16)

Target: 8 s (240 frames)

> University safety offices blame alphabetical shelving. Here, acetic acid sits beside a base, one of twenty problems.

Audio: 7.2 s, ends at 7.6 s. Fits.

## 4. The app (00:24)

Target: 7.7 s (230 frames)

> You paste in the forty-five bottles and list the storage you own. IGOR answers in five tabs.

Audio: 5.6 s, ends at 6.0 s. Fits.

## 5. Today (00:32)

Target: 11 s (330 frames)

> The Today tab finds seventy-eight incompatible pairs sharing shelves, plus seven chemicals in the wrong kind of storage. It gives the reason for every pair.

Audio: 9.9 s, ends at 10.3 s. Fits.

## 6. IGOR's plan (00:43)

Target: 18 s (540 frames)

> The plan places thirty-nine of forty-five bottles by IGOR's rules, in thirty-three moves. For the other six, it explains why. Its shopping list adds two corrosives cabinets and two open shelves. Each cabinet lists its bottles and which shelf they come from.

Audio: 16.6 s, ends at 17.0 s. Fits.

## 7. Try it (01:01)

Target: 12.7 s (380 frames)

> Click Try it, and IGOR plans again with those four units and fits forty-three. Picric acid gets one answer: do not move it, call hazmat. Zinc chloride needs a group.

Audio: 11.4 s, ends at 11.8 s. Fits.

## 8. Walk the moves (01:13)

Target: 14 s (420 frames)

> The Walk the moves tab shows a 3D room. A zombie teacher carries each bottle to its new cabinet. Shelf D holds the explosive, so nothing goes in or out.

Audio: 10.4 s, ends at 10.8 s. Fits.

## 9. Interference graph (01:27)

Target: 14 s (420 frames)

> This comes from compilers, which put variables into a few slots and separate clashing pairs. Here, chemical groups are variables and cabinets are slots. A bottle with no safe cabinet is a spill.

Audio: 12.8 s, ends at 13.2 s. Fits.

## 10. Allocation trace (01:41)

Target: 8.3 s (250 frames)

> The trace logs every decision, starting with the two bottles IGOR refuses to place. You get the same plan on each run.

Audio: 7.3 s, ends at 7.7 s. Fits.

## 11. Safety: no guessing (01:50)

Target: 11.5 s (345 frames)

> Zinc chloride isn't among the hundred and twenty-five I grouped by hand. PubChem says corrosive, which covers acids and bases, so IGOR won't guess. You choose the group.

Audio: 10.6 s, ends at 11.0 s. Fits.

## 12. Safety: property-based tests (02:01)

Target: 9.3 s (280 frames)

> I test each safety rule against three hundred random stockrooms, and all eighty-four tests pass. No chemist has checked my groups.

Audio: 8.4 s, ends at 8.8 s. Fits.

## 13. Print (02:10)

Target: 5 s (150 frames)

> You print the plan on a plain page and take it into the stockroom.

Audio: 3.5 s, ends at 3.9 s. Fits.

## 14. Why this fits (02:15)

Target: 6 s (180 frames)

> I chose the compiler method because a teacher needs every bottle placed or explained.

Audio: 5.3 s, ends at 5.7 s. Fits.

## 15. Close (02:21)

Target: 8.5 s (255 frames)

> I built it with Kiro specs, steering, hooks and agents. Please try the free live demo. It's linked in the README.

Audio: 7.2 s, ends at 7.6 s. Fits.

## Totals

Audio: 130.0 s (2:10) of narration in a 2:30 video. No clip runs past its scene. Scenes 4, 6, 7, 8 and 12 were re-synthesised with Piper (`voices/regen.py`, length scale 1.0) after their text changed; the other clips are unchanged from the 12:11 render.

## Notes for the narrator

- Read "D. E. P." as three letters, "README" as "read me" and "3D" as "three D".
- Start each line after the 0.4 s fade-in. Each scene also fades out over its last 0.4 s.
- No URL is spoken. The close points to the README, which matches the on-screen text.

## Open checks (human review before recording)

- "No chemist has checked my groups" comes from the owner's brief, not from a caption or `facts.json`. The README calls the table "hand-checked". Confirm the wording.
- "New Jersey's environmental department" expands D. E. P. (Department of Environmental Protection) from general knowledge. The docs only say "New Jersey DEP".
- "University safety offices blame alphabetical shelving" paraphrases the U. Maryland EHS source in `docs/runs/20261201-2240/problem.md`.
- Scene 7 gives the explosive the only advice in `.kiro/steering/safety.md` rule 6: "do not move it, call hazmat."
- Scene 9 says "slots" instead of "registers" so a teacher can follow. The on-screen table still says "register".
