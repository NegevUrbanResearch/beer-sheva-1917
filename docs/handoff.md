# Current State & Handoff

Entry points: [AGENTS.md](../AGENTS.md) (guardrails & thread-stop rules) · [roadmap.md](roadmap.md) (active milestones) · [next-thread.md](next-thread.md) (ready-to-paste kickoff prompt).

## Current State Summary

Phase 4B is complete locally on `codex/spring-1917`. Open `?era=1948` for the 1947 memorial garden before the British withdrawal in May 1948. Choose **Map** and **Bedouin market square** to see the weekly market. Turn on **Town sounds** to hear nearby activity. The timeline also offers Spring 1917 and 1930. Today stays disabled.

Early 1948 has 522 building records, 65 roads, a separate police compound, 17 Places, seven comparisons and 106 people. See the [local 4B-2 gallery](../output/4b2-final/index.html) and [verification notes](../output/4b2-final/verification.md).

The 1930 town retains 345 building records, 40 roads, 15 Places, six photo comparisons, 78 people, a parked lorry and opt-in sound. The railway stays closed in both Mandate eras.

Spring 1917 retains its 4 km square terrain, 34 roads, 16 scans, running train, 54 people, nine market displays, loaded donkey, and five field recordings. The mosque faces south. The Serai retains the 15 m garden cut based on the May 1918 aerial. The Governor's Residence and the gabled house across the garden are separate buildings.

