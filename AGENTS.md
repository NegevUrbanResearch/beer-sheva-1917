# AGENTS.md

Operating instructions for coding and research agents working in `BR7_old_city`.

## Mission

Build an interactive, historically grounded 3D browser reconstruction of Beer Sheva's Old City and its surroundings across historical eras:

1. **Spring 1917**, **`~1930` (British Mandate)**, and **early `1948` (pre-May withdrawal)** are complete on `main` (`v0.4-three-eras`) with 29 calibrated photo anchors.
2. **Phase 5 (active)** upgrades lighting/atmosphere/day-night, Hebrew-first typography/story copy/walkthrough UX, seamless in-place era switching + Evolution mode + Guided Tour, and street-level CV tools + Mandate anchors.
3. **Phase 6 (`Today`)** stays explicitly deferred and disabled (`available: false`) until approved.

Start every session by reading [docs/roadmap.md](docs/roadmap.md), [docs/handoff.md](docs/handoff.md), and [docs/next-thread.md](docs/next-thread.md). Historical research notes live in `docs/*.md` — keep them intact and consult only the file relevant to your active milestone.

## Branch & Worktree Workflow

- `main` is the integration branch (tagged `v0.4-three-eras`).
- Develop Phase 5 features on focused branches (`feat/*`) in isolated `git worktree` checkouts (two parallel non-overlapping worktrees per wave, **1 fresh Neon orchestrator per wave**).
- Every push or merge to `main` triggers a live GitHub Pages deployment. Get explicit user approval before pushing or merging to the remote `main`. Never force-push `main`.
- [The Pages workflow](.github/workflows/pages.yml) builds and publishes `dist/`. Do not update the legacy `gh-pages` branch. After a release, verify the workflow for the pushed commit and open the live viewer.

## Guardrails (Prevent Drift & Research Creep)

- **80/20 build-to-research split.** Spend ~80% of effort changing and verifying the 3D scene, CV tools, or assets, and at most ~20% on targeted research that answers a blocking question for the active milestone. Never run standalone whole-town audits or exhaustive "annotate everything in every photo" passes.
- **Build and evolve real diagnostic tools.** Build, iterate, and invent whatever CV, rendering, geometry, or Blender tools genuinely help inspect and verify 3D accuracy:
  - *Tier 1 (OpenCV/SciPy + Three.js):* cloudless/flat-shaded structural passes, semantic/depth render passes (`?capture=semantic`, `?capture=depth`), bilateral filtering + Sobel/Canny edges, annotated LSD/Hough lines, 1D post spacing, 50/50 blends, Chamfer ROI scores, perspective facade rectification (`facade_rectify.py`), and cross-view epipolar triangulation (`epipolar.py`).
  - *Tier 2 (optional local GPU in gitignored `.venv-cv`):* `GeoCalib` / `Perspective Fields` for FOV & gravity, `Depth Anything V2` for scaled depth, and `Grounded-SAM 2` for per-class IoU against semantic renders.
- **UX & copy principle.** Place cards and photo captions tell concise, human-readable historical stories (Hebrew RTL default + English toggle, `IBM Plex Sans Hebrew` + `Frank Ruhl Libre` / `Noto Serif Hebrew`, zero Heebo). Keep methodology caveats, archival limitations, and OpenStreetMap ODbL attributions out of the main 3D HUD and Place cards — place them inside `? → Sources & Credits` (and the Map footer for OSM).
- **Cap micro-puzzles.** Spend at most 15 minutes or 2 attempts on any single building or pixel residual. If unresolved, add one line to **Known open items** in `docs/handoff.md` and move on. Do not spawn subagents for sub-30 px details.
- **Minimal paperwork.** Update `docs/handoff.md` and `docs/roadmap.md` once at milestone close. Do not create new `.tsv` decision logs, mid-loop Drive packets, or VSync-capped 60 Hz FPS benchmarks.
- **Separate evidence from reconstruction.** Keep documented, inferred, and conjectural details clearly labeled in Sources/research docs. Do not silently mix dates (1917 vs. 1918 vs. 1930s vs. post-1942 Tegart vs. 1947 garden) in geometry or captions.
- **Strict licensing.** Record exact dates, provenance, URLs, and SHA-256 hashes for archival scans in `public/THIRD_PARTY.txt`. External 3D models and audio must carry verified CC0, MIT, or CC-BY licenses.

## When to Stop and Prompt for a Fresh Thread

Run **one cohesive milestone or wave per thread**. Commit cleanly, update `docs/handoff.md`, `docs/roadmap.md`, and `docs/next-thread.md`, then **stop and prompt the user to open a fresh thread** when any trigger fires:

1. **Wave/PR complete** and verified (`npm test`, `npm run test:browser`, visual-first audit, photo/parity checks).
2. **Cycle or phase cap** (3–4 major implementation/verification cycles or natural phase boundary).
3. **Decision gate** (major architectural/historical choice requiring user input).
4. **Heavy context** (multiple large image-inspection passes or 2+ subagent waves).

Close-outs stay concise: 3–5 bullets on what visibly changed, open items (1 line each), and the exact kickoff prompt from `docs/next-thread.md` in a fenced code block.

## Repository Notes

- Do not edit or delete historical research docs (`docs/serai.md`, `docs/aerial.md`, `docs/mandate-evidence.md`, `docs/photographs.md`, `docs/archive-phase1-3.md`, etc.) unless adding a brief, directly verified correction.
- Keep `archives/`, `output/`, `dist/`, `node_modules/`, and `.venv-cv/` out of Git.
- [Live viewer](https://negevurbanresearch.github.io/beer-sheva-old-city/) · [Pages deployments](https://github.com/NegevUrbanResearch/beer-sheva-old-city/actions/workflows/pages.yml)
- **Expand street-level photo anchors when useful.** Mine unused archival street-level photographs so both users and automated CV diffs get architectural ground truth, not only aerial footprints.
