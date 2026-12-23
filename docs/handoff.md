# Current State & Handoff

Entry points: [AGENTS.md](../AGENTS.md) (guardrails & worktree workflow) · [roadmap.md](roadmap.md) (active milestones) · [next-thread.md](next-thread.md) (Wave 1 kickoff prompt).

## Current State Summary

`main` is tagged `v0.4-three-eras` (`846a081`) with all three active historical eras live:

| Era | Buildings | Roads | Photo Anchors | People | Vehicles / Key Additions |
| --- | ---: | ---: | ---: | ---: | --- |
| **Spring 1917** | 361 | 34 | 16 | 54 | Steam train, two-horse carriage, donkey, Ottoman fountain garden, aerodrome |
| **`~1930` Mandate** | 345 | 40 | 6 | 78 | Closed railway, Allenby bust + garden, B5 Market Khan, CC0 late-1920s lorry |
| **Early `1948`** *(pre-May)* | 522 | 65 | 7 | 106 | 1942 Tegart fortress, 1947 memorial garden, paved streets, Bedouin market square (7 donkeys, 18 sheep), CC0 1940s saloon + lorry |

Total calibrated archival comparisons: **29** (`16` / `6` / `7`). All three eras include opt-in positional field-recording audio (`public/THIRD_PARTY.txt`). The railway stays closed in both Mandate eras. **Phase 6 (`Today`)** stays disabled (`available: false`). The published GitHub Pages site (`https://negevurbanresearch.github.io/beer-sheva-1917/`) still lags at the earlier nine-photo build until approved for publishing after Wave 2.

Full Phase 4 overnight logs and audit verdicts live in [overnight-report.md](overnight-report.md). Detailed Phase 1–3 measurements and verification logs are archived verbatim in [archive-phase1-3.md](archive-phase1-3.md).

## Immediate Next Steps

Open a fresh **Neon orchestrator thread** with the exact kickoff prompt in [next-thread.md](next-thread.md) to run **Phase 5 · Wave 1** as two parallel `git worktree` PRs off `main` using Codex (`gpt-6.3-astra`):
1. **PR 1 · `feat/lighting-day-night`:** Fix stray mosque fence, add `AgX` + Oklab 32³ `Data3DTexture` LUT + analytic `Sky` + PMREM IBL + CSM shadows + contact AO + per-building stone tint + reflective/emissive windows + tree sway/water ripple + Day/Golden Hour/Night toggle (archival daylight locked in Photo Overlay / `?capture`).
2. **PR 2 · `feat/hebrew-copy-fonts`:** Hebrew RTL default + `עב / EN` toggle, `IBM Plex Sans Hebrew` + `Frank Ruhl Libre` / `Noto Serif Hebrew` typography (zero Heebo), 3-card first-visit Walkthrough, 2-tab `?` Guide & Sources (moving OSM credit off main 3D HUD), and concise historical Place stories in `data/i18n/`.

## Phase 4 Evidence Summary

- **4A-1 (`290130b`):** Registered 1928 tax map and 1930 Survey of Palestine plan (`tools/mandate_plan.py`), added 35 Mandate infill plots + walkable B5 Market Khan, Allenby Garden, closed railway, and 2 photo anchors.
- **4A-1b (`71d676d`):** Expanded `1930` to 6 dated anchors (including `YBZ-0054-0013.jpg` Allenby bust), refined bust/pedestal, grounded goods yard, varied all 35 Mandate plots, sealed khan ridge seam, and fixed the timeline active-underline bug. Output: `output/4a1b-final/`.
- **4A-2 (`d0a2d82`):** Added 78 rigged people in 12 Mandate outfits, CC0 late-1920s lorry (`tools/lorry.py`), 31 khan market displays, recessed shop bays, organic yard rubble, solid stone dock facing, and opt-in `1930` audio. Output: `output/4a2-final/`.
- **4B-1 (`fa6861c`):** Cropped and stitched north+south Tegart vertical aerials (`tools/late_mandate.py`, zero UI artifacts), registered wide 1945 aerial, both obliques, and `19566.pdf` pp. 39–40; built early `1948` (89 occupied blocks, 1942 Tegart compound, 1947 memorial garden, paved streets, 7 anchors, 17 Places). Output: `output/4b1-final/`.
- **4B-2 (`1abee93`) & fix1 (`846a081`):** Added 106 rigged people, Bedouin market square (12 displays, 6 awnings, 7 donkeys, 18 sheep), CC0 1940s saloon (`tools/saloon.py`) + lorry, opt-in `1948` sound, limestone memorial facing, feathered road shoulders, and detailed Tegart windows/courtyard. Fix1 resolved sheep leg-to-fleece clipping (`[16,17,23,26]` → `[0,0,0,0]`), saloon rear-quarter/B-pillar/floorpan silhouette, memorial rear en-dash UV & side proportions, and missing `.py` SHA-256 hashes. Output: `output/4b2-final/` and `output/4b2-audit/`.

