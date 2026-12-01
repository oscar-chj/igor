# Idea 1 (Resurrection): Carbon Copy

## App name
Carbon Copy

## One-sentence pitch
A web app that brings back the three-part carbonless repair order: the mechanic writes the job once, and it comes through as the estimate (white copy), the parts pick list (yellow copy) and the invoice (pink copy), so nobody types it into billing again.

## Target user
Mechanics and service writers at small independent repair shops (1 to 5 bays) who write work orders on paper today and then retype them into billing. (Problem 1. The problem file marks the frequency and cost as unverified.)

## Category and why it fits
Resurrection. The carbonless triplicate repair order (NCR paper) is the dead technology. Shops dropped it for shop-management software, but many small shops still write on paper because it was fast. Carbon Copy keeps the one-write, three-copies idea and rebuilds it to fix a new problem: copying data between paper and billing software. The UI looks like the old form, with layered white, yellow and pink sheets, a perforated tear-off, and a pressure "carbon" effect as fields fill in.

## Kiro features used
- Specs: one spec each for the work order model, the three copy views, and the approval flow (estimate, customer sign-off, invoice).
- Steering: shop rules in steering files (tax rate, shop labor rate, parts markup, wording for legal estimate disclaimers), so generated code and copy follow them.
- Agent hooks: on save of the pricing module, run the property-based tests. On spec change, regenerate the copy view field mapping and flag fields that appear on one copy but not the others.
- MCP: an MCP server wrapping the public NHTSA vPIC VIN decoder (https://vpic.nhtsa.dot.gov/api/), so a typed or scanned VIN fills year, make, model and engine on the order.
- Property-based testing: totals must always agree across copies. Invoice total equals approved estimate lines plus approved add-ons; every part on the invoice appears on the pick list; tax and rounding never change a total by more than one cent; a declined line never reaches the invoice.

## Core features (first working version)
1. One work order form: customer, vehicle (VIN decode), complaint, labor lines (hours times shop rate), parts lines (cost plus markup).
2. Three generated copies from the same data: estimate (white), parts pick list (yellow, no prices, grouped by bay), invoice (pink).
3. Customer approval: send the estimate as a link; the customer approves or declines each line and signs. Only approved lines carry through to the invoice.
4. Add-on during the job: the mechanic adds a found problem; it goes back to the customer for approval before it reaches the invoice.
5. Print or PDF each copy in the old form layout, plus CSV export of the invoice for the shop's billing tool.

## Three-minute demo storyline
1. (0:00 to 0:20) Problem: a service writer holds a handwritten repair order and retypes it into billing. Caption: written once, typed three times.
2. (0:20 to 0:50) A customer drops off a 2014 Honda Civic with a squeal when braking. The service writer types the VIN; the MCP decoder fills the vehicle. She adds front pads, rotor resurfacing and 1.5 labor hours. The white estimate fills in as she types, with the carbon effect.
3. (0:50 to 1:20) She taps "Send estimate." On a phone, the customer approves the brakes, declines a cabin air filter, and signs.
4. (1:20 to 1:50) The yellow pick list tears off for the bay: parts only, no prices. The mechanic finds a leaking brake hose and adds it from his tablet. The customer gets a second approval request and approves it.
5. (1:50 to 2:20) The service writer opens the pink invoice. It holds approved lines plus the hose, and the declined filter is missing. She prints it in the triplicate layout and exports the CSV.
6. (2:20 to 2:50) Behind the scenes: the spec, the steering file with the shop's tax and markup, the hook running property-based tests on save, and a failing test caught when a declined line leaked onto an invoice, then fixed.
7. (2:50 to 3:00) Close: one write, three copies, zero retyping.
