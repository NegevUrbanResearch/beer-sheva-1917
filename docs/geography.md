# Rebuild the spring 1917 scene

Install Python 3.14 with `python -m pip install -r requirements.txt`. Place the original GeoTIFF from the [manifest](../data/manifest.tsv) in `archives`. Run these commands from the project root.

```sh
python tools/registration.py
python tools/generate.py
python -m unittest discover -s tools
```

The checked-in browser files work without the archive. Edit the [control points](../data/controls.json), [town](../data/town.json), or [approaches](../data/approaches.json), then regenerate. Keep survey coordinates in original pixels. Read the [registration errors](registration.md) before measuring distances.

## Geometry

The local origin is E 180200, N 572400 on EPSG:2039. X increases east, Z south, Y up. One unit represents one metre. Subtract 260 m from the DSM elevations. The browser reads a row-major grid of little-endian signed centimetres in `ground.bin`. Both axes use the `axis` array in `world.json`. The grid samples at 8 m near town and 48 m beyond 2,048 m. Interpolation adds no survey precision.

The modern Copernicus surface includes roofs and trees. A local lower quintile over five by five source samples and three smoothing passes approximate broad relief. They can retain modern biases and suppress smaller hills. The generator lowers the beds along [survey-based channels](../data/approaches.json) by up to 4.8 m. The bank profiles, widths, secondary branches, and dry conditions are interpretations. Channel lines store local width in metres after each pixel pair. Near the railway, the inferred channels pass through the proposed spans. Those crossings cannot independently verify the terrain.

The red, green, and blue channels of `surface.png` mark road, wadi, and garden cover. Each texel represents one metre. The alpha channel stores estimated building shadows for distant views. Near the camera, Three.js renders shadows from the models. The height grid extends 8,192 m each way. Run `python tools/terrain.py` with the archived Copernicus tile to rebuild [the distant relief](../data/horizon.json). It adds 512 directions at 200 m intervals from 8 to 19.2 km. The same filtered low elevations supply both surfaces. The outer ring allows for Earth curvature and dips beneath the grid where they overlap. It changes the skyline only. The ridges still look lower than in the garden panorama. Historical coverage ends at the edges of the source traces. The [March aerial](aerial.md) guides the divided beds near the civic garden. The proposed bed corners live in `approaches.json`. Roads take precedence at their edges. No modern road or building layer fills the gaps.

## What the model assumes

- [Town plots](town.md) represent mapped occupation. The generator clips them against roads, subdivides large marks along their edges, and leaves space for courtyards. Each derived ID starts with the plot ID. Rebuilding uses the same seed per plot. The model does not count historical houses.
- The survey distinguishes rail, sidings, the two stations, Hebron and Auja roads, dashed tracks, and wells. Lines follow those marks. Their precise widths, bends between vertices, track types, and the association of individual sheds with activities remain estimates. Minor paths are incomplete.
- Outlying rectangles store centre pixels, width and depth in metres, then clockwise degrees on the page. Aerodrome marks and the road come from the June sheet. A00655 and P01034.027 support hangars and a camp in 1916. Two large marks have arched roofs. Smaller ones appear as sheds. Their functions and survival in spring are uncertain. The model omits unresolved tent-sized marks. The model assigns no paved runway.
- Five well symbols give approximate locations. The surrounds are reconstructions informed by Matson 06871. None is securely identified as Abraham's Well. P02268.009 does not resolve a pump location.
- The [conservation dossier](evidence.md) 6054227 page 37 contains the oblique photograph and a civic crop under separate annotations. For this exact PDF, PyMuPDF image references 368 and 442 show the underlying views. The separate buildings, garden paths, and thinly occupied yards support the plan. The image date and perspective prevent a precise spring survey.

Terrain derived from Copernicus DEM GLO-30. © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. See the [dataset terms](https://registry.opendata.aws/copernicus-dem/) before redistribution. Modern reference coordinates © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. See the [photo notes](photographs.md) for two public-domain previews and four local comparisons.
