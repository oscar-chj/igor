# IGOR Devpost submission

## Project name
IGOR

## Tagline
A compiler that sorts a chem lab.

## Inspiration
In a New Jersey DEP inspection, 48% of schools stored incompatible chemicals together ([NJ DEP](https://www.nj.gov/dep/enforcement/schoolchem.html)). Alphabetical shelving is a common cause. The EPA segregation chart lists the rules, but checking 100 bottles against it by hand is slow work for a teacher with no safety officer.

## What it does
IGOR takes a school's chemical inventory and the cabinets it owns. It assigns each bottle to a cabinet so that no two incompatible chemicals share one. A bottle that doesn't fit is flagged, and IGOR adds the cabinet it needs to a shopping list. The app also shows the conflict graph and the allocation trace, and it looks up unknown chemicals on PubChem. A "Walk the moves" tab shows the plan in a 3D storage room, where a zombie teacher carries each bottle from its shelf to its new cabinet. The explosive's shelf has a red ring and an "explosive" tag, and nothing moves into or out of it.

## How we built it
We treated the stockroom as a compiler problem. Bottles are variables, incompatibility is interference, cabinets are registers, and a bottle that can't be placed is a spill. The allocator uses DSatur-ordered greedy coloring with seeded restarts, so the same input always produces the same plan. The chemical table is hand-checked against the EPA chart's 12 storage groups, and PubChem supplies hazard codes. The app is Vite, React 19, and TypeScript, with no backend. Kiro's specs, steering files, hooks, and a custom safety review agent shaped the work. fast-check property tests check the safety rules on random stockrooms.

## Challenges we ran into
- Chemicals in the same chart group can still react. Oxidizers and organic materials are one example, and ammonium salts with chlorates is another. A group-level rule alone was not enough, and the safety review found these gaps.
- Hazard codes are ambiguous. H314 covers both acids and bases, so IGOR never assigns a storage group from codes alone.
- The EPA chart is a PDF our tools could not read, so we checked its claims against quoted text.

## Accomplishments that we're proud of
- A compiler algorithm applied to a real safety problem, with the algorithm visible in the UI.
- A safety review agent that found 5 critical problems in the chemical table and compatibility matrix. We fixed them and added tests that pin the fixes.
- Property tests that check the safety rules across 300 random stockrooms per rule. The suite has 84 tests in 10 files, all passing.

## What we learned
Writing down the chemistry rules was harder than the algorithm. The compiler analogy made the design clear, but every rule had to be checked against a source. An independent review agent caught mistakes that our own tests missed, which taught us to test the data as well as the code.

## What's next for IGOR
- Add a general rule for conflicts inside one storage group. Today, risky pairs such as ammonium nitrate and potassium chlorate are handled one chemical at a time with a "solo" flag.
- Test IGOR on a real teacher's inventory.
- Read a bottle label from a photo with OCR, an optional task in the spec (task 15).

## How IGOR uses Kiro

IGOR was built with Kiro from the first idea to the last test. Kiro shaped the plan, the code, the safety review, and the choice of idea. We used these Kiro products:

1. **Specs.** We wrote the requirements, the design, and a task list before coding. The task list records every iteration, including the safety fixes made after review.
2. **Steering.** Standing rules that Kiro follows on every task. They set the product scope, require that all commands run in Docker, and state the safety rules for any code or text that gives advice. For example, IGOR may not guess a storage group from hazard codes, and every incompatibility rule must cite the EPA segregation chart.
3. **Hooks.** Automatic actions that run when a file is saved. Saving the sorting logic or the chemical rules reruns the safety tests. Saving the hand-checked chemical table rebuilds the dataset from PubChem and checks it. Saving the interface runs a check on new text against the safety rules.
4. **Custom safety reviewer agent.** A read-only agent that audited the chemical table and the incompatibility rules against the EPA chart. It reported 5 critical problems, and we fixed each one with a code or data change and a test.
5. **Custom idea agents.** A set of agents that found the problem, generated candidate ideas, and scored each idea against the Kiroween category rules. A coordinating agent ran these steps in order, and a final panel picked the top 10 ideas.
6. **Custom demo and write-up agents.** Agents that checked the hackathon facts, built the demo video with Remotion, drafted the Bonus Blog Prize article and the Social Blitz posts, and kept this submission consistent with the repo and the other materials.
7. **Property-based testing.** Tests that generate random stockrooms and check that the sorting never places incompatible chemicals together. Each safety rule is checked on 300 random stockrooms.

We did not use MCP servers or Kiro powers.

Kiro, TypeScript, React, Vite, Vitest, fast-check, three.js, Docker, PubChem API, Remotion, HTML, CSS, GitHub Pages, Node.js

## Blog post (Bonus Blog Prize)
[Forty-five bottles and no safety officer](https://medium.com/@229285/forty-five-bottles-and-no-safety-officer-b60719f5a120?postPublishedType=initial), published on Medium.

## Try it out
- Live demo: https://oscar-chj.github.io/igor/?demo
- Source code: https://github.com/oscar-chj/igor
- Demo video: being re-rendered. Paste the YouTube or Vimeo link here after upload. <!-- VIDEO: update after re-render -->
