# sunning.dev

[![Open the site](https://img.shields.io/badge/PORTFOLIO-sunning.dev-c8301b?style=for-the-badge&labelColor=172a3a)](https://sunning.dev)
[![Résumé](https://img.shields.io/badge/RÉSUMÉ-one_A4_page-3b6ca8?style=for-the-badge&labelColor=172a3a)](https://sunning.dev/resume.html?lang=en)
[![No dependencies](https://img.shields.io/badge/PLAIN_WEBGL2-no_dependencies-1f6f43?style=for-the-badge&labelColor=172a3a)](./fold.js)

[![Thirteen works on one folded sheet, one of them open and in colour](./qa/v5/home-en-1440x900.jpg)](https://sunning.dev)

Sun Ning’s portfolio. Thirteen works stand on one sheet of paper, folded like a Chinese accordion book so that all of them fit on one screen. A folded work is a graphite drawing. Point at it and it opens, takes oil paint and starts to move. Press the red button and you are on its page, where you can use the thing itself: grade a take, scrub a film frame by frame, strip the calibration layers off a map, paint on the easel.

Static files, no build step, no requests to other hosts.

```sh
python3 -m http.server 8000 --bind 127.0.0.1   # then open http://localhost:8000/
```

Serve the folder over HTTP. Opened as a plain file, browsers won’t hand local images to WebGL.

## How it is organised

There are two places and no others.

| Address | What it is |
|---|---|
| `/` | The sheet, then the “Work with me” brief below it. About two screens in all. `?lang=en` or `?lang=zh` sets the language. |
| `/#work/dual-rag` | One work: the picture, what it is, one thing to press. The part you can operate is under it, then the facts. |
| `/resume.html` | The same works as a page to skim. Prints on one A4 sheet in either language. |
| `/gallery.html` | Redirects to `/` and keeps the query and hash. |

Three rules keep it calm. Please keep them when you change something.

1. **All the works in one look.** A new work makes the folds narrower. It never makes the page longer.
2. **One thing in colour, one red button.** Folded works are grey. The open one is in colour, and cinnabar marks the one action that matters on the screen.
3. **Native scroll.** Nothing takes over the wheel, and nothing moves that you didn’t touch, except a silent film on the open fold.

Old links to `#room-N` from the earlier corridor open the work, or the brief, that stood in that room.

## Files

| File | Job |
|---|---|
| `data/profile.js` | All facts and copy, in both languages. The only file to edit for content. |
| `data/samples.js` | Sample data for the benches: simulated practice takes and grades, waveforms, policy rules and cases, retrieval passages. |
| `data/survey.js` | Calibration layers for the campus bench. Loaded when that page is opened. Its header lists sources and licences. |
| `data/slots.js` | Written by `scripts/portfolio.mjs`: which optional films are in `media/`. |
| `app.js`, `style.css` | The two places, the header, the brief, language, links and keyboard. |
| `fold.js` | The folded sheet, in plain WebGL2. |
| `benches.js`, `benches-media.js`, `bench.css` | The parts you operate (ledger, frames, prosody, guard, retrieval, counter), the parts you watch (screening, survey, passes) and the full-size viewer. |
| `shader-window/` | The easel on the InkBloom page. `easel.js` is the controls, `engine.js` bakes and paints, `scene.js` turns a project into a drawing, `plates.js` makes the sheet’s pictures, `glsl.js` holds the shaders. |
| `resume.html`, `resume.js`, `resume.css`, `covers.js` | The résumé. |
| `scripts/portfolio.mjs` | Checks the data and writes the HTML fallback, JSON-LD and `llms.txt`. |
| `scripts/perf-scroll.mjs` | Uses the site with real input in Playwright. Prints frame times and checks the GPU rules below. |
| `scripts/bake-plates.mjs` | Draws and paints the sheet’s pictures in `media/fold/`. |
| `scripts/bake-gallery.mjs` | Paints the easel’s finished pictures and thumbnails in `media/gallery/`. |
| `scripts/subset-cjk.py` | Rebuilds the small Chinese font from the characters the site uses. |

## Adding a work

1. Copy an object in `SN.projects` in `data/profile.js` and give it a new lowercase `id`. Put it next to the other works of its wing. The comment at the top of the file lists the fields.
2. Draw and paint its fold, then refresh the generated files:

```sh
node scripts/bake-plates.mjs <id>    # needs Playwright, not a GPU
node scripts/bake-gallery.mjs <id>   # its finished picture for the easel
node scripts/portfolio.mjs           # writes index.html sections, data/slots.js and llms.txt
node scripts/portfolio.mjs --check   # verifies only
```

3. If the copy uses new Chinese characters, run `scripts/subset-cjk.py`. Its header says where to get the two source fonts. The check fails until you do.
4. After changing any script, style or data file, raise the one cache key (`?v=…`) everywhere it appears. The check fails if two keys are in use.

Its fold, its page and its résumé entry are generated from that one object. Without a `bench` the page shows its picture and facts.

### Films that arrive later

`ai-atelier` and `yifang` show stills until their excerpts are published. Put the file at `media/atelier-excerpt.mp4` or `media/yifang-excerpt.mp4`, run `node scripts/portfolio.mjs`, and commit. The film takes over the screen, with no code change. Publish excerpts only, never the full cuts of `naiguang` and `yifang`.

## How it stays smooth

- There are two WebGL contexts, the sheet and the easel, and never two drawing in one frame. The easel waits while the sheet moves. The sheet is held while a work page is open.
- Every program in both contexts is compiled, linked and drawn with once before the sheet is shown.
- The sheet is thirteen draws of a few triangles, and its loop stops when the last fold comes to rest.
- Films never pass through WebGL. Once a fold is still, a plain `<video>` lies over the open picture.
- Without WebGL2 the sheet is laid out with plain images. With reduced motion, folds open at once and nothing plays by itself.

```sh
npm i --no-save playwright
node scripts/perf-scroll.mjs --channel=chrome --headed            # this checkout, on the real GPU
node scripts/perf-scroll.mjs --channel=chrome --root=../other     # another checkout
```

The gate for the sheet, the scroll, the page changes and the easel is avgFps ≥ 58, p95 ≤ 18 ms and no frame above 50 ms, on a GTX 1050 Ti class GPU at 1920 × 1080. Frame times are judged only on a real GPU. On any renderer the script fails if a shader is compiled after the page is lit, two contexts draw in one frame, anything is drawn or requested at rest, a fold or page doesn’t open, a film hides its play button, a request leaves the site or a script throws. The last review is in [`qa/v5/`](qa/v5/README.md).

## Ground rules

- Client work is “an education studio”. No personal names, prices, contracts, addresses or filing numbers, in text or inside a picture. The only link is the client’s public brand site.
- Data on a bench that isn’t real says so on the bench. The practice ledger is simulated, because student recordings and grades are private. The product itself is in production, and the page says that too.
- The calibration layers are estimates from public data. Two of them (GlobalBuildingAtlas, FABDEM) carry non-commercial licences.
- Sounds are recorded foley from `arsenal/sfx/`, played only when a visitor asks for them. Nothing is synthesized.
- Fonts are self-hosted under the SIL Open Font License. Licences sit next to the files. Microsoft YaHei and PingFang SC come first among the system fonts, so a missing character never shows as a box.
- `media/motion-reel.mp4` is the 1080p60 master. `arsenal/video/motion-reel-scrub.mp4` is an all-intra 720p proxy at 30 fps, used only while the scrubber is being dragged.

`portfolio.js`, `portfolio.css`, `stack.js`, `practice-demo.html`, `data/portfolio.js` and `media/builder.png` belong to an earlier homepage. Nothing links to them now.
