# How the 1917 sheet fits modern Beer Sheva

The map supports an approximate walk through the civic district. Two nearby landmarks fall within 11 m of their modern reference points. The alignment between the town and the railway bridge is much less certain. The approach roads and aerodrome have no independent checks.

Run `python tools/registration.py` in the repository root to reproduce the fit and each error. The [script](../tools/registration.py) uses only [controls.json](../data/controls.json), NumPy and pyproj. These results use NumPy 2.5.3 and pyproj 3.8.0 with PROJ 9.8.1.

## Coordinates and scale

`project(u, v)` takes pixels on the original [Survey of Egypt sheet](https://commons.wikimedia.org/wiki/File:Beersheba_1917.JPG), reproduced on 13 June 1917. The [manifest](../data/manifest.tsv) identifies the 3916 × 3109 scan. Measure right and down from the upper left. The result gives absolute easting and northing in metres on the Israeli TM grid, EPSG:2039. Modern targets in the JSON use WGS 84 longitude then latitude. Pairs of target points define a midpoint in projected metres.

The baseline fits a single rotation, scale and translation by least squares. Each corner has equal weight. Reflecting the pixel y axis makes up positive. The fit rotates the sheet clockwise by 8.667° and scales it by 0.842166 m per pixel. The printed kilometre spans 1,162 pixels, equivalent to 0.860585 m per pixel. The baseline measures that bar as 978.6 m, 2.14% short. The bar is a page annotation, so this comparison uses the uniform transform before any local correction.

## Checks in metres

The table reports straight-line distances between transformed survey points and modern targets. The script also prints signed differences, calculated as estimate minus target. The root mean square error (RMSE) uses squared radial distances.

| Feature | Role in final alignment | Baseline error | Final error |
| --- | --- | ---: | ---: |
| Station and mosque, seven corners | Fit, RMSE | 2.3 | 2.3 |
| Governor's residence | West check | 8.7 | 8.7 |
| Civic garden | West check | 10.5 | 10.5 |
| Long southern railway span | East translation | 201.7 | 0.0 |
| Short northern railway span | East check | 197.5 | 4.2 |
| Well near the fork | Unconfirmed identity, excluded | 39.2 | 50.5 |

The two west checks give 9.6 m RMSE. Neither check enters the fit. Both lie close to the mosque. The seven corners represent just two buildings, and the marks are several pixels wide. These errors include uncertainty in the modern map, the feature matches and the hand-picked pixels.

## Why the eastern positions change

On the baseline both river spans fall about 200 m west of the modern railway remains. Their combined error is 199.6 m RMSE. We used the longer span to estimate a translation of 200.2 m east and 25.0 m north. The shorter span remained outside the fit. We saw both residuals before choosing this correction. Their proximity and common railway alignment limit the value of the second span as a check.

The translation increases linearly from zero at column 1990, near the visible fold, to its full value at 2950, before the river spans. This preserves the street grid west of the fold and distances between the two spans. The fold is a convenient boundary. The available evidence cannot identify the cause or distribution of the discrepancy.

**Horizontal distances in the transition zone increase by 24.2%** to 1.045948 m per pixel. Vertical scale stays the same. Treat geometry here as provisional. The correction applies across the full height of the sheet despite the lack of northern controls. The well comparison gets worse. The map labels it only as a well, and [the modern point](https://www.openstreetmap.org/node/7023382267) cannot establish its identity.

## Evidence for each match

- **Station.** The eastern large rectangle south of the track matches the [station footprint](https://www.openstreetmap.org/way/372316411), version 4. Three corners avoid the stepped northwest wall. Municipal preservation row 825 dates this building to 1915. The smaller structure to the west helps distinguish it from the other large rectangle.
- **Mosque.** The two adjoining rectangles cut diagonally across the street grid. The [museum's history](https://ine-museum.org.il/en/about-us/history/) describes this orientation. The [modern footprint](https://www.openstreetmap.org/way/372312369), version 7, and preservation row 760 agree on the location. The museum and row both date it to 1906.
- **Residence.** The black building inside the enclosure southeast of the mosque matches municipal buildings row 18639, the Negev Museum. The [museum history](https://ine-museum.org.il/about/?lang=en) distinguishes the governor's home from the government offices.
- **Garden.** The cross between four planted beds corresponds to the midpoint between the north and south corners of [today's garden](https://www.openstreetmap.org/way/383531533), version 7. [KKL](https://www.kkl.org.il/about-us/doveret/doveret-2015/allenby-garden-beer-sheva.aspx) records an Ottoman garden and later changes there.
- **Railway.** On the southbound track, two gaps interrupt the transverse embankment hatching. Each gap lies beside a "Viaduct" label. The estimated centres are (3040, 2362) and (3098, 2493). Their order and spacing suggest the modern [short span](https://www.openstreetmap.org/way/875470113), version 4, and [long span](https://www.openstreetmap.org/way/624434434), version 7. Preservation row 509 places the bridge within 2 m of the modern long span midpoint. The association remains an inference. It cannot establish the 1917 deck design, abutments or exact length.

Modern geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The coordinates in the JSON identify the actual node positions used. Station nodes date to 2015 and 2026, mosque nodes to 2015, garden nodes to 2015 and 2016, span nodes to 2020 and the well point to 2026. These are edit dates. Municipal references use the archived [city datasets](archive.md), whose individual measurement dates are unknown.
