# Which garden is on the left of the Serai?

The best fit puts the fountain garden on the **left of photo 5**. The column itself is beyond that edge. A narrow road leads toward the three arches. The sparse rows to its right are consistent with cultivation. The little planted plot beside the low house is separate from both. Crop type and planting dates remain unknown.

![Government palace in the archive and revised viewer](views/pair-palace.jpg)

[Previous comparison](views/serai-before.jpg) · [Street level](views/palace-street.jpg) · [Arcade on foot](views/arcade.jpg) · [Decision log](serai.tsv)

## How the views connect

1. Compare the [garden panorama](views/pair-garden.jpg) at upper right with the [Serai](https://www.loc.gov/resource/ppmsca.13709/?sp=137) at left. In the Serai view, two tall windows flank each side of a raised central doorway. The panorama shows three complete front windows and the edge of the fourth. Compare the toothed parapet, short railing and steps. The [panorama scan](https://www.loc.gov/resource/ppmsca.13709/?sp=134) also shows the enclosure and a horse beside the road. A similar hanging white cloth, tents and the arrangement of the foreground suggest the same occasion. These two exposures share evidence.
2. The [fountain view](views/pair-fountain.jpg) looks back across the same garden. Three foreshortened arches appear at its left edge. Keeping that camera fixed, the revised arcade projects at x = 130, 162 and 192 in the 2,519-pixel exposure. All three were outside the old frame. This sight line informed the choice of orientation. The larger two-storey building beyond the garden remains unidentified.
3. The [portrait](views/pair-portrait.jpg) and [view across the garden](views/pair-garden-mosque.jpg) place a hipped roof with an arcade by the mosque. The [governor's house](https://negev-museum.org.il/אודות/) has a balcony and four pointed front arches. The [gabled building](views/pair-residence.jpg) appears on the other side of the garden. Its occupant remains unknown. The November street image helps place the gables but the terrace and adjoining shops still differ.

## The Gershon Street dossier

| PDF page | What it adds |
| --- | --- |
| [15](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=15) | The 1911 view shows young planting and a fence. Six years of growth separate it from the reconstruction. |
| [27](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=27) | The 1930 plan supports a cut corner by the palace. The paths and the garden center changed in the interim. |
| [32](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=32) | The oblique view is also on [HaAvot p. 37](https://apps.land.gov.il/IturTabotData/nispachim/darom/6054227/12.pdf#page=37). The two captions give 1915–16 and 1917. Count it once and keep the date open. |
| [33](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=33) | The 1 March 1917 exposure anchors the street grid. Market-side transects show a bright strip 17.5 to 20.4 m wide. That strip disappears closer to the palace. Extrapolating it through the junction led to the old orientation. |
| [34](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=34) | The 28 May 1918 overhead, DAPH 2-37-304-1576, separates the palace, a small outbuilding, the garden corner, another planted plot and the low house. Its later date limits what it says about spring. |

![May 1918 enlargement. The palace is immediately left of the garden’s cut corner. The smaller planted plot is below it.](views/serai-may.png)

The [May enlargement](views/serai-may.png) joins the 1,392 × 369 strips from PDF objects 457 and 460, crops (870,210) to (1180,590), rotates 90° counterclockwise and enlarges three times. A similarity transform uses three uncut garden corners and the fountain. Its 0.84 m control RMS measures how well those four points agree. The palace roof center gives local (−425.2, 191.8) m, about 20 m from the old model and 6.2 m from the revision. Dropping each corner in turn gives 5.2 to 7.1 m for the revised palace. Other misses are 0.4 m for the residence, 3.5 m for the low house and 11.6 m for the mosque with all controls. Roof displacement, terrain and picking error matter. These sites helped select the layout.

## Camera and scale

The palace moved from (−439.31, 178.20) to (−427.80, 186.11) m and turned about 90°. Its estimated envelope is 18 × 21 m. The projecting cornice stands about 12.2 m above the base. The garden fence cuts 15 m off each adjoining edge. The original garden rectangle still supplies the survey axes. In [the model](../src/garden.ts), u runs toward the market and v toward the smaller planted plot.

| Test | Result and limitation |
| --- | --- |
| [Earlier camera](alignment.md) | On the 953 × 644 crop the projected fountain base is at x = 1,342.5. The two street edges miss by 36.8 px RMS. |
| Revised Serai fit | Eight facade points give 11.5 px radial RMS at 2,475 × 1,750, excluding the mount. The fountain base projects at x = −342. Four curb marks and two field marks give vertical RMS of 2.7 and 9.5 px. Those edges helped locate the curb and field. Different crops, samples and fit constraints preclude a direct ratio of the old and new errors. |
| Low house | The same front roof corner is 2 px right and 31 px high in the Serai, 15 px right and 15 px high in the panorama. Both images informed the horizontal adjustment. Moving the ground solely to close a vertical gap would assume the lens and facade height are known. |
| [March fit](aerial.md) | The palace roof center at 10 m projects near (820,780). Four road junctions withheld from the aerial camera fit still miss by a median of 5.85 px. They test the camera away from its controls. |
| [Australian Flying Corps B02016](views/pair-mosque-front.jpg) | Eleven mosque points give 6.9 px radial RMS. The minaret tip and dome, omitted from this fit, miss by (−4.4,+3.5) and (+2.7,+0.7) px. Other images informed those modeled heights. |
| [Portrait](https://www.loc.gov/resource/ppmsca.13709/?sp=131) | Nine mosque and court points give 22.8 px radial RMS at 1,776 pixels wide. The residence was outside that fit. The reconstructed balcony projects too far left. The photograph may predate 1917. |

## Planting and flag

In the full scan and each native browser canvas, count pixels at least 19 gray levels darker than a Gaussian blur of radius 12. Use 420 × 95 windows starting at (110,1030), (110,1145), (1850,1150) and (1850,1265). The right windows start lower to keep clear of the tree shadow. Matching pixel windows compare the visible compositions. They cover different ground areas at different depths.

| Image | Left mean | Right mean | Left minus right over nine settings |
| --- | ---: | ---: | ---: |
| LOC 00138u | 26.2% | 12.4% | +5.3 to +20.1 points |
| Browser, `c4f27f8` | 18.1% | 15.9% | −1.4 to +6.7 points |
| Revised browser | 21.5% | 7.6% | +7.0 to +21.1 points |

Vary the blur radius over 6, 12 and 20 px and the threshold over 12, 18 and 24. The revised view recovers the contrast between sides but has less fine dark detail on both. Thin saplings, fence wire, shadows, soil and print grain all contribute. This measure cannot count plants.

The [pole enlargement](views/serai-pole.png) shows a folded shape extending left below the tip near (1479,312). Its visible extent is about 16–18 by 19–22 px, roughly half a metre at the estimated facade scale. The model tip projects near (1486,326). The image does not establish the unfurled size or emblem. A [flag captured at a Beersheba headquarters on 31 October 1917](https://www.awm.gov.au/collection/C135612) was red cotton with a white crescent and five-pointed star. The record does not tie that flag to this pole or season. The model uses a small static fold in muted red and omits the emblem.

## Repeat the checks

With [archived sources](archive.md) and Chrome installed, run these commands from the project root.

```sh
python tools/palace_camera.py
python tools/aerial_camera.py
node tools/civic.mjs
python tools/serai.py
npm run test:browser
node tools/walk.mjs dist output/serai/final-walk --breeze
node tools/walk.mjs --edges
node tools/sound.mjs
```

[The measurement script](../tools/serai.py) projects the stored cameras and accepts additional native palace canvases as arguments. To reproduce the baseline, use the revised civic capture script against `c4f27f8`.

Two GPT-6.3 players independently steered with the keyboard from screenshots of the trial build. One reached the market counter and one circled the basin and exited through the far gate. The final automated route covered 20 stops at 1.68 m above ground. The [turn test](../tools/turn.mjs) alternated five runs per build on an RTX 5070 Ti at 1440 × 900. Both medians were 16.7 ms with 36 draws. Reported triangles fell from 2,630,339 to 2,603,758. This checks one garden turn on one desktop.
