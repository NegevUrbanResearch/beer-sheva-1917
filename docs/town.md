# Reading the Old City plan

[The town data](../data/town.json) describes a plausible spring 1917 layout. Each point uses the original [Survey of Egypt sheet](https://commons.wikimedia.org/wiki/File:Beersheba_1917.JPG) in pixels. The origin is the top left of the 3916 by 3109 image. The first coordinate increases east across the page and the second increases down. The sheet dates to 13 June 1917. The dates of its source photographs remain unclear.

- Each road follows the gap between occupied areas. Intersections share vertices. Widths in metres estimate the usable part of each corridor. The broader central routes reflect the wider gaps and street photographs.
- A plot runs clockwise on the page. The first edge gives the proposed frontage. The last point connects back to the first. IDs describe positions in the model. They do not document period street names or property ownership.
- The trace follows the pattern of the map's black marks. To simplify the grid, I traced it on a copy rotated 34 degrees counterclockwise and converted the points back to original pixels. The eastern fold, text over buildings, and thick ink limit precision. Subpixel values preserve the rotation.

## Confidence by feature

All rows represent spring 1917. The [source notes](evidence.md) give dates for the photographs. The plan supplies no measured heights. Appearance and height remain conjectural except where photographs constrain the form.

| Feature | Location | Outline | Height and appearance |
| --- | --- | --- | --- |
| Streets | Moderate in the grid, low at the edges | Inferred widths, bends, and extensions | H12489 and J02503 suggest rough surfaces and planting on some streets. The [official arrival](alignment.md) supports curbs and wires. The simulated shop bays, hinges, parapets, stone colors and goods vary by building ID. |
| Great Mosque | High relative to the governor's residence | Moderate. The model places the hall on the west of the tilted compound and the court and rooms to its east. | [Galper's account](landmarks.md) places the gate on the south wall. P01668.004 shows the dome, minaret and arches. Exact dimensions remain uncertain. |
| Governor's residence | High, in its own enclosure opposite the garden | Moderate | The [Negev Museum](https://negev-museum.org.il/אודות/) describes two floors and an external stair. |
| Government palace | Moderate at the head of the main street | Low for exact corners | The [camera study](alignment.md) fits the arcade and a shadowed bay. The dated aerial and plan constrain the site more than the roof. |
| Civic garden | High | Moderate | The [separate fountain view](alignment.md) resolves the central feature on page 166. Plant heights are estimates. |
| Orange garden | High near the wadi | Low at the southern edge | The tree symbols indicate cultivation. They do not specify tree spacing or height. |
| Hospitals and ruins | Moderate near the labels | Low | The assignment of each neighbouring structure and its condition remain uncertain. |
| Houses, blocks, and shops | Moderate for the occupied area | Low for individual buildings | A house represents an isolated mark or wing. A block can include several buildings and yards. Shop locations, internal divisions, and elevations are provisional. |

## Aerial checks

[AWM B02020](https://www.awm.gov.au/collection/C976370) shows a wedge beside the eastern fork, separated roofs, and open interiors within apparently solid blocks. Its shadows obscure the southern edge. The trace reserves space for yards and keeps the wedge distinct from the orange garden.

The [Gershon dossier](https://apps.land.gov.il/IturTabotData/nispachim/darom/6054035/12.pdf#page=12), pages 12 and 21, marks an unbuilt site beyond the northern hospital compounds. The corresponding area around pixel 1980, 1780 stays open. That point estimates the centre of the annotation. It does not locate the exact parcel boundary.

The [HaAvot dossier](https://apps.land.gov.il/IturTabotData/nispachim/darom/6054227/12.pdf#page=37), page 37, shows the civic garden and separate government buildings. It also identifies partial construction south of the centre. The smaller southern plots retain gaps there. The modern overlay on page 44 cannot establish which walls stood in spring.
