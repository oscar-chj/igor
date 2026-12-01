// Builds src/data/chemicals.json from scripts/curated.csv.
// The storage group comes from the curated CSV (hand-assigned from the EPA chart).
// PubChem supplies the CID, the official title, and the GHS hazard statements.
// Run inside Docker: docker compose run --rm -T app npm run dataset
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const PUG = "https://pubchem.ncbi.nlm.nih.gov/rest/pug";
const VIEW = "https://pubchem.ncbi.nlm.nih.gov/rest/pug_view";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

async function getJson(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url);
    if (res.ok) return res.json();
    if (res.status === 404) return null;
    await sleep(1000 * (attempt + 1));
  }
  throw new Error(`PubChem failed: ${url}`);
}

function collectHCodes(node, acc) {
  if (Array.isArray(node)) node.forEach((n) => collectHCodes(n, acc));
  else if (node && typeof node === "object") {
    if (typeof node.String === "string") {
      for (const m of node.String.matchAll(/\bH(2\d\d|3\d\d|4\d\d)\b/g)) acc.add(`H${m[1]}`);
    }
    Object.values(node).forEach((v) => collectHCodes(v, acc));
  }
  return acc;
}

const rows = readFileSync(new URL("./curated.csv", import.meta.url), "utf8")
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .slice(1)
  .map(parseCsvLine);

const out = [];
const problems = [];
for (const [name, cas, group, aliases, note, solo, avoid] of rows) {
  const avoidList = avoid ? avoid.split(";").map((a) => a.trim()).filter(Boolean) : [];
  let cidJson = await getJson(`${PUG}/compound/name/${encodeURIComponent(cas)}/cids/JSON`);
  await sleep(220);
  if (!cidJson) {
    cidJson = await getJson(`${PUG}/compound/name/${encodeURIComponent(name)}/cids/JSON`);
    await sleep(220);
    if (cidJson) problems.push(`${name} (${cas}): matched by name, not CAS. Check the CID.`);
  }
  const cid = cidJson?.IdentifierList?.CID?.[0];
  if (!cid) {
    problems.push(`${name} (${cas}): no PubChem compound (mixture or polymer). Kept without hazard codes.`);
    out.push({
      name,
      cas,
      cid: 0,
      pubchemTitle: name,
      group,
      aliases: aliases ? aliases.split(";").map((a) => a.trim()).filter(Boolean) : [],
      note: note || undefined,
      solo: solo === "yes" || undefined,
      avoid: avoidList.length ? avoidList : undefined,
      hCodes: [],
      source: `https://pubchem.ncbi.nlm.nih.gov/#query=${encodeURIComponent(cas)}`,
    });
    continue;
  }
  const titleJson = await getJson(`${PUG}/compound/cid/${cid}/property/Title/JSON`);
  const title = titleJson?.PropertyTable?.Properties?.[0]?.Title ?? "";
  await sleep(220);
  const ghs = await getJson(`${VIEW}/data/compound/${cid}/JSON?heading=GHS+Classification`);
  const hCodes = [...collectHCodes(ghs, new Set())].sort();
  await sleep(220);
  out.push({
    name,
    cas,
    cid,
    pubchemTitle: title,
    group,
    aliases: aliases ? aliases.split(";").map((a) => a.trim()).filter(Boolean) : [],
    note: note || undefined,
    solo: solo === "yes" || undefined,
      avoid: avoidList.length ? avoidList : undefined,
    hCodes,
    source: `https://pubchem.ncbi.nlm.nih.gov/compound/${cid}`,
  });
  console.log(`${group.padEnd(3)} ${name.padEnd(30)} cid=${cid} title="${title}" ${hCodes.join(" ")}`);
}

mkdirSync(new URL("../src/data/", import.meta.url), { recursive: true });
writeFileSync(
  new URL("../src/data/chemicals.json", import.meta.url),
  JSON.stringify({ generated: new Date().toISOString().slice(0, 10), chemicals: out }, null, 2) + "\n",
);
console.log(`\nWrote ${out.length} chemicals.`);
if (problems.length) console.log("Warnings:\n" + problems.join("\n"));
