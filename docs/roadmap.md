# Roadmap

Chronological plan for Beer Sheva Old City reconstruction. See [AGENTS.md](../AGENTS.md) for operating guardrails, worktree PR workflow, and fresh-thread rules.

## Phase 1 — CV Diff Toolkit & 1917 Physical Stage (complete on `main`)

### Milestone 1A (complete) · CV diff tooling and civic perimeter
- [x] Capture all 11 album cameras and overlay CLAHE-normalized Canny edges from Sobel gradients. Export labeled native tiles and provide line-angle and peak-spacing helpers.
- [x] Fit braced fences, the field opening, the residence wall and railings, street curbs, and worn plot edges to photos 3 through 6. See [archive-phase1-3.md](archive-phase1-3.md).
- [x] Verify the overlays, tile reconstruction, unit tests, browser suite, and both civic walks.

### Milestone 1B (complete) · Railway, bridges and station yard
- [x] Connect the five survey lines, sleepers, ballast, fills, five road crossings and three bridge decks. Keep the two groups of five and fifteen stone arches.
- [x] Add the passenger platform, twin-tank water tower, loading dock and goods shed doors.
- [x] Check the 1 March 1917 aerial and March 1919 bridge photo separately. Keep the 200 m east-west registration gap.
- [x] Verify track clearance and walking heights with `npm test`. Run `npm run test:browser` and check both fresh overlays.

### Milestone 1C (complete) · Photo comparisons and civic and railway corrections
- [x] Capture the same lens with normal and structural materials. Export filtered edges, annotated line angles and peak spacing, blends, and symmetric Chamfer scores.
- [x] Add five archive pairs to **Photos**. The 16 comparisons include the station, stone gateway, timber trestle, southern aerial, and official arrival.
- [x] Rebuild the civic railings, ceremonial gate and kiosk, garden edging, and the Residence roof and shutters. Keep the courthouse lane open.
- [x] Replace the station platform with packed gravel. Add stonework, a second gable, six-pile timber bents, stepped abutments, graded crossings, and curved turnouts.
- [x] Check all 16 pairs, both civic walks, and both npm suites. All nine fixed crops improved. See [archive-phase1-3.md](archive-phase1-3.md).

## Phase 2 — 1917 Town Kit & Light Living City (complete on `main`)

### Milestone 2A (complete) · Ottoman buildings and vegetation
- [x] Compare `wadi`, `arrival`, `aerial`, and `market` before and after the changes. All seven fixed crops improved.
- [x] Check all 64 modern preservation records against the survey and landmarks. Model open courtyard compounds, tiled roofs, two-story stone houses, hospital facades, and market shopfronts.
- [x] Add date palms, cypresses, and tamarisks. Pass both npm suites and the civic and town walks.

### Milestone 2B (complete) · Spring street life and the steam train
- [x] Animate the gardener and cloth seller. Add six walkers, three conversing pairs, Market Street scenes, the open two-horse carriage, and the steam train along the graded main line.
- [x] Fill spandrels and cap all 15 courtyard arches in stone. Add seven tall trees near the ceremonial gate and Residence.
- [x] Merge/instance repeated geometry, pause hidden/dialog rendering, and pass close-ups, overlays, suites, and walks.

### Milestone 2C (complete) · Negev ground, wadi banks and railway fills
- [x] Share a matte `MeshStandardMaterial` across terrain, ramps, and fills with baked slope/curvature/runoff landforms, dry braids, six field patches, exposed stone, rubble, and dry scrub.

### Milestone 2D (complete) · Exploration and photo comparison
- [x] Switch between Walk, Ride, and Fly. Compare 16 photos side by side or over the scene. Fly to landmarks, track the train, add 15 Places thumbnails, and adapt controls for touch.

### Milestone 2E (complete) · Mounted travel, map and live photographs
- [x] Add chestnut horse Ride view, combine Map + 15 Places behind **Map · M**, orbit while following train, live WebGL photo overlays, west gate & hipped trouser fixes.

### Milestone 2F (complete) · Full-screen photo overlay and station loop
- [x] Center all 16 uncropped scans over full-screen WebGL with synchronized zoom/pan/resize, grade inner station loop, stage photo 12 train position, and verify all 16 overlays.

## Phase 3 — Multi-era Architecture & 1917 Sound (complete on `main`)

- [x] **Phase 3:** Convert survey pixels to local ITM meters, compile per-era bundles (`public/eras/<era>/`), and implement disposable `EraLayer` switching with zero leaked WebGL/audio objects.
- [x] **Phase 3B:** Normalize CC0 human, horses, and donkey in Blender 5.3; place 54 people across four districts, nine displays, depth repairs, and five licensed field recordings (`output/phase3b-listening`).

