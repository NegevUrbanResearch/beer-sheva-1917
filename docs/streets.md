# Modern streets in the 1917 viewer

HaAtzmaut (העצמאות) runs past the civic district. The [Museum of Islamic and Near Eastern Cultures](https://ine-museum.org.il/directions/?lang=en) and the [Negev Museum of Art](https://negev-museum.org.il/) both give their address as 60 HaAtzmaut. [OpenStreetMap way 80530304](https://www.openstreetmap.org/way/80530304) runs past the two buildings.

A label identifies a nearby modern street. It cannot establish the name or precise route of a street in 1917. The [map alignment](registration.md) has errors of about 9 to 11 m at two nearby landmarks. Roads can also shift, and a cross street can be closer near a junction.

## Distance checks

These distances use the closest point on any segment of a named street in [streets.json](../data/streets.json). The coordinates come from the [viewer destinations](../src/map.ts) before any collision adjustment.

| Viewpoint | Local x, z in metres | Nearest modern street | Distance |
| --- | --- | --- | ---: |
| Great Mosque | −409.53, 110.18 | HaAtzmaut | 9.1 m |
| Civic garden | −373.50, 180.34 | HaAtzmaut | 23.5 m |
| Market street | −374.85, 239.35 | Keren Kayemet LeIsrael | 4.0 m |
| Orange garden | −260.39, 540.00 | HaAvot | 5.6 m |

A 25 m search radius covers these viewpoints. It also leaves gaps where the grids diverge. At the last vertex of `civic-street`, the closest included line is 30.2 m away. The radius sets a display limit and says nothing about survey accuracy.

The table compares each 1917 road vertex with the same modern street along the route, even where another street comes closer. Values follow the order of points in [world.json](../public/world.json).

| 1917 road ID | Modern street | Distances in metres |
| --- | --- | --- |
| `civic-street` | HaAtzmaut | 17.6, 5.2, 8.2, 3.9, 10.5, 17.0, 25.7, 34.1, 35.9 |
| `market-road` | Keren Kayemet LeIsrael | 25.9, 4.0, 0.3, 3.0, 6.3, 9.8, 13.2, 15.6, 12.6 |
| `court-street` | Hadassa | 15.2, 4.3, 9.5, 13.1, 17.9, 21.7, 25.6, 29.6 |
| `garden-street` | Herzl | 1.7, 2.9, 7.7, 10.2, 14.7, 25.1, 38.9 |

<details>
<summary>Reproduce the distances with Python and Shapely 2.1.2 in the repository root</summary>

```python
import json
from pathlib import Path

from shapely import LineString, Point

world = json.loads(Path("public/world.json").read_bytes())
roads = {r["id"]: r["points"] for r in world["roads"]}
streets = json.loads(Path("data/streets.json").read_bytes())["streets"]
lines = [(s["name"], LineString(s["points"])) for s in streets]

def nearest(p):
    return min((round(line.distance(Point(p)), 1), name) for name, line in lines)

for p in [(-409.53, 110.18), (-373.5, 180.34), roads["market-road"][1],
          (-260.39, 540), roads["civic-street"][-1]]:
    print(p, nearest(p))
for road, name in [("civic-street", "HaAtzmaut"), ("market-road", "Keren Kayemet LeIsrael"),
                   ("court-street", "Hadassa"), ("garden-street", "Herzl")]:
    segments = [line for label, line in lines if label == name]
    print(road, [round(min(line.distance(Point(p)) for line in segments), 1)
                 for p in roads[road]])
```

</details>

## Source and coordinates

Street geometry and names © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The derived street database is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

The [OpenStreetMap extract](https://api.openstreetmap.org/api/0.6/map.json?bbox=34.783,31.235,34.796,31.2465) dates to 22 December 2026. The link returns current data. The selected way versions date from October 2023 to November 2026. Their source nodes have edit dates between October 2011 and August 2021. Edit dates do not establish when a road was built or measured.

The extract supplies named `highway` lines with both `name:en` and `name:he`. These include pedestrian streets and exclude polygons tagged `area=yes`. All three parts of Shloshet Bney Ein Harod use the spelling on way 28140016.

The conversion projects WGS 84 longitude and latitude to EPSG:2039 with pyproj. In metres, `x = easting - 180200` and `z = 572400 - northing`. Shapely clips each line to the convex hull of the [town road](../data/town.json) vertices in the viewer, extended by 25 m. The export omits fragments under 1 m and rounds each coordinate to 0.1 m. It leaves the 1917 geometry unchanged.

## OpenStreetMap way versions

The JSON contains one line per way in ascending order of way ID. The table lists each way as `ID.version`.

| Name | Hebrew | Ways |
| --- | --- | --- |
| Asaf Simhoni | אסף שמחוני | 82440367.11, 428787809.5, 428787812.5 |
| Beit Eshel | בית אשל | 82440372.9, 785821472.4 |
| Dr. Haim Yasski | ד"ר חיים יסקי | 82265054.3 |
| Gershon Dubenboim | גרשון דובינבוים | 72875332.7, 72875333.5, 969742433.3 |
| HaAtzmaut | העצמאות | 80530304.28, 86059732.9, 785859037.5, 785859038.4, 969742427.5, 969742428.4 |
| HaAvot | האבות | 27926707.6, 27926708.11, 483162874.5 |
| HaHagana | ההגנה | 26143567.13 |
| HaHaluz | החלוץ | 25797832.16, 27926712.8, 82542335.12 |
| HaHistadrut | ההסתדרות | 73075422.9, 73075425.13, 358610358.6, 358610360.6, 358610361.5, 358610362.4, 358610363.4, 969742431.4 |
| HaLamed He | הל"ה | 27926715.9 |
| HaPalmach | הפלמ"ח | 135463357.19, 332282470.10, 334560465.6, 483162944.5 |
| Hadassa | הדסה | 82265052.11, 231096631.6, 231097827.8, 231098322.5, 358610354.6, 358610357.4, 969742430.4 |
| Hativat HaNegev | חטיבת הנגב | 332282447.6, 332282476.8, 369921888.7, 785859039.4 |
| Herzl | הרצל | 80530302.15, 332282457.7, 969742422.5 |
| Keren Kayemet LeIsrael | קרן קיימת לישראל | 27926714.11, 308341908.8, 308341912.9, 358706585.6, 890495929.5 |
| Ktura | סמטת קטורה | 372517554.4 |
| Mordehai Anilevich | מרדכי אנילביץ | 25797833.10 |
| Mordei HaGetaot | מורדי הגטאות | 26143566.23, 483162873.6, 483162876.6, 483162943.6 |
| Negba | נגבה | 26143565.10 |
| Sara Imenu | שרה אמנו | 27926711.5 |
| Shloshet Bney Ein Harod | שלושת בני עין חרוד | 28140015.6, 28140016.6, 334560464.6 |
| Smilansky Moshe | סמילנסקי משה | 358706586.6, 966247456.4 |
| Trumpeldor Yosef | טרומפלדור יוסף | 25798386.15 |
| Yair Avraham Shtern | יאיר אברהם שטרן | 28140017.8, 80529445.6, 80529446.5, 80529449.5, 80529450.8, 231098323.5 |
