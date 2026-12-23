Orchestrate **Phase 5 · Wave 2** on `c:/Users/owner/Desktop/Projects/BR7_old_city` (starting from `main` at `e484db6` with Wave 1 + Night/Photos fixes merged) as **two parallel, non-overlapping `git worktree` PRs** using Codex CLI (`gpt-6.3-astra` ONLY via `C:\Users\owner\.codex\plugins\.plugin-appserver\codex.exe` and `output/overnight/run_codex.py` — NEVER `.sandbox-bin\codex.exe` and NEVER fall back to another model). Read `AGENTS.md`, `docs/roadmap.md`, `docs/handoff.md`, and `docs/next-thread.md` first. Follow `$pstack:poteto-mode`.

## Parallel Worktrees (Zero File Overlap)
Create two fresh worktrees off updated `main` (e.g., under `.scratch/wave2-evolution` and `.scratch/wave2-cv`):

1. **PR 3 · `feat/seamless-eras-evolution`** *(owns era switching, audio persistence, Map scrubber, Evolution mode, Guided Tour)*:
   - Stay-in-place instant era switching: preserve `(x, z, yaw, pitch, mode)`, preload shared GLBs and era payloads, and keep a persistent crossfading `AudioContext` without muting or showing a full loading screen.
   - Live 60 FPS full-screen Map era scrubber (`1917 ↔ 1930 ↔ 1948`) and color-coded **"Changes / Evolution"** mode (Map + 3D Aerial with *"What changed & why"* story pins in Hebrew + English via `data/i18n/`).
   - Wire the **6-stop Guided Tour** (`1917 → 1930 → 1948`) into the existing `data-slot="guided-tour"` button in the Walkthrough and HUD, with smooth camera damping and unobtrusive aerial landmark labels.
   - Optionally tune Wave 1 PR 1/PR 2 minor polish notes (Khan lantern glare, brightest upper window bloom, `390px` 1948 Hebrew map `הבתים` leader line).

2. **PR 4 · `feat/cv-tools-street-anchors`** *(owns CV/photogrammetry tools, semantic/depth capture modes, Mandate street-level anchors & facade refinements)*:
   - Tier 1 CV/photogrammetry tools (pure OpenCV/SciPy): `tools/facade_rectify.py`, Three.js `?capture=semantic` / `?capture=depth` render passes, and `tools/epipolar.py` cross-view 3D triangulation.
   - Optional Tier 2 local GPU vision scripts on RTX 5070 Ti in gitignored `.venv-cv`: `GeoCalib`, `Depth Anything V2`, and `Grounded-SAM 2` per-class IoU against semantic renders.
   - Mine 4–6 street-level `1930` & `1948` archival photos and run a **second street-level Mandate facade & streetscape pass** grounded directly on those anchors (update `public/THIRD_PARTY.txt` with exact provenance & SHA-256 hashes).

## Strict Visual-First Review Gate (Run on BOTH PRs)
- Run `npm test`, `npm run build`, `npm run test:browser`, and `node tools/eras.mjs` in each worktree.
- Spawn a fresh, skeptical `research` auditor per PR to inspect desktop (`1440×900`) and touch (`390×844`) captures and CV diagnostics.
- Perform orchestrator firsthand `read_file` spot-checks before accepting PASS. Apply up to 2 fix passes if a PR fails.
- Keep both PR branches cleanly committed locally and **present live preview instructions & screenshots for user review before merging to `main` or publishing to `gh-pages`**. Update `docs/handoff.md`, `docs/roadmap.md`, and `docs/next-thread.md` at close.
