# Idea 1 (Costume Contest): Hex Bay

## App name
Hex Bay

## One-sentence pitch
A haunted-garage job board where a photo of a handwritten work order becomes an estimate, parts list, and invoice, and every billing error shows up as a ghost on the line item that caused it, so the invoice can't go out until each one is cleared.

## Target user
Mechanics and service writers at small independent repair shops (1 to 5 bays) who now re-key handwritten work orders into billing and fix the errors by hand (Problem 1, unverified).

## Category and why it fits
Costume Contest. The app has a spooky UI, and the UI does real work:
- Each bay is a crypt card on the shop board. Its glow shows job status: summoned (work order captured), haunted (has errors), or laid to rest (invoiced).
- Each data problem becomes a ghost attached to its line item. Examples: a part with no price, labor with no hours, an estimate total that doesn't match the invoice, or a part that isn't on the approved estimate. The ghost names the problem in plain words.
- Exorcising a ghost means fixing the field it sits on. The "Lay to rest" button that prints the invoice stays sealed while any ghost remains.

The theme is the error-checking interface, so removing it would remove the feature.

## Kiro features used
- Specs: one spec per flow (capture, estimate, invoice, ghost rules), each with requirements, design, and tasks.
- Steering: a file that fixes the visual language (palette, ghost states, copy tone) and a domain file for shop terms (labor hours, parts markup, shop supplies, tax).
- Agent hooks: on save of any ghost rule, run the property-based tests. On save of a UI component, run a contrast and accessibility check so the dark theme stays readable in a bright garage.
- Property-based testing: generate random jobs and check that the invoice total equals parts plus labor plus fees plus tax, that rounding never drifts by a cent, and that a job with zero ghosts always validates.
- MCP: a small local parts-catalog MCP server (seeded SQLite) that the ghost rules query to flag unpriced or unknown part numbers.

## Core features for the first working version
1. Capture: upload a photo of a handwritten work order. A vision model extracts customer, vehicle, complaint, parts, and labor into an editable form.
2. Estimate: build the estimate from the extracted lines, with labor rate and parts markup from shop settings.
3. Ghost checks: run the rule set on every edit and pin a ghost to each failing line.
4. Invoice: convert an approved estimate to an invoice, check it against the estimate, and export a PDF once no ghosts remain.
5. Shop board: one screen with every bay as a crypt card that shows its status.

## Three-minute demo storyline
1. 0:00 to 0:20. The problem: a service writer holds a greasy handwritten work order and types it into billing by hand. The caption says re-keying causes errors.
2. 0:20 to 0:50. Open Hex Bay. The shop board shows three crypts. Photograph the work order for Bay 2. The crypt glows "summoned," and the form fills with the extracted customer, car, brake job parts, and labor lines.
3. 0:50 to 1:30. Build the estimate. Three ghosts rise: the rotor has no price, the labor line has no hours, and the brake fluid part number isn't in the catalog. Hovering each one shows the reason.
4. 1:30 to 2:10. Fix each one. Pick the rotor price from the catalog lookup, enter 1.5 hours, and correct the part number. Each ghost fades out as its line is fixed. Approve the estimate.
5. 2:10 to 2:40. Convert to invoice. A new ghost appears because a wiper blade was added that the customer never approved. Remove it or mark it approved, and the ghost clears. The "Lay to rest" seal breaks, and the PDF invoice downloads.
6. 2:40 to 3:00. Back on the shop board, Bay 2's crypt goes dark ("laid to rest"). A short cut shows the Kiro spec, the hook running the property-based tests, and the steering file behind the ghost rules.
