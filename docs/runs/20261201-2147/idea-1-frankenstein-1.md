# Idea 1 (Frankenstein 1): Bay Stitch

## App name
Bay Stitch

## One-sentence pitch
Bay Stitch turns a handwritten work order photo, a $15 OBD-II Bluetooth dongle, and a VIN barcode into a priced estimate and invoice, then prints them on a cheap thermal receipt printer, so nobody re-keys a job.

## Target user
Mechanics and service writers at independent repair shops with 1 to 5 bays who write work orders by hand and re-type them into billing (Problem 1, unverified).

## Category and why it fits
Frankenstein. One phone web app stitches together four parts that never meet in one tool:
- Web Bluetooth talking to an ELM327 OBD-II dongle to read trouble codes and mileage straight from the car.
- A vision model reading the mechanic's greasy handwritten work order.
- NHTSA public data (vPIC VIN decoder and the recalls API) to fill in year, make, model, engine, and open recalls.
- An ESC/POS thermal receipt printer (over Web Serial or Bluetooth) that prints the estimate for the customer to sign and the invoice at pickup.

## Kiro features
- **Specs:** one spec per piece (OBD reader, work-order parser, VIN lookup, estimate builder, printer driver), plus one for the end-to-end job flow.
- **Property-based testing:** estimate and invoice totals (parts + labor hours × rate + tax − discounts) always add up, never go negative, and round to cents the same way. The work-order parser's output always matches the line-item schema, whatever the input.
- **Agent hooks:** on save in the parser or pricing code, run the property tests. On a new DTC fixture file, regenerate the parser's sample outputs.
- **Steering:** shop vocabulary (DTC, R&R, labor guide hours, shop supplies fee) and a rule that every money value is an integer number of cents.
- **MCP:** an MCP server that wraps the NHTSA vPIC and recalls APIs, used by Kiro during development to build fixtures and by the app at runtime.
- **Custom agents:** a "service writer" agent that reviews a parsed work order and flags missing items (for example, a brake job with no rotor line).

## Core features for a first working version
1. Start a job: scan the VIN barcode with the phone camera, or type it. The app decodes it with NHTSA vPIC and shows any open recalls.
2. Plug in the OBD-II dongle and tap "Read car." The app pulls stored trouble codes and odometer reading over Web Bluetooth. A mock dongle mode exists for demos without a car.
3. Photograph the handwritten work order. The app turns it into editable line items (parts, labor hours, notes).
4. The estimate screen merges the vehicle, codes, and line items, applies the shop's labor rate and tax, and lets the writer fix any line.
5. Print the estimate on the thermal printer with a signature line. When the job is done, mark lines complete and print the invoice. Both are also saved as PDF.
6. Job history list stored locally (IndexedDB), searchable by VIN or plate.

## Three-minute demo storyline
- **0:00 to 0:20, the problem.** A real service writer's desk: a stack of handwritten work orders and a billing screen. Voiceover: every job gets written once by hand and typed again into billing.
- **0:20 to 0:45, start the job.** The mechanic scans the VIN on a car's door jamb. Bay Stitch shows "2014 Honda Civic 1.8L" and one open recall from NHTSA.
- **0:45 to 1:10, read the car.** The dongle goes into the OBD port. Tap "Read car": code P0420 and 112,430 miles appear.
- **1:10 to 1:45, read the paper.** The mechanic photographs his scrawled note: "cat conv, O2 sensor down, 2.5 hr." The app turns it into three line items with part numbers left blank for the writer to fill.
- **1:45 to 2:15, build the estimate.** The writer adds part prices, and the labor rate and tax apply automatically. The custom agent flags "no gasket line on a catalytic converter job," and the writer adds it.
- **2:15 to 2:40, print and sign.** The thermal printer spits out the estimate. The customer signs it on camera.
- **2:40 to 3:00, close the job.** The writer marks lines done and prints the invoice. A quick cut shows the Kiro spec, the property tests passing in a hook, and the MCP server. Closing line: one photo, one dongle, one scan, zero re-typing.
