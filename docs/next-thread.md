# Next session · Phone review

On `feat/photo-loader`, shared photo links show the same bilingual NUR loading screen as the homepage. After all three eras load, the comparison opens without the walkthrough or opening flight. Desktop and emulated phone checks passed for `?photo=palace`.

Holding a movement control keeps the player moving across years, and the crossfade shortens with speed. Physical phone testing remains open. Every push to `main` publishes the viewer through [GitHub Actions](../.github/workflows/pages.yml). Get explicit approval before pushing. The photo pilot still awaits approval.

### Viewer review kickoff

```text
Review the local homepage and ?photo=palace on feat/photo-loader with me. Check the loading screen and the first year switch after leaving the photo.
```

## 1917 photo collaboration status

Planning is complete. Implementation has not started. The existing viewer has 33 comparisons across spring 1917, around 1930 and early 1948. The [plan](photo-collaboration.md) is the current direction. `Today` remains deferred.

## Important context

The owner wants agents to interpret the photographs first. The owner then draws directly on the scans, corrects object links and tries a different camera. Keep agent observations, owner corrections and model changes distinct. The trial covers the civic garden, Main Street and nearby blocks.

## Immediate next steps

Wait for the owner to explicitly start development. Then read the [project instructions](../AGENTS.md), [roadmap](roadmap.md), [handoff](handoff.md) and [pilot plan](photo-collaboration.md). Capture the existing garden views before implementing the first approved unit. Stop for actual joint review before changing the reconstruction.

### Photo pilot kickoff

Use this prompt when ready to begin development.

```text
Start the local photo collaboration pilot in docs/photo-collaboration.md. Begin with P1 and P2, then bring them together in P3 for our joint review of the 1917 garden and surrounding blocks. Let agents propose a few useful tags and cross-photo matches first. I want to draw corrections and try camera changes myself. Keep proposals reversible. Stop for our review before changing saved cameras, geometry or street life. No push, publication or deployment.
```

## Architecture overview

Reuse the current renderer and overlay. Keep working annotations and camera alternatives local and separate from visitor data.

## Critical files

Start with [the album](../src/album.ts), [photo projection](../src/main.ts#L61), [camera records](../data/cameras.json) and [image analysis](../tools/photo_diff.py). The plan links the scans and the other tools.

## Files modified

This planning pass adds the pilot plan and updates the roadmap, handoff and this prompt. The detailed research guides remain in the original checkout under `output/gershon/` and `output/well-review/`.

## Decisions made

Cross-photo links belong in the first usable review. Physical accuracy comes before additional street life. Keep work focused on differences that change the visible fade or our interpretation of a place.

## Assumptions made

A local shared review using files that agents can read should be enough to test the workflow. The precise controls, storage and performance thresholds are proposals to evaluate during the pilot.

## Potential gotchas

The two arbors may be confused across angles. The album’s `residence` view centres on the gabled house. A darker block may contain walls, shadows or vegetation as well as roofs. Check the date of each photograph independently of its viewer era.
