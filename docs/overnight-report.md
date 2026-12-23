# Phase 4A & 4B Overnight Run Report

**Branch:** `codex/spring-1917` · **Working tree:** clean at `846a081` before writing this report (no pushes, publishes, or deployments) · **Active eras:** `Spring 1917`, `1930`, `1948` (`Today` remains disabled)

All four remaining Phase 4A and 4B milestones (`4A-1b` → `4A-2` → `4B-1` → `4B-2`, including one targeted `4B-2-fix1` pass) completed via Codex CLI (`gpt-6.3-astra` only, via `output/overnight/run_codex.py`), passed automated verification (`npm test` 33/33 Python tests + TypeScript + railway checks, `npm run test:browser`, `tools/eras.mjs` 3-era desktop/touch disposal), and passed independent visual-first anti-rubber-stamp audits.

---

## Local Commits

| Milestone | Commit | Summary | Audit Gate |
| --- | --- | --- | --- |
| `4A-1` *(pre-existing base)* | `290130b` | Initial `~1930` Mandate town, Allenby Garden, closed railway, 2 photo anchors | Baseline |
| `4A-1b` | `71d676d` | 6 `1930` photo anchors (incl. Allenby bust), refined bust/pedestal, grounded goods yard, 35 varied Mandate plots, closed khan ridge, timeline active-underline fix | **PASS** (1st pass) |
| `4A-2` | `d0a2d82` | 78 rigged people, 12 Mandate wardrobe presets, procedural CC0 late-1920s lorry, 31 khan displays, recessed shop bays, clustered yard rubble, solid stone dock face, opt-in 1930 sound | **PASS** (1st pass) |
| `4B-1` | `fa6861c` | Early `1948` town (89 blocks, 522 buildings, 65 roads), 1942 Tegart fortress, 1947 memorial garden, cleaned stitched vertical aerial, paved streets, 7 photo anchors, 17 Places | **PASS** (1st pass) |
| `4B-2` | `1abee93` | 106 rigged people, Bedouin market square (12 displays, 6 awnings, 7 donkeys, 18 sheep), CC0 1940s saloon + lorry, opt-in 1948 sound, 4B-1 polish (limestone memorial, feathered road shoulders, Tegart windows/corbels/courtyard) | **FAIL** (sheep clipping, saloon profile/undercarriage, memorial en-dash UV, missing `.py` hashes) |
| `4B-2-fix1` | `846a081` | Rebuilt `sheep.glb` (0 leg-to-fleece intersections), rebuilt `saloon.glb` (faired rear quarter, slim B-pillar, solid floorpan), cleared memorial rear en-dash & equalized side UV scale, added `tools/saloon.py` & `tools/sheep.py` SHA-256 hashes | **PASS** (re-audit) |

Final `git status --short` before this file was empty (clean tree at `846a081`). `public/eras/1917/` and `public/eras/1930/` remain untouched across `4B-1`, `4B-2`, and `4B-2-fix1`.

---

## Photo-Anchor Coverage & Alignment Summary (29 Total)

| Era | Public Anchors | Highlights & Key Scores (mean symmetric Chamfer, native scan px) |
| --- | ---: | --- |
| **Spring 1917** | **16** | All 16 preserved byte-identical structurally vs `output/phase3b-listening` across every milestone. Normal-render delta ≤1 channel level on ≤6 pixels. |
| **`~1930` Mandate** | **6** | `main-street` (1932 Matson, gables 4.23, boulevard 8.12), `market-air` (1 Aug 1938 Kluger, khan 7.29, central-grid 8.29), `allenby` (1923–1930 YBZ-0054-0013, bust-and-column 3.29, basin 3.13), `mosque-skyline` (~1920–1933 Matson, civic-roofs 2.13), `hebron-road` (late 1930s p. 36, khan 11.44; foreground road unmodeled), `market-enclosure` (1938 p. 38, khan 5.69, blocks 4.99). Zero Tegart/1947 leaks. |
| **Early `1948`** | **7** | `tegart` (post-1942 oblique, police-station 3.46, civic-quarter 3.82), `civic` (undated oblique, frame 5.82, mosque 7.20, garden 7.90), `vertical` (cropped & stitched north+south vertical aerial, 0 UI artifacts, built-grid 5.97, withheld junctions 2.48–3.59 m), `wide` (1945 wide aerial, town 8.49), `frame-5093` (26 Apr 1945, town 5.70), `town-plan` (1948 p. 40, civic-grid 5.33), `market-1938` (1938 Kluger dated honestly, khan 7.07). |

---

## What Visibly Changed & Best Views to Inspect First

### `~1930` British Mandate
- **Allenby Garden & timeline UI:** Melnikov bust/pedestal refined and matched to `YBZ-0054-0013.jpg`; only the active era is gold/underlined (`Spring 1917` no longer stays underlined). Inspect [1930-home-1440.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4a1b-final/1930-home-1440.png), [1930-home-390.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4a1b-final/1930-home-390.png), [allenby/blend.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4a1b-final/1930/allenby/blend.png), and [market-enclosure/blend.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4a1b-final/1930/market-enclosure/blend.png).
- **Market Khan, goods yard, crowd & lorry:** 78 rigged people in 12 clean Mandate wardrobe presets (fezzes, keffiyehs, pith helmets, European suits, market women), procedural CC0 late-1920s lorry (all 6 tires grounded), 31 market displays with recessed shelved bays, sealed canopy ridge seam, organic yard rubble, solid stone dock facing, and opt-in sound (no train). Inspect [khan.jpg](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/public/places/1930/khan.jpg), [lorry.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4a2-final/working/lorry.png), [wardrobe/faces-0.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4a2-final/1930/wardrobe/faces-0.png), and [warehouses.jpg](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/public/places/1930/warehouses.jpg).

