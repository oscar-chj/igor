# Kiroween 2026: reference brief

Collected on 2026-12-01. Other agents should read this before generating problems or ideas.

## Deadlines (most urgent first)

- Free Kiro credit form closes 2026-12-01 12:00 PT (2026-12-02 05:00 JST). Source: AWS JP blog, "Resources" section.
- Registration and submission close 2026-12-04 14:00 PT (2026-12-05 07:00 JST). No extensions. Source: AWS JP blog, "Schedule" section, and devpost.com/rules (summarized by the same blog).
- Judging runs 2026-12-16 to 2027-01-29. Winners announced around 2027-02-03.

## 1. Who made Kiro

Kiro is an AI coding product run by the Kiro team and published at kiro.dev. The Kiroween 2026 launch post is on aws.amazon.com, and the credit form asks for an AWS account ID if the user has one. Source: https://kiro.dev/, https://aws.amazon.com/jp/blogs/news/kiroween-2026/.

Not verified: the exact legal owner. The kiro.dev "about" page was not read.

## 2. Kiro's mission and goals

No formal mission statement was found. The kiro.dev homepage describes the product as agents that "plan, build, review, and verify real engineering work on your local machine, or in the cloud." Its stated themes are:

- Spec-driven development.
- Quality checks at every step ("agents can't skip a test that failed").
- Persistent background agents (Kiro Crew).
- Multiple models (Claude, GPT, open-weight), or automatic routing.

Source: https://kiro.dev/ (fetched 2026-12-01).

## 3. Kiroween's goals (past and now)

- 2025 goal, from Kiro's launch post: inspire "wild, creative ideas that would be difficult to bring to life with traditional tooling," and show off specs, agent hooks, steering, and MCP. Source: https://kiro.dev/blog/kiroween-2025/.
- 2026 goal: same four categories, with Kiro Crew added to the eligible tools. Entrants are asked to explain how they used Kiro. Source: AWS JP blog, "What to build" and "Submission" sections.
- Scale: the 2025 event had 4,956 participants. Source: https://kiroween-2025.devpost.com/ (search snippet, not fetched directly). On 2026-10-31, 2,882 people had registered. Source: AWS JP blog.

## 4. What Kiroween 2026 looks for

- The project must be new. Work started before 2026-10-30 does not count, including 2025 entries. Frameworks, libraries, and starter templates are allowed. Other old code must be declared.
- The project must use Kiro (IDE, CLI, Web, or Crew). Judges can disqualify a project if they decide Kiro use was too thin.
- Submission: public GitHub repo (no GitLab or Bitbucket), with an open-source license and a `/.kiro` directory at the root that is not gitignored. Also a live app URL, a written description, a demo video under 3 minutes posted to YouTube, and a write-up of how Kiro was used. The write-up must be in English.
- The write-up should cover, where relevant: which Kiro tool, custom agents, hooks, spec-driven workflow, steering, MCP, property-based testing, and Kiro powers.

Source: AWS JP blog, sections "What to build," "What to submit," and "Judging." Official English rules: https://kiroween.devpost.com/rules (direct fetch returned 403, so this was verified only through the translation).

## 5. Least-entered category (probability estimate)

No official entry counts per category were found. Search results turned up roughly equal numbers of posts for Skeleton Crew, Costume Contest, Resurrection, and Frankenstein, so the search sample does not settle it.

Best guess: Skeleton Crew. It asks for two distinct apps built from one reusable template, so it takes the most work per entry. Confidence: low. Source of the reasoning: the category rules in the AWS JP blog.

## 6. Judging rubric (2026)

Two stages.

- Stage 1: pass/fail. Does the project fit the theme, and does it use Kiro?
- Stage 2: five criteria, each scored out of 10 and weighted 20%.
  1. Potential Impact: solves a real user's problem. Is the demo tied to that problem? Would people use it?
  2. Technological Implementation: depth and effectiveness of Kiro use. Evidence of iteration and of using several Kiro features.
  3. Design: a finished product, not a prototype. Clear, deliberate, polished design.
  4. Innovation/Idea: original concept. Does it combine existing things in an unusual way, or use unusual tech or public datasets?
  5. Presentation: the video shows the whole app working from start to finish. The problem, the user, and the reason for the solution come across. Memorable.

Source: AWS JP blog, "Judging" section. The 2025 criteria (Potential Value, Implementation, Quality and Design) were replaced in 2026.

## 7. Best Student Project rubric

No separate rubric is published. The award is one winner per category, and the source does not say how it is scored beyond the five stage-2 criteria.

Requirements:
- Every team member must be a student.
- Submit each member's LinkedIn profile, a student email, year and degree, and school name. Proof of enrollment may be requested.
- Prize: $1,500 and one year of Kiro Pro Max, for each of the four categories.

Source: AWS JP blog, "Bonus prizes" table.

## 8. Categories and prizes

Categories (one per entry):
- Resurrection: revive dead tech, or rebuild old tech to solve new problems.
- Frankenstein: combine technologies that do not usually go together into one app.
- Skeleton Crew: one lean, reusable template that supports two separate apps.
- Costume Contest: any app, with a polished, unforgettable spooky UI that supports the app's function.

Prizes (total $100,000):
- Overall 1st $30,000, 2nd $20,000, 3rd $10,000.
- Category winners (one per category): $5,000 each. A project can win an overall prize or a category prize, not both.
- Bonus prizes (can win several):
  - Best Startup Project: $10,000. Founder required. Submit LinkedIn and company website.
  - Best Ghost of Kiroween Past: $2,000. Must have registered for Kiroween 2025. New work only.
  - Best Kiro Crew App: $1,000. Crew app only. The top 50 scored entries with repos are reviewed.
  - Best Student Project: see section 7.
  - Best Demo: $1,000. Goes to the highest Presentation score among the top 10% overall. No separate entry.
  - Bonus Blog Prize: 2,000 Kiro credits to each of 100 winners. Must publish a blog post about Kiro and the project on an external blog during the submission period. The post must say it was written for Kiroween 2026. Submit the post URL.
  - Social Blitz Prize: Kiro Pro+ for 3 months to each of 5 winners. Post on social media during the submission period, starting with `#KiroweenHackathon26`. Say what you like most about Kiro and how it changed your workflow. Submit the post URL. The Kiro team picks winners on use of your own words, Kiro insight, and image or video quality.

Note: the official names are "Social Blitz Prize" and "Bonus Blog Prize", not "Award".

Source: AWS JP blog, "Prizes" section. Japan is not on the list of excluded countries.
