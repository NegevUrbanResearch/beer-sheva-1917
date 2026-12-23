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

### Milestone 2F (complete locally) · Full-screen photo overlay and station loop

- [x] Center each of the 16 uncropped scans over the full-screen scene. Keep the camera and scan aligned during zoom, pan, and resize. Preserve native captures.
- [x] Add opacity, navigation, a collapsible caption, and an archive link. Explore from the photo with the button, Escape, or WASD. Use × to return.
- [x] Grade the gravel between the two tracks. Route the train past the station facade and back to the main line. Stage it for photo 12 and restore the timetable on exit.
- [x] Check clearances, ramps, all 16 overlays, desktop and touch controls, the walks, and resource use. See [2F evidence and limits](handoff.md#milestone-2f-evidence).

## Phase 3 (complete locally) · Multi-era architecture

- [x] Convert survey pixels in `tools/survey_1917.py`. Compile each era from local meters relative to the ITM origin.
- [x] Configure the civic shader, scene references, roads, garden, pedestrians, stalls, map labels, Places, and garden audio in `data/eras/1917.json`. Share distance calculations through `src/spatial.ts`.
- [x] Load each era's world, elevation grid, and ground textures through the timeline. Dispose of the previous `EraLayer`, including models, instanced and skinned meshes, textures, and audio.
- [x] Replace Places, thumbnails, pins, and cameras on each switch. Read `hideActivity` and `stageTrain` from camera metadata. Hide train controls when the bundle omits `config.train`.
- [x] Test repeated switches with a local train-free fixture. Only spring 1917 is available publicly. See the [Phase 3 checks](handoff.md#phase-3-evidence).

## Phase 3B (complete locally) · Spring 1917 street life and positional sound

- [x] Normalize Quaternius's CC0 human, horses and donkey with Blender 5.3. [Source files and licenses](../public/THIRD_PARTY.txt) accompany the exports. The human has head, face, torso and hand sockets and five shared clips for standing, walking, talking, sitting and working.
- [x] Configure 12 outfits, routes, stalls and animal placements in [1917.json](../data/eras/1917.json). Mask covered skin, fit headgear to the skull, and weight the sleeves and robe hems to moving joints. See [photo evidence and limits](handoff.md#phase-3b-evidence).
- [x] Place 54 people across four districts, nine market displays in one mesh, a loaded donkey and a two-horse carriage. Cull the rigged crowd outside the camera view or beyond 140 m. Retain the first-person Ride view.
- [x] Add opt-in spatial sound for the moving train, Ride, market and garden. Dispose of the audio graph, skins, instances and textures on era changes.
- [x] Repair overlapping arch stones, lintels, courtyard walls, market boards and coach parts. Check 45 views for depth ties, 16 native photo pairs, both npm suites, three walks, crowd motion, wardrobe fit, drawing and memory, audio and train-free switches on desktop and touch.
- [x] Replace synthesis with five [licensed field recordings](../public/THIRD_PARTY.txt). Leave silence between garden bird calls. Replace the repeated foreground conversation in Mosque and court with a passing porter. The updated local baseline is `output/phase3b-listening`.

## Phase 4 — Chronological Era Rollout (v1 Each, Then Iterate)

Two focused threads per era: **Thread 1** builds the physical town, landmarks, CV/GIS alignment tooling, and era photo anchors; **Thread 2** adds era crowd scale, wardrobe, vehicles, and positional sound. Early `1948` is locked to peak Mandate before the May 1948 British withdrawal. `Today` stays deferred until after `1948`.

### Phase 4A · `~1930` (British Mandate)

- **Milestone 4A-1 (active next) · `~1930` Physical town, landmarks, photo anchors and timeline switch**
  - [ ] Targeted research (within 80/20 cap, no research spirals): extract 1919–1930 changes from the 1928 tax map and 1930 Survey of Palestine plans in `archives/19566.pdf` (pp. 24–28), `archives/6054227.pdf`, [mandate-evidence.md](mandate-evidence.md), and [mandate-map.md](mandate-map.md). Keep post-1942 Tegart aerials in `archives/mandate/` strictly out of `1930` (see `archives/mandate/README.md`). Check public-domain 1920s/1930s Beersheba photographs (e.g., Library of Congress Matson Collection) for 2–4 dated `~1930` photo anchors.
  - [ ] Evolve CV/GIS tooling as needed (OpenCV homography/RANSAC plan registration, change-detection masks, upgraded `photo_diff.py`, or open-source Python CV/GIS helpers) to align the 1928/1930 plans onto local ITM meters.
  - [ ] Compile `public/eras/1930/` (`world.json`, `ground.bin`, `surface.png`, `landforms.png`) and set `1930` to `available: true` in `public/eras/index.json`. Add 1919–1930 Mandate block infill (rows A–C, Gershon Dubenboim 1 market block and khan), update Civic Garden to Allenby Garden (Avraham Melnikov's bust on the Ottoman column, mature trees, Ottoman flag removed), and reflect the 1927 railway closure (omit `config.train`, remove wartime airfield hangars and dismantled workshops, retain station shell, two warehouses, and water tower).
  - [ ] Generate `public/places/1930/*.jpg`, wire 2–4 dated `era: "1930"` photo comparison cameras in `data/cameras.json` verified with `tools/photo_diff.py` (`output/4a1-final/`), and verify live `1917 ↔ 1930` switching and disposal in `tools/eras.mjs`.
  - **Done when:** `1917 ↔ 1930` switches cleanly with zero retained resources, `1930` photo overlays align cleanly, all 16 `1917` comparisons stay intact against `output/phase3b-listening`, and both npm suites plus browser/walk checks pass.

- **Milestone 4A-2 (up next after 4A-1) · `~1930` Street life, Mandate wardrobe, vehicles and positional sound**
  - [ ] Populate `1930` (~65–80 people clustered across Market/khan, Allenby Garden, Mosque, and new blocks, frustum/140 m culled) on the modular CC0 rig using 1930 Mandate wardrobe presets (local robes/keffiyehs/fezzes, British Mandate khaki/pith helmets/European suits, market women).
  - [ ] Add 1–2 normalized CC0 late-1920s cars or a Mandate lorry/bus, expanded market displays around the 1930 khan, and 1930 positional audio (market, sparrows, hooves, no steam train).

### Phase 4B · Early `1948` (Peak British Mandate, Eve of Statehood)

- **Milestone 4B-1 · Early `1948` Physical town, Tegart fortress, 1947 garden and aerial/photo anchors**
  - [ ] Georeference and stitch `archives/mandate/mandate-vertical-north-tegart.jpg` and `mandate-vertical-south-tegart.jpg` (plus `mandate-aerial-wide-1945.jpg`, `mandate-town-oblique-tegart.jpg`, `mandate-civic-oblique-garden.jpg`, and `archives/19566.pdf` pp. 39–40) onto local ITM meters using CV/GIS tools.
  - [ ] Compile `public/eras/1948/` and activate `1948` on the timeline: ~85 built blocks, 1942 Tegart fortified police station, 1947 garden redesign (inscribed stone memorial, raised platform, four paths, stone enclosure with two gates, mature trees), paved main streets, `public/places/1948/*.jpg`, and 3–5 `era: "1948"` photo comparison cameras (including oblique town and aerial views) verified with `tools/photo_diff.py`.

- **Milestone 4B-2 · Early `1948` Street life, Bedouin market square, vehicles and positional sound**
  - [ ] Populate `1948` (~80–110 people, frustum/140 m culled) with late-Mandate civilian/police/Bedouin wardrobe, the Bedouin market square scene (`archives/mandate/mandate-bedouin-market-oblique.jpg` with stalls, donkeys/livestock), 1940s trucks/buses/cars on paved streets, and 1948 positional audio.

### Phase 4C · `Today` (Deferred / Last Priority)

- [ ] Modern Beer Sheva overlay using `archives/buildings.json`, `archives/preservation.json`, and `data/streets.json` (plan threads later, after `1948`).

## Out of Scope / Do Not Sink Time Into

- Inspecting or debating the 16×20 px folded flag emblem on the palace pole.
- Chasing the 15–31 px vertical residual on the unidentified low house behind the smaller planted plot.
- Exhaustive "annotate every visible object in every photograph" databases or standalone whole-town audit phases.
- Tuning the east–west linear stretch without new independent eastern ground control.
- Running repeated VSync-capped 60 Hz FPS benchmarks (`16.7 ms` vs. `16.7 ms`) unless investigating a real stutter.
- Adding new `.tsv` logs or mid-loop Google Drive evidence packets.