The [published viewer](https://negevurbanresearch.github.io/beer-sheva-1917/) remains at the earlier nine-photo build. Keep all work local unless the user approves publishing.

## Immediate Next Steps

Stop at Phase 4B. Phase 4C (Today) remains deferred. Use the [next-thread prompt](next-thread.md) for a local review. Preserve the prior evidence folders and `output/4b2-final/`. Do not push, publish or deploy without approval.

## Important Context

The survey controls the main line. The 200 m east-west registration gap remains.

### Milestone 4B-2 evidence

- **Visual corrections after `1abee93`.** The [flock](../output/4b2-final/life/flock.png) has tapered necks and leg shafts that end inside the fleece. The [Blender mesh check](../output/4b2-audit/cuffs.log) found zero intersections with the sides of all four cuffs. See [nine angles](../output/4b2-audit/sheep-angles.jpg). The [saloon](../output/4b2-final/life/saloon.png) has a continuous rear quarter, rear handles on flat door skin and slim, flat center pillars. The [wheel-level view](../output/4b2-final/life/saloon-tires.png) shows the floorpan. Both axles and the exhaust run under the body. Blender 5.3 rebuilt both models. The [four SHA-256 hashes](../output/4b2-audit/hashes.txt) match the scripts with LF line endings and the exported GLBs.
- **Memorial.** The rear limestone pattern shifts 8 cm to clear the [date inscription](../output/4b2-final/life/memorial-back.png). The courses wrap around both sides at the same scale in meters. Compare [all four faces](../output/4b2-audit/final/faces.png) and the [garden return](../output/4b2-final/walk/garden-return.jpg). The front capture is unchanged.
- **Audit checks.** All four hooves and all four tires touch the ground plane in the exported models. The [terrain check](../output/4b2-final/life/contacts.json) measured the 72 sheep hooves within 0.078 mm of the ground and all ten vehicle tires within floating-point precision. The [fresh comparisons](../output/4b2-audit/parity.txt) match every structural image, overlay and score in 16 Spring 1917, six 1930 and seven 1948 views. Normal renders differed by one channel level at six pixels in the 1917 garden and three in 1930 Allenby. The 1948 comparison allows activity changes against 4B-1.
- **Market day.** Compare the [undated oblique and the square](../output/4b2-final/market-comparison.png). The photograph suggests small groups around animals and shelters beside cultivated plots. The model has 45 people at the square, 12 displays, six awnings, seven pack donkeys and 18 sheep. Attendance, positions and clothing are inferred. The scan has no supplied reuse license and stays outside the viewer.
- **Across town.** Eight people occupy the police compound and its approaches. Ten visitors use the four garden paths. The other 43 people are at the khan, mosque, Main Street, Market Street, infill blocks and wells. The [wardrobe](../output/4b2-final/wardrobe/presets.json) includes a service cap, khaki uniforms and traders in cloaks. Only suited visitors sit. Jug carriers use the idle pose.
- **Vehicles and sound.** A generic 1940s saloon stands on Main Street. A timber-sided lorry of an older design stands on the paved market approach. Both are parked. See the [CC0 models and recording credits](../public/THIRD_PARTY.txt). Opt in for market voices at the square, khan and Main Street, sparrows in the garden and hoofbeats in Ride. The railway remains closed, with no train audio or controls.
- **Visible changes since 4B-1.** Both faces of the memorial now show limestone courses. Dust softens the paved shoulders. Tegart has framed windows, corbels, a curb along the front plinth, downpipes, benches and steps. These finishes and the activity change normal renders only. All seven structural views, overlays and scores match `output/4b1-final/1948`. The [activity masks](../output/4b2-final/1948/) show the differences.
- **Earlier eras.** The [file comparison](../output/4b2-audit/parity.txt) confirms all eight bundle hashes are unchanged. The baselines are `output/phase3b-listening` for Spring 1917 and `output/4a2-final/1930` for 1930.
- **Runtime checks.** The [life check](../output/4b2-audit/life.log) tests 73 courtyard gates, routes at intervals up to 20 cm, arm poses, frustum culling and the 140 m cutoff. The lowest shoe in each sampled pose, all 100 hooves and all ten tires are within 1 mm of the terrain. The [20-stop walk](../output/4b2-final/walk/walk.json) covers both garden gates, the police perimeter and court, and the khan. At 1440 × 900 and 390 × 844 touch emulation, [12 live switches and 10 fixture switches](../output/4b2-audit/eras.log) per viewport left no outgoing layer buffers, vertex arrays, uploaded textures, connected audio nodes or open contexts. A separate [garbage collection check](../output/4b2-final/audio-release.log) found zero surviving tracked audio nodes, contexts or decoded buffers after each live era at both sizes. Five textures, three framebuffers and twelve programs belong to the renderer.

### Milestone 4B-1 evidence

Open the [local gallery](../output/4b1-final/index.html) for the 17 destinations, street walks, aligned photographs and desktop and touch captures. [Verification notes](../output/4b1-final/verification.md) link to the raw evidence. The [credits](../public/THIRD_PARTY.txt) record source paths, dates, rights and hashes.

- **Town.** `data/eras/1948.json` changes a fresh copy of the 1930 town. It adds 205 inferred building records, including courtyard compounds, and extends streets toward the former railway. The [grid check](../output/4b1-final/registration/blocks.json) counts 518 non-railway building centers in 89 cells of 68 × 69 m. Partly occupied blocks count once. The four railway records and the separate fort are excluded. The aerials guide the spread of buildings. Individual lots, roofs and paving limits are inferred.
- **Police station.** The 1942 quadrangle spans 50 × 51 m around local (−445, 195). An arched gate opens into the main court. Lower wings enclose a second yard. The oblique guides the two-storey frontage and opposing bastions. Their modeled heights including coping are 14.4 and 11.7 m. The [district overlay](../output/4b1-final/registration/vertical-district.jpg) shows four points read from the scan within 1.67–3.12 m of the quadrangle perimeter.
- **Garden.** The 1947 account in נאמנגב 13, p. 12 describes the inscribed stone, raised platform, four paths and two gates. Its photograph dates to 1949. The stitched aerial guides the rounded enclosure around the inherited garden center at (−377, 189). Six scan points lie 2.15–6.83 m from the modeled wall. Paths, vegetation, curbs and shadows obscure the precise boundary. The market square near (122, 335) remains clear. The closed yard retains the stone dock and rubble.
- **Registration.** `python tools/late_mandate.py` crops the first 90 rows of the south scan and keeps columns 24–1529 of the north scan before feature extraction. SIFT and RANSAC found 4,237 inliers in 4,264 matches. Median pair separation was 0.12 px. The local axes are ITM east minus 180200 and 572400 minus ITM north. The vertical fit uses 21 street junctions. Four withheld junctions differ by 2.48–3.59 m. These checks use shared town streets. The southern extension depends on the overlap. A separate six-patch roof check caught a one-block error in the wide aerial that street spacing alone missed.
- **Cameras.** Compare [six solved poses](../output/4b1-final/registration/poses.json) with `data/cameras.json`. The oblique checks reach 17.24 px at the police station view and 22.10 px in the civic view. The date of the wide flight remains uncertain. Frame 5093 appears marked 26 April 1945. The print on p. 40 is labeled 1948 and shares imagery with the stitch. Neither establishes a pre-May flight. The seventh comparison reuses Kluger's 1 August 1938 market camera.
- **Photo checks.** All seven views have blends, overlays and native-pixel Chamfer scores. The police crop measures 3.46 px. The stitched grid measures 5.97 px and the garden 21.97 px. The wide and 5093 town crops measure 8.49 and 5.70 px. Their full frames measure 158.76 and 122.93 px, including margins and countryside. The structural pass omits planting and surface detail. These scores measure edge alignment and cannot verify dates or heights.
- **Regression checks.** All eight earlier bundle hashes and all 22 earlier structural images, overlays and score files match. The normal captures also had zero changed pixels. See [file comparisons](../output/4b1-final/parity.txt). Each of 1440 × 900 desktop and 390 × 844 touch emulation passed 12 live switches and 10 fixture switches. Only renderer-owned handles persisted across switches. No outgoing scene geometry, layer textures or audio objects remained. The 20 walk stops cover both gates, the platform, the police perimeter, passage, court and khan.

To reproduce 4B-1, run the registration tool with the local archive present, check its poses, then run `npm run generate`, `python tools/mandate_blocks.py`, `npm run build` and `node tools/thumbnails.mjs 1948`. Rebuild to include thumbnails. Set `BR7_OUTPUT` to the evidence directory for browser captures. Run `npm test`, `npm run test:browser`, `node tools/eras.mjs` and `node tools/walk.mjs --1948`. Run `python tools/photo_diff.py --era YEAR --out DIRECTORY/YEAR` for each era. This run used `--baseline output/phase3b-listening` for 1917 and `--baseline output/4a2-final/1930 --activity` for 1930. The registration and grid scripts write to `output/4b1-final/registration/`.

### Milestone 4A-2 evidence

Open the [local gallery](../output/4a2-final/index.html) or enter `?era=1930`. In **Map**, choose **Market khan** for the street frontage or **Inside the khan** for the canopy. Turn on **Town sounds** to hear the market or ride to the wells for hoofbeats.

**Street life.** The [1930 scene](../data/eras/1930.json) places 23 people at the khan, 18 on Market Street and nine in Allenby Garden. The mosque, civic quarter and railway-side blocks each have eight. Four more approach the wells. The 78 figures share the CC0 human rig and five clips. The two seated customers wear suits. The long skirts can cross the boots in the unused seated pose. Exact colors, garment patterns, identities, routes and market density are illustrative.

**Market.** Nine street displays and 22 khan displays share one mesh. The shop bays have recessed shelves and timber fanlights. The yard includes a balance, produce baskets, ceramic jars, sacks, crates and carpets. The [Matson market photograph](https://www.loc.gov/item/2019710779/) of 18 January 1940 guided the dark drapery and balance. The scene borrows those details from a later market day. The model uses no post-1942 fortress or 1947 garden imagery.

**Lorry.** The period models checked had unsuitable or unverifiable licenses. [The Blender generator](../tools/lorry.py) builds an original CC0 late-1920s commercial lorry. Its dimensions are 5.41 × 2.28 × 2.42 m. The make, color and location are conjectural. The [credits](../public/THIRD_PARTY.txt) give the build command, sources, rights and hashes. The six tire contacts lie on one plane beside the khan. Tests check the road boundary, pedestrian clearance, building footprints and exported mesh in the viewer.

**Sound.** Six market sources, one garden source and Ride share three existing CC0 recordings. Sound starts off. The 1930 viewer hides train controls and loads no train, steam or whistle. The former station is quiet. Chrome verified mute, movement and disposal at 1440 × 900 and in 390 × 844 touch emulation. Each size completed ten live switches and ten fixture switches. No outgoing scene buffers, vertex arrays, uploaded textures or audio objects remained. The renderer shared five textures, three framebuffers and twelve programs.

**Geometry and comparisons.** The goods yard has irregular rubble and scrub. Stone courses cover the existing dock face between its supports. The courses and rubble use the ground-detail layer, which the structural pass omits. The crowd, lorry, displays and shelf contents use the activity layer. All six structural PNGs, overlays and score files match `output/4a1b-final/1930` byte for byte. All 16 Spring sets match `output/phase3b-listening`. The four Spring bundle hashes are unchanged. Only two garden-mosque pixels and three fountain pixels varied in the final Spring normal captures, each by one channel level. See [the comparison report](../output/4a2-final/parity.txt).

**Checks.** Generation, 1930 thumbnails, production build, both npm suites, standalone era switching, sound, both life and wardrobe runs, the eight-stop khan walk and both photo runs passed. The 1930 life check probes 24 courtyard gates. It checks routes at intervals of at most 20 cm and tests for outstretched arms and ground contact in sampled poses. The lowest shoe and all tire contacts are within 1 mm of the road. Culling keeps the 140 m limit. All 22 visible actors moved at the khan approach and none moved at the remote test point. See [the verification notes](../output/4a2-final/verification.md).

### Milestone 4A-1b evidence

Open [the local gallery](../output/4a1b-final/index.html) or start the viewer at `?era=1930&photo=allenby`. The six camera folders under `output/4a1b-final/1930` contain renders, blends, edge overlays and native-pixel Chamfer scores. The gallery also links the desktop and touch views, the ridge underside, the goods yard and eight facade details.

**Dates and fit.** The Yad Ben-Zvi record dates the bust to 1923–1930. Its cap, shoulder line, basin and column guided the model and camera. The upper photograph on p. 12 of Na’amanegev 13 shows mature trees and traces of edging. The 1932 Main Street scan shows three rails. The later garden layout played no part. The Matson 02906 left stereo view (about 1920–1933) aligns the minaret and civic skyline. The approach road is provisional. Matson 06870 and 06871 date to 1898–1914. LOC 2019710779 dates to 18 January 1940. None of those three is a 1930 camera.

**Market.** The obliques on pp. 36 and 38 of `archives/19566.pdf` show the Hebron road in the late 1930s and the enclosure in 1938. The road junction, khan and adjoining blocks guided the fits against the existing Kluger view. The foreground pens, fields and additional buildings differ. Page 35 shows tracks and no khan despite the date in the table. It did not override the registered plans. The HaAvot 31 dossier, pp. 33 and 39–40, does not resolve opening details for 1930.

**Construction.** The final value in each 1930 plot record selects an inferred round, lintelled or plain facade. The evidence supports a mix of forms. Individual shutters, courses and roof edges are estimates. The two warehouses use the former goods alignment. The apron, grading, access track in local metres and low stone edge are inferred. The shelter now has overlapping roof boards and a continuous ridge beam.

**Checks.** The bust and column measure 3.29 px mean symmetric edge distance, the civic roofs 2.13 px and the khan in the 1938 enclosure view 5.69 px. The Hebron road foreground measures 78.79 px and remains a poor match. The metric includes activity and vegetation in the scans that the structural pass omits. Compare the same crop across runs. The Main Street fence changed from 11.35 to 10.78 px and the boulevard from 8.11 to 8.12 px.

All 16 Spring structural images, overlays and score files match `output/phase3b-listening` byte for byte. On the final capture six garden pixels and three fountain pixels varied by one channel level. The other 14 normal views match exactly. Build, tests, the eight-stop walk and repeated live and fixture switches passed at 1440×900 and in 390×844 touch emulation. No previous layer buffers, vertex arrays, uploaded textures or audio nodes remained. The renderer reused five textures, three framebuffers and twelve programs.

### Milestone 4A-1 evidence

**Plans.** Compare pages 24–28 of `archives/19566.pdf`. Pages 26–27 show the market compound on the 1928 tax map and 1930 Survey of Palestine plan. Page 28 groups 1919–35 together. A1 may include work from before 1919. A4 remains uncertain. Pages 31–33 of `archives/6054227.pdf` do not resolve the earlier HaAvot entrance, so the model omits later additions there.

**Registration.** `tools/mandate_plan.py` fits each plan to ten street crossings with OpenCV affine RANSAC. The three withheld crossings miss by 1.44–3.93 m in 1928 and 2.29–4.71 m in 1930. One 1930 control misses by 7.41 m. The overlays in `output/4a1-final/plans` show streets, new footprints, and withheld crossings. In `data/eras/1930.json`, each plot lists form, deskewed 1930 pixel coordinates, width and depth in metres, and quarter turns. The generator converts centres to local metres (ITM east minus 180200, 572400 minus ITM north). The tax map checks occupancy. Individual walls, roof forms, tree positions, the canopy, and the bust likeness are estimates.

**Town.** The model adds 35 plots, including A1–A3, B1, B4, C4, and the market compound at B5. Walk through the arched shops to reach the timber shelter. Allenby Garden has larger trees and a reconstruction of Melnikov’s 1923 bust on the Ottoman column. The Serai flag is gone. The 1927 closure leaves a bare rail bed, station shell, two warehouses, water tower, and viaduct. The exact warehouse identities are provisional. The old track paths still supply survey coordinates. The viewer omits rails, sleepers, sidings, workshops, hangars, and the train.

**Comparisons.** The 1932 Matson Main Street view and Kluger’s 1 August 1938 aerial have their own dates in the album. Both postdate the model. Use the plans to date construction. See `public/THIRD_PARTY.txt` for sources, rights, and checksums. Compare `fit` and `1930` under `output/4a1-final`. Mean symmetric edge distances in native pixels fell from 9.51 to 8.11 along Main Street, 8.51 to 7.51 at the khan, and 9.53 to 8.37 across the central grid. The full aerial rose from 40.46 to 43.09. The 1938 foreground shows additional structures and a busy market.

**Checks.** See `output/4a1-final` for build, test, browser, walks, life, sound, and comparison logs. All 16 Spring structural images, overlays, and score files match the listening baseline byte for byte. Fifteen normal views match exactly. Six garden pixels differ by one channel level, within the existing tolerance. The eight-stop khan walk enters and exits at walking height. Desktop Chrome (1440×900) and touch emulation (390×844) each ran ten live switches and ten fixture switches. No previous scene buffers, vertex arrays, uploaded textures, or audio nodes remained. The renderer reused five textures, three framebuffers, and twelve programs.

### Phase 3B evidence

**Listening revision.** The speaker loads five mono MP3s on demand, 630,201 bytes total. Modern recordings of a Gaza market in 2016, a horse, house sparrows and steam trains suggest period activities. The garden has no wind loop. It falls silent between calls. [Credits](../public/THIRD_PARTY.txt) link the CC0 and CC BY 4.0 source pages and HQ MP3s. Save each original as `archives/sounds/<id>.mp3` and run `python tools/recordings.py` with NumPy and FFmpeg to verify hashes and rebuild the clips.

**Mosque and court.** In photo 11 a porter crosses the foreground. A person with a jug waits farther along Palace Lane. The conversation at the entrance remains. The life check covers the route and the crowd count stays at 54. Against `output/phase3b-final`, only mosque-front, fountain and palace changed beyond a single color level. All 16 structural PNGs, overlays and scores match. See `output/sounds/people.log` and `output/phase3b-listening`.

**People and props.** [1917.json](../data/eras/1917.json) assigns 22 rigged figures to Market Street, 12 to the civic district, 10 to the railway and 7 to the wells, orchard and side streets. The cloth seller, gardener and seated coach driver bring those counts to 23, 14, 10 and 7. The first two retain their task animations. The driver sits still. Nine displays share one mesh. The donkey and horses flick their ears and tails. Ride keeps its existing ears, reins and mane.

**Photographs.** LOC 13709-00132 shows contrasting robes, fezzes and headcloths. Frames 00135 and 00138 guide spacing in the garden and near the Serai. Frame 00142 shows groups at the station. Frame 00151 shows a ceremonial arrival, so that comparison still hides everyday activity. AWM H12489 (30 October 1917) shows the open market roadway and shop bays. AWM P01668.004 (November 1917) shows the mosque frontage after capture. These are references for scale and dress. They do not document a spring census, stall inventory, exact colors, identities, routes or sounds. All seven scans already have cameras. The carriage follows LOC 13709-00139.

**Assets.** [Source links and hashes](../public/THIRD_PARTY.txt) identify the CC0 originals. Save the human ZIP as `archives/animated-human.zip` and the two animal GLBs under `archives/equids/`. Run Blender 5.3 twice with `-b --factory-startup --disable-autoexec --python-exit-code 1 -P` followed by `tools/normalize_human.py` or `tools/normalize_equids.py`. The latter uses `tools/carriage.py`. Dressed humans have 2,712–2,946 triangles, each harnessed horse 3,278 and the loaded donkey 3,212. Covered body faces are omitted. The sash and vest share the torso surface. Arm, ankle and torso weights move sleeves, hems and headcloths. The 12 outfits share the same five clips.

**Checks.** Both npm suites passed. Chrome also passed the breeze, edges and town walks, life, wardrobe, sound and exploration checks. At 1440 × 900 and emulated 390 × 844, five round trips per viewport to a train-free fixture and a further empty album check retained no old scene textures, buffers or vertex arrays. Switching during audio decoding closed the old context without starting late sources. After opt-in, 1917 used eight sources and panners sharing five buffers with 13,948,800 decoded sample bytes. The fixture kept only Ride with 515,520 bytes. Sound starts off. The speaker and Help checkbox control the same graph. Arrival mutes it.

**Cost.** The 140 m and frustum tests animated 15 rigged figures in the market view, 9 in the civic view, 6 at the station, 2 at a well and none remotely. Counts depend on gaze. Five returns to the mosque after warm-up held at 82 draws and 62,872,588 buffer bytes on desktop and 64 draws and 55,263,600 bytes on touch. Both held 37 textures. Collected JS heaps were about 47–48 MiB. Ride added one draw versus Fly at the same height. These are WebGL buffer counts and browser heap samples, not total GPU memory.

**Depth.** `tools/depth.mjs` compares the first and last fragment at equal depth in 27 fixed views and 18 slightly shifted views at 1280 × 800. Correcting overlapping arch bands, lintel undersides, courtyard posts, crate boards, coach upholstery and springs reduced pixels differing by more than one RGB level from 1,591 to 206 in aggregate. Above eight levels the count fell from 1,064 to 171. At the gate it fell from 264 to 1 above one level, at the courtyard from 205 to 2, at the potter from 249 to 1 and at the carriage from 82 to 13. See `output/3b-depth-before` and `output/3b-depth-final`.

**All 16 native comparisons.** Against `output/phase3-verified`, the activity-only run in `output/3b-activity` preserved all structural PNGs, overlays and scores. The final run adds the depth repairs. In `output/3b-comparison.png`, yellow marks activity and pink marks the repairs. The masks expand small differences for visibility. See `output/3b-comparison.log` for per-view counts and score changes.

- Mosque, mosque-front, portrait, residence, garden, garden-mosque, palace, fountain and gateway show changed figures or carriage details and corrected arches or distant lintels.
- Market shows the stalls, customers, donkey and shop trim. Station shows passengers and building trim. The locomotive, inner loop, stop and photo 12 staging are unchanged.
- Aerial and wadi show small changes around town from street props, distant figure culling and building joints. Arrival changes only at building openings. Bridge and trestle match the previous renders and scores.
- The largest absolute whole-frame change in mean edge distance was an increase of 0.141 px at the palace. The largest fixed-crop change was an increase of 0.047 px at the station gable. No camera, track or building footprint moved. A second run against `output/phase3b-final` matched all 16 structural images, overlays and score files byte for byte. Six normal pixels differed by one color level across three views.

### Phase 3 evidence

**Data.** `tools/survey_1917.py` converts the 1917 sheet to local meters. X is ITM easting minus 180200. Z is 572400 minus ITM northing. `tools/generate.py` compiles local coordinates and the era configuration. Only cameras tagged for that era and marked public enter its bundle. A camera's era identifies the reconstruction it compares with. The date on the scan remains independent.

**Runtime.** `public/eras/index.json` controls availability. Each `public/eras/<era>/` folder contains `world.json`, `ground.bin`, `surface.png`, and `landforms.png`. The channel cuts affect elevation and the road and garden masks affect landforms. The 1917 grid and both masks match `381b552` byte for byte. All 14 original world fields match. Edit [the configuration](../data/eras/1917.json) and [camera records](../data/cameras.json), then run `npm run generate`. The 15 thumbnails now live in `public/places/1917/`.

**Switching.** The WebGL renderer persists. `createEraLayer` builds a scene and camera for each bundle. The viewer blocks input while loading, disposes of the old layer, resets travel to the first Place, and starts with sound off. Omitting `config.train` removes the service and its controls. The local fixture keeps the fixed railway and civic layout. It changes buildings, activity, ground masks, labels, Places, and cameras. It supplies no historical evidence for a later era.

**Checks.** Both npm suites, all three walks, life, exploration, sound, and civic checks passed. In production Chrome, `tools/eras.mjs` exercised five round trips at 1440 × 900 and five at 390 × 844 with touch emulation. A delayed response tested input during a switch. An extra switch tested an empty album. The fixture exists only in Playwright request handlers.

**Resources.** At each viewport, live WebGL counts repeated for the same sequence in each era. The previous layer retained no buffers, vertex arrays, or scene textures. The renderer kept its placeholder textures, shared lighting lookup, framebuffers, and shader programs. Leaving 1917 stopped all four wind sources and closed the audio context. These checks count browser resources, not total GPU memory. See `output/phase3-suites.log`.

**Photo parity.** Compare `output/phase3-verified` with `output/2f-final`. All 16 structural captures, overlays, and score files match byte for byte. Fourteen normal captures match exactly, including photo 12 at the station. Two pixels in `garden` and four in `garden-mosque` differ by one color level. The first run varied at 21 pixels across three views. The station loop, timetable restoration, and historical uncertainties remain unchanged.

### Milestone 2F evidence

Local commits `5b82e68` and `af59103` cover the railway and the photo overlay.

**Photos.** The scan stays centered at 1× with the mat and caption visible. The camera uses the image area above the caption for its focal length and optical center. The title opens the notes and archive link. Zoom, then drag or use the arrow keys to pan. **Explore from here**, Escape, and WASD fade the scan and start Fly. The × restores the previous viewpoint. The capture tool keeps the original scan projection and resolution settings.

**Projection check.** `tools/browser.mjs` reads the view and projection matrices sent to WebGL. It projects the scan corners and the caption boundary onto the viewport and compares them with the displayed image. For all 16 fitted scans the largest discrepancy was 0.012 CSS px at 1440 × 900 and 0.010 CSS px at 390 × 844. The largest zoom, pan, or resize discrepancy was 0.017 CSS px. This measures display alignment. The historical camera poses and geometry remain estimates.

**Station.** [LOC 13709-00142](https://www.loc.gov/resource/ppmsca.13709/?sp=141) shows a train and a separate foreground track. The date within the war is uncertain. The loop, turnouts, grade, and timetable are inferred. The outer line retained its original profile at all 1,470 samples. The inner centerline runs about 3.8 m from the modeled wall. Minimum distances to the larger survey footprint of `station-0` and to `shed-4`, `shed-5`, and `shed-6` were 3.26, 3.74, 4.01, and 6.75 m respectively. Photo 12 places the locomotive 53.3 m along the loop from the station center. The live stop is 10 m along. Leaving photo 12 restores the live clock. Structural captures exclude the train and other daily activity.

**Historical fit.** Compare `output/2f-final/station/blend.png` with `overlay.png`. The cab roof starts around (224, 276) versus (232, 274) in the 1024 px scan. Compared with `output/2e-final`, mean symmetric edge distance fell from 26.50 to 20.69 px across the frame. It rose from 7.62 to 9.45 px in the trackside crop. The gable crop stayed at 8.11 px. These scores compare static geometry and omit the staged train.

**Checks.** Generation, 19 Python tests, TypeScript, 12,149 track sections, five ramps, the production build, the browser suite, three walks, street life, exploration, and civic captures passed. The final two consecutive runs in `output/2f-alone` and `output/2f-final` matched for all 16 structural PNGs and 15 normal PNGs. One pixel in the normal `garden-mosque` image differed by one color level. An earlier comparison during concurrent runs differed by one level at 32 pixels across four normal views. Both station captures matched exactly in the final runs. Chrome touch tests used emulation.

### Milestone 2E evidence

**Ride.** The horse fills the bottom fifth to quarter of the view. Its coat, mane, bridle and reins are inferred. The camera and gait use the same stride. Reduced motion holds the ears and head still. Walk, Fly, Photo Mode, map flights and structural views hide the horse. The phone controls sit beside the reins.

**Travel.** Select **Map · M** or press M. Seven landmarks have permanent labels. Hover or focus any of the 15 cards to mark its location. Several civic views are too close to label separately at phone scale. Trips under 120 m add 15 to 25 m of lift. Longer flights rise above town. Ground destinations retain Ride if mounted and otherwise select Walk. Elevated views select Fly. The destination name appears on arrival. The station and viaduct stage a train approach.

**Train.** Select the locomotive or **Follow train**. Drag, use the arrow keys or move the touch pad to orbit. While following, stop with WASD, Escape or **Stop following** before changing the travel mode, place or camera. You can also stop from the open map. The small map reserves space for north.

**Photos.** Overlay, Split and Pair use the same live WebGL canvas and calibrated camera. **Explore from here**, Escape and WASD fade the comparison and leave you in Fly at the photograph. The × restores your previous view. The capture tool sets `?capture` and requests reduced motion. It preserves the full scan, including the caption margin. The arrival view still excludes daily activity.

**Scene fixes.** The west gate beside the carriage uses rounded contact normals and 20 cm of extra clearance at each post. The visible fence stays fixed. The original exit failed the new walk. Both directions now pass. The Civic garden label shows the nearest mapped modern street even beyond 25 m. Pedestrians share vertices across the hips and upper legs. Each group uploads its foot shadows once per update. Moving one inferred Residence tamarisk about 2.8 m clears more of the dome and gateway in [photo 10](views/pair-portrait.jpg). The move changes no surveyed building or camera.

**Verification.** Both npm suites, the breeze, edge and town walks, `tools/life.mjs`, `tools/exploration.mjs` and two complete photo runs passed. Chrome reported no console errors at 1440 × 900 or in 390 × 844 touch emulation. All 16 structural PNGs, overlays and score files in `output/2e-final/` match `output/2d-after/` byte for byte. Twelve normal views changed after the figure and tree edits. The two 2E runs reproduced all 16 normal and structural captures exactly. The existing historical fit limits still apply.

**Production resources.** Five alternating Chrome runs per build compared `124889e` with 2E. Each run sampled five returns to the mosque after warm-up. Close Photos with × to restore the starting camera on both builds. Escape now explores from the photograph and can load other terrain tiles. The counts cover the return frame, live WebGL vertex and index buffers and JavaScript heap after forced collection. Logs are in `output/2e-2e-baseline-*.log` and `output/2e-dist-*.log`.

| Viewport | Draws on both builds | Buffer bytes before and after | Median heap before and after | 2E heap range |
| --- | ---: | ---: | ---: | ---: |
| 1440 × 900 | 79 | 61,101,260 to 60,825,340 | 43.00 to 43.01 MiB | 42.84 to 43.18 MiB |
| 390 × 844 | 61 | 54,235,164 to 53,959,244 | 42.72 to 42.71 MiB | 42.48 to 42.93 MiB |

The heap differences fall within run variation. The return frame uses two fewer buffers and the same texture and program counts. The first mount adds four buffers totaling 251,280 bytes and one program. Ride adds one draw over Fly at the same 2.25 m eye height. Five remounts reused those resources. These tests do not measure total GPU memory or physical phone performance.

### Milestone 2D evidence

**Travel.** Press R to mount or dismount, F to fly or land, and M to open the map. Ride uses a mounted first-person camera. With reduced motion, the rider's eye height stayed at 2.25 m. After holding W for two seconds and letting the rider stop, the test measured 10.25 m of travel. Dismounting restored the 1.68 m walking view. The civic, edge, and town routes passed, including the garden gates, fountain, shop counter, and courtyard. Both npm suites and `node tools/life.mjs` passed. All 11,562 rail sections passed the clearance checks.

**Train.** The full map and minimap use the locomotive mesh position. The minimap shows the train when it is in range. **Jump to train** places the camera beside it once. **Follow train** keeps the camera alongside. Move, press Escape, or select **Stop following** to leave the camera in flight. The full map advances only the train while 3D rendering pauses. Other dialogs and hidden tabs pause the simulation. Reduced motion freezes the train and skips flights and riding sway. The station and bridge cards in **Places** still stage an approach. The map preserves the train's current trip.

**Photos.** The overlay uses the existing album render and its estimated lens. The photograph and render share the same zoom and pan. Browser checks covered all 16 frames, keyboard adjustment, and dragging the split on a portrait by touch. All 16 structural renders, edge overlays, and score files in `output/2d-after` matched `output/2d-before` at `64ff64c` byte for byte. Fourteen pixels across three normal renders differed by one color level on the final comparison. The camera data, survey, terrain, and 1917 geometry stayed unchanged.

**Rendering and memory.** `node tools/exploration.mjs` opens Photos, visits the market, and returns to the mosque. It measures one return frame per trip with reduced motion in production Chrome. After warm-up, five returns at each size had the same draw counts and WebGL object counts as the 2C build. The table gives the 2D results and JavaScript heap after forced collection. The test does not measure total GPU memory or establish long-term leak freedom. Phone sizes use Chrome emulation. The local logs are `output/2d-counts-before.txt` and `output/2d-counts-after.log`.

| Viewport | Draws | Buffers | Textures | Programs | Median heap | Heap range |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1440 × 900 | 79 | 334 | 19 | 34 | 42.91 MiB | 42.86 to 43.00 MiB |
| 390 × 844 | 61 | 257 | 18 | 28 | 42.81 MiB | 42.63 to 42.88 MiB |

### Milestone 2C evidence

**Photographs.** The 1 March 1917 aerial shows divided fields near the wadi. AWM B02020, dated about 1917, shows the fork and traces of drainage. Shadow obscures much of the bed. AWM H12284, also dated about 1917, shows rough banks and sparse cover. The northern crossing remains a provisional match. AWM A01993C shows fill against the last stone arch in March 1919. It provides later evidence for the transition only.

**Reconstruction.** `npm run generate` bakes `public/eras/1917/landforms.png` at 2 m per texel from the filtered modern elevation grid and modeled channels. Red marks slope exposure, green marks drainage, and blue varies tone around 128. The six field patches, erosion, braids, dry scrub, rubble and soil colors are inferred. The material adds relief without moving the walking surface. The fill mesh samples the existing rail and ground profiles and blends its outer normals into the bank. Some small stones sit partly under the fill.

**Geometry and motion.** Regeneration reproduced the texture and left `ground.bin`, `surface.png` and `world.json` byte-identical to `b2da920`. All 11,562 rail sections passed. The five exported road profiles matched the baseline exactly. At 84 points across both sides of the six bridge approaches, the visible fill or ground was within 0.14 m of the walking height. Both npm suites, both walks and `node tools/life.mjs` passed. See `output/life/` for the pier, fill, trestle, bluff, wash, plain and street views.

**Structural overlays.** Compare `output/2c-before` at `b2da920` with `output/2c-after`. Symmetric mean edge distance at the last arch and bank fell from 12.49 to 12.11 native scan pixels. The full trestle frame worsened from 42.75 to 42.76 px. Its right bank crop was unchanged. The March aerial stayed at 39.63 px to two decimals. The B02020 structural render was pixel-identical. Structural views hide the new material, rubble and scrub, so inspect the normal renders for those details.

**Rendering cost.** The viewer skips terrain tiles outside the camera and distant road gravel during exploration. All four album cameras retained identical normal and structural pixels with these optimizations. Five alternating runs per production build timed 24 matching frames per turn in Chrome at 1440 × 900 on an RTX 5070 Ti. WebGL timer queries measured GPU work with cached shadows. Median GPU time fell at the bridge and market, with the smallest difference above town. More gravel batches added about five draw calls on Market Street. These checks do not establish phone performance. Local runs and ranges are in `output/2c-gpu.json`.

### Milestone 2B evidence

**Everyday activity.** The gardener draws and lifts the tool with both feet planted. The cloth seller stands 0.56 m farther forward and raises the striped cloth when approached. Six walkers and three conversing pairs leave the main routes open. The grain sacks, café stools and teapot, and fruit and pottery stall on Market Street are inferred. The `arrival` comparison hides everyday activity. The military procession appears only in the photograph.

**Carriage and trees.** LOC 13709-00139 shows an open carriage with two light horses, large rear wheels, smaller front wheels and a folded hood. LOC 13709-00138 and 00135 inform the garden lane setting. Use Places → Palace street view. The driver, colors and exact parking spot are inferred. LOC 13709-00137 and the earlier Bain view `ggbain.08968` (1900–1915) support the dark canopy. Three cypresses and four tamarisks approximate it. Their species, heights and locations are estimates.

**Railway.** LOC 13709-00142 shows a side-tank engine with the chimney end coupled to braced wooden cars. The photo does not establish the direction of travel or a spring timetable. The model pulls three boxcars cab-first, then pushes them on the return without changing ends. It stops for 10 seconds at the station and 12 seconds at each end of the modeled line. Wheel rotation follows distance along the existing graded rails. Use Places → Railway station or Railway bridge to see an approach. The exhaust forms distinct gray puffs, darker on departure. [Wartime fuel records](https://www.cambridge.org/core/journals/international-journal-of-middle-east-studies/article/war-on-the-desert-the-militarization-of-the-sinai-and-its-greater-syrian-sacrificial-frontier-during-world-war-i/72D37E6B2437DD1C61DE4470C9087428) describe wood use on the Sinai supply route in 1915–16. The fuel for this train remains unknown.

**Rendering.** The gardener and seller retain 7,138 and 9,296 base vertices. The carriage uses one merged mesh with 14,140 vertices. Two skinned meshes animate the pedestrians. Market props share a mesh, boxcars and wheelsets use instances, and the puffs share one draw call. Continuous rendering pauses while hidden or under a dialog. Reduced motion holds still poses. The browser checks simulated a visibility change and exercised dialogs, resume and live changes to reduced motion.

**Verification.** Both npm suites, the breeze and town walks, and `node tools/life.mjs` passed. Close-ups cover the figures, carriage, train in both directions, stalls, trees and masonry. Rays checked all 15 gate openings, spandrels and caps. The railway checks cover stopping, wheel rotation, fixed couplings and all three crossings.

**Structural comparison.** Compare `output/2b-before` (local baseline `d950a67`) with `output/2b-after`. The structural frames for `garden-mosque`, `palace`, `gateway`, `station`, `market`, `bridge` and `arrival` were pixel-identical. All changed pixels in `garden` (1,408) and `aerial` (488) fell inside projected courtyard gate bounds with 2 px padding. These checks isolate the masonry changes. They do not establish historical accuracy. Only `inferredTrees` changed in the world data, now at `public/eras/1917/world.json`.

### Milestone 2A evidence

**Sources.** The 1 March 1917 aerial and AWM B02020, dated about 1917, show separate roofs and open yards. AWM H12489, catalogued 30 October 1917, shows repeated shop openings. The arrival print is undated and its block remains uncertain. These views guide the reconstruction. They do not establish the exact appearance of a particular shop in spring.

**Preservation records.** Of the 64 [modern points](../data/preservation.geojson), two say 1900 to 1908. Neither falls inside a traced plot. Another 61 extend to 1918. The generator excludes row 921 because its date reads `1900-19189`. It converts modern coordinates directly to local metres and tests overlap within selected house and block plots. It prefers a wing that contains a point, then the largest eligible footprint. This changed the choice in `shops-east`, `east-compound`, `central-south`, and `orchard-turn`. A repeated card number cannot add buildings. All 361 building centers, 34 road traces, gardens, and railway tracks match the baseline.

**Reconstruction.** The model applies five inferred forms to 63 existing volumes. There are 15 open courtyards, 16 tiled roofs, seven two-story houses, nine hospital frontages, and 16 shopfronts. The right side of the market view has recessed arches and the left has flat lintels. The courtyard walls and wings share one plan with the map, shadows, and walking collisions. The [planting list](../data/planting.json) adds 11 date palms, six cypresses, and 11 tamarisks. Species, sites, and heights are conjectural. The orange garden retains its citrus rows.

**Photo checks.** The table gives symmetric mean nearest-edge distances in native scan pixels. Lower values mean closer edges. Both runs used the same cameras and crop bounds. The baseline scene was `5c7ce92`. The structural pass hides foliage, people, and shadows. The normal views show the tamarisk in `arrival`, the cypress in `market`, and palms in the orange garden.

| Camera and crop | Before | After |
| --- | ---: | ---: |
| Wadi, southern blocks | 2.51 | 2.46 |
| Arrival, east row | 5.89 | 5.12 |
| Arrival, west row | 9.56 | 8.84 |
| March aerial, hospitals | 3.94 | 3.90 |
| March aerial, market | 4.62 | 4.59 |
| Market, left row | 5.32 | 5.29 |
| Market, shop arches | 4.02 | 3.14 |

The full arrival frame worsened from 33.21 to 33.32 px. The scan includes riders and a print border. Both affect the score. The small aerial changes do not verify individual roofs. All 32 tiles from the two runs reproduced the scan pixels. The comparison sheets are in `output/2a-after/`. Run `python tools/photo_diff.py wadi arrival aerial market --out output/2a-after` and `python tools/photo_report.py output/2a-before output/2a-after --views wadi arrival aerial market` to refresh them locally.

**Walking checks.** Both npm suites and the default, `--town`, `--edges`, and `--breeze` walks passed. Rays through the rendered scene found open sky and a clear gate at each of the 15 courtyards. The town walk enters and leaves the court at `bazaar-south-east`. The new tree trunks are more than 2 m outside the road corridors and building footprints.

### Milestone 1C evidence

Commits `2f07b88`, `be38afd`, and `85b052a` cover the diagnostic baseline, civic geometry, and railway changes.

The [Bain catalogue](https://www.loc.gov/item/2014688959/) dates the gateway photograph to 1900 to 1915. The stone piers stand to the right of the temporary ceremonial arch. The model uses the permanent masonry, a low plinth, capped piers, iron rails, and a kiosk. The railings stop at the mapped courthouse lane and resume across it. The gate dimensions and narrower three-bay Residence front are estimates from the garden and Bain views. The survey center stays fixed.

The [station](https://www.loc.gov/resource/ppmsca.13709/?sp=141) and [arrival](https://www.loc.gov/resource/ppmsca.13709/?sp=150) prints lack confirmed exposure dates. The station master TIFF URL returned 404, so the album uses the archived JPEG. The second gable uses the existing `shed-4` footprint. Its identity, the blank plaque detail, and the choice of Market Street for the arrival remain inferred.

The Australian War Memorial dates [H12284](https://www.awm.gov.au/collection/C325576) and [B02020](https://www.awm.gov.au/collection/C976370) to about 1917. The survey fixes the northern crossing, but H12284 does not establish its identity. The model uses two rows of three piles, X braces, cap beams, and stepped abutments. B02020 guides the fork and streets at the southern edge of town. Shadows obscure much of the wadi. The separate stone bridge comparison remains dated March 1919.

The table gives symmetric mean nearest-edge distance in native scan pixels. Lower values indicate closer edges. Both captures used the same cameras and crop coordinates. A second final capture reproduced all nine values. Masonry joints, foliage, people, and camera uncertainty affect the scores. The station gable score includes new stone edges. The small trestle change does not confirm the location or bent spacing.

| Camera and crop | Before | After |
| --- | ---: | ---: |
| Garden view, plinth | 7.52 | 6.05 |
| Garden view, gateway | 6.67 | 5.45 |
| Garden view, Residence | 13.57 | 13.12 |
| Garden view, railings | 8.33 | 7.21 |
| Bain, gate piers | 5.03 | 3.48 |
| Station, main gable | 14.02 | 8.11 |
| Station, second gable | 9.07 | 8.37 |
| Station, trackside | 12.38 | 11.68 |
| Timber bridge, bents | 5.37 | 5.22 |

None of the five road crossings projects inside the March aerial. The ramp check samples both approaches along each road centerline every 0.1 m, 2 to 12 m from the rails. Mean absolute error between the rendered surface and walking height fell from 17.73 to 1.02 mm across the five roads. The ramps use the terrain material. Curved branches retain their survey vertices and share a level bed for 22 m around junctions to keep the rails clear.

Both npm suites and both civic walks passed. All 16 pairs decoded. All 128 labeled tiles across both captures reproduced the source pixels after removing labels. Local comparisons are in `output/1c-after/`. See `comparison-render.png`, `comparison-overlay.png`, `comparison-ramps.png`, and `comparison-details.jpg`. The last file contains extra oblique views. Keep these outputs outside Git.

### Milestone 1B evidence

**Spring 1917.** The survey sheet reproduced on 13 June distinguishes the passenger station, goods station, branches and viaducts. The 1 March aerial shows the goods sheds near the lower left and part of the southern crossing at the upper left. The passenger station and tower project below the frame.

**Later evidence.** March 1919 photo [A01993C](https://www.awm.gov.au/collection/C1004000) shows the low deck edge and an earth bank covering part of the last arch. Five piers helped set the camera. No later aerial supplied spring railway geometry. The May 1918 aerial used for the Serai belongs to the civic work.

**Tower.** Modern municipal record 123 in `archives/preservation.json` names the water tower. Its centre projects near survey pixel (1405, 1303). The [historical description](https://www.en.kotar.co.il/KotarApp/Index/Chapter.aspx?nBookID=98747932&nTocEntryID=98749234) describes two iron tanks above an oval stone building. The model estimates the footprint from the recorded 62.1 m² area. The height, pipework and bend in the railside path are inferred. This western reference does not resolve the eastern registration gap.

**Reconstruction.** The rails, sleepers, ballast and walking surface share one elevation profile. The 2.5% grade limit, level junctions, crossing planks, platform, dock and use of `shed-17` for loading are estimates. The [railway notes](railway.md) explain the gauge, span counts and provisional northern trestle.

**Checks.** Both npm suites passed. `node tools/railway.mjs` samples both rails every 0.5 m along each survey segment. All 11,460 sections passed the clearance and walking checks. The test also checks the five road crossings, both platforms and the routes above and below each bridge.

Compare `output/rail-before/` with `output/rail-after/`. Both fresh overlays match the native scans in size. All 18 tiles reassemble exactly after removing their labels. See `output/rail-after/overview.jpg` for the yard, crossings and bridge approaches. These files stay local.

### Milestone 1A evidence

Commit `e505042` adds the comparison tools and `9565f65` updates the civic scene.

The comparison uses the original camera poses. Photo 3 shows a braced corner and a separate curb. Photo 4 shows wire along the garden, a pale curb beside the tree guards, and an open railing above a low wall across the street. Photo 5 shows the field corner and a break between braced posts. Photo 6 shows stone returns at the fountain entrance. Only photo 3 has a confirmed 1917 date among these four views. The undated portrait supports the capped piers.

The fence coordinates, wire counts, masonry dimensions, and wear patterns are estimates for spring 1917. The scene keeps the 15 m Serai cut and leaves the mapped courthouse lane open. The fence segments also control walking collisions. Street approaches keep their original place labels.

Compare the local `output/photo-diff/civic-comparison.png` with the native overlays in `output/photo-before/` and `output/photo-diff/`. The contact sheet enlarges edges for readability. In photo 5, `line_angles` on the crop x=585..1349, y=1190..1639 with a 45 px minimum found a near-vertical field corner edge at x≈703. The corresponding render edge moved from x≈645 to x≈702. This checks one feature used in the fit. It does not validate the whole scene.

All 11 cameras passed capture and dimension checks. The 3×3 tiles reassembled exactly without the captions. Both npm checks and both walks passed.

## What to Inspect

The photo overlays and station views show the local 2F baseline preserved in Phase 3. The separate depth and earlier Serai studies retain their original images.

| View | Notes |
| --- | --- |
| [Map](views/map.jpg) and [phone map](views/touch-map.jpg) | Choose a pin or a [Place](views/places.jpg). The [phone drawer](views/touch-places.jpg) scrolls below the map. |
| [Follow train](views/follow.jpg) | Drag to orbit the locomotive as it crosses the stone arches. |
| [Ride](views/ride.jpg) and [phone ride](views/touch-ride.jpg) | Compare the ears, reins and raised view with the [walking view](views/mosque.jpg). |
| [Palace overlay](views/overlay.jpg) | Open the caption or compare the [phone view](views/touch-photos.jpg) and [portrait scan](views/touch-portrait.jpg). |
| [Railway station](views/station.jpg) | Compare the stop with [photo 12](views/pair-station.jpg) and the [phone overlay](views/touch-station.jpg). |
| [Mosque comparison](views/pair-mosque.jpg) | South-facing dome, blind central bay, and minaret vs. Nov 1917. Side wall and distant roofs still differ. |
| [Government palace](views/pair-palace.jpg) | Garden sits on the left, sparse field on the right. Low house roof still projects ~31 px high. |
| [Garden fountain](views/pair-fountain.jpg) | Three narrow palace arches appear on the left. Distant 2-storey hipped building behind the fountain is missing/unidentified. |
| [Civic garden](views/pair-garden.jpg) | Compare fence shape, posts, paths, planting, and gabled house against LOC 134. |
| [Gabled house](views/pair-residence.jpg) | Compare gables and tree guards. Identification remains tentative. |
| [Market street](views/market.jpg) | Broad road, recessed shopfronts, curbs, telegraph poles (currently cross-street wires on first 4 segments), cloth seller. |
| [Railway bridge](views/bridge.jpg) | Compare two arch groups against `A01993C` ([railway notes](railway.md)). |
| [Approach](views/approach.jpg) | Station, goods yard, orange orchard, wadi crossings, and overall town grid. |

## Known Open Items

- **1948 market.** The undated reference cannot establish the crowd size, exact layout or presence of either vehicle on a specific day.
- **1948 police plinth.** The curb covers the road junction. A few light pixels can remain at the upper stone seam at grazing angles.
- **Park west of the Great Mosque.** The optional four-quadrant planting remains unmodeled.

- **1948 police station.** One corner still differs in the oblique. The arch profile, tower heights and rear wings remain estimates.
- **1948 garden.** The eastern boundary, gate widths and lettering are approximate. The civic oblique shows only part of the plot.
- **1948 streets.** The undated scans leave individual roofs, the edge of paving and pre-May occupancy uncertain.

- **Allenby Garden.** The optional timber pergola remains unmodeled. Check its footprint against the garden paths and cameras before adding it.

- **1930 photos.** The bust likeness and orientation, southern approach and near edge of the Hebron road remain approximate. Keep the 1938 livestock fence separate from the 1930 plan.
- **1930 layout.** A4, individual roof outlines, and the two warehouse identities remain uncertain.
- **1938 aerial.** The road fork and market foreground still differ. Avoid backdating later construction to improve the score.
- **Publication.** Kluger D1-033 is public domain in Israel. Commons lists no US status. Check US rights before any US publication.

- **People.** The faces and hands remain stylized. The clothes use joint weights without cloth simulation. The sampled poses cannot rule out every close-up intersection.
- **Depth.** Small ties remain, at most 26 pixels in a sampled frame. The test locates possible flicker and cannot guarantee every angle or device.
- **Audio.** Playback and mute checks used Web Audio meters in Chrome. Speaker balance on physical devices remains untested.

- **Civic frontage.** The wall base still projects high in the garden view. The Residence roof and arcade differ in perspective. The gate and kiosk dimensions remain inferred.
- **Station.** The modeled cab is narrower and the train shorter than in the print. The foreground rail alignment, loop layout, and second gable remain approximate. The plaque has no inscription.
- **Trestle.** The bank profile, pile spacing, and exact H12284 site remain open. The new supports improve the form more than the edge score.
- **Arrival and wadi.** The arrival block is provisional. Do not treat the shadows in B02020 as building outlines.

- **Garden curb.** The bright curb profile in photo 4 still differs by about 8 px vertically across x=1270..2079. The guard positions remain approximate.
- **Bridge.** The bank still differs from A01993C. At x = 65, 123, 175 and 221 the first deck edge remains 2 to 4 pixels low.
- **Goods siding.** In the March aerial crop x = 125..234, y = 790..915, `line_angles` with a 35 px minimum found long edges near −79° in the scan and −67° in the render. Keep the survey trace. The number of parallel tracks remains uncertain.
- **Town details.** Individual yards, upper floors, and plant species remain uncertain. No local evidence established a prickly-pear hedge. Tower record 123 comes from the separate full inventory.
- **Railway and street life.** The locomotive class, fuel, colors, dimensions, service pattern, civilian activity and exact carriage location remain inferred or unknown.
- **Wadi and fields.** The modern elevation grid and the photographs cannot establish the exact spring 1917 channels, bank profiles, field corners or vegetation.
- **Map limits.** Far from town on a cramped screen, the moving locomotive can briefly cover the edge of a full-map label. The train stays selectable.
- **Unresolved historical/GIS items (do not tunnel-vision):**
  - ~200 m east–west registration gap between the civic district and railway bridge (`docs/registration.md`); linear stretch kept until independent eastern ground control exists.
  - Low house roof projects 15–31 px too high in photo 5; 2-storey hipped building behind the fountain and longer building near the reservoir remain unidentified.
  - 16×20 px palace flag emblem unreadable; spring airfield layout and northern braced crossing (`H12284`) uncertain.
  - Untested on physical phones, low-end GPUs, and non-Chromium browsers.

## Verification Commands

Use the [4B-2 reproduction commands](../output/4b2-final/verification.md#reproduction) with a fresh output directory. Run `node tools/life.mjs --1948 OUT/life` and `node tools/wardrobe.mjs --era 1948 OUT/wardrobe` to inspect the crowd and clothing.

- `npm test` runs the Python tests, TypeScript checks and railway geometry and train motion checks.
- `npm run build` — production static build into `dist/`.
- `npm run test:browser` builds and checks all three active eras, Places, overlays, and switching. Set `BR7_OUTPUT` to a fresh directory for screenshots.
- Run `npm run generate -- --era 1948` to write only the late Mandate bundle. Omit the flag to regenerate all three. The two existing plan overlays are in `output/4a1-final/plans`. The default `tools/mandate_plan.py` output would overwrite them.
- After building, run `node tools/exploration.mjs` for draw calls and memory. Use `node tools/thumbnails.mjs 1930` after visible changes to that era, then rebuild.
- `node tools/walk.mjs --mandate dist output/check/1930/walk` checks the khan arch, posts, and yard.
- `python tools/photo_diff.py --era 1930 --out output/check/1930 --baseline output/4a2-final/1930` checks the six Mandate views.

- `node tools/life.mjs --mandate output/check/1930/life` checks 1930 routes, movement, heights and tire contacts. Run `node tools/wardrobe.mjs --era 1930 output/check/1930/wardrobe` for the 12 outfits and pose sheets.
- `node tools/eras.mjs` reruns the production timeline and disposal checks included in `npm run test:browser`.
- `python tools/photo_diff.py --era 1917 --out output/listening-repeat --baseline output/phase3b-listening` checks unchanged views. It requires identical structural PNGs, overlays, and scores and allows one color level of normal render variation. Add `--activity` only for intentional activity changes. It writes difference masks while still requiring identical structural renders, overlays and scores.
- `node tools/walk.mjs --breeze` checks the civic walk, cloth motion, pause and resume, and reduced motion. `node tools/walk.mjs --edges` checks collision sliding.
- `node tools/life.mjs` captures normal close-ups of the terrain, railway and street life in `output/life/` and checks motion and the 15 courtyard gates.
- `python tools/photo_diff.py wadi aerial bridge trestle --out output/2c-after` refreshes the four 2C pairs. Use `python tools/photo_report.py output/2c-before output/2c-after --views bridge trestle wadi aerial` for fixed crops.
- `node tools/walk.mjs --town` checks the market, courtyard, and eastern streets. Screenshots and poses go to `output/town/`.
- `node tools/sound.mjs` checks opt-in downloads, spatial sources, Ride, train motion, station whistle, market and garden levels, quiet gaps between birds, photo behavior, mute and retry after a bad clip.
- `node tools/wardrobe.mjs` renders faces and full outfits from three angles under `output/wardrobe/`. Inspect `output/life/cafe.png`, `pair.png`, `walker.png`, `coach.png` and `donkey.png` in scene.
- `node tools/depth.mjs output/depth` highlights equal-depth color differences in magenta. Use separate directories before and after a change.
- Install the Python packages with `python -m pip install -r requirements.txt`. The capture uses the project's Playwright, Vite, and local Chrome.
- `python tools/photo_diff.py --grid 3` captures all 16 pairs in `output/photo-diff/<id>/`. The default grid is 2×2. Pass camera IDs to restrict a run.
- Use `--out` for separate snapshots. Use `--reuse` only to process existing `canvas.png` and `structural.png` files. Recapture after scene edits.
- The structural pass removes sky clouds, foliage, figures, shadows, and procedural textures. The normal render retains them. Each folder includes a 50/50 blend, annotated line angles and peak gaps, and `scores.json`. In `overlay.png`, magenta marks the scan, cyan marks the model, and white marks overlap.
- Run `node tools/railway.mjs output/1c-after/ramps.json` to export road profiles. Run `python tools/photo_report.py output/1c-before output/1c-after` to rebuild the three comparison sheets. For a new comparison, capture all four scored views and export profiles on both revisions. The 1C baseline is `2f07b88`.

## Reference Docs (Keep Intact)

- Civic/Serai: [serai.md](serai.md), [photographs.md](photographs.md), [landmarks.md](landmarks.md), [walk.md](walk.md)
- Geography/Archive: [aerial.md](aerial.md), [registration.md](registration.md), [geography.md](geography.md), [town.md](town.md), [railway.md](railway.md), [streets.md](streets.md), [archive.md](archive.md), [evidence.md](evidence.md)
- Future eras (Phase 4): [mandate-evidence.md](mandate-evidence.md), [mandate-map.md](mandate-map.md)
