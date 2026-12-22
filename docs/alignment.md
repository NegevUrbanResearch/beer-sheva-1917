# Where did the palace face?

**Earlier hypothesis at `c4f27f8`.** The [later comparison](serai.md) revises this answer using the full scans and the May 1918 overhead. The crop measurements below describe the [nine-photo build](views/serai-before.jpg).

The government palace probably faced along the main road beside the garden. The previous camera looked across the garden. The revised [street view](views/serai-before.jpg) keeps the March paths, road axes and registered ground fixed. It moves the palace center 3.23 m west and 3.51 m south in the local grid, about 4.8 m in total. The visible building spans 17 × 17 m, up from 13 × 17 m. The photograph supports a recessed bay on each side. Equal depths and a symmetrical plan are inferences.

## Which evidence constrains the site?

- [Biger, pp. 27–28](https://web.deu.edu.tr/geomed/proceedings/download/003_GeoMed_2013_Proceedings_23-32.pdf#page=6) and the [HaAvot dossier, p. 20](https://apps.land.gov.il/IturTabotData/nispachim/darom/6054227/12.pdf#page=20) describe the civic end of a 20 m main street. The model uses a 16 m traveled surface with room on each side for verges. The planned width cannot establish the edges of a dirt road.
- The [1 March aerial](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=33) shows the garden paths and a bright strip to one side. The [HaAvot dossier, pp. 37–38](https://apps.land.gov.il/IturTabotData/nispachim/darom/6054227/12.pdf#page=37) shows the civic plots in oblique views. The July 1918 view is later. It supports the arrangement of open ground across the road. Plot corners and planting in spring 1917 remain uncertain.
- The [Serai photograph](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00138v.jpg) shows three arches, a recessed left bay, a shadowed right wall, a pole and two planted edges. The [953 × 644 copy](https://commons.wikimedia.org/wiki/File:Beersheba_in_1917_03.jpg) and the Ottoman volume on page 78 repeat this view. The [panorama](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00135v.jpg), [Commons print](https://commons.wikimedia.org/wiki/File:BersheebaWWI.jpg) and page 166 also repeat one exposure.
- The [view along the path](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00136v.jpg) puts the column between a sliver of the palace and the mosque. It supports their order. The camera is estimated. The large two-storey building beyond the garden on the left still lacks a secure match. The model shows low buildings in the distance there.

## How the fit was measured

Run `python tools/palace_camera.py` with the [archived inputs](archive.md). The script projects fourteen parallel transects through the [March camera](aerial.md). Each starts 12 to 25 m along the garden axis toward the market. The cross-street coordinate increases from the garden center toward the opposite plot. At each 0.1 m step the script samples the nearest image pixel and takes the median brightness across all transects. Many neighboring samples share a pixel. It does not imply decimetre accuracy.

| Brightness threshold out of 255 | Garden edge | Opposite edge | Midpoint | Gap |
| ---: | ---: | ---: | ---: | ---: |
| 85 | 24.2 m | 44.6 m | 34.4 m | 20.4 m |
| 95 | 24.4 m | 44.6 m | 34.5 m | 20.2 m |
| 105 | 24.6 m | 42.1 m | 33.3 m | 17.5 m |

The 34.5 m palace offset follows the middle reading. The mapped road center is about 35.8 m from the garden. Shadows, vegetation, local height and projection errors affect the brightness edges. Two garden junctions helped fit the March camera.

The same test closer to the palace gives a different result. At 34 m across the street axis, the median gray value drops from 132 on the market side to 43.5 on the palace side, 25 to 12 m back from the garden center. None of the three thresholds isolates a bright road there. This limits how far we can extend the width estimate. The offset of the planted edge across the road comes from interpreting the Serai view.

On the Serai print the script follows intensity changes in two manually selected strips. It rejects weak edges and outliers. The fitted lines slope by −0.287 and −0.492 pixels vertically per horizontal pixel. For each plan and site it refits camera position, heading, pitch and focal length. The fit uses eight hand-marked corners, zero roll and two estimated plot boundaries 24.4 and 45.5 m from the garden. The residuals give the road a third of the weight per coordinate. An assumed camera height of 7 m above the palace base adds an 8 pixel penalty per metre of departure. Neither the camera height nor the lens is documented.

| Site and plan | Corner error, RMS distance | Street edge error, RMS vertical |
| --- | ---: | ---: |
| Previous site, one wing | 13.3 px | 63.6 px |
| Previous site, two wings | 5.9 px | 45.8 px |
| Revised site, one wing | 11.4 px | 45.9 px |
| Revised site, two wings | 5.1 px | 36.8 px |

These are fit errors on the same observations. The plan explains most of the corner improvement. The road still misses by tens of pixels. The right bay corner near (725, 214), omitted from fitting, projects at (738, 222). The smaller building on the left has four windows around a probable stepped doorway. The earlier model spanned roughly x = 183 to 491 in this camera and obscured the gap to the palace. The photograph suggests x = 268 to 445. An inferred 10.63 × 7.01 m footprint wholly inside the earlier plot restores the gap. The revised roof projects to x = 270 to 449. The base still extends about 12 to 19 pixels too low. In March the modeled roof spans x = 864 to 891 and y = 798 to 805, partly overlapping a small bright roof near (883, 799). Neither image settles the identity or exact depth of that building.

The trees, curbs and new planting opposite the garden are reconstructions.

## Library of Congress sources

The [American Colony album](https://www.loc.gov/item/2007675298/) supplies additional views of [officials by the mosque](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00132v.jpg), [the mosque and residence](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00137v.jpg), [carriages](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00139v.jpg), [the station](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00142v.jpg), [reservoir](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00146v.jpg), [flour mills](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00150v.jpg) and [an official arrival](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00151v.jpg). The arrival scene shows low frontages, raised curbs, poles and overhead wires. It cannot locate the three wire crossings in the model.

Use the [Bain street photograph](https://www.loc.gov/item/2014688959/) and [Matson 06870](https://www.loc.gov/item/2019698249/) as earlier context. [Matson 06871](https://www.loc.gov/item/2019698248/) shows a well. Album dates cannot establish an exposure in spring. For example, the [first-train caption](https://www.loc.gov/resource/ppmsca.13709/?sp=139) conflicts with [the October 1915 chronology, notes 65–68](https://www.cambridge.org/core/journals/international-journal-of-middle-east-studies/article/war-on-the-desert-the-militarization-of-the-sinai-and-its-greater-syrian-sacrificial-frontier-during-world-war-i/72D37E6B2437DD1C61DE4470C9087428).

The [research folder](https://drive.google.com/drive/folders/1swlf3tXBCS4vNDD37U99PBeo_HwiJAiW) holds the readings, comparisons and [Mandate study](mandate-evidence.md). The [manifest](../data/manifest.tsv) gives file hashes and download links. The [Galper account](https://ine-museum.org.il/wp-content/uploads/2019/06/great-mosque-7.10.2015-1.pdf#page=4) remains a link. The museum returned HTTP 404 when asked for a new local copy.
