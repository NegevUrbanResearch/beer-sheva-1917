# What Bike NYC tells us

[Bike NYC](https://bikenyc.netlify.app/) opens above Manhattan, descends toward a rider, and settles behind the handlebars. The initial street view names the neighborhood and intersection. A small map and movement hints leave most of the street visible. These are observations from the running site.

The [project credits](https://bikenyc.netlify.app/files/credits__index-b68c093139.html) list Three.js, OpenStreetMap, Overture, and public records. The authors acknowledge filling gaps and inventing shops. The credits describe this release and the filename may change. We have no verified performance measurements or development cost for it.

## What transfers to Beer Sheva

A continuous approach lets people see the relationship between town, railway, and riverbed before choosing a direction. At eye height, sight lines, the rhythm of doorways, and sounds around corners matter more than distant roof detail. Keep modern names and historical commentary optional.

Modern building sources can help locate surviving landmarks. The 1917 street network and evidence for occupied plots must come from historical material. Use an unlabelled shop where its business is unknown. Keep invented activity separate from documented events.

## Browser implementation

[Streets GL](https://github.com/StrandedKitty/streets-gl) generates geometry from vector tiles. [3D OSM Model for QGIS](https://github.com/YusufEminoglu/osm_3d_model) illustrates an export workflow with pedestrian views. Neither establishes what stood here in 1917.

The prototype uses a Python build step for the terrain, road coverage and block subdivisions. Three.js renders those data and the four custom landmark models. The height function uses the same triangle split as the visible ground. Instanced meshes group repeated objects. The renderer skips unchanged views. The [Blender generators](landmarks.md) produce a single mesh each for the courtyard range, fountain and gardener. Blender is only needed to rebuild those assets. The sky, near shadows and distant shadow mask share the sun vector in the generated world. The angle and haze are artistic choices. The sound generator creates its audio context on first use.

The [Chrome checks](../tools/browser.mjs) cover navigation and touch emulation. Run `node tools/sound.mjs` after a build for keyboard and touch opt-in, audible garden wind, silence at altitude, simulated visibility changes and mute. Vite still warns about the JavaScript bundle exceeding 500 kB. The bundle measured 828 kB minified and 221 kB compressed with gzip.

## Turning in the garden

Run `npm run build` and `node tools/turn.mjs` for the current version. To compare, save an earlier production build as `output/base-dist` and run `node tools/turn.mjs output/base-dist dist`. The [test](../tools/turn.mjs) alternates builds for five pairs and saves the raw measurements in `output/turn.json`. For each fresh page it turns through 12 warm-up frames, resets the view to the Civic garden stop, verifies identical starting poses and holds the right arrow for 42 frames. It counts WebGL draws and submitted triangles on frame five.

On 22 December 2026, headless Chrome at 1440 × 900 used an RTX 5070 Ti through ANGLE. The baseline at `6a22ebc` already included the south-facing mosque and the gardener. The revision divides the original 768 × 768 terrain cells into 36 tiles, each 128 cells wide. The renderer can skip tiles outside the camera view without resampling the surface. Comparing all six photo pairs and seven destinations immediately before and after that change gave byte-identical captures.

| Build | Median frame interval in all five runs | Range of 95th percentiles | Draws | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Baseline | 16.7 ms | 16.7–16.8 ms | 15 | 2,814,459 |
| Palace, fountain, streets and distant relief | 16.7 ms | 16.8 ms | 35 | 2,616,115 |

Both results are near the display interval. The revision submits about 7% fewer triangles on the sampled frame and adds 20 draw calls. Vite still warns about the main JavaScript bundle, about 946 kB before gzip. The test cannot establish GPU headroom or a speedup. It measures a short turn with sound off. Startup time, memory pressure, physical phones and slower graphics hardware remain untested.
