# Build the geography of Beer Sheva in spring 1917

## Current State Summary

The user approved implementation after reviewing the research. The local repository on `main` starts with research commit `a5db4f1`. There is no application, build system, or running server. Start in this same folder so the local archive is available.

## Decisions Made

- Depict a representative day in spring 1917. Include civilian activity and the Ottoman wartime presence. Keep the October battle and its aftermath out of the scene.
- Begin with first-person walking and free flight. Add horseback riding when the environment is convincing on foot.
- Establish real-scale geography across the town and its surroundings before refining one district. The Old City gets the most detail. Exploration is the purpose. There are no missions.

## Immediate Next Steps

1. Read the [GIS procedure](archive.md) and [source notes](evidence.md). Check the local files against the [manifest](../data/manifest.tsv). Inspect `archives/survey.jpg` and the aerial photographs together.
2. Establish a reproducible map alignment. Record control points, independent checks, errors in metres, and gaps. Preserve the original files. Continue looking for better scans alongside implementation.
3. Build a runnable browser prototype with the street grid, terrain, rail corridor, crossings, wells, aerodrome, and approaches where evidence permits. Keep provisional geometry identifiable. Start with walking and free flight.
4. Test navigation in the browser at street level and from above. Save representative views, report alignment limits, and document how to run the result. Use those views to choose the first detailed district.

## Deferred Items

The mosque and civic garden are the leading candidates for detailed work. The precise route, engine, and outer boundary remain open. See [browser options](browser.md) and [the proposed walk](findings.md).

## Important Context

Follow the project instructions and pstack poteto-mode. Use GPT-6.3 subagents as needed for independent work. The user has approved the three decisions above. Begin implementation without repeating the initial research discussion.

## Architecture Overview

Keep the historical data separate from rendered geometry. Record how map coordinates become local metres so the scene can follow a revised alignment.

## Files Modified

The approval update covers the project README, findings, browser notes, and this handoff. The GIS layers and archive remain unchanged.

## Assumptions Made

A simple browser scene is the proposed way to inspect the first alignment. No visual fidelity target has been approved for that initial pass.

## Critical Files

The local `archives` folder contains 21 indexed downloads outside Git. The [preservation layer](../data/preservation.geojson) and [landmark layer](../data/landmarks.geojson) contain modern points. Neither supplies historical building footprints. Copernicus elevations include modern structures. The town sheet groups some buildings together.

## Potential Gotchas

The two bridge designs need separate identification. The October B.6 map is a catalogue lead. The historical grid has yet to be aligned. Record what is documented, inferred, or unknown before assigning detail.
