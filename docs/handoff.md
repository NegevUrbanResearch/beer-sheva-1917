# Geography milestone

The [local viewer](../README.md) now covers the Old City, civic district, railway and goods yard, three crossings, dry channels, five well sites, the aerodrome, and approaches. It uses 34 road paths and 360 generated volumes. The latter count includes reconstructed subdivisions and sheds. It does not estimate the number of historical houses.

## What to inspect

| View | What to compare |
| --- | --- |
| [Mosque comparison](views/pair-mosque.jpg) | The November photograph and the spring model differ behind the annex. |
| [Residence comparison](views/pair-residence.jpg) | Compare the gables and the tree guards. The building identification is tentative. |
| [Garden](views/garden.jpg) | Check the planting, the axes and the view toward the residence. |
| [Approach](views/approach.jpg) | The station lies west of the goods yard. The orchard follows the edge of the grid. Compare the [March photograph](aerial.md). |
| [Mosque](views/mosque.jpg) | Compare the paired windows, door arch, and minaret with P01668.004. The guard trees follow J02503. The positions of the trees are estimates. |
| [Market](views/market.jpg) | Compare the broad road with H12489. The façades are repetitive. The awnings, sacks, and folded cloth illustrate possible trade. Their locations are conjectural. |
| [Railway bridge](views/bridge.jpg) | Compare A01993C with the two groups of arches. See the [separate crossing assumptions](railway.md). |
| [Touch view](views/touch.jpg) | Check the portrait framing and movement pad. This was Chrome emulation on a desktop. |

## What needs correction

The most serious geographic issue is the difference between the western alignment and the railway remains. The [eastern correction](registration.md) anchors the longer span and stretches the area in between. A nearby span from the same structure provides limited independent evidence. Preserve both fits until a wider set of ground points or a better source resolves the discrepancy.

The [March overlay](aerial.md) also suggests a longer building near the reservoir. Match its walls and the government palace against another view before moving the footprints. Trace the partially enclosed civic plots and compare street widths with an independent scale. Some generated courts and gaps are too regular. The spring airfield layout and the position of the northern braced crossing remain uncertain.

## Civic district

Inspect the [four camera comparisons](photographs.md) and the [civic decision log](civic.tsv). The [March aerial](aerial.md), Ottoman volume page 166, and street photographs overlap here. The current walk shows the mosque entrance clearly and places the garden across the street. The [Blender annex, enclosure and planted beds](landmarks.md) are first estimates. Check the gable behind the mosque, the garden skyline and the sparse neighbouring plots against another view.

Refine ground contact, stone and timber weathering, the court, and garden planting before adding a small number of period activities. Keep [documented occupations separate from staged scenes](findings.md). Leave horseback riding until walking feels convincing. Keep free exploration and the pre-battle setting.

## Verification

The [automated checks](../tools/browser.mjs) launch a production preview. They exercise the approach, walking into the mosque frontage, keyboard and pointer look, ascent and descent, landing, nine destinations, display visibility, reduced motion, and touch movement. They check for JavaScript and shader errors. The camera samples do not judge visual fidelity. Review the images after changing geometry or light.

The [geography tests](../tools/test_world.py) check the exported scene against the generator, holdout distances, scale, route and plot constraints, coverage, and elevation. They cannot validate a historical interpretation by themselves. The [decision log](milestone.tsv) records the changes prompted by the checks.

The known navigation limits include simplified exterior collision volumes. Walkers can pass through some small objects and bridge supports. Free flight can pass through structures. We have not tested a physical phone, lower-end hardware, or browsers outside Chromium.
