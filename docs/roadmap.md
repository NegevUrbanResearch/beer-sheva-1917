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

### Milestone 2A (complete locally) · Ottoman buildings and vegetation
- [x] Compare `wadi`, `arrival`, `aerial`, and `market` before and after the changes. All seven fixed crops improved. The full arrival frame scored slightly worse. See the [measurements and limits](handoff.md#milestone-2a-evidence).
- [x] Check all 64 modern preservation records against the survey and landmarks. Exclude the malformed date. Use overlaps only to choose between existing wings.
- [x] Model open courtyard compounds, tiled roofs, two-story stone houses, hospital facades, and market shopfronts. Keep the original plot boundaries, landmarks, and roads.
- [x] Add date palms, cypresses, and tamarisks. Check the normal renders and keep the citrus rows. No local evidence supported a prickly-pear hedge.
- [x] Pass both npm suites and the civic and town walks. Check that the courtyard gates open onto walkable yards.

### Milestone 2B (active next) · Living 1917 world, moving steam train and quick 2A polish
- [ ] Animate the currently frozen gardener (gentle continuous tending cycle) and bring the cloth seller slightly forward into stronger light with clearer motion.
- [ ] Add ~10–14 restrained, uncrowded animated pedestrians (slow street walkers and quiet idle/conversing pairs) plus 2–3 additional Market Street vignettes (open shop stalls, baskets/sacks, café stools) — keep ordinary spring life separate from the military procession in `arrival`.
- [ ] Build 1–2 authentic 1917 horse-drawn carriages modeled from `archives/LOC-13709-00139v.jpg` (positioned near the Serai/garden lane as seen in `LOC-13709-00138` and `LOC-13709-00135`, plus optionally one rolling slowly along Market Street).
- [ ] Build a moving Ottoman steam locomotive with 3–4 wooden boxcars/carriages modeled from `archives/LOC-13709-00142v.jpg` running smoothly along the main line through the station (with a brief stop) and across the stone viaducts, with rotating wheels and subtle steam puffs.
- [ ] Fold in two quick 2A visual fixes: fill masonry spandrels and flat stone coping above the 15 courtyard gate arches (`src/structures.ts`), and add the tall dark trees behind the ceremonial gate and shading the Governor's Residence visible in `LOC-13709-00137v.jpg` and `ggbain.08968.jpg` (`data/planting.json`).
- [ ] Performance & accessibility discipline: keep draw calls and GLB vertex counts lean (merge/instance static parts), pause continuous animation rendering when the tab is hidden or a modal is open, and freeze all motion cleanly under `prefers-reduced-motion`.
- **Done when:** Walking Mosque → Garden → Palace → Market and watching the railway feels genuinely alive without crowds, close-up renders of figures/carriage/train/courtyard gates look clean, and `npm test` + `npm run test:browser` + `node tools/walk.mjs --breeze` + `node tools/walk.mjs --town` pass.

### Milestone 2C (up next after 2B) · Realistic Negev ground, wadi banks and embankment transitions
- [ ] Upgrade `tools/terrain.py`, `src/landscape.ts`, `src/relief.ts`, and `src/railway.ts` from flat white-noise Lambert shading to historically faithful matte PBR terrain (`MeshStandardMaterial`, high matte roughness `0.85–0.98`, mipmapped + anisotropic detail normal/roughness maps with anti-tiling UV blending).
- [ ] Pre-bake DEM-derived macro terrain detail (slope, micro-curvature/erosion gullies, drainage braids, and subtle outskirts fallow/field borders visible in `B02020.jpg` and the March 1917 aerial) so aerial views match the tonal richness and relief of the real photographs without looking artificial.
- [ ] Add slope-driven rough eroded loess, exposed stone/scree, and instanced 3D rubble/rock clusters + dry scrub tufts along wadi bluffs and where raised railway bridge embankments/piers meet natural ground (keeping rails/ballast crisp), verified against `A01993C`, `H12284`, `B02020`, and `aerial`.
- **Done when:** Bridge embankment connections, wadi banks, streets, and aerial views show crisp, natural matte earth detail without tiling artifacts or frame-rate regression, and all tests pass.

### Milestone 2D (after 2C) · Exploration UX, horseback riding and timeline-ready HUD
- [ ] Add a 3-mode exploration switcher (`Walk` · `Ride` · `Fly`): smooth mounted horseback riding (~2.25 m eye height, ~2.5× speed, subtle feel, keeping `Walk` for narrow garden gates, courtyards, and shopfronts).
- [ ] Upgrade `src/album.ts` with a live **Photo Overlay mode** (opacity slider / split-wipe directly over the 3D render) alongside side-by-side comparison.
- [ ] Make the minimap clickable to open a **fullscreen interactive map** with highlighted landmark pins (Palace, Mosque, Station, Viaduct, Market, Orchard, Trestle) and smooth **GTA-style fly-to camera transitions** (rise → glide → descend; instant on reduced motion).
- [ ] Upgrade **Places** to visual thumbnail cards, polish desktop & phone responsive HUD layout, add the era **timeline bar** UI shell (`1917` active, ready for Phase 3/4), refresh stale `docs/views/` gallery renders, and verify draw-call / memory / mobile-viewport performance.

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
