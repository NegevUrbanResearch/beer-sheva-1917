# Landmark models for spring 1917

The photographs establish the silhouettes and some exterior details. The dimensions below are estimates for the [Three.js models](../src/landmarks.ts). The sources do not give surveyed plans or heights. Stone colors, timber finishes, ironwork, and hidden elevations are interpretations.

| Building | Maximum model footprint | Evidence and interpretation |
| --- | --- | --- |
| Great Mosque | 20 × 15 m | [Australian War Memorial P01668.004](https://www.awm.gov.au/collection/C254306) shows three pairs of tall windows with circular openings above them, an entrance arch, a dome on a windowed drum, and a minaret with a balcony. The model estimates the minaret height at 22 m. The November photograph does not establish the position of each tree in spring. The model estimates the depth of the window recesses and the spacing of the balcony supports. The drum has eight sides in this reconstruction. |
| Governor's residence | 18 × 14 m | [J02503](https://www.awm.gov.au/collection/C2942) and the [1917 panorama on page 166](https://www.devletarsivleri.gov.tr/varliklar/dosyalar/eskisiteden/yayinlar/osmanli-arsivi-yayinlar/OSMANLI%20BELGELER%C4%B0NDE%20FILISTIN.pdf#page=166) show a gabled building with three upper windows and a terrace beside the garden. The model identifies it provisionally as the [governor's residence](https://negev-museum.org.il/אודות/). The museum describes four pointed arches across the front, round side arches, a balcony, and an exterior stair. The model assumes two round arches per side and omits the stair because the photographs do not establish its position. |
| Government palace | 13 × 17 m | The [palace photograph on page 78](https://www.devletarsivleri.gov.tr/varliklar/dosyalar/eskisiteden/yayinlar/osmanli-arsivi-yayinlar/OSMANLI%20BELGELER%C4%B0NDE%20FILISTIN.pdf#page=78) shows three arches below a projecting upper floor, a recessed side bay, a sloping roof, and a pole. The model repeats the visible window style on the rear wall. |
| Passenger station | 24 × 10 m | The [station photograph on page 172](https://www.devletarsivleri.gov.tr/varliklar/dosyalar/eskisiteden/yayinlar/osmanli-arsivi-yayinlar/OSMANLI%20BELGELER%C4%B0NDE%20FILISTIN.pdf#page=172) shows a masonry gable, round openings, and projecting eaves. The train obscures the lower wall. The positions and number of doors along the platform are estimates. |

### Civic district details

The low building at the right of P01668.004 has two tall window openings and a darker recess. The [Blender script](../tools/annex.py) builds it as a separate range on the mosque's right, with a recessed timber door, iron grilles, dressed stone and a flat roof. Its [dimensions and offset](../data/annex.json), use in spring, depth and connection to the mosque remain uncertain. The collision test and contact shading share the same plan. To regenerate the exported GLB, run `blender --background --factory-startup --python-exit-code 1 --python tools/annex.py` with Blender 5.3. The viewer loads the committed export directly.

The [March aerial](aerial.md) shows a compound near the residence. The low walls in J02503 and the garden panorama suggest a boundary. The model estimates its footprint, openings and 1.85 m wall height. The circular path and axes follow the aerial. I used the view on page 166 to keep planting low enough to see across those paths. The perimeter posts, edging, foliage, street wear and footprints of the beds are reconstructions. J02503 supports the tree guards along a street, but their spacing and the identification with the garden’s southeast edge are estimates.

The model uses individual wedge-shaped stones for arch surrounds. The mortar joints, weathering, roof seams, and turned balusters are reconstructions. The photographs do not resolve these details.

The [archive notes](evidence.md) give the local filenames and dating limits. The date on the 1917 panorama applies to that image alone.

Each building faces local +Z. The model reduces width and depth independently to fit a smaller parcel. The collision rectangle includes the porches and excludes roof overhangs. The buildings have no accessible interiors.
