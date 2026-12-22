# Compare the civic district with photographs

Select **Photos** in the [viewer](https://negevurbanresearch.github.io/beer-sheva-1917/?photo=mosque). Select a detail or use **+** to zoom both views. Drag either view or use the arrow keys to pan. The magnification button resets both images. The left image is archival. The viewer draws the right image from the current town model. Small screens stack the two images. **Fly from here** starts at the estimated position and direction with a wider field of view for exploration. Escape returns to where you were.

The [camera records](../data/cameras.json) give local XYZ in metres, YXZ yaw, pitch and roll in radians and vertical field of view in degrees. Positions use the vertical datum of the [terrain grid](geography.md). The archive and render share the native aspect ratio. The viewing window extends below the exposure to allow for each original caption or credit strip.

## What to compare

| Photograph | How to check the fit | Where it falls short |
| --- | --- | --- |
| [Mosque, November 1917](https://www.awm.gov.au/collection/C254306) | The photo is 640 pixels wide. The front cornice runs from about (200,171) to (390,174). Compare the dome near (239,116) and tower tip near (304,24). | The camera and lens are estimates. The minaret offset uses this image. The apparent length of the side wall differs. The south-facing gate places the residence outside the frame. The background roofline and foreground tree rows still differ. No post-battle ambulances appear in spring. |
| [Main street, 8 November 1917](https://www.awm.gov.au/collection/C2942) | Compare gable peaks near (262,164) and (363,164) and the line of tree guards. | The two-storey building may be the residence. The garden boundary, nearby buildings, terrace and vegetation differ. |
| [Garden panorama](https://www.loc.gov/resource/ppmsca.13709/?sp=134) | Use the gabled building and the circular path in the garden. | The estimated lens fits the gable better than the garden corners. The distant hills appear much higher in the photograph. |
| [Aerial, 1 March 1917](aerial.md) | Run `python tools/aerial_camera.py` to repeat the fit on the elevation grid. The 13 junctions include two beside the garden with three times the residual weight. | Four reserved junctions missed by a median 5.85 pixels and a maximum 9.63 on the 1371 × 928 print. The image constrains sight lines more reliably than flight height. The blocks and fields remain too sparse. |
| [Government palace](alignment.md), undated | On the earlier 953 × 644 crop compare the projecting bay between x = 514 and 655. Follow both planted edges to the left. | The street now runs toward the arcade. Its modeled edges still miss by 37 pixels RMS. The neighboring roof now clears the palace. The base appears too low. |
| [Garden fountain](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00136v.jpg), undated | Look along the main path. The palace and mosque stand on opposite sides of the column. | The gateway is offset, the background building is missing and the photograph shows a gathering. |
| [Mosque across the garden](https://www.loc.gov/resource/ppmsca.13709/?sp=136) | Compare the corner posts, minaret and court roof. | The second building has a different roof in the reconstruction. |
| [Market street](https://www.awm.gov.au/collection/C330709) | Look uphill toward the palace, with the low curb to the left. | The street and date follow the catalogue. The viewpoint and shop spacing are estimates. |
| [Railway bridge](https://www.awm.gov.au/collection/C1004000) | Five pier centers set the camera. | The bank differs. The photo dates to March 1919. |

The [palace study](alignment.md) compares four combinations of building plan and site. Run `python tools/palace_camera.py` for the transects and fitted cameras. The [fountain view](views/fountain.jpg) offers a separate sight line through the same garden.

The mosque camera moved with the hall when the entrance changed from west to south. The lens, pitch and roll stayed fixed. The matching dome and minaret therefore test the silhouette. Only other sources can test the direction of the gate.

The street views use estimated architectural dimensions and manually identified features. Those features inform both models and cameras. They cannot independently validate either one. The [March check](../tools/aerial_camera.py) uses the same junction split as the planar overlay.

## Image sources

The [Library of Congress album](https://www.loc.gov/pictures/item/2007675298/) lists no known restrictions on publication. Four comparisons use the complete TIFF scans in lossless WebP at their original resolution. The palace image includes the mount. The March aerial joins both full-resolution strips from [page 33 of the conservation dossier](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=33). The four Australian War Memorial photographs use the available 640-pixel downloads. See the [manifest](../data/manifest.tsv) and each photograph’s archive link.

With the archived files in place, run `python tools/local_photos.py` to reproduce the four WebP images and the aerial PNG. The script checks decoded pixels against the inputs. Run `node tools/civic.mjs` with Chrome installed to recapture all nine pairs and seven destinations under `output/civic`. Inspect framing, dates and mismatches by eye.

## Publishing

The [NUR repository](https://github.com/NegevUrbanResearch/beer-sheva-1917) holds source on `main`. GitHub Pages serves the root of `gh-pages`. To publish a revision, run `npm run test:browser`, inspect `dist` including the image inventory, and sync just its contents into a checkout of `gh-pages`. Keep `.nojekyll` and the third-party notices. Remove superseded hashed assets from that checkout. Check the public page in a fresh browser after deployment.
