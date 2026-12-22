# Current State & Handoff

Entry points: [AGENTS.md](../AGENTS.md) (guardrails & thread-stop rules) · [roadmap.md](roadmap.md) (active milestones) · [next-thread.md](next-thread.md) (ready-to-paste kickoff prompt).

Milestone 1A is complete on `codex/spring-1917`. Commit `e505042` adds the comparison tools and `9565f65` updates the scene. Start Milestone 1B with `python tools/photo_diff.py bridge aerial --grid 3`. The bridge photograph dates to March 1919. The aerial dates to 1 March 1917.

- **Local viewer:** `4 km × 4 km` navigable terrain (Copernicus 30 m DEM, 36 frustum-cullable tiles, horizon to 19.2 km), 34 roads, 360 generated building volumes, 5 landmark models (`src/landmarks.ts`), 4 Blender `.glb` hero assets (`annex.glb`, `fountain.glb`, `gardener.glb`, `cloth.glb`), modern OSM street labels (EN/HE), optional WebAudio wind, and **11 synced-zoom archive photo comparisons**.
- **Latest civic layout:** Great Mosque faces south. Government Palace (Serai) is rotated ~90° toward the mosque lane with a 15 m cut garden corner based on the May 1918 aerial (`docs/serai.md`). The Governor's Residence beside the mosque is separated from the gabled house across the garden. The continuous Mosque → Garden → Palace → Market walk works with collision sliding and an animated cloth seller.
- **Published viewer:** `https://negevurbanresearch.github.io/beer-sheva-1917/` has the earlier 9-photo build. Do not push or redeploy without user approval.

## Milestone 1A evidence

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

- **Residence enclosure.** The wall base still projects high in photo 4. The undated portrait does not resolve its full extent or exact height.
- **Garden curb.** The bright curb profile in photo 4 still differs by about 8 px vertically across x=1270..2079. The guard positions remain approximate.
- **Railway & bridge (Milestone 1B):** Tracks, viaduct geometry, embankments, and station yard need a unified engineering pass grounded in `A01993C` and aerials.
- **Generic town buildings & unused heritage data (Milestone 2A):** 355 of 360 volumes are generic single-story procedural boxes; `data/preservation.geojson` (65 surveyed 1900–1918 buildings) is not wired into `tools/generate.py` or `src/`. Foliage lacks date palms, cypresses, and tamarisks.
- **Street life (Milestone 2B):** Only 2 civic figures exist (gardener, cloth seller); no pedestrians, carriage by the Serai, or broader market activity yet.
- **Unresolved historical/GIS items (do not tunnel-vision):**
  - ~200 m east–west registration gap between the civic district and railway bridge (`docs/registration.md`); linear stretch kept until independent eastern ground control exists.
  - Low house roof projects 15–31 px too high in photo 5; 2-storey hipped building behind the fountain and longer building near the reservoir remain unidentified.
  - 16×20 px palace flag emblem unreadable; spring airfield layout and northern braced crossing (`H12284`) uncertain.
  - Untested on physical phones, low-end GPUs, and non-Chromium browsers.

## Verification Commands

- `npm test` — geographic consistency checks (`tools/test_world.py`) + TypeScript (`tsc --noEmit`).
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
