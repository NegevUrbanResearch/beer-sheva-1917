# Photo collaboration and reconstruction plan

**Planning only.** The first deliverable is a local research mode for the existing viewer. We will try it together on the 1917 civic garden and its neighbouring blocks. No implementation, camera changes, scene edits or release have been approved yet. [Next session](next-thread.md) · [Current project state](handoff.md)

**What success looks like.** Fade a photograph away at normal viewing size. The street keeps its width, a balcony stays over its doorway and the same trees frame the road. Step away from the photograph and the courtyard still makes sense from around the corner. That second view is part of the test.

## Order of work

The proposed PR labels below are local planning references. The first two changes can start independently from the same verified `main` in separate worktrees. Land P1 before P2, then integrate them in P3. Keep each change independently testable. Review interactions with the project owner before merging. Follow [the project workflow](../AGENTS.md) for branching and verification.

| Order | Deliverable | Depends on | Evidence for the next step |
| --- | --- | --- | --- |
| P1 | Agents and the owner can exchange marks and follow one object through several photographs. | Existing scans and camera records | An edited match survives a round trip between an agent and the viewer. |
| P2 | The owner can try another camera position and lens without changing a saved view. | Existing overlay and renderer | A reversible comparison of two framings from the same scan. |
| P3 | Try both in one garden session, including the aerial block comparison. | P1 and P2 | The owner can challenge an interpretation, try a frame and hand the result back to an agent. |
| Joint decision | Review the evidence, friction and proposed physical corrections together. | The actual session | Choose what to refine in the tool and what to reconstruct first. Stop here for that decision. |

Can we distinguish two arbors, decide what might be missing from a block or tell a camera error from a misplaced wall? A well-supported unresolved choice is useful if we can say what would settle it.

## The garden session

Start with the [elevated garden view](../public/photographs/LOC-13709-00135u.webp). Let the agent read the unmarked scan before showing the model. Then compare the following views. The identifiers are the viewer’s [camera records](../data/cameras.json). Dates belong to photographs. An era selects the model we are comparing.