## Phase 4 — Chronological Era Rollout (complete on `main`, `v0.4-three-eras`)

Early `1948` is locked to peak Mandate before the May 1948 British withdrawal. See [overnight-report.md](overnight-report.md) for commits, alignment tables, and audit verdicts.

### Phase 4A · `~1930` (British Mandate)
- [x] **4A-1 (`290130b`):** Register 1928 tax map & 1930 Survey of Palestine plan, add 35 infill plots, B5 Market Khan, Allenby Garden, closed railway, and 2 photo anchors.
- [x] **4A-1b (`71d676d`):** Expand to 6 calibrated anchors (incl. Melnikov bust `YBZ-0054-0013.jpg`), refine garden/bust, ground goods yard, vary all 35 Mandate plots, close khan ridge, fix timeline active-underline bug.
- [x] **4A-2 (`d0a2d82`):** 78 rigged people in 12 Mandate outfits, CC0 late-1920s lorry, 31 khan displays, recessed shelves, organic yard rubble, solid stone dock facing, opt-in `1930` sound (no train).

### Phase 4B · Early `1948` before the May withdrawal
- [x] **4B-1 (`fa6861c`):** Crop and stitch north+south Tegart vertical aerials, register wide 1945 aerial, obliques, and `19566.pdf` pp. 39–40; enable early `1948` (89 occupied blocks, 522 buildings, 65 roads, 1942 Tegart fortress, 1947 memorial garden, paved streets, 7 anchors, 17 Places).
- [x] **4B-2 (`1abee93`) & fix1 (`846a081`):** 106 rigged people, Bedouin market square (12 displays, 6 awnings, 7 donkeys, 18 sheep), CC0 1940s saloon + lorry, opt-in `1948` sound, limestone memorial facing, feathered road shoulders, Tegart windows/corbels/courtyard, zero-clip sheep cuffs, faired saloon profile, verified SHA-256 hashes.

## Phase 5 — Visual Polish, Seamless UX & Street-Level Fidelity (Waves 1 and 2 complete)

Run as two parallel waves off `main` using isolated `git worktree` branches (`1` fresh Neon orchestrator per wave, Codex `gpt-6.3-astra` builders, strict visual-first audits before merging each PR).

### Wave 1 (Complete & Merged on `main`, `fb86d0e`)
- **PR 1 · `feat/lighting-day-night` (`bdaf4aa`):**
  - [x] Fix stray L-shaped iron railing under `governor` slicing through the Great Mosque's eastern flower bed in `data/eras/1917.json` and compiled `public/eras/{1917,1930,1948}/world.json`.
  - [x] Upgrade renderer to `THREE.AgXToneMapping`, analytic `Sky` scattering + throttled `PMREMGenerator` IBL, **Oklab 32³ `Data3DTexture` LUT** per time-of-day preset, Cascaded Shadow Maps (3 cascades, `2048²`) + ground-contact AO.
  - [x] Add subtle per-building Oklab stone variation, reflective/emissive windows, gentle tree wind sway, fountain water ripple, and **Day / Golden Hour / Night** mode (starry sky, cool moonlight, warm amber emissive windows, streetlamp pools, thresholded `UnrealBloomPass`). Lock archival daylight in Photo Overlay / `?capture` so all 29 photo comparisons stay reproducible.
- **PR 2 · `feat/hebrew-copy-fonts` (`19fd26f`):**
  - [x] **Hebrew RTL default** (`dir="rtl"`) + instant `עב / EN` toggle persisted in URL/`localStorage` (fixed LTR visual order `עב / EN`).
  - [x] Upgrade typography to self-hosted OFL **`IBM Plex Sans Hebrew` + `IBM Plex Sans`** for UI/maps and **`Frank Ruhl Libre`** (+ Georgia fallback) for masthead/titles (zero Heebo).
  - [x] Add 3-card **first-visit Walkthrough** (auto-opens once via `localStorage`, replayable, disabled `guided-tour` slot) and 2-tab **`?` Guide & Sources** dialog (moving permanent OSM credit off the main 3D HUD into Sources + Map footer).
  - [x] Rewrite all 47 Place descriptions and 29 photo captions into concise 1–2 sentence human-readable historical stories (stored in `data/i18n/{he,en}.json`).

