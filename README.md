# sunning.dev · Depth V4.5 Curated WebGL2 Gallery & Live Impasto Atelier

[![Enter Live 3D Portfolio](https://img.shields.io/badge/LIVE_3D_PORTFOLIO-sunning.dev-e2b46d?style=for-the-badge&labelColor=11151e)](https://sunning.dev)
[![1-Page Printable Résumé](https://img.shields.io/badge/ENGINEERING_RÉSUMÉ-sunning.dev%2Fresume.html-3b6ca8?style=for-the-badge&labelColor=11151e)](https://sunning.dev/resume.html?lang=en)
[![Zero Dependencies](https://img.shields.io/badge/PLAIN_WEBGL2-ZERO_DEPENDENCIES-1f6f43?style=for-the-badge&labelColor=11151e)](./field.js)

| Entrance, the reel split into its layers | Between two rooms |
| :---: | :---: |
| <a href="https://sunning.dev"><img src="./qa/depth-v45/entry-rest-en-1920x1080.jpg" width="100%" alt="The entrance with the motion reel opened into code, structure, picture and sound" /></a> | <a href="https://sunning.dev"><img src="./qa/depth-v45/gallery-1.45-en-1920x1080.jpg" width="100%" alt="The corridor between two rooms, a chalk drawing on the left wall and an oil painting on the right" /></a> |
| **The screening room, five films on one shelf** | **The atelier, painted live** |
| <a href="https://sunning.dev/#work/homespun"><img src="./qa/depth-v45/room-04-screening-en-1920x1080.jpg" width="100%" alt="The screening room with HOMESPUN on show and five films on the shelf below" /></a> | <a href="https://sunning.dev/#atelier"><img src="./qa/depth-v45/atelier-2-painted-en-1920x1080.jpg" width="100%" alt="The atelier easel after the whole drawing has been painted" /></a> |

> **Performance gate (`scripts/perf-scroll.mjs`, GTX 1050 Ti class at 1920×1080)**: `avgFps ≥ 58`, `p95 ≤ 18 ms`, `0` frames `> 50 ms` after warm-up, `0` frames with two WebGL2 contexts, `0` requests to other hosts. V4.5 has not been run on that card yet. [`qa/depth-v45/`](qa/depth-v45/README.md) says what has been measured.

---

Sun Ning’s portfolio: a corridor you move through with the wheel, a finger, the keyboard or the focus ring. Thirteen works hang in it, and the walk is seven stops long. Three works have a room of their own. Five films share the screening room and five tools share the workbench, each on a shelf you pick from without walking on. Each work still has something to use in it: a grading console, a screening, a map with calibration layers, a policy gate. Pictures of the works hang on the walls in between, and the atelier lets you paint them. Static files, no build step, no requests to other hosts.

```sh
python3 -m http.server 8000 --bind 127.0.0.1   # then open http://localhost:8000/
```

Serve the folder over HTTP. Opened as a plain file, the page still works, but the browser won’t hand local images to WebGL or load modules. The entry visual falls back to its flat version, the wall frames stay empty and the atelier shows finished pictures.

## Pages

| Address | What it is |
|---|---|
| `/` | The corridor. `?lang=zh` or `?lang=en` sets the language. |
| `/#work/dual-rag` | Opens the room a work hangs in, with that work on show. Use these for links that must last, because they don’t change when rooms do. |
| `/#atelier`, `/#contact` | The atelier and the last room. |
| `/#room-3` | Opens at a stop. The numbers follow the order below and move when a room is added. |
| “All works” in the header | The directory: every work with its picture, by wing. The reading view and the sound switch are at the bottom of it. |
| `/gallery.html` | Redirects to `/` and keeps the query and hash. |
| `/resume.html` | The same works as a page to skim, grouped by the same wings. Prints on one A4 sheet in either language. |
| `/?perf` | Adds a readout for the current machine: average fps, frame-time percentiles, GPU time where the browser offers it, scene resolution and draw calls. |

| Stop | What is in it |
|---|---|
| 00 | Entrance |
| 01 | Practice and feedback platform |
| 02 | Outreach tour film |
| 03 | The campus twin and its calibration data |
| 04 | Screening room: And Then, Light (excerpt); HOMESPUN; InkBloom; AI Atelier; ONE SQUARE (excerpt) |
| 05 | The atelier. `SN.easel` names the wing it follows |
| 06 | Workbench: motion, prosody, agent guardrails, dual-index RAG, campus meals |
| 07 | Work with me, and contact |

A wing with a `room` in `SN.wings` is one shared room with a shelf. In a wing without one, every work gets its own.

## Files

| File | Job |
|---|---|
| `data/profile.js` | All facts and copy, in both languages. The only file to edit for content. |
| `data/samples.js` | Sample data for the benches: simulated practice takes and grades, waveforms, policy rules and cases, retrieval passages. |
| `data/survey.js` | Calibration layers for the campus bench: footprints, laser points, spacing and elevation. Loaded when that room is reached. Its header lists sources and licences. |
| `data/slots.js` | Written by `scripts/portfolio.mjs`: which optional films are in `media/`. |
| `app.js` | Rooms, shelves, camera, header, the line that names the next stop, directory, drawer, reading view, language. |
| `field.js` | The WebGL2 corridor: building, reflections, room data, camera lens. Plain WebGL2, no library. |
| `walls.js` | The gallery on both walls: recesses, frames, plaques, track lights and their reflection. Drawn inside `field.js`’s context. |
| `folds.js` | How each room’s cards swing out of the way as the camera passes. |
| `take.js` | The entry visual: the reel opened into code, structure, picture and sound. Drawn inside `field.js`’s context. |
| `benches.js` | The benches you operate: ledger, frames, prosody, guard, retrieval, counter. |
| `benches-media.js` | The benches you watch and inspect: screening, survey, passes, and the full-screen viewer. |
| `resume.html`, `resume.js`, `resume.css`, `covers.js` | The résumé page. |
| `shader-window/` | The atelier. `card.js` is the room, `engine.js` bakes and paints, `scene.js` turns a project into a drawing, `glsl.js` holds the shaders. |
| `style.css` | Everything visual on the page. |
| `perf.js` | The `?perf` readout. Not loaded otherwise. |
| `scripts/portfolio.mjs` | Checks the data and writes the HTML fallback, JSON-LD and `llms.txt`. |
| `scripts/perf-scroll.mjs` | Scrolls the whole site and paints in the atelier with real input in Playwright, and prints frame-time percentiles. |
| `scripts/bake-gallery.mjs` | Paints the wall pictures and thumbnails in `media/gallery/` with the atelier’s engine. |
| `scripts/subset-cjk.py` | Rebuilds the small Chinese font from the characters the site uses. |

## Adding a project

1. Copy an object in `SN.projects` in `data/profile.js` and give it a new lowercase `id`. Only `id`, `title`, `summary` and `wing` are required. Put it next to the other works of its wing. The comment at the top of the file lists the rest.
2. Everything else is generated in array order. In a wing with a shared room the work joins the shelf, and the walk stays as long as it was. In any other wing it gets its own room and portal. Without a `bench` it gets a proof sheet built from its facts, features and media.
3. Refresh the generated files:

```sh
node scripts/portfolio.mjs           # writes index.html sections and llms.txt
node scripts/portfolio.mjs --check   # verifies only
```

4. Paint its wall pictures with `node scripts/bake-gallery.mjs <id>`. This needs Playwright, not a GPU. Until then its frames are lit but empty and its atelier thumbnail is blank. The live drawing works either way. The `window` field picks what is drawn.
5. If the copy uses new Chinese characters, rebuild the font. Until then those characters use the visitor’s system font. The script’s header explains how to get the two source files.

The résumé builds itself from the same file.

### Films that arrive later

`ai-atelier` and `yifang` show stills until their excerpts are published. Put the file at `media/atelier-excerpt.mp4` or `media/yifang-excerpt.mp4`, run `node scripts/portfolio.mjs`, and commit. The film takes over the screen in the gallery and the résumé, with no code change. Publish excerpts only, never the full cuts of `naiguang` and `yifang`.

## What hangs in the corridor

Between two portals the walls fold inwards, and each fold holds a framed picture of the work ahead: chalk on the left, oil on the right. At a shared room that is whichever work is on show. The bay before the atelier shows all of them. The wall plates open in two batches, the nearest works first. Click a frame to put that work on the easel.

Every portal, and the strip of wall under the pictures, shows its room’s own data. A project picks its motif with `room.motif`. Where a motif is a count, the number comes from the project’s first fact.

| Motif | What you see |
|---|---|
| `film` | The reel’s frame marks, one per ten frames, round the door and under the pictures. Frame times of your own visit stand along the floor. |
| `tests` | One lamp per smoke test round the door, and takes with their pauses left open under the pictures. |
| `wave` | The reel’s 152 loudness windows, on the frame and under the pictures. |
| `checks` | One gate per guardrail check. You pass through all of them. |
| `points` | One point per passage of fact, threaded to its nearest neighbour. Drafts are kept apart, in amber. |
| `steps` | One step per deploy. |
| `stations` | One stop per station of the tour, joined by a route. |
| `strata` | Terrain lines, stacked. |
| `windows` | A wall of windows, some lit. |
| `stitch`, `bristle`, `squares` | Thread, paint strokes, and one square cut from three materials. |
| `studio` | The atelier’s door: one tick per picture, and warm light in the room behind it. |
| `frames` | The default for a new project: a measured ring. |

## How the corridor stays smooth

- Cards and WebGL share one projection. While the camera moves, a card changes only `transform` and `opacity`. No blur, filter or `z-index` is written per frame. Once the camera passes a room, its cards follow a fold from `folds.js`, which depends only on where the camera is. At rest every card has the same flat transform, so text sits on whole pixels and no layer is rebuilt.
- There are two WebGL contexts and never two drawing in one frame. The corridor draws only while something in it moves. The easel draws only while the camera is at rest in the atelier, stops the moment it moves, and keeps its baked drawings in memory. `SN.gpu` counts both and any overlap.
- Every program in both contexts is compiled, linked and drawn once, hidden, before either canvas is shown.
- Picking another work from a shelf refills the buffers of that room’s frame and walls. Nothing is compiled, and no other room is touched.
- Where a picture wall covers the building, the building is not worked out underneath it. The plates load one at a time while the camera is still.
- The corridor is one full-screen shader plus a handful of instanced draws into a texture, then a lens pass to the screen. While the reel plays and the camera rests, only the lens pass repeats.
- At speed the scene is drawn at down to three quarters size and sharpens as the camera slows. If a GPU still can’t keep up it drops further, to half at the least. Cards and the entry’s layers always stay sharp.
- The wheel feeds a critically damped camera. It settles on a room only after 480 ms without wheel input and once it has almost stopped.
- The frame loop stops when the camera, the pointer and the benches are at rest.
- Without WebGL2 a 2D canvas draws a simpler corridor. Reduced motion opens the reading view first.

## Measuring it

```sh
npm i --no-save playwright
node scripts/perf-scroll.mjs --channel=chrome            # this checkout, on the real GPU
node scripts/perf-scroll.mjs --channel=chrome --root=../other-checkout
```

It measures the corridor on the wheel, there and back, and then the easel under a moving brush. The gate for each is avgFps ≥ 58, p95 ≤ 18 ms and no frame above 50 ms after the first second, on a GTX 1050 Ti class GPU at 1920 × 1080. The script prints the renderer it got and judges frame times only on a real GPU. It fails on any renderer if a shader is compiled after the page is lit, two contexts draw in one frame, anything is drawn at rest, or a request leaves the site. It also puts every work of the shared rooms on show once. `qa/depth-v45/` holds the last review: screenshots and measured numbers.

## Ground rules

- Client work is “an education studio”. No personal names, prices, contracts, filing numbers or addresses, in text or in any frame of a clip. The only link is the client’s public brand site.
- Data on a bench that isn’t real says so on the bench. The practice ledger is simulated, because student recordings and grades are private.
- The calibration layers are estimates from public data. Two of them (GlobalBuildingAtlas, FABDEM) carry non-commercial licences.
- Sounds are recorded foley from `arsenal/sfx/`, off until the visitor turns them on. Nothing is synthesized.
- Fonts are self-hosted under the SIL Open Font License. Licences sit next to the files.
- `media/motion-reel.mp4` is the 1080p60 master. `arsenal/video/motion-reel-scrub.mp4` is an all-intra 720p proxy at 30 fps, used only while the scrubber is being dragged.
- Refresh `media/social-preview.png` (1200 × 630) when the entry room changes.

`portfolio.js`, `portfolio.css`, `stack.js`, `practice-demo.html`, `data/portfolio.js` and `media/builder.png` belong to the earlier homepage. Nothing links to them now.
