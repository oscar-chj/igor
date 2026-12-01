# Problem: school chemical stockrooms are shelved in ways that can start a fire

## Who
Science teachers and lab technicians who run a school or small college chemical stockroom, often one they inherited, with no safety officer on site. Student lab assistants who restock shelves are secondary users.

## The problem
Stockrooms get shelved alphabetically or "wherever it fits." That puts incompatible chemicals side by side, so one leak or broken bottle can cause a fire, a violent reaction, or a toxic gas.

## Evidence
- New Jersey DEP's school chemical program found that **48% of inspected schools store incompatible chemicals together**, 64% do not date containers on receipt, and 40% keep more than two years of supply. Source: https://www.nj.gov/dep/enforcement/schoolchem.html (fetched 2026-12-01).
- University safety offices name alphabetical shelving as the cause: it "can lead to incompatible hazardous chemicals being stored together." Sources: https://www.umaryland.edu/ehs/research-safety/chemical-safety/chemical-segregation-storage-and-incompatible-chemicals/ and https://www.ccny.cuny.edu/facilities/lab-inspections (search snippets, 2026-12-01).
- The rules exist but live in a PDF table, for example the EPA Chemical Segregation Chart (hosted by UAB EHS): https://www.uab.edu/ehs/images/docs/chem/EPA_Chemical_Segregation_Chart_2014-08-20.pdf. Applying that table to 150 bottles and 5 cabinets by hand is a puzzle nobody has time for.

## How often / cost
- Every time a stockroom is set up, inherited, restocked, or inspected.
- Cost: a failed inspection finding at best (48% rate above); a fire or toxic release at worst. No dollar figure was found.

## Why existing tools fall short (opinion, not sourced)
Commercial chemical-inventory systems flag incompatible pairs, but they are paid, need an account, and do not answer the actual question a teacher has: "I have these bottles and these cabinets. Where does each bottle go?"

## Category
Frankenstein. Solved by stitching a compiler's register-allocation algorithm (graph coloring) onto public chemistry data (PubChem GHS hazard codes) and the EPA segregation chart.
