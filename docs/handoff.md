# Current State & Handoff

[Project instructions](../AGENTS.md) · [Roadmap](roadmap.md) · [Photo collaboration plan](photo-collaboration.md) · [Next session](next-thread.md)

## Current State Summary

`main` is tagged `v0.4-three-eras` (`846a081`) with all three active historical eras live:

| Era | Buildings | Roads | Photo Anchors | People | Vehicles / Key Additions |
| --- | ---: | ---: | ---: | ---: | --- |
| **Spring 1917** | 361 | 34 | 16 | 54 | Steam train, two-horse carriage, donkey, Ottoman fountain garden, aerodrome |
| **`~1930` Mandate** | 345 | 40 | 6 | 78 | Closed railway, Allenby bust + garden, B5 Market Khan, CC0 late-1920s lorry |
| **Early `1948`** *(pre-May)* | 522 | 65 | 7 | 106 | 1942 Tegart fortress, 1947 memorial garden, paved streets, Bedouin market square (7 donkeys, 18 sheep), CC0 1940s saloon + lorry |

Total calibrated archival comparisons: **33** (`16` / `8` / `9`). All three eras include default-on positional field-recording audio (`public/THIRD_PARTY.txt`, unlocking on first user gesture). The railway stays closed in both Mandate eras. **Phase 6 (`Today`)** stays disabled (`available: false`). The published GitHub Pages site (`https://negevurbanresearch.github.io/beer-sheva-old-city/`) is **live with Phase 5** (Wave 1 + Wave 2 + UX polish, 33 photo comparisons).

Full Phase 4 overnight logs and audit verdicts live in [overnight-report.md](overnight-report.md). Detailed Phase 1–3 measurements and verification logs are archived verbatim in [archive-phase1-3.md](archive-phase1-3.md).

## Viewer startup

The homepage, era links and shared photo links show the same NUR loading screen. The viewer downloads the three terrain datasets together, then builds and renders each era in order. Era links open the requested year. Photo links open the comparison directly and skip the walkthrough and opening flight. Diagnostic captures and structural views prepare only the requested scene. If a secondary era fails, the viewer retries when the visitor selects it.

Vite extracts the [miniature plans](../src/miniature/plan.ts) from each era’s `world.json`. The [loading screen](../src/loading.ts) uses the Changes colors. Building heights and roofs are simplified for the illustration. Scene milestones update the bar and adjust the pace of new buildings. The animation never delays entry.

Use `npm run test:browser` to check language changes during loading, entry after the last era is ready and switches without a second loader. Physical phone testing remains open. A push to `main` deploys the viewer and requires owner approval.

## Horse Turbo and publishing

Horse Turbo is on `main`. In spring 1917, choose Market Street on the map. Press R, then T, and ride straight with W. Shift sprints. On touchscreens, tap the carrot while mounted.

Keep holding W or the joystick while switching years. On touchscreens, tap a year with a second finger. Walking, running, riding and flying continue across prepared eras. The horse keeps its stride. The crossfade lasts 250 ms at rest, about 111 ms at 36 km/h and 61 ms at 90 km/h. Reduced motion skips the fade.

The carrot hangs ahead and to the horse's right. Turn Turbo off early to see the horse follow it and snort. After 12 seconds of movement in Turbo, the horse gets the carrot and the empty string swings back. Standing still and pushing against a wall do not count. Switching eras preserves Turbo and the time earned. Reduced motion uses still poses.

Hold Shift while riding and press T to compare the two sprint recordings. Their strides are 469 ms and 394 ms apart. The snort and breaths come from horse recordings. A person biting and chewing a carrot provides the crunch. All effects respect mute. See `public/THIRD_PARTY.txt` for credits and `tools/recordings.py` for the edits.

Local checks covered desktop Chrome, emulated touch, the view from the horse's estimated eye, both endings, speeds, era changes, wall collisions, dismounting, and the opening flight. A physical phone check remains open.

