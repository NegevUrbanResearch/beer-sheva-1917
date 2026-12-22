Continue Beer Sheva on `codex/spring-1917` with **Milestone 1C only**: upgraded CV diagnostic tooling, 5 new in-app photo anchors, and fixing the verified 1A/1B civic and railway misses. Read `AGENTS.md`, `docs/roadmap.md`, `docs/handoff.md` and `docs/next-thread.md` first. Follow `$pstack:poteto-mode`. Do not push, publish or deploy without my approval.

1. **Upgrade diagnostic tooling first (and feel free to invent/evolve what helps you see):**
   - Improve `tools/photo_diff.py` and `tools/photo_capture.mjs` (plus any helper scripts you find genuinely useful) so overlays actually expose geometry errors instead of producing global edge soup.
   - Add a cloudless, flat/normal-shaded structural render pass so cyan model edges show pure 3D architecture without sky clouds or procedural texture noise.
   - Add noise suppression (e.g., bilateral filtering) before photo edge/LSD extraction, annotated line/spacing overlays, 50/50 blend or checkerboard diffs, and a quantitative edge-alignment score (such as Chamfer distance per ROI) to compare before vs. after.
   - Do NOT hold back on building or sharpening engineering/CV/Blender tools that directly drive better 3D accuracy. The 80/20 cap applies to *research-only audits, archival rabbit holes, and sub-30 px micro-puzzles* — not toolcraft.

2. **Add 5 high-value archived photos to `data/cameras.json` and the in-app Photos viewer (11 → 16 pairs):**
   - `LOC-13709-00142` (*Railroad Station, Beersheba* — grab public-domain master TIFF `00142u.tif` from LOC if straightforward, else use `archives/LOC-13709-00142v.jpg`).
   - `archives/ggbain.08968.jpg` (*Mosque, Monumental Stone Gateway & Governor's Residence close-up*).
   - `archives/H12284.jpg` (*Northern braced timber trestle bridge*).
   - `archives/B02020.jpg` (*Vertical aerial of southern/eastern Old City & wadi* — ground truth for Milestone 2A).
   - `archives/LOC-13709-00151v.jpg` (*Enver & Jamal entering Main/Market Street* — stone walls, curbs, telegraph poles).
   - Optional only if cleanly sited within time cap: `LOC-13709-00150v.jpg` (Military Flour Mills) and `LOC-13709-00146v.jpg` (Water Reservoir).
   - Label dates carefully (do not mix 1917, 1918, 1919, or undated exposures).

3. **Fix the concrete 1A/1B misses exposed by those photos:**
   - **Civic perimeter & Residence (`LOC-13709-00137`, `ggbain.08968`):** Rebuild the continuous low stone plinth + slim pale capped piers + open wrought-iron railings running all the way from the Mosque wing past the Governor's Residence. Add the tall twin-pier monumental ceremonial gateway (recessed panels, stepped cornices, pyramidal caps, small domed kiosk behind). Slim down the bulky garden timber posts and add low bed edging. Update the Governor's Residence upper floor to rectangular shuttered windows under a steeper dark overhanging tiled hipped roof.
   - **Railway & station yard (`LOC-13709-00142`, `H12284`):** Replace the invented raised wooden station platform with flush packed-gravel trackside, refine station ashlar/quoins/plaque, and add the second gabled stone railway building down the line. Rebuild the northern trestle with heavy 6-pile X-braced timber bents, cap beams, and stepped end abutments. Blend the raw polygonal road-crossing ramps into terrain and replace sharp miter-kinked track turnouts with smooth curves.

Keep the 200 m east-west registration gap unchanged unless new independent eastern control emerges. Defer street life to Milestone 2B. Skip VSync-capped 60 Hz FPS benchmarks, new `.tsv` logs, and mid-loop Drive packets.

Verify with `npm test`, `npm run test:browser`, `node tools/walk.mjs`, and before/after upgraded CV overlays + alignment scores showing clearer matches on the stone post fence/gateway, Residence, station trackside, trestle, and crossing ramps. Commit locally, update `docs/handoff.md`, `docs/roadmap.md` and `docs/next-thread.md` for **Milestone 2A (Ottoman buildings & vegetation)**, then stop and give me the exact kickoff prompt for a fresh thread.
