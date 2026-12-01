# IGOR safety review: curated.csv and groups.ts

Scope: `app/scripts/curated.csv` (125 rows) and `app/src/lib/groups.ts`. No code or data changed.
Limits: the EPA chart PDF could not be read here (web_fetch rejects `application/pdf`), so chart claims are checked against the chart text quoted in groups.ts comments. PubChem pages are cited by name and were not fetched in this session; confirm the "Reactivity" / "Stability and Reactivity" section before acting.

## Critical: compatible pairs that can share a shelf and react

1. **OX vs GN is compatible** (groups.ts:115 omits GN, GN at :152 lists nothing; both allowed on "shelf", :113, :151). GN holds sucrose, glucose, starch, agar, glycerol, citric acid, sodium acetate, KHP (curated.csv:113, 117-122, 126). Should be: OX incompatible with GN, or move the organics out of GN. Source: groups.ts:114 quotes the chart for OX as "flammables, combustibles and organic materials", which these are; potassium chlorate + sugar and potassium permanganate + glycerol are classic ignition mixtures (PubChem: Potassium chlorate, Potassium permanganate, Reactivity sections).
2. **Same-group pairs are always compatible** (groups.ts:168-170, `a !== b`). Inside OX this allows ammonium nitrate or ammonium dichromate next to potassium chlorate or hypochlorites (curated.csv:62, 64, 66-67, 69), and hydrogen peroxide next to permanganate or hypochlorite (:59, :63, :66). Should be: split OX (at least ammonium salts, chlorates, hypochlorites, peroxide into separate subgroups) or support intra-group conflicts. Source: PubChem Calcium hypochlorite (reacts with ammonium compounds), PubChem Potassium chlorate (ammonium salts), PubChem Hydrogen peroxide (permanganate). Not shown by the EPA chart as cited; this is an SDS-level conflict.
3. **Same-group rule inside OXA**: nitric acid, perchloric acid and chromium trioxide (curated.csv:37-39) can be stored together, though the file's own reasoning is "store by itself" (groups.ts:75, curated.csv:37-38). Should be: each OXA chemical isolated from every other chemical, including other OXA members. Source: EPA chart nitric acid footnote as quoted at groups.ts:75; PubChem Chromium trioxide (ignites organics, strong oxidizer, so also arguably OX, not an acid you can pair).
4. **Citric acid is GN, and TX vs GN is compatible** (curated.csv:117; groups.ts:134 omits GN). Citric acid can sit beside sodium/potassium cyanide and sodium sulfide (curated.csv:90-92), which the CSV notes say must never be near acids. Should be: citric acid in OA. Source: PubChem Citric acid (an organic acid); PubChem Sodium cyanide (acids release hydrogen cyanide). KHP (:126) is also an acid salt; unsure, but separate per safety rule 5.
5. **Ammonium chloride is GN** (curated.csv:115), compatible with OX and IB. It reacts with chlorates and hypochlorites, and releases ammonia with strong bases. Should be: its own handling or incompatible with OX and IB. Source: PubChem Ammonium chloride, Reactivity section.

## High

6. **Hydrofluoric acid (IA) vs GN silica gel is compatible** (curated.csv:36, :123; IA allowed on shelf, groups.ts:61). HF attacks silica. Should be: HF incompatible with GN, or its own group. Source: PubChem Hydrofluoric acid (reacts with glass and silica).
7. **Sodium thiosulfate is GN** (curated.csv:114), compatible with OX and IA. It is a reducing agent and gives SO2 with acids. Should be: incompatible with OX and acids. Source: PubChem Sodium thiosulfate, Reactivity section. Unsure how strongly the EPA chart treats it.
8. **GN has no incompatibles at all** (groups.ts:152). I cannot confirm from the chart text available whether the EPA chart lists none for general chemicals or says "see SDS". Should be: verify against the PDF; if it says "see SDS", items 1, 4-7 show GN cannot default to compatible with everything.
9. **Iron filings / iron powder is GN** (curated.csv:124), compatible with OX. Fine powder burns with oxidizers. Should be: FS if powder, or flag like magnesium (:26). Source: PubChem Iron, Safety section. Unsure for filings.

## Medium

10. **FS vs WR is compatible** (groups.ts:53 and :125 omit each other). The cited WR text ("aqueous solutions, oxidizers, water sources", :124) does not list flammable solids, so this matches the chart as quoted. Unsure: a metal fire next to sulfur or red phosphorus has no safe extinguisher. Recommend separating per safety rule 5.
11. **Calcium oxide in IB** (curated.csv:55) sits with aqueous bases (NaOH solutions, ammonia solution). The row's note says it reacts with water and gets hot. Should be: keep the group but flag dry separation, or treat as WR-adjacent. Source: PubChem Calcium oxide.
12. **Sodium carbonate and sodium bicarbonate are GN** (curated.csv:105-106), compatible with all acids. Reaction is CO2 release, not violent. Low risk; noted only because GN is acid-compatible by default.
13. **Triethylamine (OB) is a flammable liquid that cannot go in a flammables cabinet** (curated.csv:56; OB allowed corrosives/shelf, groups.ts:103). Not a pairing error, but a storage-location gap. Source: PubChem Triethylamine (flammable liquid).
14. **Acetaldehyde (FL) has no peroxide-former note** (curated.csv:20) while ether, THF, cyclohexene do. Source: PubChem Acetaldehyde. Low.

## Checked and consistent with the cited chart text

- Acid/base, acid/flammable, acid/toxic (cyanides, sulfides), oxidizer/flammable, WR/aqueous, IB/OB and EX-isolates-all rules match the comments at groups.ts:63-65, :75, :104, :114, :124.
- Picric acid and DNPH are EX with "do not move, call hazmat" (curated.csv:102-103), matching safety rule 6.

**Verdict: not safe to ship as is.** Items 1-5 let reactive pairs share an open shelf; fix OX/GN, same-group conflicts in OX/OXA, and the citric acid and ammonium chloride rows first.