Every push to `main` triggers the [Pages workflow](../.github/workflows/pages.yml). See [Publishing](../README.md#publishing) for the release checks.

The [photo collaboration pilot](photo-collaboration.md) is planned. Wait for explicit approval to start development. The owner and agents will try the tool together on the 1917 civic garden and nearby blocks before any saved camera or reconstruction changes. See the [kickoff prompt](next-thread.md).

## Phase 5 close-out

**Phase 5 · Wave 2** is **merged, verified, and published on `origin/main` and `origin/gh-pages`** (including Wave 1, Wave 2 `c0d289a`, and the UX polish pass `4948290`):
1. **PR 3 · `feat/seamless-eras-evolution` (`ac3fc86`, merge `18845a5`):** **Merged.** Stay-in-place instant era switching, preloaded payloads, persistent single `AudioContext` crossfade (350 ms), live 60 FPS Map scrubber, bilingual Evolution mode (Map + 3D Aerial story pins), 6-stop Guided Tour wired to `[data-slot="guided-tour"]`, aerial landmark labels, softened night glare, and Fix 1 for `390px` Hebrew map leader-line clearance + `200 מ׳` / `500 מ׳` bidi scale bar.
2. **PR 4 · `feat/cv-tools-street-anchors` (`9341eed`, merge `c0d289a`):** **Merged.** Three.js `?capture=semantic` / `?capture=depth` passes (contact-shadow discs excluded via render layers), `tools/facade_rectify.py`, `tools/epipolar.py`, `tools/gpu_vision.py`, 7 CPU unit tests (`tools/test_cv_tools.py`), **4 new street-level anchors** (`serai-review`, `mosque-assembly` dated 16 Nov 1920; `market-shade`, `watering-place` dated 1 Oct 1946; **33 cameras total**: 16/8/9) with verified SHA-256 hashes, and street-level refinements (Serai shutters, Market Road shop/counter/trees, covered well `16.25 px → 4.92 px` Chamfer).
3. **UX polish pass (`4948290`):** Kept all 3 catalog eras warm with idle background shader prewarming + 250 ms crossfade (constant WebGL counts, zero fixture leaks); replaced Map year slider with 3-button segmented control (`1917 | 1930 | 1948`); moved **Changes / שינויים** inside Map with *"View changes in 3D"* button + compact 3D *"Exit changes"* pill; defaulted sound ON (auto-unlocking on first gesture, persisting explicit mute in `br7-sound`); added touch-clean Hebrew/English copy with zero desktop key hints on phones; fixed desktop `Q / E Down / Up`. Passed `npm test` (40/40), `npm run build`, `npm run test:browser` (33/33 overlays, 44 switches), and `node tools/sound.mjs` (5/5).

## Phase 4 Evidence Summary

- **4A-1 (`290130b`):** Registered 1928 tax map and 1930 Survey of Palestine plan (`tools/mandate_plan.py`), added 35 Mandate infill plots + walkable B5 Market Khan, Allenby Garden, closed railway, and 2 photo anchors.
- **4A-1b (`71d676d`):** Expanded `1930` to 6 dated anchors (including `YBZ-0054-0013.jpg` Allenby bust), refined bust/pedestal, grounded goods yard, varied all 35 Mandate plots, sealed khan ridge seam, and fixed the timeline active-underline bug. Output: `output/4a1b-final/`.
- **4A-2 (`d0a2d82`):** Added 78 rigged people in 12 Mandate outfits, CC0 late-1920s lorry (`tools/lorry.py`), 31 khan market displays, recessed shop bays, organic yard rubble, solid stone dock facing, and opt-in `1930` audio. Output: `output/4a2-final/`.
- **4B-1 (`fa6861c`):** Cropped and stitched north+south Tegart vertical aerials (`tools/late_mandate.py`, zero UI artifacts), registered wide 1945 aerial, both obliques, and `19566.pdf` pp. 39–40; built early `1948` (89 occupied blocks, 1942 Tegart compound, 1947 memorial garden, paved streets, 7 anchors, 17 Places). Output: `output/4b1-final/`.
- **4B-2 (`1abee93`) & fix1 (`846a081`):** Added 106 rigged people, Bedouin market square (12 displays, 6 awnings, 7 donkeys, 18 sheep), CC0 1940s saloon (`tools/saloon.py`) + lorry, opt-in `1948` sound, limestone memorial facing, feathered road shoulders, and detailed Tegart windows/courtyard. Fix1 resolved sheep leg-to-fleece clipping (`[16,17,23,26]` → `[0,0,0,0]`), saloon rear-quarter/B-pillar/floorpan silhouette, memorial rear en-dash UV & side proportions, and missing `.py` SHA-256 hashes. Output: `output/4b2-final/` and `output/4b2-audit/`.

## Known Open Items

- **Garden trial.** The elevated 1917 photograph shows two apparent radial frames. Match the vine-covered arbor to the correct candidate, check the central upper opening in the gabled house and compare roofed areas with the open spaces in the neighbouring blocks.

### Wave 1 Status (Merged on `main`, `fb86d0e`)
- **PR 1 (`feat/lighting-day-night`, `bdaf4aa`):** Fixed stray Mosque railing, added AgX/Sky/PMREM/Oklab LUT/CSM/AO/emissive windows/lanterns/Day-Golden-Night. Non-blocking polish noted: warm glare on right Khan lantern (`khan-night.jpg`, `1930-khan-night.jpg`), brightest upper window bloom (`tegart-night.jpg`, `main-night.jpg`), faint 1 px grazing glints on Mosque right wing in Golden Hour, night-only lantern posts, and tall portrait touch stack.
- **PR 2 (`feat/hebrew-copy-fonts`, `19fd26f`):** Hebrew RTL default, `עב / EN` toggle, self-hosted OFL fonts, 3-card Walkthrough, 2-tab `?`, OSM moved off main HUD, 47 Place stories + 29 photo captions. Non-blocking polish noted: `הבתים` leader line touches behind `המסגד` pill on `390px` 1948 Hebrew map, `באר שבע` peeks slightly past top-right rounded corner behind mobile `?` dialog, and no trailing period on `"A research project by Negev Urban Research"`.

### Wave 2 Status (Merged on `main`, `c0d289a`)
- **PR 3 (`feat/seamless-eras-evolution`, `ac3fc86`):** PASS after Fix 1. Non-blocking notes: `Q / E Down / up` lowercase `up` in `data/i18n/en.json`; minimap `Mosque` sits beneath `N` in `tegart-night-1440.png`; `sound.ts` crossfade cleanup uses wall-clock `setTimeout`; sustained phone perf untested.
- **PR 4 (`feat/cv-tools-street-anchors`, `9341eed`):** PASS after Fix 1 (`test_mandate.py:20` + shadow-disc render-layer exclusion). Non-blocking notes: `capture_passes.ts` `face.y > .6` leaves small red `roof` flecks on bevels/arch mouldings and orange telegraph wires in `market-shade`; `serai-review` rectification Sobel profile counts ashlar joints (20 peaks vs. 3); `market-shade` street trees are sparser than JNF 025765 and `watering-place` omits flanking rubble walls; `seraiShutters` gated to `1930` only; `gpu_vision.py` PyTorch/CUDA weights not installed in `.venv-cv`; JNF 025765/025766 US copyright status remains unverified (noted in `THIRD_PARTY.txt`).
- **Branch `feat/perf-smooth-start` (ready for real-device review, not merged):**
  - Replaced startup background prewarming during the intro flight with a full-screen progress-bar loader that builds, compiles, and renders the first era before starting the flight. Remaining eras (`1930`, `1948`) warm only while `#walkthrough`, `#menu`, or `document.hidden` is active; uncached switches show the same progress bar and immediately promote any pending background build.
  - Enabled `reversedDepthBuffer: true` (probing `EXT_clip_control`, `?capture` stays on `logarithmicDepthBuffer: true`), switched `footprintShade` to `ShaderMaterial`, updated `CSM` frustum bounds (`zNear=1, zFar=0`), moved MSAA to `EffectComposer` (`samples: 4`, canvas `antialias: false` and `alpha: false` in live view), switched resolution cap to `3.7M` pixels (`2560×1440` native, phone `780×1688`) with one-way 0.85× step-down (max 3×, floor density 1) if median active frame >25 ms, and added `?perf` HUD.
  - `tools/perf.mjs` baseline → after (RTX 5070 Ti headless Chrome): desktop `1440×900` loaderHiddenAt `4400→2229 ms`, post-loader long tasks >100 ms `11 (max 403 ms)→0`, heap `417→145 MB`; mobile `390×844` 4× CPU throttle loaderHiddenAt `8696→5576 ms`, post-loader long tasks >100 ms `18 (max 1854 ms)→0 (max 56 ms)`, heap `403→141 MB`; walkthrough warms all 3 eras by `4911 ms` with `0` post-close long tasks >100 ms.
  - Verification passed: `npm test` (40/40, `tsc`, `railway.mjs`), `npm run test:browser` (33/33 overlays, 12+10 switches, `added: {}`), `node tools/sound.mjs` (5/5), and `photo_diff.py --era 1917 --baseline` (14/16 exact, 2/16 max delta 1).
  - Open follow-ups: test `?perf` on real GTX 970 (`1440p`) and Samsung A73 phone; optional GPU pass (shadow cascade tuning, daytime lantern shader trade-off, folding Oklab LUT into output pass) pending real-phone numbers.
- **Pre-existing district/asset notes (unchanged):** Memorial side-face stipple & rear mortar line; `1930` Allenby pergola; `1948` 4-quadrant park / Bedouin market seated groups; `1930` water-carrier jug tilt; lorry/saloon minor trims.

### Historical / GIS Limits (Do Not Tunnel-Vision)
- ~200 m east–west registration gap between the civic district and railway bridge (`docs/registration.md`).
- Low house roof projects 15–31 px high in photo 5; distant 2-storey hipped building behind fountain and longer reservoir building remain unidentified.
- Palace flag emblem (16×20 px), northern trestle site (`H12284`), exact warehouse identities, A4 plot, and spring airfield layout remain uncertain.
- **Publication rights check:** `GPO-D1-033.jpg` lists PD-Israel without verified US status; `YBZ-0054-0013.jpg` and `19566-*.png` are marked project permission (no open license claimed).
- Physical phones, low-end GPUs, and non-Chromium browsers remain untested.

## Verification Commands

- `npm test` — Python unit tests (33 tests), `tsc --noEmit`, and railway geometry/motion checks.
- `npm run build` — production static build into `dist/`.
- `npm run test:browser` — builds and checks all three active eras, Places, photo overlays, and switching. Set `BR7_OUTPUT` for screenshots.
- `npm run generate` (or `-- --era 1948`) — compiles `public/eras/<era>/` bundles.
- `node tools/thumbnails.mjs <1917|1930|1948>` — refreshes Place thumbnails for an era.
- `node tools/eras.mjs` — repeated desktop (`1440×900`) and touch (`390×844`) switching & zero-leak disposal checks.
- `node tools/walk.mjs` (`--mandate` / `--1948` / `--breeze` / `--town` / `--edges`) — route & collision checks.
- `node tools/life.mjs` (`--mandate` / `--1948`) & `node tools/wardrobe.mjs --era <era>` — crowd contacts, culling & outfit close-ups.
- `node tools/sound.mjs` — opt-in, mute, movement, spatial, no-train gating & disposal checks.
- `python tools/photo_diff.py --era <era> --out <dir> [--baseline <base>] [--activity]` — native-scale blends, overlays & Chamfer scores.

## Reference Docs (Keep Intact)

- Civic/Serai: [serai.md](serai.md), [photographs.md](photographs.md), [landmarks.md](landmarks.md), [walk.md](walk.md)
- Geography/Archive: [aerial.md](aerial.md), [registration.md](registration.md), [geography.md](geography.md), [town.md](town.md), [railway.md](railway.md), [streets.md](streets.md), [archive.md](archive.md), [evidence.md](evidence.md)
- Mandate eras: [mandate-evidence.md](mandate-evidence.md), [mandate-map.md](mandate-map.md), [overnight-report.md](overnight-report.md)
- Earlier verification archive: [archive-phase1-3.md](archive-phase1-3.md)
