# sunning.dev

Sun Ning’s portfolio: a corridor of rooms you move through with the wheel, a finger, the keyboard or the focus ring. Each project hangs in its own room with a bench you can use. Static files, no build step, no requests to other hosts.

```sh
python3 -m http.server 8000 --bind 127.0.0.1   # then open http://localhost:8000/
```

Serve the folder over HTTP. Opened as a plain file, the page still works, but the browser blocks the WebGL module and a simpler corridor is drawn instead.

## Pages

| Address | What it is |
|---|---|
| `/` | The corridor. `?lang=zh` or `?lang=en` sets the language. |
| `/#room-3` | Opens at a room. Numbers follow the order below. |
| `/#work/dual-rag` | Opens a project’s details. Use these for links that must last, because room numbers move when a project is added. |
| `/gallery.html` | Redirects to `/` and keeps the query and hash. |
| `/resume.html` | One A4 page in either language, with print styles. |
| `/?perf` | Adds a small readout: display pacing, GPU time of the corridor and of the shader window, and whether two WebGL contexts ever drew in one frame. |
| `/?sheet=0` | Fixes the quality of the shader window, from 0 (full) to 3 (smallest). For screenshots and tests. |

Rooms: 00 entry, 01–06 projects in the order of `SN.projects`, then the numbers, work with me, and contact.

## Files

| File | Job |
|---|---|
| `data/profile.js` | All facts and copy, in both languages. The only file to edit for content. |
| `data/samples.js` | Sample data for the benches: waveforms, policy rules and cases, retrieval passages. |
| `app.js` | Rooms, camera, header, gauge, focus ring, drawer, reading view, language. |
| `field.js` | The WebGL2 corridor (Three.js from `arsenal/vendor/three`). |
| `benches.js` | The six benches. |
| `shader-window/card.js` | The shader window as a card: tabs, channels, drawing selector, captions, readout. |
| `shader-window/engine.js` | Its raw WebGL2 engine: bakes a drawing once, then runs a brush trail and one composite per frame. |
| `shader-window/scene.js` | Turns project data into a drawing. |
| `shader-window/glsl.js` | The shaders. |
| `loupe.js` | The two lenses: over the reel, and over the numbers. |
| `style.css` | Everything visual on the page. |
| `perf.js` | The `?perf` readout. Not loaded otherwise. |
| `scripts/portfolio.mjs` | Checks the data and writes the HTML fallback, JSON-LD and `llms.txt`. |
| `scripts/perf.mjs` | Measures the page under continuous wheel and pointer input. |
| `scripts/subset-cjk.py` | Rebuilds the small Chinese font from the characters the site uses. |

## Adding a project

1. Copy an object in `SN.projects` in `data/profile.js` and give it a new lowercase `id`. Only `id`, `title` and `summary` are required. The comment at the top of the file lists the rest.
2. Its room, gauge stop, portal, reading section, drawer and index row are generated in array order. Without a `bench` it gets a proof sheet built from its facts, features and media.
3. The shader window draws the project too, on the entry board and wherever a room has no `bench`. Without any setting it cuts a specimen from the title and facts. A `window` field asks for something else:

   ```js
   window: { kind: "image", src: "media/shot.jpg" }
   window: { kind: "video", poster: "media/poster.jpg", frames: 1080 }
   window: { kind: "graph", nodes: [{ id: "a", at: [-4, 0], label: { en: "Input", zh: "输入" } }, …], links: [["a", "b"]] }
   ```

4. Refresh the generated files:

```sh
node scripts/portfolio.mjs           # writes index.html sections and llms.txt
node scripts/portfolio.mjs --check   # verifies only
```

5. If the copy uses new Chinese characters, rebuild the font. Until then those characters use the visitor’s system font. The script’s header explains how to get the two source files.

The résumé is a separate, deliberate selection. Edit `resume.html` by hand.

## How the corridor stays smooth

- Cards and WebGL share one projection. While the camera moves, a card changes only `transform` and `opacity`. No blur, filter or `z-index` is written per frame. At rest the transform is removed, so text sits on whole pixels.
- The wheel feeds a critically damped camera. It settles on a room only after 480 ms without wheel input and once it has almost stopped.
- Depth of field is drawn in WebGL. Rooms further than the next one appear as soft plates in the shader.
- The light between the portals is computed at a third of the resolution. Only the lamp tubes are drawn sharp.
- The frame loop stops when the camera, the pointer and the benches are at rest.
- Without WebGL2 a 2D canvas draws a simpler corridor. Reduced motion opens the reading view first.

## The shader window

The entry room holds a drawing that is computed on the visitor’s GPU. It arrives as chalk on blueprint. Where the pointer passes, it turns into thick paint.

- One sheet is baked once per drawing: a small ray tracer finds the shapes, and from its result come line work, depth, and paint strokes with height. After that a frame costs two passes, the brush trail and the composite. The loop stops when nothing moves.
- Up to three drawings stay baked, so going back to one is instant. If a display can’t keep up, the sheet gets smaller, one step at a time.
- The page has one engine and one canvas for all windows. The canvas moves to the card whose room is in focus. Outside it the loop is off and the baked textures stay.
- Only one WebGL context works in any frame. The corridor goes first, and while it moves the window waits. While the window draws, the corridor’s parallax holds still. `SN.gpu.overlaps` counts exceptions and should stay at 0.
- Nothing is drawn before every program on the page is linked, so no shader is compiled while someone scrolls.
- Touch screens paint by tapping. Reduced motion shows the finished painting. Without WebGL2 there is a still, `media/window-still.jpg`.

## Measuring

```sh
npm i -g playwright && npx playwright install chromium
NODE_PATH=$(npm root -g) node scripts/perf.mjs            # opens a window and uses your GPU
NODE_PATH=$(npm root -g) node scripts/perf.mjs --strict   # exits with 1 if the gate is missed
```

It turns the wheel 120 px every 35 ms through the whole site and back, then sweeps the pointer over the shader window, and prints avgFps, p50, p90, p95, p99 and maxMs. The gate, for a GTX 1050 Ti class GPU at 1920 × 1080: at least 57 fps, p95 at most 18 ms, and no frame over 50 ms after the first second. `qa/` holds the last report.

## Ground rules

- Client work stays anonymous: no company or personal names, domains or addresses, including in links.
- Sounds are recorded foley from `arsenal/sfx/`, off until the visitor turns them on. Nothing is synthesized.
- Fonts are self-hosted under the SIL Open Font License. Licences sit next to the files.
- `media/motion-reel.mp4` is the 1080p60 master. `arsenal/video/motion-reel-scrub.mp4` is an all-intra 720p proxy at 30 fps, used only while the scrubber is being dragged.
- Refresh `media/social-preview.png` (1200 × 630) and `media/window-still.jpg` (1280 × 720) when the entry room changes.

`portfolio.js`, `portfolio.css`, `covers.js`, `stack.js`, `practice-demo.html`, `data/portfolio.js` and `media/builder.png` belong to the earlier homepage. Nothing links to them now.