### Wave 2 (Complete & Merged on `main`, `c0d289a`)
- **PR 3 · `feat/seamless-eras-evolution` (`ac3fc86`):**
  - [x] Stay-in-place instant era switching (keep `(x, z, yaw, pitch, mode)`, AGL in `fly`, lighting preset, collision nudge, preloaded GLBs/era payloads, persistent crossfading single `AudioContext` with 350 ms ramps, zero `#loading` flash).
  - [x] Live 60 FPS full-screen Map era scrubber (`1917 ↔ 1930 ↔ 1948`) and color-coded **"Changes / Evolution"** mode (Map + 3D Aerial with bilingual *"What changed & why"* story pins in `data/i18n/evolution-{he,en}.json`).
  - [x] **6-stop Guided Tour** (`1917 → 1930 → 1948`) wired into `[data-slot="guided-tour"]` and HUD with smooth camera damping, unobtrusive aerial landmark labels, night glare polish, and `390px` Hebrew leader-line/bidi fixes.
- **PR 4 · `feat/cv-tools-street-anchors` (`9341eed`):**
  - [x] Tier 1 CV/photogrammetry tools: Three.js `?capture=semantic` / `?capture=depth` passes (with render-layer contact-shadow exclusion), `tools/facade_rectify.py`, `tools/epipolar.py`, `tools/photo_capture.mjs --passes`, `tools/photo_diff.py` metric decode, and 7 CPU unit tests (`tools/test_cv_tools.py`).
  - [x] Optional Tier 2 local GPU vision runner (`tools/gpu_vision.py`) targeting RTX 5070 Ti in gitignored `.venv-cv` (`--check`, `geocalib`, `depth`, `sam2`).
  - [x] Added **4 street-level Mandate anchors** (33 total: `16 / 8 / 9`) with verified SHA-256 provenance & bilingual stories, and refined Serai shutters, Market Road shop/counter/trees, and covered well (`16.25 px → 4.92 px` Chamfer).

## Startup and rendering performance

- [x] Prepare all three historical eras before the walkthrough, opening flight or shared photo comparison. Retry an unavailable secondary era when the visitor selects it.
- [x] Animate the city from the three era plans in the Changes colors. Show Hebrew and English titles, period labels, a progress bar and NUR credits. With reduced motion, show a still plan for each era.
- [x] Reversed depth buffer (`EXT_clip_control`), `ShaderMaterial` contact shading, `CSM` reversed-depth frustum bounds, 4× MSAA `EffectComposer` target (`alpha: false` live view, byte-exact `?capture`), `3.7M`-pixel resolution budget with one-way adaptive fallback, `?perf` readout, and `tools/perf.mjs`.
- [ ] Verify real-device FPS on GTX 970 (`1440p`) and Samsung A73 (`?perf`), then decide on follow-up shadow/LUT/lantern tuning.

## Horse Turbo and publishing

- [x] Add an optional carrot on a stick in Ride. T or the touch button raises the riding speed to 36 km/h and the sprint speed to 90 km/h. The horse catches the carrot when Turbo ends after at least 12 seconds of movement.
- [x] Keep Turbo and earned riding time across era changes. Move the carrot into view from the horse's right eye, use recorded reactions and give the two sprints distinct hoofbeats.
- [x] Keep moving across eras while a key or joystick is held. Preserve the horse’s stride and shorten the crossfade as speed increases.
- [x] Build and publish the viewer automatically through GitHub Actions on pushes to `main`.

## Next development phase · Photo collaboration and spatial accuracy (planned)

See the [pilot plan](photo-collaboration.md) and [kickoff prompt](next-thread.md). Development starts only when the owner gives the go-ahead.

- [ ] **P1** — Draw and correct selective annotations. Link sightings of the same object across photographs and preserve alternative matches.
- [ ] **P2** — Try reversible camera and lens changes with the existing renderer. P1 and P2 can start independently.
- [ ] **P3** — Combine both for a joint review of the 1917 garden, gabled house and neighbouring blocks. Check the two arbor candidates and compare block coverage.
- [ ] Review the tool and evidence together before editing the town. Then address spatial and architectural accuracy by area and era. Expand street life afterwards.

## Phase 6 · `Today` (Deferred / Last Priority)

- [ ] Modern Beer Sheva overlay using `archives/buildings.json`, `archives/preservation.json`, and `data/streets.json` only after explicit approval. Keep `available: false` until then.

## Out of Scope / Do Not Sink Time Into

- Inspecting or debating the 16×20 px folded flag emblem on the palace pole.
- Chasing the 15–31 px vertical residual on the unidentified low house behind the smaller planted plot.
- Exhaustive "annotate every visible object in every photograph" databases or standalone whole-town audit phases.
- Tuning the east–west linear stretch without new independent eastern ground control.
- Running repeated VSync-capped 60 Hz FPS benchmarks (`16.7 ms` vs. `16.7 ms`) unless investigating a real stutter.
- Adding new `.tsv` logs or mid-loop Google Drive evidence packets.
