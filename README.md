# Beer Sheva in spring 1917

[Published prototype](https://negevurbanresearch.github.io/beer-sheva-1917/) · [Published photographs](https://negevurbanresearch.github.io/beer-sheva-1917/?photo=mosque)

The [civic district revision](docs/handoff.md) shown below is local. Start the viewer locally to see the south gate, mosque court, garden and government buildings. Under **Places**, choose [Palace street view](docs/views/palace-street.jpg) or [Garden fountain](docs/views/fountain.jpg). Read the [palace alignment study](docs/alignment.md) and [comparison through 1948](docs/mandate-evidence.md). The walk stays in spring 1917.

Explore Ottoman Beer Sheva on foot or in free flight. The browser opens above the railway, descends toward the Great Mosque, and leaves you free to follow the streets or cross the wadi.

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
| Walk or fly | WASD. Hold Shift to move faster. |
| Look around | Drag, use the arrow keys, or double-click for mouse look. Escape releases the pointer. |
| Change mode | Press F or select **Walk** or **Fly**. |
| Change altitude | Press E to rise or Q to descend in flight. |
| Compare photographs | Open **Photos**, use the arrows and select **Fly from here**. |
| Jump to a landmark | Open **Places**. Select **Above the Old City** for an overview. |
| Hear wind near the garden | Open **?** and enable simulated wind. Sound starts off. |
| Hide or restore the display | Press H. |
| Use a touchscreen | Move with the left pad. Drag the scene to look and use the arrows to change height. |

Start moving to skip the approach. The viewer also respects reduced motion. Use **?** for controls and sources.

The label beside the map shows the historical location and [a nearby modern street](docs/streets.md) in English and Hebrew. The [photo notes](docs/photographs.md) explain how to reproduce the camera checks and enable four extra local archive comparisons.

## What the prototype represents

The 4 km by 4 km navigable area covers the town and the traced approaches. The [March aerial](docs/aerial.md) and [survey reproduced in June](docs/registration.md) guide the streets, railway, gardens, crossings, and occupied ground. The [landmarks](docs/landmarks.md) have individual exterior models. Other buildings approximate the massing within mapped plots.

The [gardener by the circular path](docs/views/garden.jpg) is a static, imagined figure. The wind is a spatial audio simulation. The streets still lack pedestrians and moving vehicles. The colors, weather, planting and surface wear are reconstructions.

The [registration report](docs/registration.md) explains the 9.6 m root mean square error at two civic checks and the much larger uncertainty east of town. The [terrain procedure](docs/geography.md) explains how modern elevation data informs the ground. Modern streets and buildings do not supply the historical layout.

## Verify or revise

- Run `npm run build` for a static build in `dist`. Serve it with `npm run preview`.
- Run `npm run test:browser` with Chrome installed. It builds the viewer, exercises navigation, and saves screenshots under `output/views`.
- After building, run `node tools/sound.mjs` to check the audio controls and `node tools/turn.mjs` to [measure a turn in the garden](docs/browser.md).
- [Install the Python dependencies and rebuild the map](docs/geography.md). Run `npm test` for the geographic checks and TypeScript.
- Read the [handoff and screenshots](docs/handoff.md), [decision log](docs/milestone.tsv), and [browser notes](docs/browser.md).
- Review the [archive and reuse terms](docs/archive.md), [manifest](data/manifest.tsv), [original evidence](docs/evidence.md), and [additional spring evidence](docs/spring.md). The full archive stays outside Git. The public build includes two public-domain previews.
