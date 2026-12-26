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
| `/?perf` | Adds a small readout of frame pacing, GPU time and draw calls on the current machine. |

Rooms: 00 entry, 01–06 projects in the order of `SN.projects`, then the numbers, work with me, and contact.

## Files

| File | Job |
|---|---|
| `data/profile.js` | All facts and copy, in both languages. The only file to edit for content. |
| `data/samples.js` | Sample data for the benches: waveforms, policy rules and cases, retrieval passages. |
| `app.js` | Rooms, camera, header, gauge, focus ring, drawer, reading view, language. |
| `field.js` | The WebGL2 corridor (Three.js from `arsenal/vendor/three`). |
| `benches.js` | The six benches. |
| `loupe.js` | The two lenses: over the reel, and over the numbers. |
| `style.css` | Everything visual on the page. |
| `perf.js` | The `?perf` readout. Not loaded otherwise. |
| `scripts/portfolio.mjs` | Checks the data and writes the HTML fallback, JSON-LD and `llms.txt`. |
| `scripts/subset-cjk.py` | Rebuilds the small Chinese font from the characters the site uses. |

## Adding a project

1. Copy an object in `SN.projects` in `data/profile.js` and give it a new lowercase `id`. Only `id`, `title` and `summary` are required. The comment at the top of the file lists the rest.
2. Its room, gauge stop, portal, reading section, drawer and index row are generated in array order. Without a `bench` it gets a proof sheet built from its facts, features and media.
3. Refresh the generated files:

```sh
node scripts/portfolio.mjs           # writes index.html sections and llms.txt
node scripts/portfolio.mjs --check   # verifies only
```

4. If the copy uses new Chinese characters, rebuild the font. Until then those characters use the visitor’s system font. The script’s header explains how to get the two source files.

The résumé is a separate, deliberate selection. Edit `resume.html` by hand.

## How the corridor stays smooth

- Cards and WebGL share one projection. While the camera moves, a card changes only `transform` and `opacity`. No blur, filter or `z-index` is written per frame. At rest the transform is removed, so text sits on whole pixels.
- The wheel feeds a critically damped camera. It settles on a room only after 480 ms without wheel input and once it has almost stopped.
- Depth of field is drawn in WebGL. Rooms further than the next one appear as soft plates in the shader.
- The frame loop stops when the camera, the pointer and the benches are at rest.
- Without WebGL2 a 2D canvas draws a simpler corridor. Reduced motion opens the reading view first.

## Ground rules

- Client work stays anonymous: no company or personal names, domains or addresses, including in links.
- Sounds are recorded foley from `arsenal/sfx/`, off until the visitor turns them on. Nothing is synthesized.
- Fonts are self-hosted under the SIL Open Font License. Licences sit next to the files.
- `media/motion-reel.mp4` is the 1080p60 master. `arsenal/video/motion-reel-scrub.mp4` is an all-intra 720p proxy at 30 fps, used only while the scrubber is being dragged.
- Refresh `media/social-preview.png` (1200 × 630) when the entry room changes.

`portfolio.js`, `portfolio.css`, `covers.js`, `stack.js`, `practice-demo.html`, `data/portfolio.js` and `media/builder.png` belong to the earlier homepage. Nothing links to them now.
