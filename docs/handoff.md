# Current State & Handoff

Entry points: [AGENTS.md](../AGENTS.md) (guardrails & thread-stop rules) · [roadmap.md](roadmap.md) (active milestones) · [next-thread.md](next-thread.md) (ready-to-paste kickoff prompt).

## Current State Summary

Milestone 1B is complete locally on `codex/spring-1917` in `95ad4d8` / `6aa3816`. The railway connects the passenger station and goods yard to the wadi crossings. **Milestone 1C is next** (upgraded CV diagnostic tooling, 5 new in-app photo anchors, and fixing civic/railway misses before Milestone 2A).

- **Local viewer.** The 4 km × 4 km terrain uses the Copernicus 30 m DEM, 36 terrain tiles and a horizon at 19.2 km. The scene has 34 roads, 361 building volumes, 6 landmark models and 4 Blender assets (`annex.glb`, `fountain.glb`, `gardener.glb`, `cloth.glb`). The viewer includes modern street labels in English and Hebrew, optional wind audio and 11 archive comparisons with synchronized zoom.
- **Latest civic layout:** Great Mosque faces south. Government Palace (Serai) is rotated ~90° toward the mosque lane with a 15 m cut garden corner based on the May 1918 aerial (`docs/serai.md`). The Governor's Residence beside the mosque is separated from the gabled house across the garden. The continuous Mosque → Garden → Palace → Market walk works with collision sliding and an animated cloth seller.
- **Published viewer:** `https://negevurbanresearch.github.io/beer-sheva-1917/` has the earlier 9-photo build. Do not push or redeploy without user approval.

## Immediate Next Steps

Start **Milestone 1C** using the [kickoff prompt](next-thread.md): upgrade `tools/photo_diff.py` + `tools/photo_capture.mjs` (cloudless structural pass, bilateral noise filtering, annotated LSD/spacing overlays, blend/checkerboard diffs, Chamfer edge scoring), wire 5 already-archived photos (`LOC-13709-00142`, `ggbain.08968`, `H12284`, `B02020`, `LOC-13709-00151`) into `data/cameras.json` (11 → 16 pairs), and fix the concrete 1A/1B misses listed below. Keep street life deferred to Milestone 2B.

## Important Context

The survey controls the rail alignments. Keep the existing registration until an independent eastern control point resolves the 200 m gap.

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

- **CV diagnostic tooling (Milestone 1C):** `tools/photo_diff.py` currently runs raw global Canny (turning 3D sky clouds, gravel, and film grain into edge soup), leaves `line_angles()` / `peak_spacing()` unannotated, and lacks a structural cloudless render pass, 50/50 blend / checkerboard diffs, and quantitative Chamfer alignment scoring.
- **Unused archive photo anchors (Milestone 1C):** `LOC-13709-00142` (Railway Station), `ggbain.08968` (Mosque, monumental gateway & Governor's Residence), `H12284` (northern timber trestle), `B02020` (aerial of southern/eastern Old City & wadi), and `LOC-13709-00151` (Enver & Jamal entering Main/Market Street) are in `archives/` but not yet in `data/cameras.json` / in-app **Photos**.
- **Civic perimeter & Residence (Milestone 1C):** In `LOC-13709-00137` and `ggbain.08968`, the stone post fence runs continuously as a low stone plinth + slim pale capped piers + open wrought-iron railings from the Mosque wing past the Governor's Residence, broken by a tall twin-pier monumental ceremonial gateway (recessed panels, stepped cornices, pyramidal caps, small domed kiosk behind). Current garden timber posts are too bulky and lack low bed edging. The Governor's Residence upper floor shows rectangular shuttered windows under a steeper dark overhanging tiled hipped roof.
- **Railway & station yard (Milestone 1C):** `LOC-13709-00142` shows flush packed-gravel trackside (not a raised wooden platform), rough limestone with bright quoins/plaque, and a second gabled stone railway building down the line. `H12284` shows heavy 6-pile X-braced timber bents, cap beams, and stepped end abutments (currently spindly sticks). Road-crossing ramps look like sharp untextured trapezoids and track junctions kink at hard miters.
- **Residence enclosure.** The wall base still projects high in photo 4. The undated portrait does not resolve its full extent or exact height.
- **Garden curb.** The bright curb profile in photo 4 still differs by about 8 px vertically across x=1270..2079. The guard positions remain approximate.
- **Bridge.** The bank still differs from A01993C. At x = 65, 123, 175 and 221 the first deck edge remains 2 to 4 pixels low.
- **Goods siding.** In the March aerial crop x = 125..234, y = 790..915, `line_angles` with a 35 px minimum found long edges near −79° in the scan and −67° in the render. Keep the survey trace. The number of parallel tracks remains uncertain.
- **Milestone 2A.** The town still repeats simple buildings and trees. The unused `data/preservation.geojson` contains 64 modern points, including one malformed date. Record 123 for the tower comes from the separate full inventory.
- **Street life (Milestone 2B):** Only 2 civic figures exist (gardener, cloth seller); no pedestrians, carriage by the Serai, or broader market activity yet.
- **Unresolved historical/GIS items (do not tunnel-vision):**
  - ~200 m east–west registration gap between the civic district and railway bridge (`docs/registration.md`); linear stretch kept until independent eastern ground control exists.
  - Low house roof projects 15–31 px too high in photo 5; 2-storey hipped building behind the fountain and longer building near the reservoir remain unidentified.
  - 16×20 px palace flag emblem unreadable; spring airfield layout and northern braced crossing (`H12284`) uncertain.
  - Untested on physical phones, low-end GPUs, and non-Chromium browsers.

## Verification Commands

- `npm test` runs the Python tests, TypeScript checks and railway geometry checks.
- `npm run build` — production static build into `dist/`.
- `npm run test:browser` — Playwright Chrome suite (navigation, 14 places, 11 photo pairs, touch layout, screenshots to `output/views/`).
- `node tools/walk.mjs --breeze` / `node tools/walk.mjs --edges` — continuous civic walk, collision sliding, and cloth animation checks.
- `node tools/sound.mjs` — opt-in wind audio checks.
- Install the Python packages with `python -m pip install -r requirements.txt`. The capture uses the project's Playwright, Vite, and local Chrome.
- `python tools/photo_diff.py --grid 3` captures all 11 live cameras and writes `output/photo-diff/<id>/`. The default grid is 2×2. Pass camera IDs to limit the run.
- `render.png` and `overlay.png` exclude the bottom caption. Magenta marks the scan, cyan marks the render, and white marks shared edges. The labeled tiles preserve native pixels.
- Use `--out output/before` to save a baseline. Use `--reuse` only to reprocess saved `canvas.png` files. Omit it after scene edits. See `python tools/photo_diff.py --help` for the measurement helpers.

## Reference Docs (Keep Intact)

- Civic/Serai: [serai.md](serai.md), [photographs.md](photographs.md), [landmarks.md](landmarks.md), [walk.md](walk.md)
- Geography/Archive: [aerial.md](aerial.md), [registration.md](registration.md), [geography.md](geography.md), [town.md](town.md), [railway.md](railway.md), [streets.md](streets.md), [archive.md](archive.md), [evidence.md](evidence.md)
- Future eras (Phase 4): [mandate-evidence.md](mandate-evidence.md), [mandate-map.md](mandate-map.md)
