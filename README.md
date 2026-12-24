# Beer Sheva Old City

Interactive, historically grounded 3D browser reconstruction of Beer Sheva's Old City across three eras, paired with **33 calibrated archival photo comparisons** in Hebrew (RTL default) and English.

**[Open live viewer](https://negevurbanresearch.github.io/beer-sheva-old-city/)** · **[Compare archival photos](https://negevurbanresearch.github.io/beer-sheva-old-city/?photo=mosque)** · **[Guided Tour & Changes](https://negevurbanresearch.github.io/beer-sheva-old-city/?era=1948)**

![The Great Mosque and young street trees in the browser viewer](docs/views/mosque.jpg)

## Historical Eras

| Era | Buildings | Photo Anchors | Key Highlights |
| --- | ---: | ---: | --- |
| **Spring 1917** *(Ottoman)* | 361 | 16 | Great Mosque, Ottoman civic garden & fountain, Serai, Governor's Residence, active Hejaz railway & steam train, two-horse carriage, aerodrome |
| **`~1930`** *(British Mandate)* | 345 | 8 | Allenby bust on the Ottoman column, B5 Market Khan, 35 Mandate infill plots, closed railway, late-1920s lorry, 1920 Serai & mosque ceremony views |
| **Early `1948`** *(pre-May withdrawal)* | 522 | 9 | 1942 Tegart police fortress, 1947 memorial garden, paved streets, Bedouin market square, 1940s saloon & lorry, 1946 street & covered well views |

**Today** (Phase 6) remains disabled (`available: false`) pending approval.

## Features

- **Seamless era switching:** All three historical eras stay warm in memory after idle prewarming, preserving your camera position, travel mode, lighting preset, and sound across a 250 ms crossfade.
- **Map & Changes mode:** Open **Map** to switch between `1917`, `1930`, and `1948` with a 3-button control, inspect 47 curated Places, and toggle **Changes** to color-code Ottoman, Mandate, and late-Mandate additions with bilingual *"What changed & why"* stories. Launch **View changes in 3D** directly from the Map.
- **6-stop Guided Tour:** Fly smoothly across `1917 → 1930 → 1948` from the Walkthrough or HUD with bilingual narration cards, keyboard controls, and reduced-motion support.
- **Lighting & atmosphere:** AgX tone mapping, analytic sky scattering, Oklab color-grading LUTs, 3-cascade CSM shadows, and **Day / Golden Hour / Night** mode (archival daylight stays locked inside Photo Overlay and `?capture`).
- **33 archival photo overlays:** Center, fade, zoom, and pan calibrated historical scans over the live 3D town.
- **Hebrew RTL default + English toggle:** Self-hosted OFL `IBM Plex Sans Hebrew`, `IBM Plex Sans`, and `Frank Ruhl Libre`, plus touch-clean mobile copy with desktop keyboard hints hidden on phones.
- **Default-on spatial audio:** Field recordings fade in on your first click, tap, or keypress, crossfade cleanly across eras on one persistent `AudioContext`, and remember explicit mute.

## Run Locally

Requires Node.js with npm and a WebGL 2 browser. The generated terrain, bundles, and models are checked into Git, so the viewer runs without Python, Blender, or the local archive.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints (typically `http://localhost:5173/`).

### Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk, ride, or fly | `WASD` (`Shift` faster) | Left circular pad |
| Look around | Drag, arrow keys, or double-click (`Esc` releases) | Drag the scene |
| Change mode | `R` horse · `F` fly/land | Mode buttons |
| Toggle Turbo while riding | `T` · hold `Shift` to sprint | Tap the carrot |
| Altitude in flight | `E` up · `Q` down | `↑` / `↓` buttons |
| Compare photos | **Photos** (adjust opacity, zoom, pan, `×` returns) | Tap **Photos** |
| Map, eras & Changes | **Map · M** | Tap **Map** |
| Follow train (`1917`) | Select locomotive on Map (`Esc`/`WASD` stops) | Tap locomotive |
| Hide / restore UI | `H` | — |

## Publishing

Every push to `main`, including a merged pull request, starts the [Pages workflow](https://github.com/NegevUrbanResearch/beer-sheva-old-city/actions/workflows/pages.yml). It runs `npm ci` and `npm run build`, then publishes only `dist/` to the [live viewer](https://negevurbanresearch.github.io/beer-sheva-old-city/). GitHub Pages uses GitHub Actions as its source. The old `gh-pages` branch is inactive.

After a release, check the workflow for the pushed commit and open the live viewer in a fresh browser.

## Verification & CV Tools

- `npm test` — Python unit tests (40 tests including CV/photogrammetry tools), `tsc --noEmit`, and railway geometry/motion checks.
- `npm run build` — production static build into `dist/`.
- `npm run test:browser` — builds and verifies all three eras, 33 photo overlays, Guided Tour, touch-clean copy, warm era caching, and leak-free disposal.
- `node tools/sound.mjs` — verifies default-on sound, first-gesture unlock, and mute persistence.
- `npm run generate` — compiles `public/eras/<era>/` bundles from `data/` and `tools/*.py`.
- Diagnostic capture & photogrammetry: `?capture=semantic`, `?capture=depth`, `tools/photo_capture.mjs --passes`, `tools/photo_diff.py`, `tools/facade_rectify.py`, `tools/epipolar.py`, and optional RTX CUDA runner `tools/gpu_vision.py`.

## Documentation & Licensing

- Project status & architecture: [docs/roadmap.md](docs/roadmap.md), [docs/handoff.md](docs/handoff.md), [AGENTS.md](AGENTS.md)
- Historical & GIS research notes: [docs/mandate-evidence.md](docs/mandate-evidence.md), [docs/registration.md](docs/registration.md), [docs/photographs.md](docs/photographs.md), [docs/aerial.md](docs/aerial.md), [docs/serai.md](docs/serai.md), [docs/overnight-report.md](docs/overnight-report.md)
- Third-party provenance, licenses & SHA-256 hashes: [public/THIRD_PARTY.txt](public/THIRD_PARTY.txt)
