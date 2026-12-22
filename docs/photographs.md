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
| Ottoman palace, page 78, undated | Compare the front corners of the projecting wing near x = 253 and 323, the arcade floor near y = 188 and the recessed wing at left on the 437 × 303 print. | The facade fits more closely than the foreground. The sight line crosses the garden. The photograph shows a road flanked by plantings. |

The palace camera uses eight approximate corners of the projection, recessed wing and right wall. The fit assumes a 9.1 m projection width, an upper cornice about 11.6 m above ground, zero roll and a soft distance constraint of 62 m normal to the facade. The depth of the building, the site and the lens remain uncertain. Keep the March path layout until another view resolves the road.

The mosque camera moved with the hall when the entrance changed from west to south. The lens, pitch and roll stayed fixed. The matching dome and minaret therefore test the silhouette. Only other sources can test the direction of the gate.

The street views use estimated architectural dimensions and manually identified features. Those features inform both models and cameras. They cannot independently validate either one. The [March check](../tools/aerial_camera.py) uses the same junction split as the planar overlay.

## Research copies

The [Australian War Memorial](evidence.md) marks both photographs public domain. Their unmodified screen previews in `public/photographs` match the [manifest](../data/manifest.tsv). Three research images stay local. With the archived PDFs and Python dependencies installed, run `python tools/local_photos.py` before `npm run dev`. This reconstructs the March print, crops the page 166 panorama and extracts the embedded palace photograph on page 78. Open `?photo=garden`, `?photo=aerial` and `?photo=palace`. The production album includes only the two Australian images.

Run `node tools/civic.mjs` with Chrome installed to recapture all five pairs and five destinations under `output/civic`. It checks the image dimensions, selection order and camera arrivals. Inspect the images by eye. Keep the three research pairs outside Git and the public build.

## Publishing

The [NUR repository](https://github.com/NegevUrbanResearch/beer-sheva-1917) holds source on `main`. GitHub Pages serves the root of `gh-pages`. To publish a revision, run `npm run test:browser`, inspect `dist` including the image inventory, and sync just its contents into a checkout of `gh-pages`. Keep `.nojekyll` and the third-party notices. Remove superseded hashed assets from that checkout. Check the public page in a fresh browser after deployment.
