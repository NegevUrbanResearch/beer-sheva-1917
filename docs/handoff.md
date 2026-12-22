# Spring 1917 civic district

This revision is local on `codex/spring-1917`. The [published viewer](https://negevurbanresearch.github.io/beer-sheva-1917/) still has the earlier district. Keep the three local research photographs out of the public build. Publication needs separate approval.

The [local viewer](../README.md) now covers the Old City, civic district, railway and goods yard, three crossings, dry channels, five well sites, the aerodrome, and approaches. It uses 34 road paths and 360 generated volumes. The latter count includes reconstructed subdivisions and sheds. It does not estimate the number of historical houses.

## What to inspect

| View | What to compare |
| --- | --- |
| [Mosque comparison](views/pair-mosque.jpg) | Check the dome, blind central bay and minaret against November. The gable no longer appears behind the low range. The side wall and more distant roofs still differ. |
| [Residence comparison](views/pair-residence.jpg) | Compare the gables and the tree guards. The building identification is tentative. |
| [Gate on foot](views/gate.jpg) | Inspect the wicket, paired columns, stone bases and beds at eye height. |
| [Court from above](views/court.jpg) | Check the four arches opposite the lower range. Its depth and paving are estimates. |
| [Residence](views/residence.jpg) | Check the porch, terrace and gables from the enclosure. |
| [Government palace](views/palace.jpg) | Compare the three arches and recessed wing with the local page 78 view. |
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

Start with the [five comparisons](photographs.md), [landmark evidence](landmarks.md) and [decision log](civic.tsv). On 22 December 2026, all 22 files in the local manifest matched their hashes. The [shared archive](https://drive.google.com/drive/folders/1sTTWJc2myqp8TBR98Oi5e9Tdzke-7rMh) had no files in New contributions. A later museum account of the mosque clarified which wall faces south.

The older west-facing reconstruction put the gabled building behind the mosque. The revised [town plot](../data/town.json) moves the modeled hall center 9.90 m west and 3.30 m south. Its generated envelope changes from 23.17 × 19.71 m to 20.57 × 15.19 m. The visible hall and portico still span 20 × 15 m. The position within the tilted compound remains an estimate. All other 359 generated buildings, the roads and garden coordinates stayed fixed.

The largest unresolved question here is the government palace site. The undated image on page 78 looks down a road where our camera sees the garden. Check building corners and road widths against a second view with a date before moving either. The distant skyline is too flat in the garden panorama. The field rows in the mosque view stop at the estimated road edge. The model still has fewer nearby trees and less variation in neighboring plots than the photographs.

The gardener is one static reconstruction. The [well photograph](evidence.md) informed the pose. The optional wind in **?** is simulated. Keep [documented occupations separate from staged scenes](findings.md). Preserve walking and free flight.

## Verification

The [automated checks](../tools/browser.mjs) launch a production preview. They exercise the approach, walking into the mosque frontage, keyboard and pointer look, ascent and descent, landing, twelve destinations, display visibility, reduced motion, and touch movement. They check for JavaScript and shader errors. The [sound test](../tools/sound.mjs) checks opt-in, attenuation, suspension and touch controls. The [turn test](browser.md) measures desktop frame intervals. The camera samples do not judge visual fidelity. Review the images after changing geometry or light.

The [geography tests](../tools/test_world.py) check the exported scene against the generator, holdout distances, scale, route and plot constraints, coverage, and elevation. They cannot validate a historical interpretation by themselves. The [decision log](milestone.tsv) records the changes prompted by the checks.

The fence, central stone bed, gardener and trunks block walking. The four axial entrances and the circular path are clear. Other exterior collision volumes are simplified. Walkers can pass through some small objects and bridge supports. Free flight can pass through structures. We have not tested a physical phone, lower-end hardware, or browsers outside Chromium.
