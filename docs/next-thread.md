Continue Beer Sheva on `codex/spring-1917` with **Milestone 2B only**: living 1917 world, moving steam train, and quick 2A visual polish. Read `AGENTS.md`, `docs/roadmap.md`, `docs/handoff.md`, and `docs/next-thread.md` first. Follow `$pstack:poteto-mode`. Do not push, publish, or deploy without my approval.

Check the period photographs in `archives/` before modeling:
- `archives/LOC-13709-00139v.jpg` — two authentic 1917 Beersheba horse-drawn carriages (open two-horse carriage and covered buggy).
- `archives/LOC-13709-00142v.jpg` — Ottoman steam locomotive and wooden boxcars at Beersheba station.
- `LOC-13709-00138` / `LOC-13709-00135` — carriages near the Serai and civic garden.
- `LOC-13709-00137v.jpg` / `ggbain.08968.jpg` — tall dark trees behind the ceremonial gate and shading the Governor's Residence.
Keep ordinary spring life separate from the military procession in `arrival`, and label inferred details clearly.

Deliverables for Milestone 2B:
1. **Unfreeze & clarify existing figures:** Give the civic garden gardener a gentle continuous tending cycle. Move the cloth seller slightly forward into stronger light with clearer, easier-to-spot motion.
2. **Restrained street life (no crowds):** Add ~10–14 animated pedestrians (slow street walkers and quiet idle/conversing pairs) keeping lanes, gates, and shop approaches clear, plus 2–3 extra Market Street (modern KKL) vignettes (open shop stalls, baskets/sacks, café stools).
3. **Horse-drawn carriages:** Build 1–2 authentic 1917 horse-drawn carriages modeled from `LOC-13709-00139v.jpg` (one near the Serai/garden lane, optionally one rolling slowly along Market Street).
4. **Moving Ottoman steam train:** Build a steam locomotive + 3–4 wooden boxcars/carriages modeled from `LOC-13709-00142v.jpg` running smoothly along the main line through the station (with a brief stop) and across the stone viaducts, with rotating wheels and subtle steam puffs.
5. **Quick 2A visual fixes:** Fill masonry spandrels and add flat stone coping above the 15 courtyard gate arches (`src/structures.ts`), and add the tall dark trees behind the ceremonial gate and shading the Governor's Residence (`data/planting.json`).
6. **Performance & accessibility:** Keep GLB vertex counts and draw calls lean (merge/instance static parts), pause continuous animation rendering when the tab is hidden or a modal is open, and freeze all motion cleanly under `prefers-reduced-motion`.

Defer ground/terrain PBR & embankment-transition overhaul to **Milestone 2C**, horseback riding & UI/UX overhaul (photo overlay, fullscreen map fly-to, timeline bar) to **Milestone 2D**, and multi-era seam work to **Phase 3**.

Verify with `npm test`, `npm run test:browser`, `node tools/walk.mjs --breeze`, and `node tools/walk.mjs --town`. Inspect close-up normal renders of the carriage, train, animated figures, courtyard gates, and tall civic trees, plus structural overlays confirming static geometry stays intact. Commit locally, update `docs/handoff.md`, `docs/roadmap.md`, and `docs/next-thread.md` for **Milestone 2C (realistic Negev ground, wadi banks & embankment transitions)**, then stop and give me the exact kickoff prompt for a fresh thread.
