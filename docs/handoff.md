# Current State & Handoff

Entry points: [AGENTS.md](../AGENTS.md) (guardrails & thread-stop rules) · [roadmap.md](roadmap.md) (active milestones) · [next-thread.md](next-thread.md) (ready-to-paste kickoff prompt).

## Current State Summary

Milestone 2A is complete locally on `codex/spring-1917`. Commit `002302e` adds the town comparison crops. Commit `8399552` adds five building forms, three tree species, and the market walk. **Milestone 2B is next.**

The local viewer has 16 synchronized photo pairs. It keeps the 4 km square terrain, the 34 roads, the surveyed building locations, and the two existing figures. The mosque faces south. The Serai retains the 15 m garden cut based on the May 1918 aerial. The Governor's Residence and the gabled house across the garden are separate buildings.

The [published viewer](https://negevurbanresearch.github.io/beer-sheva-1917/) remains at the earlier nine-photo build. Keep all work local unless the user approves publishing.

## Immediate Next Steps

Start **Milestone 2B** with the [kickoff prompt](next-thread.md): animate the frozen gardener and make the cloth seller clearer, add ~10–14 uncrowded animated pedestrians plus Market Street vignettes, build 1–2 authentic 1917 horse-drawn carriages from `archives/LOC-13709-00139v.jpg`, add a moving Ottoman steam locomotive with wooden carriages from `archives/LOC-13709-00142v.jpg`, and fold in courtyard gate arch spandrels + tall gate/Residence trees from `LOC-13709-00137v.jpg`. Keep draw calls lean and pause rendering when hidden or a modal is open. Keep the procession in `arrival` separate from everyday spring activity.

## Important Context

The survey controls the railway. No independent eastern control emerged. The existing 200 m east-west registration gap remains.

### Milestone 2A evidence

**Sources.** The 1 March 1917 aerial and AWM B02020, dated about 1917, show separate roofs and open yards. AWM H12489, catalogued 30 October 1917, shows repeated shop openings. The arrival print is undated and its block remains uncertain. These views guide the reconstruction. They do not establish the exact appearance of a particular shop in spring.

**Preservation records.** Of the 64 [modern points](../data/preservation.geojson), two say 1900 to 1908. Neither falls inside a traced plot. Another 61 extend to 1918. The generator excludes row 921 because its date reads `1900-19189`. It converts modern coordinates directly to local metres and tests overlap within selected house and block plots. It prefers a wing that contains a point, then the largest eligible footprint. This changed the choice in `shops-east`, `east-compound`, `central-south`, and `orchard-turn`. A repeated card number cannot add buildings. All 361 building centers, 34 road traces, gardens, and railway tracks match the baseline.

**Reconstruction.** The model applies five inferred forms to 63 existing volumes. There are 15 open courtyards, 16 tiled roofs, seven two-story houses, nine hospital frontages, and 16 shopfronts. The right side of the market view has recessed arches and the left has flat lintels. The courtyard walls and wings share one plan with the map, shadows, and walking collisions. The [planting list](../data/planting.json) adds 11 date palms, six cypresses, and 11 tamarisks. Species, sites, and heights are conjectural. The orange garden retains its citrus rows.

**Photo checks.** The table gives symmetric mean nearest-edge distances in native scan pixels. Lower values mean closer edges. Both runs used the same cameras and crop bounds. The baseline scene was `5c7ce92`. The structural pass hides foliage, people, and shadows. The normal views show the tamarisk in `arrival`, the cypress in `market`, and palms in the orange garden.

| Camera and crop | Before | After |
| --- | ---: | ---: |
| Wadi, southern blocks | 2.51 | 2.46 |
| Arrival, east row | 5.89 | 5.12 |
| Arrival, west row | 9.56 | 8.84 |
| March aerial, hospitals | 3.94 | 3.90 |
| March aerial, market | 4.62 | 4.59 |
| Market, left row | 5.32 | 5.29 |
| Market, shop arches | 4.02 | 3.14 |

The full arrival frame worsened from 33.21 to 33.32 px. The scan includes riders and a print border. Both affect the score. The small aerial changes do not verify individual roofs. All 32 tiles from the two runs reproduced the scan pixels. The comparison sheets are in `output/2a-after/`. Run `python tools/photo_diff.py wadi arrival aerial market --out output/2a-after` and `python tools/photo_report.py output/2a-before output/2a-after --views wadi arrival aerial market` to refresh them locally.

**Walking checks.** Both npm suites and the default, `--town`, `--edges`, and `--breeze` walks passed. Rays through the rendered scene found open sky and a clear gate at each of the 15 courtyards. The town walk enters and leaves the court at `bazaar-south-east`. The new tree trunks are more than 2 m outside the road corridors and building footprints.

### Milestone 1C evidence

Commits `2f07b88`, `be38afd`, and `85b052a` cover the diagnostic baseline, civic geometry, and railway changes.

The [Bain catalogue](https://www.loc.gov/item/2014688959/) dates the gateway photograph to 1900 to 1915. The stone piers stand to the right of the temporary ceremonial arch. The model uses the permanent masonry, a low plinth, capped piers, iron rails, and a kiosk. The railings stop at the mapped courthouse lane and resume across it. The gate dimensions and narrower three-bay Residence front are estimates from the garden and Bain views. The survey center stays fixed.

The [station](https://www.loc.gov/resource/ppmsca.13709/?sp=141) and [arrival](https://www.loc.gov/resource/ppmsca.13709/?sp=150) prints lack confirmed exposure dates. The station master TIFF URL returned 404, so the album uses the archived JPEG. The second gable uses the existing `shed-4` footprint. Its identity, the blank plaque detail, and the choice of Market Street for the arrival remain inferred.

The Australian War Memorial dates [H12284](https://www.awm.gov.au/collection/C325576) and [B02020](https://www.awm.gov.au/collection/C976370) to about 1917. The survey fixes the northern crossing, but H12284 does not establish its identity. The model uses two rows of three piles, X braces, cap beams, and stepped abutments. B02020 guides the fork and streets at the southern edge of town. Shadows obscure much of the wadi. The separate stone bridge comparison remains dated March 1919.

The table gives symmetric mean nearest-edge distance in native scan pixels. Lower values indicate closer edges. Both captures used the same cameras and crop coordinates. A second final capture reproduced all nine values. Masonry joints, foliage, people, and camera uncertainty affect the scores. The station gable score includes new stone edges. The small trestle change does not confirm the location or bent spacing.

| Camera and crop | Before | After |
| --- | ---: | ---: |
| Garden view, plinth | 7.52 | 6.05 |
| Garden view, gateway | 6.67 | 5.45 |
| Garden view, Residence | 13.57 | 13.12 |
| Garden view, railings | 8.33 | 7.21 |
| Bain, gate piers | 5.03 | 3.48 |
| Station, main gable | 14.02 | 8.11 |
| Station, second gable | 9.07 | 8.37 |
| Station, trackside | 12.38 | 11.68 |
| Timber bridge, bents | 5.37 | 5.22 |

None of the five road crossings projects inside the March aerial. The ramp check samples both approaches along each road centerline every 0.1 m, 2 to 12 m from the rails. Mean absolute error between the rendered surface and walking height fell from 17.73 to 1.02 mm across the five roads. The ramps use the terrain material. Curved branches retain their survey vertices and share a level bed for 22 m around junctions to keep the rails clear.

Both npm suites and both civic walks passed. All 16 pairs decoded. All 128 labeled tiles across both captures reproduced the source pixels after removing labels. Local comparisons are in `output/1c-after/`. See `comparison-render.png`, `comparison-overlay.png`, `comparison-ramps.png`, and `comparison-details.jpg`. The last file contains extra oblique views. Keep these outputs outside Git.

### Milestone 1B evidence

**Spring 1917.** The survey sheet reproduced on 13 June distinguishes the passenger station, goods station, branches and viaducts. The 1 March aerial shows the goods sheds near the lower left and part of the southern crossing at the upper left. The passenger station and tower project below the frame.

**Later evidence.** March 1919 photo [A01993C](https://www.awm.gov.au/collection/C1004000) shows the low deck edge and an earth bank covering part of the last arch. Five piers helped set the camera. No later aerial supplied spring railway geometry. The May 1918 aerial used for the Serai belongs to the civic work.

**Tower.** Modern municipal record 123 in `archives/preservation.json` names the water tower. Its centre projects near survey pixel (1405, 1303). The [historical description](https://www.en.kotar.co.il/KotarApp/Index/Chapter.aspx?nBookID=98747932&nTocEntryID=98749234) describes two iron tanks above an oval stone building. The model estimates the footprint from the recorded 62.1 m² area. The height, pipework and bend in the railside path are inferred. This western reference does not resolve the eastern registration gap.

**Reconstruction.** The rails, sleepers, ballast and walking surface share one elevation profile. The 2.5% grade limit, level junctions, crossing planks, platform, dock and use of `shed-17` for loading are estimates. The [railway notes](railway.md) explain the gauge, span counts and provisional northern trestle.

**Checks.** Both npm suites passed. `node tools/railway.mjs` samples both rails every 0.5 m along each survey segment. All 11,460 sections passed the clearance and walking checks. The test also checks the five road crossings, both platforms and the routes above and below each bridge.

Compare `output/rail-before/` with `output/rail-after/`. Both fresh overlays match the native scans in size. All 18 tiles reassemble exactly after removing their labels. See `output/rail-after/overview.jpg` for the yard, crossings and bridge approaches. These files stay local.

### Milestone 1A evidence

Commit `e505042` adds the comparison tools and `9565f65` updates the civic scene.

The comparison uses the original camera poses. Photo 3 shows a braced corner and a separate curb. Photo 4 shows wire along the garden, a pale curb beside the tree guards, and an open railing above a low wall across the street. Photo 5 shows the field corner and a break between braced posts. Photo 6 shows stone returns at the fountain entrance. Only photo 3 has a confirmed 1917 date among these four views. The undated portrait supports the capped piers.

The fence coordinates, wire counts, masonry dimensions, and wear patterns are estimates for spring 1917. The scene keeps the 15 m Serai cut and leaves the mapped courthouse lane open. The fence segments also control walking collisions. Street approaches keep their original place labels.

Compare the local `output/photo-diff/civic-comparison.png` with the native overlays in `output/photo-before/` and `output/photo-diff/`. The contact sheet enlarges edges for readability. In photo 5, `line_angles` on the crop x=585..1349, y=1190..1639 with a 45 px minimum found a near-vertical field corner edge at x≈703. The corresponding render edge moved from x≈645 to x≈702. This checks one feature used in the fit. It does not validate the whole scene.

All 11 cameras passed capture and dimension checks. The 3×3 tiles reassembled exactly without the captions. Both npm checks and both walks passed.

## What to Inspect

The linked gallery predates Milestone 1A. For current views, use the live album or the local comparison command below.

| View | Notes |
| --- | --- |
| [Mosque comparison](views/pair-mosque.jpg) | South-facing dome, blind central bay, and minaret vs. Nov 1917. Side wall and distant roofs still differ. |
| [Government palace](views/pair-palace.jpg) | Garden sits on the left, sparse field on the right. Low house roof still projects ~31 px high. |
| [Garden fountain](views/pair-fountain.jpg) | Three narrow palace arches appear on the left. Distant 2-storey hipped building behind the fountain is missing/unidentified. |
| [Civic garden](views/pair-garden.jpg) | Compare fence shape, posts, paths, planting, and gabled house against LOC 134. |
| [Gabled house](views/pair-residence.jpg) | Compare gables and tree guards. Identification remains tentative. |
| [Market street](views/market.jpg) | Broad road, recessed shopfronts, curbs, telegraph poles (currently cross-street wires on first 4 segments), cloth seller. |
| [Railway bridge](views/bridge.jpg) | Compare two arch groups against `A01993C` ([railway notes](railway.md)). |
| [Approach](views/approach.jpg) | Station, goods yard, orange orchard, wadi crossings, and overall town grid. |

## Known Open Items

- **Civic frontage.** The wall base still projects high in the garden view. The Residence roof and arcade differ in perspective. The gate and kiosk dimensions remain inferred.
- **Station.** The second gable position and track count remain estimates. The main plaque has no reconstructed inscription.
- **Trestle.** The bank profile, pile spacing, and exact H12284 site remain open. The new supports improve the form more than the edge score.
- **Arrival and wadi.** The arrival block is provisional. Do not treat the shadows in B02020 as building outlines.

- **Garden curb.** The bright curb profile in photo 4 still differs by about 8 px vertically across x=1270..2079. The guard positions remain approximate.
- **Bridge.** The bank still differs from A01993C. At x = 65, 123, 175 and 221 the first deck edge remains 2 to 4 pixels low.
- **Goods siding.** In the March aerial crop x = 125..234, y = 790..915, `line_angles` with a 35 px minimum found long edges near −79° in the scan and −67° in the render. Keep the survey trace. The number of parallel tracks remains uncertain.
- **Town details.** Individual yards, upper floors, and plant species remain uncertain. No local evidence established a prickly-pear hedge. Tower record 123 comes from the separate full inventory.
- **Street life & quick 2A polish (Milestone 2B).** Frozen gardener, subtle cloth seller, ~10–14 pedestrians, carriages (`LOC-13709-00139v.jpg`), moving steam train (`LOC-13709-00142v.jpg`), courtyard gate arch spandrels/coping (`src/structures.ts`), and tall dark trees behind the ceremonial gate / Residence (`LOC-13709-00137v.jpg`, `ggbain.08968.jpg`).
- **Negev ground & embankment seams (Milestone 2C).** Terrain currently uses 512² white-noise Lambert shading (`src/landscape.ts`, `src/relief.ts`) without matte PBR roughness/normals, DEM-derived slope/gully/erosion baking, or rough scree/scrub transitions where raised railway bridge embankments and wadi banks meet natural ground (compare `B02020`, `aerial`, `A01993C`, `H12284`).
- **Exploration UX, riding & timeline-ready HUD (Milestone 2D).** Add `Ride` mode (`Walk` · `Ride` · `Fly`), photo overlay/split-wipe in `src/album.ts`, clickable fullscreen map with landmark pins and GTA-style fly-to transitions, thumbnail Places cards, era timeline bar shell (`1917` active), mobile/perf polish, and refreshed `docs/views/` gallery renders.
- **Unresolved historical/GIS items (do not tunnel-vision):**
  - ~200 m east–west registration gap between the civic district and railway bridge (`docs/registration.md`); linear stretch kept until independent eastern ground control exists.
  - Low house roof projects 15–31 px too high in photo 5; 2-storey hipped building behind the fountain and longer building near the reservoir remain unidentified.
  - 16×20 px palace flag emblem unreadable; spring airfield layout and northern braced crossing (`H12284`) uncertain.
  - Untested on physical phones, low-end GPUs, and non-Chromium browsers.

## Verification Commands

- `npm test` runs the Python tests, TypeScript checks and railway geometry checks.
- `npm run build` — production static build into `dist/`.
- `npm run test:browser` — Playwright Chrome suite (navigation, 14 places, 16 photo pairs, touch layout, screenshots to `output/views/`).
- `node tools/walk.mjs --breeze` / `node tools/walk.mjs --edges` — continuous civic walk, collision sliding, and cloth animation checks.
- `node tools/walk.mjs --town` checks the market, courtyard, and eastern streets. Screenshots and poses go to `output/town/`.
- `node tools/sound.mjs` — opt-in wind audio checks.
- Install the Python packages with `python -m pip install -r requirements.txt`. The capture uses the project's Playwright, Vite, and local Chrome.
- `python tools/photo_diff.py --grid 3` captures all 16 pairs in `output/photo-diff/<id>/`. The default grid is 2×2. Pass camera IDs to restrict a run.
- Use `--out` for separate snapshots. Use `--reuse` only to process existing `canvas.png` and `structural.png` files. Recapture after scene edits.
- The structural pass removes sky clouds, foliage, figures, shadows, and procedural textures. The normal render retains them. Each folder includes a 50/50 blend, annotated line angles and peak gaps, and `scores.json`. In `overlay.png`, magenta marks the scan, cyan marks the model, and white marks overlap.
- Run `node tools/railway.mjs output/1c-after/ramps.json` to export road profiles. Run `python tools/photo_report.py output/1c-before output/1c-after` to rebuild the three comparison sheets. For a new comparison, capture all four scored views and export profiles on both revisions. The 1C baseline is `2f07b88`.

## Reference Docs (Keep Intact)

- Civic/Serai: [serai.md](serai.md), [photographs.md](photographs.md), [landmarks.md](landmarks.md), [walk.md](walk.md)
- Geography/Archive: [aerial.md](aerial.md), [registration.md](registration.md), [geography.md](geography.md), [town.md](town.md), [railway.md](railway.md), [streets.md](streets.md), [archive.md](archive.md), [evidence.md](evidence.md)
- Future eras (Phase 4): [mandate-evidence.md](mandate-evidence.md), [mandate-map.md](mandate-map.md)
