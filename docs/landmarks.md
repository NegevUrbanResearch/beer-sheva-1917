# Landmark models for spring 1917

The photographs establish the silhouettes and some exterior details. The dimensions below are estimates for the [Three.js models](../src/landmarks.ts). The sources do not give surveyed plans or heights. Stone colors, timber finishes, ironwork, and hidden elevations are interpretations.

| Building | Maximum model footprint | Evidence and interpretation |
| --- | --- | --- |
| Great Mosque | 20 × 15 m | [Australian War Memorial P01668.004](https://www.awm.gov.au/collection/C254306) shows three pairs of tall windows with circular openings above them, an entrance arch, a dome on a windowed drum, and a minaret with a balcony. The model estimates the minaret height at 22 m. The November photograph does not establish the position of each tree in spring. The model estimates the depth of the window recesses and the spacing of the balcony supports. The drum has eight windows. The model assumes an octagonal plan. |
| Governor's residence | 18 × 14 m | [J02503](https://www.awm.gov.au/collection/C2942) and the [1917 panorama on page 166](https://www.devletarsivleri.gov.tr/varliklar/dosyalar/eskisiteden/yayinlar/osmanli-arsivi-yayinlar/OSMANLI%20BELGELER%C4%B0NDE%20FILISTIN.pdf#page=166) show a gabled building with three upper windows and a terrace beside the garden. The model identifies it provisionally as the [governor's residence](https://negev-museum.org.il/אודות/). The museum describes four pointed arches across the front, round side arches, a balcony, and an exterior stair. The model places solid bays under the ends of the terrace, assumes two round arches per side and omits the stair because the photographs do not establish its position. |
| Government palace | 17 × 17 m | The [palace photograph on page 78](https://www.devletarsivleri.gov.tr/varliklar/dosyalar/eskisiteden/yayinlar/osmanli-arsivi-yayinlar/OSMANLI%20BELGELER%C4%B0NDE%20FILISTIN.pdf#page=78) shows three arches below a projecting upper floor, a recessed side bay, a sloping roof, and a pole. The model estimates the depth of the projection, the tree position, shutter pattern and rear windows. The [street comparison](alignment.md) supports the revised position. The right wing remains an inference. |
| Passenger station | 24 × 10 m | The [station photograph on page 172](https://www.devletarsivleri.gov.tr/varliklar/dosyalar/eskisiteden/yayinlar/osmanli-arsivi-yayinlar/OSMANLI%20BELGELER%C4%B0NDE%20FILISTIN.pdf#page=172) shows a masonry gable, round openings, and projecting eaves. The train obscures the lower wall. The positions and number of doors along the platform are estimates. |

## Civic district details

[Elan Galper’s account](https://ine-museum.org.il/wp-content/uploads/2019/06/great-mosque-7.10.2015-1.pdf#page=4), pp. 3–5, describes a south gate with paired marble columns on each side and a small door set into the main one. The central pair of windows to its left has a blind lower section behind the mihrab. The dome had a plaster finish. The account mentions an imperial seal above the entrance. The [gate model](views/gate.jpg) leaves its panel blank because the sources do not resolve the design.

Four arches face the enclosed court. Galper describes two Quran classrooms with a separate rear entrance and a room for ablution opposite the portico. The [Blender model](../tools/annex.py) represents these rooms by three doorways in one solid range. Its rear door, window spacing, paving and [dimensions](../data/annex.json) are estimates. The court and rooms add 11.8 × 15 m east of the hall and portico. The rooms occupy the outer 5.8 m. The reference to a western room does not settle how to divide this footprint, so no room has an assigned use in the viewer.

The modeled gate faces about 10.5° east of grid south. The direction follows the tilted site on the sheet. The hall occupies the western part of the compound in this interpretation. Changing that placement did not change the registration controls, road centerlines or terrain elevations. The bearing is approximate.

The [gardener](views/garden.jpg) is a reconstruction of a possible activity. A person bending over a [well in Matson 06871](https://www.loc.gov/pictures/collection/matpc/item/2019698248/) informed the pose and clothing. The person, garden work, hoe and colors are invented. The four simulated sources of wind move in the listener’s stereo field as the camera turns. The sound has no historical recording behind it.

The [garden fountain](views/fountain.jpg) follows [the column and basin in the American Colony album](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00136v.jpg). People nearby suggest a cornice around 2.2 m above the path. The model reaches 6.58 m including the finial. Four matching faces, taps, stone profiles, basin radius of 2.6 m, water level, roundel, metalwork and colors are reconstructions. Its center follows the intersection of the March paths. The [later Allenby memorials](mandate-evidence.md) belong to other dates.

The [cloth seller](views/cloth.jpg) holds a striped textile over a timber counter. The [generator](../tools/cloth.py) builds the stock, figure, table and textile in one mesh. Three shape keys move the fringe, turn the head and lift a forearm with the held edge. The [historical notes](walk.md) distinguish evidence about trades from the choice of shop and costume.

## Rebuild the four Blender assets

Use Blender 5.3 from the repository root. The viewer loads the committed exports directly. Each contains a single mesh with vertex colors. The annex also carries a masonry attribute for the stone shader.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/annex.py
blender --background --factory-startup --python-exit-code 1 --python tools/gardener.py
blender --background --factory-startup --python-exit-code 1 --python tools/fountain.py
blender --background --factory-startup --python-exit-code 1 --python tools/cloth.py
```

## Garden and materials

The [March aerial](aerial.md) shows a compound near the residence. The low walls in J02503 and the garden panorama suggest a boundary. The model estimates its footprint, openings and 1.85 m wall height. The circular path and axes follow the aerial. I used the view on page 166 to keep planting low enough to see across those paths. The perimeter posts, edging, foliage, street wear and footprints of the beds are reconstructions. J02503 supports the tree guards along a street, but their spacing and the identification with the garden’s southeast edge are estimates.

The model uses individual wedge-shaped stones for arch surrounds. The mortar joints, weathering, roof seams, and turned balusters are reconstructions. The photographs do not resolve these details.

The [archive notes](evidence.md) give the local filenames and dating limits. The date on the 1917 panorama applies to that image alone.

Each building faces local +Z. The model reduces width and depth independently to fit a smaller parcel. The collision rectangle includes the porches and excludes roof overhangs. The buildings have no accessible interiors.
