# AGENTS.md

Operating instructions for coding and research agents working in `BR7_old_city`.

## Mission

Build an interactive, historically grounded 3D browser reconstruction of Beer Sheva's Old City and its surroundings. Work chronologically:

1. **Spring 1917** first, to ~80% visual and structural conviction across the visible town (CV diff tooling, physical details, town kit, and light street life).
2. **Multi-era seam** once 1917 is solid.
3. **~1930** (British Mandate), then **~1948** (late Mandate / eve of statehood), then **Today** (explicitly last priority).

Start every session by reading [docs/roadmap.md](docs/roadmap.md), [docs/handoff.md](docs/handoff.md), and [docs/next-thread.md](docs/next-thread.md). Historical research notes live in `docs/*.md` — keep them intact and consult only the file relevant to your active milestone.

## Guardrails (Prevent Drift & Research Creep)

- **80/20 build-to-research split.** Spend ~80% of effort changing and verifying the 3D scene, CV tools, or assets, and at most ~20% on targeted research that answers a blocking question for the active milestone. Never run standalone whole-town audits or exhaustive "annotate everything in every photo" passes.
- **Build and evolve real diagnostic tools.** Build, iterate, and invent whatever CV, rendering, geometry, or Blender tools genuinely help you inspect and verify 3D accuracy as needs arise — rather than eyeballing, hand-clicking pixel coordinates alone, or settling for noisy starter scripts. Examples include cloudless/flat-shaded structural render passes (to eliminate cloud and procedural-texture edge soup), bilateral filtering before edge extraction, annotated Hough/LSD line and 1D post-spacing overlays, 50/50 blend and checkerboard diffs, quantitative Chamfer edge-alignment scores per ROI, cross-view epipolar ray projection, shadow-length height estimation, and custom mesh/alignment scripts. Engineering toolcraft that directly exposes and drives visible 3D fixes is encouraged; the 80/20 guardrail and 15-minute / 2-attempt cap target *research-only audits, archival rabbit holes, and sub-30 px micro-puzzles*, not building better tools.
- **Cap micro-puzzles.** Spend at most 15 minutes or 2 attempts on any single building or pixel residual. If unresolved, add one line to **Known open items** in `docs/handoff.md` and move on. Do not spawn subagents for sub-30 px details (flags, tiny roof offsets, blur-threshold sweeps).
- **Minimal paperwork.** Update `docs/handoff.md` and `docs/roadmap.md` once at milestone close. Do not create new `.tsv` decision logs, mid-loop Drive packets, or VSync-capped 60 Hz FPS benchmarks. Upload to Google Drive only at milestone close when there are genuinely new archival sources or final milestone comparisons.
- **Separate evidence from reconstruction.** Keep documented, inferred, and conjectural details clearly labeled. Do not silently mix dates (1917 vs. 1918 vs. 1919 vs. 1930s) in geometry or captions.
- **No external publishing without approval.** Commit coherent milestones locally on `codex/spring-1917`. Never push, publish, or deploy to GitHub Pages without explicit user approval.

## When to Stop and Prompt for a Fresh Thread

Run **one cohesive milestone per thread**. Commit locally, update `docs/handoff.md`, `docs/roadmap.md`, and `docs/next-thread.md`, then **stop and explicitly prompt the user to open a fresh thread** when any of these triggers fire:

1. **Milestone complete.** The active milestone in `docs/roadmap.md` is implemented and verified (`npm test`, `npm run test:browser`, and updated CV edge-overlay checks pass).
2. **Cycle or phase cap.** You have completed 3–4 major implementation/verification cycles or reached a natural phase boundary.
3. **Decision gate.** A major architectural or historical decision requires user input (for example, multi-era schema changes, or conflicting archival evidence that shifts major town layout).
4. **Heavy context.** You have run multiple large image-inspection passes or 2+ subagent waves in the same thread.

When stopping, keep the close-out concise:
- 3–5 bullets describing what **visibly changed in the 3D scene**.
- What remains open (1 line per item).
- The exact kickoff prompt from `docs/next-thread.md` in a fenced code block so the user can paste it straight into a fresh thread.

## Repository Notes

- Do not edit or delete historical research docs (`docs/serai.md`, `docs/aerial.md`, `docs/mandate-evidence.md`, `docs/photographs.md`, etc.) unless adding a brief, directly verified correction.
- Keep `archives/`, `output/`, `dist/`, and `node_modules/` out of Git.
- Current published site (`https://negevurbanresearch.github.io/beer-sheva-1917/`) lags behind local `codex/spring-1917` and stays frozen until the user approves publishing.
- **Expand in-app photo anchors when useful.** When working on a district that has unused archival photographs in `archives/` (or public-domain high-res equivalents), add them as live comparison cameras in `data/cameras.json` so both users and automated CV diffs get direct ground truth.
