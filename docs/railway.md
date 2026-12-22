# Railway reconstruction

The track follows the mapped polylines in `world.json`. The reconstruction uses a [1.05 m military railway gauge](https://www.tassignon.be/trains/PDF/Amis%20des%20Wagons-Lits%202024%2007%20Newsletter%20N%2022.pdf#page=13). The map does not resolve switch blades or sleeper spacing.

## Stone viaducts

The [heritage inventory](https://makom.hamoreshet.org.il/landmark/the-turkish-railway-bridge-over-nahal-beer-sheva/) describes 190 m of yellow dressed stone with five semicircular arches in the northern section and fifteen in the southern section. The model divides that length equally among the twenty bays. The two groups occupy the [mapped gaps in the embankment](registration.md). Their placement remains an inference.

[Australian War Memorial photograph A01993C](https://www.awm.gov.au/collection/C1004000) shows a run of arches, a low deck edge and an earth approach. The model estimates the pier widths, masonry courses and arch clearance.

## Separate northern crossing

[Photograph H12284](https://www.awm.gov.au/collection/C325576) shows cross-braced supports and a flat deck. Its location and relevance to spring 1917 remain uncertain. The model uses that form provisionally for the separate crossing farther north.

## Walking elevations

The model sets the ballast at 9.6 m on the braced crossing and 4.6 m on both viaducts, relative to the terrain datum. These estimates keep the decks above the reconstructed channel banks. The approach fills descend at 1.8% until they meet the ordinary track bed. Walkers approaching at track height stay on the deck. Walkers below it follow the terrain. The height function does not test collisions with individual piers or railings.
