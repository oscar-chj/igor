// Live PubChem lookup for chemicals that are not in the bundled dataset.
// The result is a *suggestion*: the user must confirm a storage group before IGOR places the bottle,
// because GHS hazard codes alone cannot tell an acid from a base (both are H314).
import type { Group } from "./groups";

const PUG = "https://pubchem.ncbi.nlm.nih.gov/rest/pug";
const VIEW = "https://pubchem.ncbi.nlm.nih.gov/rest/pug_view";

export interface PubChemResult {
  cid: number;
  title: string;
  formula: string;
  hCodes: string[];
  suggestion: Group | null;
  why: string;
  source: string;
}

function collectHCodes(node: unknown, acc: Set<string>): Set<string> {
  if (Array.isArray(node)) node.forEach((n) => collectHCodes(n, acc));
  else if (node && typeof node === "object") {
    const s = (node as { String?: unknown }).String;
    if (typeof s === "string") for (const m of s.matchAll(/\bH([234]\d\d)\b/g)) acc.add(`H${m[1]}`);
    Object.values(node).forEach((v) => collectHCodes(v, acc));
  }
  return acc;
}

/**
 * Suggests a group from GHS codes, using the UC Merced priority order for multi-hazard chemicals:
 * pyrophoric > explosive > flammable liquid > corrosive > water reactive > flammable solid > oxidizer > toxic.
 * Returns null for corrosives, because acid vs base (and organic vs inorganic) needs a human.
 */
export function suggestGroup(hCodes: string[], title: string, formula: string): { group: Group | null; why: string } {
  const has = (...codes: string[]) => codes.some((c) => hCodes.includes(c));
  const t = title.toLowerCase();
  const organic = /C(?![a-z])/.test(formula) && /H/.test(formula) && !/CO3|CN(?![a-z])|^HCN$/.test(formula);
  if (has("H250")) return { group: "WR", why: "H250: catches fire in air (pyrophoric)." };
  if (has("H200", "H201", "H202", "H203", "H204", "H205", "H240", "H241")) return { group: "EX", why: "H2xx explosive or self-reactive code." };
  if (has("H224", "H225", "H226")) return { group: "FL", why: "H224 to H226: flammable liquid." };
  if (has("H314", "H290")) {
    if (/acid/.test(t)) {
      if (has("H271", "H272")) return { group: "OXA", why: "Corrosive, oxidizing, and named an acid." };
      return { group: organic ? "OA" : "IA", why: `Corrosive and named an acid (${organic ? "organic" : "inorganic"} formula). Please confirm.` };
    }
    if (/hydroxide|amine|ammonia/.test(t)) {
      return { group: organic ? "OB" : "IB", why: `Corrosive and named like a base (${organic ? "organic" : "inorganic"} formula). Please confirm.` };
    }
    return { group: null, why: "Corrosive (H314), but GHS codes cannot tell acid from base. Choose a group." };
  }
  if (has("H260", "H261")) return { group: "WR", why: "H260/H261: releases flammable gas with water." };
  if (has("H228")) return { group: "FS", why: "H228: flammable solid." };
  if (has("H270", "H271", "H272")) return { group: "OX", why: "H270 to H272: oxidizer." };
  if (has("H300", "H310", "H330", "H340", "H350", "H360", "H301", "H311", "H331")) return { group: "TX", why: "Acute toxicity, carcinogen, mutagen or reproductive toxin codes." };
  return { group: "GN", why: "No fire, reactivity, corrosion or high-toxicity codes found." };
}

async function getJson(url: string, signal?: AbortSignal): Promise<any> {
  const res = await fetch(url, { signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`PubChem returned ${res.status}`);
  return res.json();
}

export async function lookupPubChem(name: string, signal?: AbortSignal): Promise<PubChemResult | null> {
  const props = await getJson(
    `${PUG}/compound/name/${encodeURIComponent(name.trim())}/property/Title,MolecularFormula/JSON`,
    signal,
  );
  const p = props?.PropertyTable?.Properties?.[0];
  if (!p) return null;
  const ghs = await getJson(`${VIEW}/data/compound/${p.CID}/JSON?heading=GHS+Classification`, signal);
  const hCodes = [...collectHCodes(ghs, new Set())].sort();
  const { group, why } = suggestGroup(hCodes, p.Title ?? name, p.MolecularFormula ?? "");
  return {
    cid: p.CID,
    title: p.Title ?? name,
    formula: p.MolecularFormula ?? "",
    hCodes,
    suggestion: group,
    why,
    source: `https://pubchem.ncbi.nlm.nih.gov/compound/${p.CID}`,
  };
}
