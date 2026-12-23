Orchestrate **Phase 5 · Wave 1** on `c:/Users/owner/Desktop/Projects/BR7_old_city` (starting from `main` tagged `v0.4-three-eras`) as **two parallel, non-overlapping `git worktree` PRs** using Codex CLI (`gpt-6.3-astra` ONLY via `C:\Users\owner\.codex\plugins\.plugin-appserver\codex.exe` and `output/overnight/run_codex.py` — NEVER `.sandbox-bin\codex.exe` and NEVER fall back to another model). Read `AGENTS.md`, `docs/roadmap.md`, `docs/handoff.md`, and `docs/next-thread.md` first. Follow `$pstack:poteto-mode`.

## Parallel Worktrees (Zero File Overlap)
Create two fresh worktrees off `main` (e.g., under `.scratch/wave1-lighting` and `.scratch/wave1-i18n`):

1. **PR 1 · `feat/lighting-day-night`** *(owns 3D rendering, shaders, `data/eras/*.json`, lighting UI hook)*:
   - Fix the stray L-shaped iron railing under `governor.enclosure.walls` (`[-51, -2.5, -51, 5, true]` and `[-51, 5, -40.2, 5, true]`) that slices diagonally across the Great Mosque's eastern flower bed in all three eras (`1917`, `1930`, `1948`).
   - Replace `NoToneMapping` with **`THREE.AgXToneMapping`** (`outputColorSpace = THREE.SRGBColorSpace`), add analytic `Sky` scattering (`three/addons/objects/Sky.js` tuned for arid Negev air) + throttled **`PMREMGenerator`** environment lighting (rebuilt only on time-of-day change).
   - Add an **Oklab-authored 32³ `Data3DTexture` 3D LUT** color-grading pass (perceptually uniform lightness S-curve, cool shadow chroma vs. warm sunlit limestone, highlight roll-off) with presets for **Day / Golden Hour / Night**.
   - Upgrade shadows from the single `±112 m` frustum to **Cascaded Shadow Maps (2–3 cascades)** plus subtle ground-contact AO under buildings, trees, and vehicles.
   - Add subtle **per-building Oklab stone/plaster variation**, **reflective glass windows** (`roughness ~0.12` by day), gentle **vertex-shader tree wind sway**, and **fountain water ripple**.
   - Implement **Day / Golden Hour / Night** mode switch: Night features starry desert sky, cool blue moonlight, **warm amber emissive windows** (varied brightness, zero per-window lights), warm **lantern/streetlamp pools** along Main Street/Garden/Khan/Tegart, and thresholded **`UnrealBloomPass`** (`threshold > 1.0`).
   - **Archival safety:** Lock calibrated archival daylight inside Photo Overlay and `?capture` so all 29 photo comparisons keep structural parity. Do NOT modify `index.html` prose/i18n text (only add minimal lighting toggle hook/CSS).

2. **PR 2 · `feat/hebrew-copy-fonts`** *(owns `data/i18n/`, fonts, Walkthrough, `?` dialog, RTL layout — do NOT touch shaders, `src/landscape.ts`, `src/tegart.ts`, `src/memorial.ts`, or `data/eras/*.json` geometry)*:
   - Make **Hebrew RTL (`dir="rtl"`) the default** with an instant **`עב / EN`** toggle persisted in URL/`localStorage`.
   - Upgrade typography to **`IBM Plex Sans Hebrew` + `IBM Plex Sans`** for UI, controls, and map labels, and **`Frank Ruhl Libre` / `Noto Serif Hebrew`** (paired with `Newsreader`/`Georgia`) for masthead & Place titles (**zero Heebo**).
   - Build a compact **3-card first-visit Walkthrough** (auto-opens once via `localStorage`, replayable from `?`) explaining: (1) Move & Explore, (2) Time & Map, (3) Photos & Guided Tour — with **Start Exploring** (and **Start Tour** slot ready for Wave 2).
   - Split `?` into **2 clean tabs: Guide & Sources** — move permanent `© OpenStreetMap contributors` credit off the main 3D HUD into `? → Sources` AND the Map footer (satisfying ODbL cleanly).
   - Rewrite ALL Place descriptions and photo captions across `1917`, `1930`, and `1948` into **concise 1–2 sentence human-readable historical stories** (Hebrew + English in `data/i18n/`), removing defensive methodology disclaimers from Place cards (keep accuracy notes in `? → Sources`).

## Strict Visual-First Review Gate (Run on BOTH PRs)
- After each Codex run finishes, run `npm test`, `npm run build`, `npm run test:browser`, and `node tools/eras.mjs` in its worktree.
- Spawn a fresh, skeptical `research` auditor per PR to visually inspect desktop (`1440×900`) and touch (`390×844`) captures:
  - PR 1: Mosque flower bed (fence fixed!), Day vs. Golden Hour vs. Night hero views (Mosque, Market/Khan, Allenby Garden/Memorial, Tegart, Street with glowing windows/lanterns), no washed-out clipping or milky bloom, all 29 structural overlays intact under `?capture`.
  - PR 2: Hebrew RTL default + English LTR flipped views, font rendering check (no Heebo), 3-card Walkthrough on fresh storage, 2-tab `?` dialog (OSM credit moved off main HUD), concise readable Place cards across all 3 eras.
- Perform orchestrator firsthand `read_file` spot-checks on key renders before accepting PASS. Apply up to 2 fix passes if a PR fails.
- Keep both PR branches cleanly committed locally and **present live preview instructions & screenshots for user review before merging to `main` or publishing to `gh-pages`**. Update `docs/handoff.md`, `docs/roadmap.md`, and `docs/next-thread.md` for **Wave 2** at close.
