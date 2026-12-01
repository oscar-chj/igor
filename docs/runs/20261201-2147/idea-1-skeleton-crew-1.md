# Idea 1 (Skeleton Crew): Bonepile

## App name
Bonepile: a work-order skeleton, with two apps built on it, **BayBones** (auto repair) and **SpokeBones** (bicycle repair).

## One-sentence pitch
Snap a photo of a handwritten work order and Bonepile turns it into a priced estimate, a customer approval link, and a final invoice, with no re-keying.

## Target user
Mechanics and service writers at independent repair shops with 1 to 5 bays, who write jobs on paper and then type them into billing again (Problem 1, unverified).

## Category and why it fits
Skeleton Crew. The skeleton is a small, reusable "paper ticket to invoice" template. It covers intake (photo or voice), extracting line items, a pricing engine, the estimate, approval, and the invoice. Each trade supplies its own config pack: vocabulary, item lookup, labor rules, tax, and branding. Two separate apps ship from one codebase:
- **BayBones** for auto shops. It decodes the VIN through the free NHTSA vPIC API, prices labor by book hours times the shop rate, and lists parts with a core charge.
- **SpokeBones** for bike shops. It reads a frame serial instead of a VIN, uses flat-rate service menus (for example "tune-up, $85"), and has no core charges.

The apps differ only in their config pack and theme. This shows the template really is reusable.

## Kiro features
- **Specs:** one spec for the skeleton (the work-order lifecycle: draft, estimated, approved, invoiced) and one small spec per app pack.
- **Steering:** a `skeleton-boundaries.md` rule that keeps trade-specific code out of the core. Per-app steering files hold each trade's terms.
- **Agent hooks:** on save in `packs/*`, check the pack against the pack schema and rerun that app's tests. On a change to the core, run both apps' test suites.
- **Property-based testing:** for random line items, invoice total = sum(lines) + tax − discounts, rounded once. Approving never changes prices. Every state transition is legal. The same properties run against both packs.
- **MCP:** a fetch MCP for the NHTSA vPIC VIN decode during development and testing.
- **Custom agents:** a "pack builder" agent that scaffolds a new trade pack from a short prompt (a third trade such as lawnmower repair, shown briefly in the demo).

## Core features (first working version)
1. Photo upload of a handwritten ticket. A vision model extracts customer, vehicle or bike ID, complaint, and line items into an editable form.
2. ID lookup: VIN decode (auto) or a serial and model field (bike).
3. Pricing engine driven by the pack: labor rules, parts markup, tax.
4. Estimate PDF plus a shareable approval link. The customer taps approve or decline per line.
5. One click converts approved lines into an invoice (PDF, plus CSV export for existing billing software).
6. Two deployed apps, each with its own URL and theme, from one repo.

## Three-minute demo storyline
- **0:00–0:20 Problem.** A service writer holds a greasy handwritten ticket. Caption: "Every job gets written twice: once on paper, once into billing."
- **0:20–1:20 BayBones, end to end.** Photograph the ticket. Fields fill in: customer, VIN, "brakes grinding," "front pads + rotors." The VIN decodes to "2014 Honda Civic." Pricing applies 1.8 book hours at $120/hr plus parts and tax. Send the estimate link. On a phone, the customer approves pads and declines rotors. Back at the desk, one click makes the invoice. Download the PDF and the CSV.
- **1:20–2:05 SpokeBones, same skeleton.** Switch to the bike app (different theme and URL). Photograph a bike-shop tag reading "tune-up, new chain, flat rear." The flat-rate menu prices it with no VIN step and no core charges. Approve and invoice in the same flow.
- **2:05–2:40 Why it's a skeleton.** Split screen of the repo: one `core/` and two `packs/`. Run the custom pack-builder agent: "lawnmower repair shop." A third pack appears, the hook checks it against the schema, and the property tests pass on all three packs.
- **2:40–3:00 Kiro proof and close.** Quick shots of the spec, the steering boundary rule, the hook firing, and the property-test output. Closing line: "Write it once. Bill it right."
