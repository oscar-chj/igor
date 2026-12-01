# Skeleton Crew reviewer notes

## Standard
- Brief `docs/kiroween-2026-brief.md`: rules section 4 (lines 39-46), rubric section 6 (lines 59-71), category definition at line 81.

## Ideas reviewed

### Idea 1: Bonepile (BayBones + SpokeBones), run 20261201-2147
- Round 1 (2026-12-01): Stage 1 PASS. Scores: Impact 5, Tech 7, Design 4, Innovation 4, Presentation 6. Total 5.2.
- Biggest weakness: the two apps are the same workflow with different config, so they read as one app with two skins.
- Fix given: add a SpokeBones-only step via a core extension point (Bike Index stolen check on the serial; API not verified).
- Open risks: the labor-hour data source, the vPIC API not being checked, the reliability of handwriting extraction in the demo, and the unverified problem.
- Output: `docs/runs/20261201-2147/review-idea-1-skeleton-crew-1.md`.
- Rounds left: 2.

## Patterns to watch across ideas
- Two apps that differ only by config/theme put the category fit at risk. Check that each app has at least one distinct visible behavior.
- MCP used only during development is thin. Prefer a runtime use.
