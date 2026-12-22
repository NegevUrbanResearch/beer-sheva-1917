# Roadmap

Chronological plan for Beer Sheva Old City reconstruction. Work one milestone per thread. See [AGENTS.md](../AGENTS.md) for operating guardrails and fresh-thread stop triggers.

## Phase 1 — CV Diff Toolkit & 1917 Physical Stage

### Milestone 1A (complete) · CV diff tooling and civic perimeter
- [x] Capture all 11 album cameras and overlay CLAHE-normalized Canny edges from Sobel gradients. Export labeled native tiles and provide line-angle and peak-spacing helpers.
- [x] Fit braced fences, the field opening, the residence wall and railings, street curbs, and worn plot edges to photos 3 through 6. See the [handoff](handoff.md) for evidence and limits.
- [x] Verify the overlays, tile reconstruction, unit tests, browser suite, and both civic walks.

### Milestone 1B (complete) · Railway, bridges and station yard
- [x] Connect the five survey lines, sleepers, ballast, fills, five road crossings and three bridge decks. Keep the two groups of five and fifteen stone arches.
- [x] Add the passenger platform, twin-tank water tower, loading dock and goods shed doors.
- [x] Check the 1 March 1917 aerial and March 1919 bridge photo separately. Keep the 200 m east-west registration gap. See the [handoff](handoff.md) for the remaining differences.
- [x] Verify track clearance and walking heights with `npm test`. Run `npm run test:browser` and check both fresh overlays.

### Milestone 1C (complete locally) · Photo comparisons and civic and railway corrections

- [x] Capture the same lens with normal and structural materials. Export filtered edges, annotated line angles and peak spacing, blends, and symmetric Chamfer scores.
- [x] Add five archive pairs to **Photos**. The 16 comparisons include the station, stone gateway, timber trestle, southern aerial, and official arrival.
- [x] Rebuild the civic railings, ceremonial gate and kiosk, garden edging, and the Residence roof and shutters. Keep the courthouse lane open.
- [x] Replace the station platform with packed gravel. Add stonework, a second gable, six-pile timber bents, stepped abutments, graded crossings, and curved turnouts.
- [x] Check all 16 pairs, both civic walks, and both npm suites. All nine fixed crops improved. The trestle fit remains provisional. The five ramp checks compare mesh and walking heights because the photos do not resolve the crossings. See the [measurements and limits](handoff.md#milestone-1c-evidence).

## Phase 2 — 1917 Town Kit & Light Living City (~80% 1917 Milestone)

### Milestone 2A (active next) · Ottoman buildings and vegetation
- [ ] Capture `wadi` (B02020), `arrival` (LOC 00151), `aerial` (1 March 1917), and `market` before edits. Check vegetation in the normal renders. The structural pass hides it.
- [ ] Use the 64 modern reference points in `data/preservation.geojson` in `tools/generate.py`. Check dates and existing landmarks before inferring spring 1917 buildings.
- [ ] Replace uniform single-story box repetition with 4–5 reusable Ottoman building archetypes (courtyard compounds, pitched/tiled roofs, two-story stone houses, institutional facades for hospital/school blocks).
- [ ] Add varied arid/Levantine vegetation (date palms, cypresses, tamarisks, prickly-pear hedges where supported) in `src/planting.ts` / `src/trees.ts`.
- **Done when:** Town streets beyond the civic corner read as varied Ottoman architecture rather than uniform procedural boxes, and `npm test` + `npm run test:browser` pass.

### Milestone 2B: Light, Grounded Street Life
- [ ] Populate the completed 1917 stage with restrained, period-grounded activity: a handful of walking/standing pedestrians, a horse carriage near the Serai (visible in the palace photograph), and light market activity along KKL Street.
- [ ] Keep reduced-motion support intact and maintain smooth walking performance.
- **Done when:** Walking Mosque → Garden → Palace → Market feels inhabited without clutter or speculative crowd density, and `npm test` + `npm run test:browser` + `node tools/walk.mjs` pass.

## Phase 3 — Multi-Era Architecture Seam

- [ ] Unify spatial ingestion to local world meters (ITM − origin), keeping `survey.jpg` pixel projection strictly as a 1917 ingest adapter.
- [ ] Move hardcoded 1917 shaders, building IDs, road names, and non-null assertions out of `src/landscape.ts`, `src/structures.ts`, `src/planting.ts`, `src/garden.ts`, `src/map.ts`, `src/sound.ts`, and `src/world.ts` into era config.
- [ ] Compile per-era bundles (`public/eras/<era>/world.json` + `surface.png`) and wrap runtime era objects in an `EraLayer` with `.dispose()` plus a header era switcher.
- [ ] Tag `data/cameras.json` entries with `era` and parameterize browser checks per era.
- **Done when:** Switching eras swaps geometry, ground masks, labels, and camera lists cleanly with zero leaked GPU resources or console errors.

## Phase 4 — Chronological Era Rollout (v1 Each, Then Iterate)

- [ ] **~1930 (British Mandate):** Use 1928/1930 plans and 1938 aerial already in `archives/19566.pdf` and `archives/6054227.pdf`, add Mandate block infill, Allenby bust on the column, and updated railway state.
- [ ] **~1948 (Late Mandate / Eve of Statehood):** Use 1945/1948 aerials, 1942 Tegart police fortress, 1947 garden redesign, and ~85 built blocks.
- [ ] **Today (Last Priority):** Modern Beer Sheva overlay using `archives/buildings.json`, `archives/preservation.json`, and `data/streets.json`.

## Out of Scope / Do Not Sink Time Into

- Inspecting or debating the 16×20 px folded flag emblem on the palace pole.
- Chasing the 15–31 px vertical residual on the unidentified low house behind the smaller planted plot.
- Exhaustive "annotate every visible object in every photograph" databases or standalone whole-town audit phases.
- Tuning the east–west linear stretch without new independent eastern ground control.
- Running repeated VSync-capped 60 Hz FPS benchmarks (`16.7 ms` vs. `16.7 ms`) unless investigating a real stutter.
- Adding new `.tsv` logs or mid-loop Google Drive evidence packets.
