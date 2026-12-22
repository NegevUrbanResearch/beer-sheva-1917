# What Bike NYC tells us

[Bike NYC](https://bikenyc.netlify.app/) opens above Manhattan, descends toward a rider, and settles behind the handlebars. The initial street view names the neighborhood and intersection. A small map and movement hints leave most of the street visible. These are observations from the running site.

The [project credits](https://bikenyc.netlify.app/files/credits__index-b68c093139.html) list Three.js, OpenStreetMap, Overture, and public records. The authors acknowledge filling gaps and inventing shops. The credits describe this release and the filename may change. We have no verified performance measurements or development cost for it.

## What transfers to Beer Sheva

A continuous approach lets people see the relationship between town, railway, and riverbed before choosing a direction. At eye height, sight lines, the rhythm of doorways, and sounds around corners matter more than distant roof detail. Keep modern names and historical commentary optional.

Modern building sources can help locate surviving landmarks. The 1917 street network and evidence for occupied plots must come from historical material. Use an unlabelled shop where its business is unknown. Keep invented activity separate from documented events.

## Technical options for discussion

[Streets GL](https://github.com/StrandedKitty/streets-gl) generates geometry from vector tiles. [3D OSM Model for QGIS](https://github.com/YusufEminoglu/osm_3d_model) illustrates an export workflow with pedestrian views. Neither establishes what stood here in 1917.

For this compact town, I would first test precomputed street blocks with individually modelled landmarks in Three.js. Precomputation makes it easier to review each block against the sources. Runtime generation becomes attractive if the area grows or we need frequent changes to many buildings.

Once the browser prototype runs, compare the same approach and street corner on a desktop and a phone. Check time to first movement, frame times during turns, memory, transitions between detail levels, and collision at doorways. Compare the street view with a period photograph withheld from modelling. The engine and performance targets remain open. The first version supports walking in first person and free flight. Horseback riding comes later.
