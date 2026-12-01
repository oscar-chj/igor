// Captures the real IGOR app (running at localhost:5173) into PNGs that the Remotion video uses.
// Run inside mcr.microsoft.com/playwright with --network container:<app container>.
import { chromium } from "playwright";
import fs from "node:fs";

const OUT = process.env.OUT ?? "/work/public/shots";
const URL = process.env.APP_URL ?? "http://localhost:5173/?demo";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const facts = {};

async function shot(name, opts = {}) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}.png`, ...opts });
  console.log("saved", name);
}
async function el(name, selector) {
  await page.waitForTimeout(400);
  await page.locator(selector).first().screenshot({ path: `${OUT}/${name}.png` });
  console.log("saved", name);
}

await page.goto(URL, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await shot("01-home");
await shot("01-home-full", { fullPage: true });

// Today tab
await page.getByRole("tab", { name: /Today/ }).click();
facts.todayAlarm = await page.locator(".alarm").innerText();
await el("02-today", ".col.results");

// Plan tab
await page.getByRole("tab", { name: /IGOR's plan/ }).click();
facts.planHead = await page.locator(".plan-head p").innerText();
facts.shopping = await page.locator(".shopping span").innerText();
facts.spills = await page.locator(".spills li").allInnerTexts();
await el("03-plan", ".col.results");
await el("03-spills", ".spills");
await el("03-units-before", ".panel:has(h2:has-text('Storage you own'))");

// Try it
await page.getByRole("button", { name: "Try it" }).click();
facts.planAfter = await page.locator(".plan-head p").innerText();
facts.spillsAfter = await page.locator(".spills li").allInnerTexts().catch(() => []);
await el("04-plan-after", ".col.results");
await el("04-units-after", ".panel:has(h2:has-text('Storage you own'))");

// Back to the demo stockroom for the compiler views
await page.goto(URL, { waitUntil: "networkidle" });
await page.getByRole("tab", { name: /Interference graph/ }).click();
await page.waitForTimeout(800);
await el("05-graph", ".col.results");
await page.getByRole("tab", { name: /Allocation trace/ }).click();
facts.traceHead = (await page.locator(".trace").innerText()).split("\n").slice(0, 12);
facts.traceTail = (await page.locator(".trace").innerText()).split("\n").slice(-3);
await el("06-trace", ".col.results");

// Unknown chemical: Zinc chloride
await el("07-unknown", ".unknowns");
await page.getByRole("button", { name: "Ask PubChem" }).first().click();
await page.locator(".pubchem").first().waitFor({ timeout: 30000 });
await page.waitForTimeout(1500);
facts.pubchem = await page.locator(".unknowns").innerText();
await el("07-unknown-pubchem", ".unknowns");
await page.getByRole("tab", { name: /IGOR's plan/ }).click();
facts.zincSpill = (await page.locator(".spills li").allInnerTexts()).filter((t) => /zinc/i.test(t));
await el("07-plan-unclassified", ".spills");

// Print layout
await page.emulateMedia({ media: "print" });
await shot("08-print", { fullPage: true });

fs.writeFileSync(`${OUT}/facts.json`, JSON.stringify(facts, null, 2));
await browser.close();
