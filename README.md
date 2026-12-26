# sunning.dev

Sun Ning’s bilingual portfolio. The homepage is a live WebGL drawing: a pencil study for each project, which the visitor paints over in thick oil. There is no build step, package install, API key or outside request.

Serve this directory over HTTP (see Local Preview). Browsers block ES modules on `file://`, so opening `index.html` from disk shows only the plain-text version.

## Main pages

- `index.html` is the live stage. Scrolling to a project, or picking it in the index, swaps the drawing, palette and optics, and brings up a working demo that changes the drawing.
- `index.html?view=reader` is the clean reader: every project, number and contact on one screen. The button in the top bar switches between the two.
- `resume.html?lang=en` and `resume.html?lang=zh` print to one A4 page. All of their copy comes from the data files.
- `?lang=zh#work/dual-rag` opens a project directly. `?focus=motion-engine,dual-rag` moves up to three projects to the front.
- `?q=0` to `?q=5` locks the render quality (0 is the finest). Without it, the stage measures frame time, lowers the resolution when frames run slow, and raises it again only while the page is still.
- `gallery.html` keeps the earlier nine-room presentation. Old `#room-0` to `#room-8` links redirect there. `practice-demo.html` is a silent sample workflow and never uses the microphone.

## How the stage works

| File | Job |
|---|---|
| `atelier/shaders.js` | All GLSL: the opening room, the plate baker, brushwork, graphite, paper and lens passes |
| `atelier/stage.js` | Render pipeline: what gets redrawn and when, transitions, sleep and wake, the quality governor |
| `atelier/plates/*.js` | The project drawings, made with 2D canvas. `kit.js` is the drawing kit, `diagram.js` draws any project described in data |
| `atelier/main.js` | Builds the page from the data files, follows the scroll, reader mode, language, contact |
| `atelier/glide.js` | Smooths the notches of a mouse wheel. Trackpads, touch, inner scroll areas and reduced motion keep native scrolling |
| `atelier/widgets/*.js` | One interactive demo per project. A widget changes its drawing with `ctx.plate()` and paints on it with `ctx.brush()` |

Only the opening is a 3D scene. It is raymarched once, in tiles, and kept as a texture. Every project shows a flat picture (an image, a video or a canvas drawing) that goes through the same shaders:

1. **Bake**: relief from brightness, surface normals, stroke direction along edges and a palette. Runs when the picture changes.
2. **Paint**: two passes of brush dabs over the bake. Runs with the bake.
3. **Ink**: the pencil drawing. Runs when the scroll position or the picture changes.
4. **Trail, sheet, lens**: where the visitor has brushed, and the final page. Run while something is moving.

When the brush, ripples, transitions and scrolling have settled, the page stops requesting frames. A scroll, pointer move, key press or demo wakes it. All shaders compile before the first drawing appears, so scrolling never compiles one. `window.__stage.stats` counts how often each pass has run.

The drawing never enters the text column, so copy always sits on bare paper. Page colours are fixed per section and never animate.

With `prefers-reduced-motion` the stage draws stills and never loops. Without WebGL 2 the page shows `media/atelier-still.jpg` and keeps all text and demos. Sound is off by default and uses only the recorded files in `arsenal/sfx/`.

## Adding a project

1. Add an entry to `SN.projects` in `data/profile.js`: a lowercase hyphenated `id`, English and Chinese copy, `facts`, and a short `stamp` for the index. Then add a `stage` block with one of these pictures. No shader needs editing.

   ```js
   stage: { image: "media/screenshot.jpg" }                                  // add depth: "…" for a matching depth map
   stage: { video: "media/clip.mp4", poster: "media/clip.jpg" }              // plays once on arrival
   stage: { plate: { nodes: [{ id: "app", shape: "screen", label: { en: "App", zh: "应用" } },
                             { id: "db", shape: "drum", label: "Postgres" }],
                     links: [["app", "db"]] } }                              // shapes: block, screen, phone, stack, drum, gate
   stage: { plate: "reel" }                                                  // a drawing in atelier/plates/
   ```

   Leave `stage` out and the project's own title, figures and tools become the drawing. `widget`, `caption`, `pigments` and the other options are listed at the top of `data/profile.js`.
2. Add a row with the same `id` to `data/portfolio.js`, with `role`, `pitch`, `built` and `evidence` in both languages. `draft: true` hides it, but everything deployed is public.
3. If the Chinese copy changed, rebuild the display font with `python3 scripts/subset-cjk.py path/to/NotoSerifSC.ttf`. Characters outside the subset fall back to the system serif.
4. Refresh the text fallback, Schema.org profile and `llms.txt`:

```sh
node scripts/portfolio.mjs
node scripts/portfolio.mjs --check
```

The sharing card is `media/atelier-card.jpg` (1200 × 630).

## Spatial gallery

- **Hand-projected Z-axis spatial gallery (`app.js`, `style.css`)**: Zero runtime dependencies, zero 3D libraries, zero build step. Every placard and stage is projected per frame (`scale = focal / distance`, atmospheric fog, focal-plane reading plateaus, velocity-driven dust streaks), gracefully adapting into a pocket spatial mode below `1024px` and honoring `prefers-reduced-motion` / flat reading mode.
- **Live multi-aspect preview & verification lens**: Interactive `16:9 / 1:1 / 9:16` parametric launch-frame sketch powered by analytical spring curves (`CSS linear()`), paired with an inspection lens that maps every headline metric to its engineering significance and proof.
- **Gallery data** — `data/profile.js` contains shared contact details, the gallery catalog, figures, media, and language controls.
- **Privacy & performance first**: 100% static, self-hosted `woff2` typefaces (`Instrument Sans` & `IBM Plex Mono`, SIL OFL), real `1920×1080 @ 60fps` Remotion showreel (`media/motion-reel.mp4`), zero trackers, zero third-party network requests.

## Local Preview

```sh
python3 -m http.server 8000 --bind 127.0.0.1
# open http://localhost:8000/
```

## Portfolio links and controls

- `?lang=zh#room-2` opens the motion studio. Type up to 32 characters and press Enter to replay all three formats.
- Keep the six project IDs stable, because published links use them.
- Focus the reel waveform and use ← or → to step one frame, Shift + arrow to step one second, or Space to play or pause. Reduced-motion and data-saving preferences disable autoplay.
- Contact drafts live in memory for the current page only. Visitors can copy the draft and contact Sun Ning via email, WeChat or LinkedIn. If clipboard access is blocked, the WeChat button offers a selectable ID in place.
- The practice platform is live in production. Its 163 of 163 result refers to the automated smoke tests. The demos on this site use sample data.
- Keep the waveform samples and chapter frame numbers in `data/profile.js` in sync with the reel. Refresh `media/social-preview.png` (1200 × 630) when changing the spatial gallery.