## Known Open Items

### Wave 1 Fixes (`feat/lighting-day-night` & `feat/hebrew-copy-fonts`)
- **Stray Mosque railing (`data/eras/*.json`):** Two iron-railing runs (`[-51, -2.5, -51, 5, true]` and `[-51, 5, -40.2, 5, true]`) defined in `governor`'s enclosure frame slice diagonally across the Great Mosque's eastern flower bed in all three eras.
- **Flat lighting & 112 m shadow cutoff:** `NoToneMapping` clips sunlit limestone/sand, `scene.environment` is unset (no IBL), and shadows disappear beyond `±112 m`.
- **Copy & HUD clutter:** Place cards read like methodology disclaimers; `© OpenStreetMap contributors` permanently sits on the main 3D HUD; English-only UI with system fonts.

### Wave 2 Items (`feat/seamless-eras-evolution` & `feat/cv-tools-street-anchors`)
- **Jarring era switching:** Loading screen, camera reset to Place 0, and `AudioContext` teardown on era switch.
- **Street-level Mandate anchors:** `1948` has 0 street-level anchors (7/7 aerial/oblique) and `1930` has only 3; mine ground-level photos to refine Mandate streetscape facades.
- **Memorial side-face stipple:** Pre-existing diagonal ripple/stipple on narrow side faces (`output/4b2-final/walk/garden-return.jpg`); rear mortar line touches `L` / `1` on lettering.
- **Optional district details:** `1930` Allenby Garden octagonal pergola; `1948` 4-quadrant park west of Great Mosque; `1948` Bedouin market ground mats/seated groups & triangular earthen enclosure; sparse Tegart courtyard & grazing plinth lip (`walk/tegart-west.jpg`).
- **Minor asset polish:** `1930` water-carrier jug tilt in `talk`; lorry windshield wipers/exhaust hanger/flat radiator slats; saloon belly-rail/quarter-window bar.

### Historical / GIS Limits (Do Not Tunnel-Vision)
- ~200 m east–west registration gap between the civic district and railway bridge (`docs/registration.md`).
- Low house roof projects 15–31 px high in photo 5; distant 2-storey hipped building behind fountain and longer reservoir building remain unidentified.
- Palace flag emblem (16×20 px), northern trestle site (`H12284`), exact warehouse identities, A4 plot, and spring airfield layout remain uncertain.
- **Publication rights check:** `GPO-D1-033.jpg` lists PD-Israel without verified US status; `YBZ-0054-0013.jpg` and `19566-*.png` are marked project permission (no open license claimed).
- Physical phones, low-end GPUs, and non-Chromium browsers remain untested.

## Verification Commands

- `npm test` — Python unit tests (33 tests), `tsc --noEmit`, and railway geometry/motion checks.
- `npm run build` — production static build into `dist/`.
- `npm run test:browser` — builds and checks all three active eras, Places, photo overlays, and switching. Set `BR7_OUTPUT` for screenshots.
- `npm run generate` (or `-- --era 1948`) — compiles `public/eras/<era>/` bundles.
- `node tools/thumbnails.mjs <1917|1930|1948>` — refreshes Place thumbnails for an era.
- `node tools/eras.mjs` — repeated desktop (`1440×900`) and touch (`390×844`) switching & zero-leak disposal checks.
- `node tools/walk.mjs` (`--mandate` / `--1948` / `--breeze` / `--town` / `--edges`) — route & collision checks.
- `node tools/life.mjs` (`--mandate` / `--1948`) & `node tools/wardrobe.mjs --era <era>` — crowd contacts, culling & outfit close-ups.
- `node tools/sound.mjs` — opt-in, mute, movement, spatial, no-train gating & disposal checks.
- `python tools/photo_diff.py --era <era> --out <dir> [--baseline <base>] [--activity]` — native-scale blends, overlays & Chamfer scores.

## Reference Docs (Keep Intact)

- Civic/Serai: [serai.md](serai.md), [photographs.md](photographs.md), [landmarks.md](landmarks.md), [walk.md](walk.md)
- Geography/Archive: [aerial.md](aerial.md), [registration.md](registration.md), [geography.md](geography.md), [town.md](town.md), [railway.md](railway.md), [streets.md](streets.md), [archive.md](archive.md), [evidence.md](evidence.md)
- Mandate eras: [mandate-evidence.md](mandate-evidence.md), [mandate-map.md](mandate-map.md), [overnight-report.md](overnight-report.md)
- Earlier verification archive: [archive-phase1-3.md](archive-phase1-3.md)