| Question | Views to open | What to examine together |
| --- | --- | --- |
| Are there two arbors? | `garden`, [`garden-mosque`](../public/photographs/LOC-13709-00137u.webp) and [`fountain`](../public/photographs/LOC-13709-00136u.webp) | In the elevated photograph, look below the gabled house and behind the fountain near the far fence. Both have radial frames. In the view towards the mosque, leaves cover a frame with horizontal rings. Compare paths, fence corners, gate and fountain to identify which frame we see. Keep the two candidates separate. |
| How does the house meet the street? | `garden`, [`residence`](../public/photographs/J02503.jpg) of 8 November 1917 and [`main-street`](../public/photographs/LOC-matpc-03788v.jpg) of 1932 in the 1930 model | The middle upper arch may reach the balcony floor. The [model](../src/landmarks.ts#L717) gives all three the same sill. Trace the sill and balustrade, gable ends, adjoining low roof, setback, kerb and tree guards. Check the later garden frame separately for continuity. |
| Why do the blocks look too empty? | [`aerial`, 1 March 1917](../public/photographs/march.png), [the survey](town.md), `garden` and [`palace`](../public/photographs/LOC-13709-00138u.webp) | Find the circular garden path near the lower centre. Start with the block just beyond it and the next to the right in the image. Use street crossings to identify the same parcels in plan. Include a relatively open plot for comparison. |

**Each tag represents a sighting.** For example, the left frame and the far frame in `garden` are two candidates. The vine-covered frame in `garden-mosque` is a third sighting with two possible matches. Selecting a match should show the supporting evidence, the other candidate’s location and what would change our minds. Keep confidence in the sighting separate from confidence in the match.

An owner might circle the leaves and write, “I can see rings above the vines. Check the frame behind the fountain.” The agent should reopen that exact region, compare the path and fence in both views, and return with the two crops side by side. If the match changes, all three original sightings remain available.

**For the blocks**, first distinguish roofed rooms and sheds, enclosing walls, open yards, paths, planted areas and unreadable shadows. Compare only the common visible area. Correct roof displacement in an oblique view before interpreting a roof edge as a foundation. Report approximate roof coverage, street frontage occupied by buildings or walls, and the arrangement of open spaces. Use ranges when boundaries are uncertain. A similar building count can conceal missing wings or a broken street wall. Show the original, proposed outlines and the same view of the model together.

## How we work together

1. **Agent first.** Inspect the original at full resolution. Describe what is visible, then consult other photographs, plans and the model. For a consequential ambiguity, a second independent reading can help. Agent vision suggests identities and shapes. Measurements test them.
2. **Select only useful marks.** Start with a block, façade or row of trees. Split it into parts only when that changes a decision. A tag should help locate, measure, identify, date or correct something. No completeness target.
3. **Review together.** Present the best current reading, the strongest alternative and a short question directly on the relevant image. The owner can draw, comment, reject an outline, relink an object or adjust the framing. Routine extraction and calculation stay with agents.
4. **Return the result.** An agent reads the saved edits, reruns only the affected comparisons, and shows what changed, what held in another view and what is still uncertain. Preserve the original reading and the owner’s correction. Iterate on the tool when a real review exposes a limitation.
5. **Stop when the decision is clear.** Give a single building or residual at most two attempts or 15 minutes, whichever comes first. Park unresolved items in one line in [Known Open Items](handoff.md#known-open-items). No subagents for details under 30 pixels. Skip fine discrepancies that cannot affect the fade, a route, scale or historical meaning. Keep research tied to the active area.

## How to check a proposed correction

| What moves during the fade? | First test |
| --- | --- |
| Most of the scene shifts together | Check scan borders, crop, rotation, caption strip and camera aim. Zooming the inspection view must move both layers together. |
| Near and distant features shift differently | Compare camera position, height, field of view and terrain. Try moving the camera while keeping one feature the same apparent size. |
| Roads align but one building moves | Check the base, corners, setback, roof height and occlusion from a different direction. |
| The outer wall aligns but the openings move | Straighten that face. Measure opening widths, spacing, arch rise, sills and recesses. Distinguish stone edges from shadow and inner openings from outer reveals. |
| Blocks are too open | Check missing wings, small roofs, courtyard walls and cultivation. Compare shadow and vegetation before adding a building. |

Fit each camera against well-distributed landmarks outside the disputed feature. Reserve several independent landmarks at different depths for checking the result. Record which controls came from the model or another fitted photo. Use the actual crop and effective field of view. A physical focal length in millimetres needs a known film or sensor dimension. Use measured lengths on the correct plane to convert proportions to metres.

The current estimates put the two Main Street cameras about **3.4 m apart horizontally**, while the garden view is about **98 m** from the 1917 street camera. Use the larger change of angle to test depth. Check that features survived between dates before pairing them. A repeated exposure adds no second sightline. The 1938 Kluger photograph, for example, appears in two eras.

Compare proposed and saved cameras on the same imagery with the geometry fixed. Later, test physical changes with the camera fixed. Finish with the fade, an independent angle and a short walk. Preserve genuine changes between eras. Never bend a building or warp the photograph to improve a single frame.

## Proposed development checklist

Use the existing renderer, world data and photo controls. Keep the research interface local and opt-in. The visitor experience stays unchanged. The following checks apply when development is approved. No timings or trial results are claimed yet.

### P1. Annotate and link photographs

- [ ] **Scope.** From `main`, use a dedicated research entry and annotation modules, local exchange files and focused tests. Read the [album](../src/album.ts) and [camera catalogue](../data/cameras.json). Leave shared projection changes to P2 and final integration to P3.
- [ ] **Inspect.** Show the unmarked scan first. Support synchronized zoom, pan, opacity and a choice of original, enhanced contrast, outlines and current render. Let the reviewer hide all marks or filter by object or review status. Preserve original pixels under every layer.
- [ ] **Annotate.** Offer points, lines, polygons and rough freehand marks with anchored comments. Both agent and owner can propose, correct, confirm, reject or undo a reading. Use text and symbols alongside colour. A correction should take a gesture and a short note.
- [ ] **Link.** Selecting an object reveals its sightings across dates, crops, possible matches, reason for each match, candidate location on the map and any model counterpart. Support missing objects, competing claims, splitting a mistaken match and linking it again. Show “unknown” where appropriate.
- [ ] **Exchange.** Propose a versioned local file, readable by agents and the viewer. Give a physical object a stable identity. Store each sighting separately with source ID and revision, date, original pixel dimensions, coordinates from top left, author, note, certainty and revision history. Keep camera proposals separate. Preserve human edits when importing another agent pass. Flag conflicts and changed crops. Keep private working data outside `public/` and Git. One shared local review is enough for the pilot.
- [ ] **Verify.** Test coordinate round trips, caption exclusion, zoom, resize, undo, conflicting edits and two candidates for one sighting. In the viewer, correct a proposed arbor outline, follow it to a second photograph, unlink it, reload and let an agent recover the correction and the alternatives. No hand transcription. Apply the performance check below.

### P2. Adjust a camera without losing the original

- [ ] **Scope.** From `main`, work in the projection and camera controls around [main.ts](../src/main.ts#L61), a separate camera module and focused tests. Use the existing photo IDs. Test independently on the street view. Leave the saved catalogue and world data untouched.
- [ ] **Frame.** Keep inspection zoom distinct from lens changes. With the photograph fixed, drag to aim the render. Move the viewpoint on the map or adjust height. Offer a horizon guide for roll and one field-of-view control. Allow a selected subject to retain its apparent size as the camera moves nearer or farther. Keep exact values and fine adjustments optional.
- [ ] **Compare.** Lock accepted settings, undo, reset, alternate between the saved pose and a candidate, and reopen the candidate by photo and era. Pin corresponding landmarks on the photo and render. Show which independent landmarks improved or worsened. Free movement in the viewer remains available after leaving review.
- [ ] **Verify.** Test pose round trips, projection at different aspect ratios and restoration on exit. Try two plausible framings of the gabled house. Hold its size while moving the camera, compare the nearer fence and distant roofline, then restore the original exactly. Confirm no catalogue or scene file changed. Apply the performance check below.

### P3. Try the tool together in the 1917 garden

- [ ] **Scope.** After P1 and P2, integrate the research entry with [the album](../src/album.ts), the two modules and [browser checks](../tools/browser.mjs). Use the existing diagnostics below. Include local review instructions and a small agent-prepared set of observations. Keep the full town, new GPU installations and permanent reconstruction edits out of this trial.
- [ ] **Prepare.** Save the original garden fade, street and aerial views. Include a provisional match for the vine-covered arbor, the disputed upper opening and a marked block where the model looks too open. Provide a reason, a comparison and a question for each.
- [ ] **Together.** The owner opens the evidence, challenges a link or outline, adjusts the camera and compares a block. The agent reads the saved changes and returns a revised interpretation in context. Ask which control helped and where a task took unnecessary effort. Choose the smallest useful refinement.
- [ ] **Verify.** Confirm marks stay on the source as the camera moves. Saved links, alternatives and the candidate camera survive reopening. Switching eras preserves source dates and never silently promotes a candidate. Check Hebrew RTL and English, mouse and touch, and the clean public viewer with research mode off. Apply the performance check below.
- [ ] **Stop for joint review.** Record what the owner accepted, disputed or deferred, and which changes affect cameras, buildings or the tool. A simulated browser test cannot replace this session. Only then select the first physical edit.

**Performance and regressions for each PR.** Record the `main` baseline before coding. Repeat on the candidate with the same machine, browser, viewport and warm garden scene. Compare the 95th percentile of input-to-next-paint time over the same 30 pan gestures using browser performance traces. Proposed review threshold for the normal viewer is an increase greater than the larger of 10 ms or 20% of baseline. Check the new drawing and framing gestures separately for visible lag. Use [the era-switch probe](../tools/eras.mjs) to flag any additional live WebGL resources after repeated close and reopen cycles. Run `npm test` and `npm run test:browser` during implementation. Inspect the actual fades and compare saved camera captures. Record device limits honestly.

## Existing tools and evidence

| Use | Starting point | Limitation |
| --- | --- | --- |
| Show the same frame through zoom and pan | [Album](../src/album.ts), [projection](../src/main.ts#L61), [browser check](../tools/browser.mjs#L331) | Display alignment tests the screen rectangle. It cannot validate the historical viewpoint. |
| Inspect a disputed area | [Capture](../tools/photo_capture.mjs), [analysis](../tools/photo_diff.py), [before and after](../tools/photo_report.py) | Native tiles, 50% blends, edges, line angles and spacing help explain a difference. Stone joints can resemble openings. |
| Isolate roofs, walls and vegetation | [Structural, semantic and depth captures](../src/capture_passes.ts) | These describe the model. Historical imagery requires its own interpretation. |
| Locate street corners and parcels | [Terrain-aware aerial fit](../tools/aerial_camera.py), [plan registration](../tools/mandate_plan.py) | Separate ground contacts from roof edges. Preserve the [regional registration uncertainty](registration.md). |
| Measure a wall or locate a shared point | [Façade rectification](../tools/facade_rectify.py), [two-view triangulation](../tools/epipolar.py) | Check the assumed plane, sightline separation and disagreement between rays. A small image error can still leave depth uncertain. |
| Suggest masks, depth or perspective | [Optional GPU tools](../tools/gpu_vision.py) | Evaluate only if an actual review question warrants them. No GPU prerequisite. |

Useful precedents include [Smapshot’s paired landmarks](https://talks.osgeo.org/foss4g-2022-academic-track/talk/YXFEWL/), [UrbanHistory4D’s linked historic views](https://www.hci.uni-wuerzburg.de/demos/uh4d/), [single-view measurement](https://www.robots.ox.ac.uk/~lav/Papers/criminisi_etal_ijcv2000/criminisi_etal_ijcv2000.html) and [architecture from several photographs](https://www2.eecs.berkeley.edu/Pubs/TechRpts/1996/5357.html).

## After the pilot

If repeated reviews show a need, consider fitting only unlocked camera settings to owner-approved points, displaying the possible match line in another view, or adding dimension guides on a straightened wall. Try each idea against the same garden question. A general geometry editor, simultaneous online editing and town-wide tagging are outside the pilot.

1. **Physical reconstruction first.** Revisit only consequential camera errors. Work through terrain, street and plot boundaries, block coverage, building form, openings, then trees, walls, kerbs and ground wear. Check a second view and walk through the result. Preserve documented, inferred and conjectural details separately.
2. **Next area.** Try Gershon 1, the animal market, the Muslim cemetery and wells. The [conservation drawings, pp. 79–83](https://storage.nadlancenter.co.il/media/Storage/19566.pdf#page=79) suggest a 29.12 m frontage with nine bays, paired doors and a side shelter. Resolve the neighbouring parcel before changing the 45 m model plot. Distinguish the roadside traders, the enclosed market and the watering sites. Compare [the 1938 Kluger view](https://commons.wikimedia.org/wiki/File:D813-108.jpg) with the later well photograph before moving a shaft.
3. **Continue by area and era.** Complete priority Ottoman streets, civic grounds and railway, then revisit infill, changed uses, gardens, roads and landmarks around 1930 and in early 1948 before May. Borrow evidence across periods only for features that persisted. Keep the present era labels until a separate decision. The modern era remains deferred.
4. **Street life follows the spatial work.** The preferred story is a representative late Ottoman market day before the conquest, with arrivals before dawn, livestock trading, watering and visits to shops, cafés and officials. A 1912 Wednesday account and [changing market days](https://files.ybz.org.il/periodicals/Cathedra/77/Article_77.2.pdf#page=17) leave the exact 1917 weekday open. Around 1930, show a smaller drought-affected market alongside the new khan. For the later town, [Abu Ghalyoun’s recollections](https://www.abughalyoun.com/سوق-البدو-في-بئر-السبع/) suggest Thursday trading, overnight yards, women trading textiles and Awda’s falafel stall. Vary people, work, goods and routes by period. Exact daily staging remains creative interpretation.

The detailed local research guides live at `output/gershon/reading-guide.md` and `output/well-review/reading-guide.md` in the original checkout. They cover source dates, population, trade, the preservation survey, photographic duplicates, additional archives and uncertainty. They are ignored by Git. A fresh worktree can use the linked project scans and [Mandate evidence](mandate-evidence.md) directly.
