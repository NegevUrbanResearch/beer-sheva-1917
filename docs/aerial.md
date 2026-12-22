# The Old City on 1 March 1917

The [Gershon Street dossier, page 33](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=33) reproduces an oblique aerial photograph. Both the caption and the writing on the print give 1 March 1917. The camera faced the town from the northwest. The wadi crosses the upper half. The civic garden sits near the bottom centre.

## What the photograph supports

| Area | Reading of the print | Confidence |
| --- | --- | --- |
| Civic garden | The path around the centre and the crossing paths are visible near pixel 735, 773. The [town plan](../data/town.json) places the garden in the same block. | High for the pattern and position. The photograph gives no reliable plant heights. |
| Mosque and governor's residence | The angled building and tower near 591, 833 agree with the mosque site. A separate compound occupies the proposed residence block across the street from the garden. | High for the mosque. Moderate for the compound. The print alone cannot identify the occupant. |
| Government buildings | A large roof near 817, 786 overlaps the garden corner in this view. The proposed palace footprint projects just below it. A long narrow roof near 920, 792 extends past the small plots by the reservoir. | Moderate for the relative positions. Low for building names and precise wall lines. Roof displacement makes a move across the road hard to justify. |
| Foreground cultivation | Below the garden, a path divides rows of plants and two paths cross it. A second tract to the right also shows rows. Keep this ground mostly open. | High for cultivation. The crop and the boundaries beyond the frame remain unknown. |
| Orange garden | The dark strip beside the wadi agrees broadly with the orchard site. Its visible far end stops short of the plan's full extent. | Moderate for location. Low for the boundary and species. |
| Residential streets | Several plots contain small separate roofs around open space. Some apparently solid marks on the sheet include courts or unroofed ground. | High for the general pattern. Low for individual partitions. |

## Reproduce the comparison

Save the linked PDF as `archives/19566.pdf`. With NumPy, Pillow, and PyMuPDF installed, run this command at the project root.

```sh
python tools/aerial.py archives/19566.pdf output/aerial.png
```

The [script](../tools/aerial.py) joins the two embedded strips at their original resolution of 1371 by 928 pixels. It projects yellow street centrelines and cyan plot boundaries onto the print. Green circles mark 13 manually selected street points used to fit a plane homography. Magenta circles mark four other crossings excluded from the fit. Each line joins a selected point to its projection.

On the original trace, the median distance at the four check crossings was 4.9 image pixels. The largest was 12.3 pixels at `southern-lane[2]`. The checks share the same photograph and interpretation of the grid. Street width, uncertain centre points, and uneven ground all affect these distances. They describe local agreement in the image. They cannot establish survey accuracy in metres or bound errors outside the grid.
