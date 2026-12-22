# What Bike NYC tells us

[Bike NYC](https://bikenyc.netlify.app/) opens above Manhattan, descends toward a rider, and settles behind the handlebars. The initial street view names the neighborhood and intersection. A small map and movement hints leave most of the street visible. These are observations from the running site.

The [project credits](https://bikenyc.netlify.app/files/credits__index-b68c093139.html) list Three.js, OpenStreetMap, Overture, and public records. The authors acknowledge filling gaps and inventing shops. The credits describe this release and the filename may change. We have no verified performance measurements or development cost for it.

## What transfers to Beer Sheva

A continuous approach lets people see the relationship between town, railway, and riverbed before choosing a direction. At eye height, sight lines, the rhythm of doorways, and sounds around corners matter more than distant roof detail. Keep modern names and historical commentary optional.

Modern building sources can help locate surviving landmarks. The 1917 street network and evidence for occupied plots must come from historical material. Use an unlabelled shop where its business is unknown. Keep invented activity separate from documented events.

## Browser implementation

[Streets GL](https://github.com/StrandedKitty/streets-gl) generates geometry from vector tiles. [3D OSM Model for QGIS](https://github.com/YusufEminoglu/osm_3d_model) illustrates an export workflow with pedestrian views. Neither establishes what stood here in 1917.

The prototype uses a Python build step for the terrain, road coverage and block subdivisions. Three.js renders those data and the four custom landmark models. The height function uses the same triangle split as the visible ground. Instanced meshes group repeated objects. The renderer skips unchanged views. Blender 5.3 ran a Python command in background mode on the development machine. This milestone has no Blender dependency.

The [Chrome checks](../tools/browser.mjs) cover navigation and touch emulation. The desktop build produced one JavaScript bundle above Vite’s default 500 kB warning threshold. Before adding heavier assets, compare load time, memory and turning on a physical phone and desktop. Compare a street view with a period photograph withheld from modelling.