### Early `1948` (Peak Mandate, Before May 1948 Withdrawal)
- **Tegart fortress, 1947 memorial garden & aerial alignment:** 89 occupied blocks, 1942 Tegart fortified police station (recessed barred windows, corbel-supported gate shelf, bastions, courtyards, Mandate police guards), 1947 memorial garden (coursed limestone shaft with `ALLENBY / اللنبي / 1917 – 1918`, stepped platform, four paths, rounded walled enclosure, two gates), feathered paved road shoulders, and clean stitched vertical aerial. Inspect [tegart/blend.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4b1-final/1948/tegart/blend.png), [civic/blend.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4b1-final/1948/civic/blend.png), [vertical/blend.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4b1-final/1948/vertical/blend.png), [memorial.jpg](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4b2-final/walk/memorial.jpg), [tegart.jpg](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/public/places/1948/tegart.jpg), and [main.jpg](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/public/places/1948/main.jpg).
- **Bedouin market square, livestock & 1940s vehicles:** 106 rigged people, 12 market displays, 6 shade awnings, 7 donkeys, 18 sheep (fixed zero-clip cuffs), CC0 1940s saloon (fixed rear quarter, B-pillar, and undercarriage) plus lorry, and opt-in spatial sound (railway closed). Inspect [market-comparison.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4b2-final/market-comparison.png), [flock.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4b2-final/life/flock.png), [saloon-tires.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4b2-final/life/saloon-tires.png), and [memorial-back.png](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4b2-final/life/memorial-back.png).

---

## Review-Gate Findings, Fix Pass & Open Items

- **Gate `4A-1b` (`PASS`):** Caught ruler-straight boulder rows and thin-looking dock curb in `1930` goods yard, flat black khan shop bays, and missing octagonal garden pergola. Yard rubble, solid dock face, and recessed shop bays were fixed in `4A-2`; the octagonal pergola remains deferred.
- **Gate `4A-2` (`PASS`):** Caught `water-carrier` jug tilting sideways during `talk`, floating lorry wipers / unbracketed exhaust, flat tan dock ashlar, 3 stray curb strips beside old track bed, and stale `tools/lorry.py` hash in `output/4a2-final/1930/lorry/report.md`.
- **Gate `4B-1` (`PASS`):** Caught untextured flat memorial die, jagged white asphalt borders, flat-black Tegart windows / floating arch shelf / plinth seam / sparse courtyard, and unmodeled formal park west of the mosque. The first three were fixed in `4B-2`; the west park remains deferred.
- **Gate `4B-2` (`FAIL` → `4B-2-fix1` `PASS`):** Caught (1) dark-brown leg triangles poking through cream sheep fleece, (2) abrupt saloon rear-door step into rear fender arch, bulging B-pillar, and hollow undercarriage, (3) vertical mortar line bisecting the en-dash in `1917 – 1918` on the memorial rear face plus squashed side-face UVs, and (4) omitted SHA-256 hashes for `tools/saloon.py` and `tools/sheep.py` in `public/THIRD_PARTY.txt`. All four were fixed in `846a081` and verified directly by fresh re-audit (`cuffs.log`: intersections `[16,17,23,26]` → `[0,0,0,0]`, all four SHA-256 hashes match disk verbatim).

### Remaining Open Items (Non-Blocking)
- Pre-existing diagonal stipple/hatching on the memorial's narrow side faces ([garden-return.jpg](file:///c:/Users/owner/Desktop/Projects/BR7_old_city/output/4b2-final/walk/garden-return.jpg)) and mortar line crossing `L` / `1` on the rear face lettering.
- `1930` optional Allenby Garden octagonal pergola/gazebo (visible in `LOC-matpc-03788v.jpg` & `YBZ-0054-0013.jpg`) and `1948` formal 4-quadrant park west of Great Mosque remain unmodeled.
- `1948` Bedouin market square staging uses standing clusters and low straight wall segments; ground mats/seated groups and the triangular earthen enclosure from `mandate-bedouin-market-oblique.jpg` could enrich it further.
- `1948` Tegart courtyard remains sparse, and slight plinth grazing-angle lip remains on `walk/tegart-west.jpg`.
- Rights check before any US publication: `GPO-D1-033.jpg` lists PD-Israel without verified US status; `YBZ-0054-0013.jpg` and `19566-*.png` are marked project permission (no open license claimed).
- `1930` `water-carrier` jug tilt in `talk`, lorry windshield wipers/exhaust hanger, and saloon belly-rail/quarter-window bar minor silhouette polish.
- Physical-device audio/GPU balance and non-Chromium browsers remain untested.
- **Phase 4C (`Today`)** remains disabled and deferred.
