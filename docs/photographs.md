# Compare the civic district with photographs

Select **Photos** in the local viewer. The [published version](https://negevurbanresearch.github.io/beer-sheva-1917/?photo=mosque) still shows the earlier reconstruction. The left image is archival. The viewer draws the right image from the current town model. Small screens stack the two images. **Fly from here** starts at the estimated position and direction with a wider field of view for exploration. Escape returns to where you were.

The [camera records](../data/cameras.json) give local XYZ in metres, YXZ yaw, pitch and roll in radians and vertical field of view in degrees. Positions use the vertical datum of the [terrain grid](geography.md). The archive and render share the native aspect ratio. The viewing window extends 14 pixels below each Australian War Memorial photograph to accommodate the original credit strip.

## What to compare

| Photograph | How to check the fit | Where it falls short |
| --- | --- | --- |
| [Mosque, November 1917](https://www.awm.gov.au/collection/C254306) | The photo is 640 pixels wide. The front cornice runs from about (200,171) to (390,174). Compare the dome near (239,116) and tower tip near (304,24). | The camera and lens are estimates. The minaret offset uses this image. The apparent length of the side wall differs. The south-facing gate places the residence outside the frame. The background roofline and foreground tree rows still differ. No post-battle ambulances appear in spring. |
| [Main street, 8 November 1917](https://www.awm.gov.au/collection/C2942) | Compare gable peaks near (262,164) and (363,164) and the line of tree guards. | The two-storey building may be the residence. The garden boundary, nearby buildings, terrace and vegetation differ. |
| Ottoman panorama, page 166 | Use the gabled building and the circular path in the garden. | The estimated lens fits the gable better than the garden corners. The distant hills appear much higher in the photograph. |
| [Aerial, 1 March 1917](aerial.md) | Run `python tools/aerial_camera.py` to repeat the fit on the elevation grid. The 13 junctions include two beside the garden with three times the residual weight. | Four reserved junctions missed by a median 5.85 pixels and a maximum 9.63 on the 1371 × 928 print. The image constrains sight lines more reliably than flight height. The blocks and fields remain too sparse. |
| [Government palace](alignment.md), undated | On the 953 × 644 print compare the projecting bay between x = 514 and 655. Follow both planted edges to the left. | The street now runs toward the arcade. Its modeled edges still miss by 37 pixels RMS. The neighboring roof now clears the palace. The base appears too low. |
| [Garden fountain](https://cdn.loc.gov/service/pnp/ppmsca/13700/13709/00136v.jpg), undated | Look along the main path. The palace and mosque stand on opposite sides of the column. | The gateway is offset, the background building is missing and the photograph shows a gathering. |

The [palace study](alignment.md) compares four combinations of building plan and site. Run `python tools/palace_camera.py` for the transects and fitted cameras. The [fountain view](views/fountain.jpg) offers a separate sight line through the same garden.

The mosque camera moved with the hall when the entrance changed from west to south. The lens, pitch and roll stayed fixed. The matching dome and minaret therefore test the silhouette. Only other sources can test the direction of the gate.

The street views use estimated architectural dimensions and manually identified features. Those features inform both models and cameras. They cannot independently validate either one. The [March check](../tools/aerial_camera.py) uses the same junction split as the planar overlay.

## Research copies

The [Australian War Memorial](evidence.md) marks both photographs public domain. Their unmodified screen previews in `public/photographs` match the [manifest](../data/manifest.tsv). Four additional comparisons stay local. With the archived PDFs and JPEGs and Python dependencies installed, run `python tools/local_photos.py` before `npm run dev`. This reconstructs the March print, crops the page 166 panorama and copies the palace and fountain JPEGs. Open `?photo=garden`, `?photo=aerial`, `?photo=palace` and `?photo=fountain`. The production album includes only the two Australian images.

Run `node tools/civic.mjs` with Chrome installed to recapture all six pairs and seven destinations under `output/civic`. It checks the image dimensions, selection order and camera arrivals. Inspect the images by eye. Keep the four research pairs outside Git and the public build.

## Publishing

The [NUR repository](https://github.com/NegevUrbanResearch/beer-sheva-1917) holds source on `main`. GitHub Pages serves the root of `gh-pages`. To publish a revision, run `npm run test:browser`, inspect `dist` including the image inventory, and sync just its contents into a checkout of `gh-pages`. Keep `.nojekyll` and the third-party notices. Remove superseded hashed assets from that checkout. Check the public page in a fresh browser after deployment.
