Continue Beer Sheva on `codex/spring-1917` with **Milestone 2F only**: full-viewport live Photo Overlay and the inner station platform track with train routing and staging. Read `AGENTS.md`, `docs/roadmap.md`, `docs/handoff.md`, and `docs/next-thread.md` first. Follow `$pstack:poteto-mode`. Do not push, publish, or deploy without my approval.

Deliverables for Milestone 2F:
1. **Full-viewport live Photo Mode (Overlay only, uncropped scan):**
   - Remove `<dialog class="photos">`, `Pair`, and `Split` completely.
   - Keep `<canvas id="scene">` full-screen (`100vw × 100dvh`) in place (do not reparent it into a modal dialog, and render no dark popup box or opaque backdrop).
   - Lock the live 3D camera to the calibrated historical pose and compute viewport FOV and `setViewOffset` so the uncropped archival photograph (retaining its mat and caption border) aligns 1:1 over the live 3D scene centered in the viewport while live 3D geometry continues seamlessly around the photograph borders.
   - Add compact floating translucent HUD controls: opacity slider, Prev/Next (1–16), synced zoom/pan across photo and live scene, compact collapsible caption and archive link, **Explore from here** / `Esc` / `WASD` to fade out directly into live exploration, and `×` to restore the prior viewpoint.
   - Preserve deterministic native-scan `?capture` rendering in `tools/photo_capture.mjs` for `tools/photo_diff.py`.
   - Verify pixel alignment of the overlay versus live 3D on desktop and `390×844` touch emulation.

2. **Inner station platform track (passing loop) and train routing/staging (`LOC-13709-00142v.jpg`):**
   - Add the photographed inner station passing track in `data/approaches.json` and `src/railway.ts`, branching smoothly off `main` at both ends of the station yard and running ~3.3 to 4 m in front of `station-0`. Keep the outer `main` track intact as the foreground track visible on the right of `LOC-13709-00142v.jpg`.
   - Check clearances against `station-0`, `shed-4`, `shed-5`, and `shed-6`, and grade the packed-gravel station yard smoothly across both tracks in `trackside()`.
   - Route the moving steam train in `src/train.ts` onto the inner platform track for its station stop so it pulls directly up to the station facade, then rejoins `main`.
   - When opening photo `12/16` (`station`) in normal mode (`!structural`), stage the locomotive and boxcars on the inner platform track at their photographed position in `LOC-13709-00142v.jpg` (restoring live train timing when closing; keep `?structural` hiding `daily` so static architecture scores remain clean).
   - Re-run `npm run generate` if `public/world.json` or `public/surface.png` change, and verify all track sections and ramps in `tools/railway.mjs`.

Defer multi-era refactoring to **Phase 3** and expanded street life plus positional audio to **Phase 3B**. Preserve both checklists in `docs/roadmap.md` and `docs/handoff.md`.

Verify on desktop and `390×844` touch emulation with `npm test`, `npm run build`, `npm run test:browser`, `node tools/walk.mjs --breeze`, `node tools/walk.mjs --edges`, `node tools/walk.mjs --town`, `node tools/life.mjs`, `node tools/exploration.mjs`, and `python tools/photo_diff.py --out output/2f-final`. Inspect `output/2f-final/station/blend.png` and `overlay.png` plus live desktop and `390×844` overlay screenshots. Refresh `docs/views/` (updating `overlay.jpg`, `touch-photos.jpg`, `station.jpg`, `pair-station.jpg`, and removing or updating obsolete `split.jpg`/`touch-split.jpg` references cleanly). Commit locally, update `docs/handoff.md`, `docs/roadmap.md`, and `docs/next-thread.md` for **Phase 3**, then stop and give me the exact kickoff prompt for a fresh thread.
