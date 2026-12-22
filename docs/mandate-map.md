# What changed in Beer Sheva between 1917 and 1948?

The central streets kept their pattern around the civic garden. The built-up area extended toward the railway. A reconstruction can reuse the central street alignments as a starting point. Copying late Mandate buildings into the 1917 scene would put houses on ground that appears open in March 1917.

## Evidence from 24 block positions

The comparison follows four columns of blocks southeast along the grid, starting beside the garden. Rows A through F run southwest from the railway side. The garden sits beside E1. Each cell counts once if the source shows at least one building in it. A partly built cell counts the same as a full one.

| Sample | June 1917 sheet | Survey of Palestine sheets published in 1930 | Aerial labeled 1948 |
| --- | ---: | ---: | ---: |
| Railway side, rows A through C | 5 of 12 | 11 of 12 clear, one uncertain | 12 of 12 |
| Central streets, rows D through F | 12 of 12 | 12 of 12 | 12 of 12 |

The seven differences are A1 through A4, B1, B4, and C4. On the [1 March 1917 photograph, page 33](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=33), the isolated pair of compounds at B2 and B3 helps identify the gaps on either side. The [June sheet](https://commons.wikimedia.org/wiki/File:Beersheba_1917.JPG) shows the same pair. The [1945 aerial, frame 5093, page 39](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=39) already shows rows of blocks beyond them. The [1948 photograph, page 40](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=40) shows the garden paths, the streets along the garden and the longer rows of buildings. The dossier credits Gradus and Stern, 1979, for the 1948 date. It gives no flight day.

The [two plans on page 27](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=27) show smaller buildings and yards within blocks. The feature at the edge of A3 reaches the approximate A4 boundary. The table leaves A4 unresolved. The publication year alone cannot date every mark on a revised sheet.

## How much confidence to place in the count

The [retrospective map on page 28](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=28) distinguishes construction through 1918, in 1919 through 1935, and in 1936 through 1948. Six of the seven differences show only the two later patterns. A1 includes some construction by 1918. That date range includes the months after March 1917. The diagram also shows later additions inside central blocks such as D1 and F2. A count of occupied blocks misses those changes.

Row A is hardest to match because it extends beyond the continuous streets on the early sheet. Excluding that whole row leaves three differences in eight railway-side positions, B1, B4, and C4. All three show building outlines on the Survey of Palestine plans. This sensitivity check tests the comparison at the edge. The sample is too small and too local to estimate a citywide growth percentage.

Another site shows how much a single block could change. The [HaAvot dossier, pages 37 through 41](https://apps.land.gov.il/IturTabotData/nispachim/darom/6054227/12.pdf#page=37) follows the block around 31 HaAvot. The authors identify partial construction in 1917, a nearly complete block in August 1938 and a built-up block in 1945. [Page 33](https://apps.land.gov.il/IturTabotData/nispachim/darom/6054227/12.pdf#page=33) flags a discrepancy between the 1935 plan and photographs at the entrance.

## Inspect the comparison

Run `python tools/mandate_map.py` in the project root with the [archived inputs](../data/manifest.tsv) and [Python dependencies](../requirements.txt). The [script](../tools/mandate_map.py) writes five comparison panels, the labeled March photograph and `cells.csv` under `.scratch/mandate-map/comparison/`. It tabulates manual readings. A 1 means a visible building or, in the last column, construction marked through 1918. A 0 means no such mark was identified. A question mark records uncertainty.

The panels use the garden, street directions and typical block spacing to align the sources. The orange line separates the two samples. Panel 2 joins the two scans at their printed borders. The [existing March projection](aerial.md) places cell labels on the oblique photograph. Four check crossings on that photograph missed by up to 12.3 pixels. Errors beyond those crossings are unknown. The panels support comparisons by block only. They cannot establish exact wall positions, building survival, occupancy, or street widths.
