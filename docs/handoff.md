# Spring 1917 civic district

Start with the [walk report](walk.md) and [decision log](civic.tsv). The [earlier brief](next-thread.md) and [setback trials](../.claude/handoffs/2026-12-22-151414-civic-walk.md) predate this walk. The low house retains its position. We revised the openings and steps. Its roof and ground level still need independent evidence.

This revision is local on `codex/spring-1917`. The [published viewer](https://negevurbanresearch.github.io/beer-sheva-1917/) still has the earlier district. Keep the four local research photographs out of the public build. Publication needs separate approval.

The [local viewer](../README.md) now covers the Old City, civic district, railway and goods yard, three crossings, dry channels, five well sites, the aerodrome, and approaches. It uses 34 road paths and 360 generated volumes. The latter count includes reconstructed subdivisions and sheds. It does not estimate the number of historical houses.

## What to inspect

| View | What to compare |
| --- | --- |
| [Mosque comparison](views/pair-mosque.jpg) | Check the dome, blind central bay and minaret against November. The gable no longer appears behind the low range. The side wall and more distant roofs still differ. |
| [Residence comparison](views/pair-residence.jpg) | Compare the gables and the tree guards. The building identification is tentative. |
| [Gate on foot](views/gate.jpg) | Inspect the wicket, paired columns, stone bases and beds at eye height. |
| [Garden entrance](views/entrance.jpg) | Follow the braced posts to the basin. Try both sides of the rim. |
| [Turn at the palace](views/market-turn.jpg) | Follow the road toward the [first shopfronts](views/shops.jpg). |
| [Cloth seller](views/cloth.jpg) | Approach from the street. The seller lifts one edge, examines it and lowers it. Reduced motion keeps the pose still. |
| [Court from above](views/court.jpg) | Check the four arches opposite the lower range. Its depth and paving are estimates. |
| [Residence](views/residence.jpg) | Check the porch, terrace and gables from the enclosure. |
| [Government palace](views/palace.jpg) | Compare the three arches and two recessed bays with the local Serai view. |
| [Palace street view](views/palace-street.jpg) | Face the arcade from the road between the garden and an inferred planted plot. |
| [Garden fountain](views/fountain.jpg) | The palace and mosque frame the column. Compare the missing building in the distance. |
| [Garden](views/garden.jpg) | Check the planting, the axes and the view toward the residence. |
| [Approach](views/approach.jpg) | The station lies west of the goods yard. The orchard follows the edge of the grid. Compare the [March photograph](aerial.md). |
| [Mosque](views/mosque.jpg) | Compare the paired windows, door arch, and minaret with P01668.004. The guard trees follow J02503. The positions of the trees are estimates. |
| [Market](views/market.jpg) | Compare the broad road with H12489. Compare the recessed shopfronts, curbs and wires with the [arrival scene](alignment.md). The awnings, sacks, and folded cloth illustrate possible trade. Their locations are conjectural. |
| [Railway bridge](views/bridge.jpg) | Compare A01993C with the two groups of arches. See the [separate crossing assumptions](railway.md). |
| [Touch view](views/touch.jpg) | Check the portrait framing and movement pad. This was Chrome emulation on a desktop. |

## What needs correction

The most serious geographic issue is the difference between the western alignment and the railway remains. The [eastern correction](registration.md) anchors the longer span and stretches the area in between. A nearby span from the same structure provides limited independent evidence. Preserve both fits until a wider set of ground points or a better source resolves the discrepancy.

The [March overlay](aerial.md) also suggests a longer building near the reservoir. Check its walls and the missing hipped roof behind the fountain against another dated view before attributing either building. Trace the partially enclosed civic plots and compare street widths with an independent scale. Some generated courts and gaps are too regular. The spring airfield layout and the position of the northern braced crossing remain uncertain.

## Civic district

Start with the [six comparisons](photographs.md), [landmark evidence](landmarks.md) and [decision log](civic.tsv). On 22 December 2026, all 36 files in the local manifest matched their hashes. The [shared archive](https://drive.google.com/drive/folders/1sTTWJc2myqp8TBR98Oi5e9Tdzke-7rMh) had no files in New contributions. A later museum account of the mosque clarified which wall faces south.

The older west-facing reconstruction put the gabled building behind the mosque. The revised [town plot](../data/town.json) moves the modeled hall center 9.90 m west and 3.30 m south. Its generated envelope changes from 23.17 × 19.71 m to 20.57 × 15.19 m. The visible hall and portico still span 20 × 15 m. The position within the tilted compound remains an estimate. That earlier mosque revision left the other 359 buildings, roads and garden coordinates fixed.

The [palace alignment study](alignment.md) follows. Relative to `6a22ebc`, only the palace and its smaller neighbor changed footprints. The other 358 buildings, roads, garden geometry and walking heights are unchanged. The camera now looks down the main street. Its foreground still misses the observed edges. Keep the cross-street width and second planted patch provisional. Distant terrain extends to 19.2 km, though the garden horizon remains lower than in the photograph.

Read the [Mandate brief](mandate-evidence.md) and [map comparison](mandate-map.md) before extending the date. The street grid persists while specific buildings, the garden and railway change. Keep later material dated separately. The [Drive packet](https://drive.google.com/drive/folders/1swlf3tXBCS4vNDD37U99PBeo_HwiJAiW) contains source pages, readings, comparisons and provenance.

The gardener is one static reconstruction. The [well photograph](evidence.md) informed the pose. The optional wind in **?** is simulated. Keep [documented occupations separate from staged scenes](findings.md). Preserve walking and free flight.

## Verification

The [automated checks](../tools/browser.mjs) launch a production preview. They exercise the approach, walking into the mosque frontage, keyboard and pointer look, ascent and descent, landing, fourteen destinations, display visibility, reduced motion, and touch movement. They check for JavaScript and shader errors. The [sound test](../tools/sound.mjs) checks opt-in, attenuation, suspension and touch controls. The [turn test](browser.md) measures desktop frame intervals. The camera samples do not judge visual fidelity. Review the images after changing geometry or light.

The [geography tests](../tools/test_world.py) check the exported scene against the generator, holdout distances, scale, route and plot constraints, coverage, and elevation. They cannot validate a historical interpretation by themselves. The [decision log](milestone.tsv) records the changes prompted by the checks.

The counter, fence, fountain basin, wire poles, gardener and trunks block walking. The four axial entrances and the circular path are clear. Other exterior collision volumes are simplified. Walkers can pass through some small objects and bridge supports. Free flight can pass through structures. We have not tested a physical phone, lower-end hardware, or browsers outside Chromium.
