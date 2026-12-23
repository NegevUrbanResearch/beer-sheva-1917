Merge and verify **Phase 5 · Wave 2** on `c:/Users/owner/Desktop/Projects/BR7_old_city` after user review of both local worktree branches:
- **PR 3 · `feat/seamless-eras-evolution`** (`ac3fc86`, `.scratch/wave2-evolution`)
- **PR 4 · `feat/cv-tools-street-anchors`** (`9341eed`, `.scratch/wave2-cv`)

## Steps
1. Read `AGENTS.md`, `docs/roadmap.md`, `docs/handoff.md`, and `docs/next-thread.md`.
2. Merge `feat/seamless-eras-evolution` and `feat/cv-tools-street-anchors` into `main` (only `tools/browser.mjs` touches both branches, on disjoint lines 141 and 17).
3. Run integrated verification on merged `main`: `npm test`, `npm run build`, and `npm run test:browser` (confirming 40/40 Python tests, 33 photo overlays, guided-tour enabled, 44 era switches, zero leaks).
4. Spot-check the combined desktop (`1440×900`) and touch (`390×844`) views and optionally apply quick polish (e.g., `Q / E Down / up` capitalization in `data/i18n/en.json`, `seraiShutters` in `1948`, or semantic bevel flecks in `src/capture_passes.ts`).
5. Update `docs/handoff.md`, `docs/roadmap.md`, and `docs/next-thread.md`. Do **NOT** push to `origin` or deploy to `gh-pages` without explicit user approval (note unverified US copyright status on `GPO-D1-033.jpg`, `JNF-025765.jpg`, and `JNF-025766.jpg` before any public publish).
