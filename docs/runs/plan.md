# Kiroween 2026 pipeline plan

Read this file at the start of the run. Follow it in order. Do not skip, reorder, or decide.

Run id: the orchestrator creates one at the start, as YYYYMMDD-HHMM. All outputs go to docs/runs/<run-id>/.

Passing data: pass file paths, never file contents. Every subagent reads the files it needs from disk with its own file tools. Do not paste the text of a file into a prompt.

Categories and their reviewers. Each category runs as its own track, and the four tracks run in parallel:

| Category slug | Category | Reviewer |
|---|---|---|
| resurrection | Resurrection | reviewer-resurrection |
| frankenstein | Frankenstein | reviewer-frankenstein |
| skeleton-crew | Skeleton Crew | reviewer-skeleton-crew |
| costume-contest | Costume Contest | reviewer-costume-contest |

Variables:
- LATEST_PROBLEM_FEEDBACK: the path of the most recent review-panel output on a problem. It starts as the text "none".
- LATEST_FEEDBACK[C]: for each category slug C, the path of the most recent reviewer output for that category. Each starts as the text "none". Each category keeps its own value. Never share it across categories.

## Step S0: reference facts

Invoke elicitation. Save its output as S0.md.

## Loop over problems: P = 1 to 20 (run in order)

P.1 Niche. Run this PowerShell command and save the one line it prints as niche-P.txt:
Get-Content docs/niches.txt | Get-Random

P.2 Problem. Invoke problem-finder. Give it:
- the niche from P.1
- the path in LATEST_PROBLEM_FEEDBACK (or the text "none")
- the output path docs/runs/<run-id>/problem-P.md
Save its output as problem-P.md.

P.3 Review of the problem. Invoke review-panel. Give it:
- the path docs/runs/<run-id>/problem-P.md
- the output path docs/runs/<run-id>/review-problem-P.md
Save its output as review-problem-P.md. Set LATEST_PROBLEM_FEEDBACK to the path docs/runs/<run-id>/review-problem-P.md.

### Category tracks for problem P (run all four in parallel)

Each track handles one category C and runs its two ideas in order, k = 1 then k = 2. The four tracks do not share any state except the problem file.

For category C, for k = 1 and then k = 2:

C.1 Idea. Invoke ideation. Give it:
- the path docs/runs/<run-id>/problem-P.md
- the required category C (the category name from the table)
- the idea number k within category C (1 or 2)
- the path docs/runs/<run-id>/idea-P-C-1.md, if k = 2. For k = 1, give no earlier idea.
- the path in LATEST_FEEDBACK[C] (or the text "none")
- the output path docs/runs/<run-id>/idea-P-C-k.md
Save its output as idea-P-C-k.md.

C.2 Review of the idea. Invoke the reviewer for category C from the table. Give it:
- the path docs/runs/<run-id>/idea-P-C-k.md
- the output path docs/runs/<run-id>/review-idea-P-C-k.md
Save its output as review-idea-P-C-k.md. Set LATEST_FEEDBACK[C] to the path docs/runs/<run-id>/review-idea-P-C-k.md.

Wait until all four category tracks finish for problem P before starting problem P+1.

End of problem loop.

## Step F1: top 10

After all 20 problems and all 160 ideas are reviewed, invoke top-10-panel. Give it:
- the list of all 160 review paths, docs/runs/<run-id>/review-idea-P-C-k.md, for P = 1 to 20, each category slug C, and k = 1 and 2. The panel reads each file itself.
- the output path docs/runs/<run-id>/top-10.md
- this selection rule: pick the top 10 ideas. Ideas that failed stage 1 cannot be picked. Include at least 2 ideas from each of the four categories. Fill the remaining 2 spots with the highest-scoring ideas from any category.
Save its output as top-10.md.

The run is complete when top-10.md exists.

## Failure rule

If a step fails, retry that same step up to 2 more times with identical inputs. If it still fails, log it as failed and continue to the next step. Do not change the inputs. The LATEST values keep their last good value. A failed step in one category track does not stop the other three tracks.

## Log

Log each step as its result is known. Do not write the log from inside parallel tracks. For each problem P, after its four category tracks finish, append one line per step to docs/runs/<run-id>/log.md, in the order the steps ran, in this form:
step-id | status (ok or failed) | output path

Use step-ids such as S0, P2-problem-P, P3-review-problem-P, I-P-C-k, R-P-C-k, and F1.
