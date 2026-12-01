# Review: idea 1, Frankenstein 1 (Bay Stitch), round 1 of 3

Standard: `docs/kiroween-2026-brief.md` section 4 (rules) and section 6 (rubric).

## Stage 1: PASS

- **Category fit: yes.** Web Bluetooth to an OBD-II dongle, a vision model reading handwriting, NHTSA public data, and an ESC/POS receipt printer do not usually share one app. That matches the Frankenstein rule in brief section 8.
- **Visible Kiro use: yes.** Specs, property-based tests, hooks, steering, MCP, and a custom agent are each tied to a concrete artifact a judge can open in `/.kiro`. Kiro Crew is not used.

## Stage 2 scores

| Criterion | Score | Reason |
|---|---|---|
| Potential Impact | 4/10 | The user and the re-keying pain are plausible, but the problem is still unverified (`problem-1.md` lines 4 to 6; `review-problem-1.md` gave it 3/10 on the same point). |
| Technological Implementation | 7/10 | Six Kiro features with a stated job each, and the cents-integer steering rule plus totals property tests is a good fit; it loses points for no Crew and for an MCP server "used by the app at runtime," which adds a layer a web app does not need and judges may read as padding. |
| Design | 5/10 | Six features across four integrations, two of them hardware, makes a finished product unlikely before the 2026-12-04 14:00 PT deadline (brief, "Deadlines"); the likely result is a prototype with a mock mode. |
| Innovation/Idea | 7/10 | The four-part combination is unusual and uses a public dataset (NHTSA), which the brief names as a plus (section 6, criterion 4); the core output, estimates and invoices, is a crowded category, so it is not higher. |
| Presentation | 7/10 | The storyline is physical and memorable (scan, plug, photo, print, sign) and fits under three minutes; it depends on a real shop desk and a car that actually throws P0420, and falling back to mock mode on camera would weaken it. |

Weighted total: 6.0/10.

## Biggest weakness

The hardware link that makes this Frankenstein is the part most likely to fail. Web Bluetooth only talks to Bluetooth Low Energy devices, and many cheap ELM327 dongles use Bluetooth Classic. Web Bluetooth and Web Serial are not available in iOS Safari, and Web Serial support on Android is uncertain. These are reviewer knowledge, not fetched; the MDN compatibility tables for the Web Bluetooth API and Web Serial API would confirm them. The idea's own limitations section flags the same gap. If the dongle link fails, the app drops to mock data, the live URL shows no real hardware to judges, and the category fit weakens.

## One concrete fix

Before writing any spec, run a one-hour spike: on one Android phone in Chrome, connect to a dongle sold as BLE (not Classic) and read the odometer or a stored code. If it works, lock Android Chrome as the only supported platform and say so in the README. If it fails, replace the printer with browser print-to-PDF and spend that saved time on a desktop Chrome plus Web Serial (USB ELM327) path instead.
