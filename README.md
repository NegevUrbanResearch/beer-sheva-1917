# Beer Sheva in spring 1917

[Published prototype](https://negevurbanresearch.github.io/beer-sheva-1917/) · [Published photographs](https://negevurbanresearch.github.io/beer-sheva-1917/?photo=mosque)

The [published viewer](https://negevurbanresearch.github.io/beer-sheva-1917/?photo=palace) has nine comparisons. The local build has sixteen. [Walk from the mosque to the market](docs/walk.md) or open **Photos** and compare [the revised palace and garden](docs/serai.md). Zoom with **+** and drag to pan the photograph and town together.

Explore Ottoman Beer Sheva on foot, on horseback, or in flight. The local viewer opens above the railway and descends toward the Great Mosque. Only spring 1917 is available on the timeline.

![The Great Mosque and young street trees in the browser prototype](docs/views/mosque.jpg)

## Run locally

Use Node.js with npm and a WebGL 2 browser. The tested setup used Node 25.1 and Chrome on Windows.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. The generated terrain and scene are in Git. You can run the viewer without Python, Blender, or the research archive.

| Action | Control |
| --- | --- |
| Walk, ride, or fly | WASD. Hold Shift to move faster. |
| Look around | Drag, use the arrow keys, or double-click for mouse look. Escape releases the pointer. |
| Change mode | Press R to mount or dismount. Press F to fly or land on foot. Use **Walk** for narrow gates. |
| Change altitude | Press E to rise or Q to descend in flight. |
| Compare photographs | Open [**Photos**](docs/views/overlay.jpg). Adjust the opacity or open the title for the caption and archive link. Use **Explore from here**, Escape, or WASD to fly from the photograph. Close with × to return to your previous view. |
| Visit a landmark | Select the small map or press M to open [**Town Map & Places**](docs/views/map.jpg). Select a pin or a card to fly there. |
| Find the train | Select the locomotive on the map or choose [**Follow train**](docs/views/follow.jpg). Drag to orbit. Use WASD, Escape, or **Stop following** to leave. |
| Hear wind near the garden | Open **?** and enable simulated wind. Sound starts off. |
| Hide or restore the display | Press H. |
| Use a touchscreen | Move with the left pad. Drag the scene to look and use the arrows to change height. |

Start moving to skip the approach. The viewer also respects reduced motion. Use **?** for controls and sources.

## Walk to the market

Walk up to the mosque gate, then turn around. Cross toward the [garden entrance](docs/views/entrance.jpg) with two pale posts. The dots on the small map mark openings in the fence. Follow the path to the basin and take the southwest path toward the palace. Follow the cut corner to the right and approach the arches. Retrace your steps to the junction. Look down the [broad street](docs/views/market-turn.jpg) and look left at the first [row of shops](docs/views/shops.jpg). Walk up to the striped cloth and watch the seller check its edge.

The label beside the map shows the historical location and [a nearby modern street](docs/streets.md) in English and Hebrew. The [photo notes](docs/photographs.md) explain how to reproduce the camera checks and identify each photograph.

## What the prototype represents

The 4 km by 4 km navigable area covers the town and the traced approaches. The [March aerial](docs/aerial.md) and [survey reproduced in June](docs/registration.md) guide the streets, railway, gardens, crossings, and occupied ground. The [landmarks](docs/landmarks.md) have individual exterior models. Other buildings approximate the massing within mapped plots.

The [gardener](docs/views/garden.jpg), [cloth seller](docs/views/cloth.jpg), and pedestrians illustrate possible activities. The train follows the surveyed railway and stops on a reconstructed [station loop](docs/views/station.jpg). The timetable is imagined. Reduced motion freezes these animations and skips camera flights. Colors, weather, planting, and surface wear are reconstructions.

The [registration report](docs/registration.md) explains the 9.6 m root mean square error at two civic checks and the much larger uncertainty east of town. The [terrain procedure](docs/geography.md) explains how modern elevation data informs the ground. Modern streets and buildings do not supply the historical layout.

## Verify or revise

- Run `npm run build` for a static build in `dist`. Serve it with `npm run preview`.
- Run `npm run test:browser` with Chrome installed. It builds the viewer, exercises navigation, and saves screenshots under `output/views`.
- Run `node tools/walk.mjs --breeze` for the continuous walk and cloth movement. Run `node tools/walk.mjs --edges` to test an angled approach to a gatepost and the basin.
- After building, run `node tools/sound.mjs` to check the audio controls and `node tools/turn.mjs` to [measure a turn in the garden](docs/browser.md).
- [Install the Python dependencies and rebuild the map](docs/geography.md). Run `npm test` for the geographic checks and TypeScript.
- Read the [handoff and screenshots](docs/handoff.md), [decision log](docs/milestone.tsv), and [browser notes](docs/browser.md).
- Review the [archive and reuse terms](docs/archive.md), [manifest](data/manifest.tsv), [original evidence](docs/evidence.md), and [additional spring evidence](docs/spring.md). The full archive stays outside Git. Run `python tools/photo_diff.py` to check the [live comparisons](docs/handoff.md). Use `node tools/civic.mjs` and `python tools/serai.py` to measure the palace scene.
