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

### Milestone 2B (complete locally) · Spring street life and the steam train
- [x] Animate the gardener and move the cloth seller into the light. Add six walkers, three conversing pairs and three Market Street scenes. Exclude everyday activity from the `arrival` comparison.
- [x] Park one open two-horse carriage beside the Serai garden lane. Base the carriage on LOC 13709-00139 and the setting on 00138 and 00135.
- [x] Run the steam locomotive and three wooden boxcars along the graded main line. Keep the chimney end coupled as in LOC 13709-00142. Animate the station stop, viaduct crossings, wheelsets, rods and exhaust.
- [x] Fill the spandrels and cap all 15 courtyard arches in stone. Add seven tall trees near the ceremonial gate and the Governor's Residence.
- [x] Merge or instance repeated geometry. Pause continuous rendering in hidden tabs and under dialogs. Freeze animation under reduced motion.
- [x] Check the close-ups, nine structural comparisons, both npm suites and the breeze and town walks. See [2B evidence and limits](handoff.md#milestone-2b-evidence).

### Milestone 2C (complete locally) · Negev ground, wadi banks and railway fills
- [x] Share a matte `MeshStandardMaterial` across terrain, ramps and fills. Blend rotated, mipmapped soil detail at two scales with anisotropic filtering and roughness between 0.85 and 0.98.
- [x] Bake slope, curvature and runoff from the elevation grid. Add inferred dry braids and six field patches near the wadi. Keep the walking grid unchanged.
- [x] Blend railway fills into the banks. Add exposed stone, clustered rubble and sparse dry scrub at bluffs, fill edges and pier feet.
- [x] Inspect close-ups and four archival comparisons. Check crossing profiles, fill heights, GPU time, both npm suites, both walks and the animated scenes. See [2C evidence and limits](handoff.md#milestone-2c-evidence).

### Milestone 2D (complete locally) · Exploration and photo comparison

- [x] Switch between Walk, Ride, and Fly. Ride at 2.25 m and 2.5 times walking speed. Retain the terrain, rail decks, and narrow walking routes.
- [x] Compare 16 photographs side by side or over the rendered view. Adjust opacity, drag the split, and zoom both layers together.
- [x] Fly to seven landmarks on the full map. Show the locomotive on both maps. Jump to its current position or follow it. Skip camera transitions and freeze the train under reduced motion.
- [x] Add 15 Places thumbnails, adapt the controls for touchscreens, and show only 1917 as active on the timeline. Refresh the [gallery](handoff.md#what-to-inspect).
- [x] Check travel, touch input, memory, draw calls, and all 16 structural overlays. See [2D evidence and limits](handoff.md#milestone-2d-evidence).

### Milestone 2E (complete locally) · Mounted travel, map and live photographs

- [x] Add a chestnut horse, moving ears, tack and reins to Ride. Respond to speed and turning. Freeze the motion under reduced motion.
- [x] Combine the map and 15 Places behind **Map · M**. Highlight the selected location, fly low on short trips and update the mode and location on arrival.
- [x] Follow the locomotive and orbit with a mouse, keyboard or touch. Remove the separate jump action.
- [x] Compare all 16 scans against the main WebGL canvas. Retain the calibrated lens, roll, caption offset, synchronized zoom and native capture.
- [x] Clear the west gate, preserve street names in the garden, join the trouser mesh at the hips and shift one inferred tamarisk. Refresh the [gallery](handoff.md#what-to-inspect).
- [x] Verify both npm suites, the three walks, street life, production resource use and all 16 overlays. See [2E evidence and limits](handoff.md#milestone-2e-evidence).

### Milestone 2F (active next) · Full-viewport live Photo Overlay and inner station platform track

- [ ] **Full-viewport live Photo Mode (Overlay only, uncropped scan):** Remove `<dialog class="photos">`, `Pair`, and `Split`. Keep `<canvas id="scene">` full-screen (`100vw × 100dvh`) with no dark popup box or opaque backdrop. Lock the live 3D camera to the calibrated historical pose and adjust live viewport FOV and view offset so the uncropped archival photograph aligns 1:1 over the live 3D world while the live 3D scene continues seamlessly around the photograph edges. Provide compact floating translucent HUD controls (opacity slider, Prev/Next 1–16, zoom/pan synced across photo and live scene, compact collapsible caption and archive link, and **Explore from here** / `Esc` / `WASD` to unlock straight into live exploration; `×` restores previous camera). Preserve deterministic `?capture` native-scan rendering in `tools/photo_capture.mjs` for `tools/photo_diff.py`.
- [ ] **Inner station platform track and train routing/staging (`LOC-13709-00142v.jpg`):** Add the photographed inner station passing track in `data/approaches.json` and `src/railway.ts` branching smoothly off `main` at both ends of the station yard and running ~3.3 to 4 m in front of `station-0` while keeping the outer foreground track (`main`) intact and maintaining clearance around `shed-4`, `shed-5`, and `shed-6`. Re-grade the packed-gravel station yard smoothly across both tracks in `trackside()`. Route the moving steam train onto the inner platform track for its station stop so it pulls directly up to the station building. Stage the train at its photographed stop on the inner track when viewing photo `12/16` (`station`) in normal mode (restoring live `railTime` on exit; keep `?structural` train-free so static architecture scores remain comparable).
- **Done when:** All 16 photos open directly over full-viewport live gameplay with zero `<dialog class="photos">` wrapper, the inner station track and staged train match `LOC-13709-00142v.jpg` in both live Overlay and `output/2f-final/station/blend.png`, all railway/clearance/ramp checks pass (`npm test`), desktop and `390×844` touch suites pass (`npm run test:browser`, `node tools/walk.mjs --breeze/--edges/--town`, `node tools/life.mjs`, `node tools/exploration.mjs`, `python tools/photo_diff.py`), and `docs/views/` reflects the new overlay and station views.

## Phase 3 (up next after 2F) · Multi-era architecture

- [ ] Unify spatial ingestion to local world meters (ITM − origin), keeping `survey.jpg` pixel projection strictly as a 1917 ingest adapter.
- [ ] Move hardcoded 1917 shaders, building IDs, road names, pedestrian routes, stalls, sound zones, and non-null assertions out of `src/landscape.ts`, `src/structures.ts`, `src/planting.ts`, `src/garden.ts`, `src/street.ts`, `src/pedestrians.ts`, `src/map.ts`, `src/sound.ts`, and `src/world.ts` into era config. Make the moving `train` controller optional per era (1930/1948 have no active railway after the 1927 closure — hide `#follow` / `#mini-train` / `#train-pin` when absent), and remove the `src/banks.ts` → `src/map.ts` layering inversion.
- [ ] Compile per-era bundles (`public/eras/<era>/world.json` + `surface.png`) and wrap runtime era objects in an `EraLayer` with `.dispose()` for all GPU/audio resources (`landforms.png`, `surface.png`, `streetDetail`, `softSpot`, GLBs, `SkinnedMesh`/`InstancedMesh` buffers, `AudioContext`/buffer sources in `src/sound.ts`). Clear `#plan` `.landmark` buttons & `#list` Places cards on era switch. Connect the existing timeline to the available bundles.
- [ ] Move `public/places/<id>.jpg` to per-era paths (`public/places/<era>/`), tag `data/cameras.json` entries with `era` + `hideActivity?: boolean` (replacing hardcoded `view.id === 'arrival'`), and parameterize browser checks per era.
- [ ] Exercise switching with a local test fixture. Keep 1917 as the only public era until Phase 4.
- **Done when** repeated switches replace geometry, ground masks, labels, Places, train controls, and camera lists without retained GPU resources or console errors.

## Phase 3B (up next after Phase 3) · Living city and positional soundscape

- [ ] Build a reusable, data-driven per-era street-life and crowd layer on top of `EraLayer`: expand 1917 from 14 people and 3 stalls to ~30–35 restrained, uncrowded pedestrians/vendors/passengers across Market Street (shuk), Civic Garden, Mosque court, and the Railway Station, plus ~8–10 additional merged market awnings, rugs, crates, benches, and a pack donkey or cart while keeping draw calls lean (merged props + batched `SkinnedMesh` groups).
- [ ] Upgrade `src/sound.ts` into a HUD-toggleable, `.dispose()`-safe 3D positional soundscape (`PannerNode` procedural audio): locomotive chug and occasional distant whistle tied to the active train (omitted in train-free eras), subtle horse hoofbeats while riding, soft Market Street murmur, and Civic Garden wind/birds.
- [ ] Keep every placement and audio zone era-configured so 1930, 1948, and Today inherit the system cleanly without rewriting core runtime code.
- **Done when:** Walking and riding through 1917 feels lively and grounded without crowds, draw calls and memory stay within budget, repeated era switches cleanly dispose all audio and skinned meshes, and all browser/walk/sound checks pass.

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
