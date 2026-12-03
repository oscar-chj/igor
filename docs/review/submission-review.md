# Submission review: IGOR (Kiroween 2026)

Checked against the uncommitted tree at HEAD 7054d90. submission.md was not edited.

## submission.md: stale or missing

- submission.md:26 "The suite has 64 tests in 6 files, all passing." Should say 83 tests in 10 files, all passing. Truth: `npm test` in Docker, Test Files 10 passed, Tests 83 passed.
- submission.md:13 "The app also shows the conflict graph and the allocation trace, and it looks up unknown chemicals on PubChem." Missing the new "Walk the moves" tab. Should add: a 3D storage room where a zombie teacher carries each bottle from its shelf to its new cabinet. Truth: app/src/App.tsx:193, app/src/components/Room3D.tsx:1-3.
- submission.md:50 Tech list has no three.js. Should add "three.js" (new dependency). Truth: app/package.json (`three` in dependencies, `@types/three` in devDependencies).
- submission.md:34 "Read inventory sheets from a photo with OCR, which is planned in the spec as task 15." Spec task 15 is a photo of a bottle label, not an inventory sheet, and it is optional. Should say: "Read a bottle label from a photo with OCR, an optional task in the spec (task 15)." Truth: .kiro/specs/igor/tasks.md:26.
- submission.md:58 "Demo video: being re-rendered. Paste the YouTube or Vimeo link here after upload." The sources show no re-render in progress. video/out/igor-demo-1080p.mp4 and igor-demo-720p.mp4 exist (12/2 12:11 PM). No video URL is in the repo. Should say the rendered file path and that the upload link is pending. The render predates the Walk tab change.
- submission.md:53 Medium link. Not verified: Medium returned HTTP 403 to this check.
- submission.md:10 NJ DEP "48%" figure. Not re-fetched in this review. README.md ("The problem" section) and video/src/IgorDemo.tsx:347 use the same figure.

## Other drafts: stale or mismatched

- video/src/IgorDemo.tsx:659 "fast-check ... allocate.property.test.ts ... all 29 tests pass". allocate.property.test.ts has 9 tests (Vitest: 9 passed). The full suite has 83. Should say 83 tests, or drop the count.
- video/narration/script.md:89 "all sixty-four tests pass". Should say 83 tests.
- video/narration/script.md:49 and video/src/IgorDemo.tsx:474 "placed ... safely". See Safety copy below.
- video/narration/script.md:57 "Your hazmat contact should remove the picric acid". See Safety copy below.
- video/src/IgorDemo.tsx: no scene shows the "Walk the moves" tab. Narration:33 says "IGOR answers in five tabs". The fifth tab is the one the video never shows.
- docs/blog/medium-igor-draft.md:68 "The whole suite has 29 tests and all pass." Should say 83 tests in 10 files.
- docs/blog/medium-igor-story-v3.md:86 "IGOR advises calling a hazardous-waste service." The app says "call hazmat" (app/src/lib/moves.ts:261, "Call hazmat."). Should say "calling hazmat."
- docs/blog/medium-igor-story.md:78 "a shopping list names the fewest extra shelves". The plan adds corrosives cabinets and open shelves (video/public/shots/facts.json:4, "shopping"). Should say "cabinets and shelves".
- README.md:27 "# 64 tests, incl. property tests". Should say 83.
- README.md:30 Demo flow omits "Walk the moves" (app/src/App.tsx:193).
- Blogs and video do not mention the three.js 3D room or the Kenney models. README.md:54 credits Kenney. Not an error, only a gap.

## Safety copy

- No "certified", "compliant", or "guaranteed safe" as a claim. Matches are negations only: app/src/App.tsx:239, video/src/IgorDemo.tsx:714, .kiro/steering/safety.md:7.
- Spilled bottles stay put, and explosive spots are never moved. Evidence: app/src/lib/moves.ts:6, :261, :292; app/src/components/Room3D.tsx:801 ("Do not open or move anything ... Call hazmat."); app/src/components/Replay.tsx:133-134.
- Wording to change (not a violation of a listed rule): "placed safely" at video/src/IgorDemo.tsx:474, video/narration/script.md:49, video/public/shots/facts.json:3. Suggest "placed by IGOR's rules". Rule 1 in safety.md bans claims that a layout is safe.
- Rule 6 conflict (.kiro/steering/safety.md:12, "The only advice is: do not move it, call hazmat"): video/narration/script.md:57 says "Your hazmat contact should remove the picric acid". Suggest "Ask your hazmat contact about the picric acid."
- Replay.tsx pause text: the Play/Pause fix is in progress, so the current pause copy was not reviewed.

## Kiro and tasks

- .kiro/specs/igor/tasks.md:25 "[ ] 14. Record the demo video" is open, but video/out/igor-demo-1080p.mp4 exists and narration gives 2:30. Mismatch. Not changed.
- .kiro/specs/igor/tasks.md:24 "[x] 13. Deploy ... live URL in the README" matches README.md:7 and the live check (HTTP 200).
- Kiro features in submission.md:38-46 all have files: agents (.kiro/agents/igor-safety-reviewer.json, orchestrator.json, problem-finder.json, remotion-demo.json, bonus-blog-writer.json, social-blitz-writer.json), steering (.kiro/steering/*.md), hook (.kiro/hooks/igor.json). No mcp.json or power files were found, which matches "We did not use MCP servers or Kiro powers."
- Dead code: app/src/components/StockroomMap.tsx is untracked and not imported by App.tsx. Remove it or leave it out of the submission.

## Unverified

- "78 dangerous pairs" (README.md:30, video/narration/script.md:41, video/public/shots/facts.json:2). No test pins 78. demo.test.ts:22 asserts only more than 20 pairs.
- "45 bottles of 37 kinds" (docs/blog/medium-igor-story-v2.md:11). Not counted in this review.
- "20 problems on Shelf A" (video/src/IgorDemo.tsx:408). Not pinned by a test.
- Medium article content and the Medium tags. Medium blocked the fetch (HTTP 403).
- The live page is a 1128-byte HTML shell. web_fetch returned no readable text, so rendering in a browser was not checked.
- Play/Pause fix in progress; not reviewed.

## Checks run

- `docker compose run --rm --no-deps -T app npm test`: exit 0. Test Files 10 passed (10). Tests 83 passed (83). Run twice.
- Live link GET https://oscar-chj.github.io/igor/?demo: HTTP 200, 1128 bytes.
- Medium link GET: HTTP 403.
- `git status` and `git log`: HEAD 7054d90, uncommitted changes in app, video, docs, and .kiro.
