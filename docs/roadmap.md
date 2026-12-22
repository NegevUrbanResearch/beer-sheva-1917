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

### Milestone 1C (active next) · Upgraded CV tooling, new photo anchors and civic/railway fixes
- [ ] Upgrade `tools/photo_diff.py` and `tools/photo_capture.mjs` (and build any helper tools that genuinely expose geometry errors):
  - Add a structural render mode (no sky clouds, flat/normal-shaded geometry) so cyan model edges show pure 3D architecture rather than cloud and procedural-texture edge soup.
  - Suppress scan grain and foliage noise (e.g., bilateral filtering) before edge/LSD extraction, output annotated line/spacing overlays plus 50/50 blend or checkerboard diffs, and compute a quantitative alignment metric (such as Chamfer edge distance per ROI) to verify improvement.
- [ ] Add 5 high-value archived photos to `data/cameras.json` and the in-app **Photos** viewer (11 → 16 pairs):
  - `LOC-13709-00142` (*Railroad Station, Beersheba* — fetch public-domain master TIFF `00142u.tif` from LOC if straightforward, otherwise use `archives/LOC-13709-00142v.jpg`).
  - `archives/ggbain.08968.jpg` (*Mosque, Monumental Stone Gateway & Governor's Residence close-up*).
  - `archives/H12284.jpg` (*Northern braced timber trestle bridge*).
  - `archives/B02020.jpg` (*Vertical aerial of southern/eastern Old City & wadi* — ground truth for Milestone 2A).
  - `archives/LOC-13709-00151v.jpg` (*Enver & Jamal entering Main/Market Street* — stone walls, curbs, telegraph poles).
  - *(Optional if cleanly sited within time cap: `LOC-13709-00150v.jpg` Military Flour Mills and `LOC-13709-00146v.jpg` Water Reservoir.)*
- [ ] Fix top 1A/1B misses exposed by those photos:
  - *Civic perimeter & Residence (`LOC-13709-00137`, `ggbain.08968`):* Rebuild the continuous low stone plinth + slim pale capped piers + open wrought-iron railings running all the way from the Mosque wing past the Governor's Residence; add the **tall twin-pier monumental ceremonial gateway** (recessed panels, stepped cornices, pyramidal caps, small domed kiosk behind); slim down the bulky garden timber posts and add low bed edging; update the Governor's Residence upper floor to rectangular shuttered windows under a steeper dark overhanging tiled hipped roof.
  - *Railway & station yard (`LOC-13709-00142`, `H12284`, `overview.jpg`):* Replace the invented raised wooden station platform with flush packed-gravel trackside, refine station ashlar/quoins/plaque, and add the second gabled stone railway building down the line; rebuild the northern trestle with heavy 6-pile X-braced timber bents, cap beams, and stepped end abutments; blend the raw polygonal road-crossing ramps into terrain and replace sharp miter-kinked track turnouts with smooth curves.
- **Done when:** Upgraded CV tool produces clean structural overlays, blend/checkerboard diffs, and alignment scores across cameras; the 5 new photo pairs work cleanly in the in-app **Photos** viewer; the civic stone post fence/gateway, Residence, station trackside, trestle, and crossing ramps visibly match the photos; and `npm test` + `npm run test:browser` + `node tools/walk.mjs` pass.

## Phase 2 — 1917 Town Kit & Light Living City (~80% 1917 Milestone)

### Milestone 2A (up next after 1C) · Ottoman buildings and vegetation
- [ ] Leverage the newly added `B02020` and `LOC-13709-00151` comparison cameras alongside the March aerial and market photo.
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
