---
inclusion: always
---
# Tech steering

- Stack: Vite, React 19, TypeScript (strict), Vitest, fast-check. No backend. PubChem is called from the browser (it sends `Access-Control-Allow-Origin: *`).
- All installs and commands run in Docker. Never run npm on the host.
  - Tests: `docker compose run --rm --no-deps -T app npm test`
  - Build: `docker compose run --rm --no-deps -T app npm run build`
  - Dev server: `docker compose up -d app`, then http://localhost:5173/?demo
  - Rebuild the dataset from PubChem: `docker compose run --rm --no-deps -T app npm run dataset`
- Layout: pure logic in `app/src/lib/` (no React imports there), UI in `app/src/App.tsx` and `app/src/components/`.
- The allocator must stay deterministic (seeded PRNG) so that the plan does not change between renders and tests can pin the demo.
- `app/src/data/chemicals.json` is generated. Edit `app/scripts/curated.csv` and rerun the dataset script instead.
