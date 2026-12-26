# sunning.dev

Sun Ning’s bilingual portfolio. The homepage opens on a live WebGL drawing, a cross-hatched graphite square that turns to thick oil under the pointer, then moves to plain paper with one wide workbench for each project. There is no build step, package install, API key or outside request.

Serve this directory over HTTP (see Local Preview). Browsers block ES modules on `file://`, so opening `index.html` from disk shows only the plain-text version.

## Main pages

- `index.html` is the exhibition: the painted frontispiece (`#top`), the project spreads (`#work`), `#method` and `#offers`.
- `index.html?view=reader` is the clean reader: every project, number and contact on one screen. The button in the top bar switches between the two.
- `resume.html?lang=en` and `resume.html?lang=zh` print to one A4 page. All of their copy comes from the data files.
- `?lang=zh#work/dual-rag` opens a project directly. `?focus=motion-engine,dual-rag` moves up to three projects to the front.
- `?q=0` to `?q=4` locks the resolution of the drawing (0 is the finest). Without it, the stage measures frame time and steps down when it has to. `?wheel=1` turns the Windows wheel smoothing on elsewhere, for testing.
- `gallery.html` keeps the earlier nine-room presentation. Old `#room-0` to `#room-8` links redirect there. `practice-demo.html` is a silent sample workflow and records nothing.

## How the homepage works

| File | Job |
|---|---|
| `atelier/shaders.js` | All GLSL for the one scene: raymarched world, brush dabs, hatching and paint layers, brush trail, composite |
| `atelier/stage.js` | The WebGL 2 pipeline, camera (`VIEW`), opening gesture and quality levels. No library |
| `atelier/main.js` | Builds the page from the data files, mounts every demo once, starts and stops the stage, reader, language, contact |
| `atelier/widgets/*.js` | One interactive demo per project, plus `specimen.js` for any project without one |
| `atelier/wheel.js` | Critically damped smoothing for a notched mouse wheel on Windows |
| `assets/paint/*.webp` | The paper tile and three brush strokes, coloured by CSS |

**Bake once, then composite.** The raymarched scene, the dabs and the hatching are drawn once per window size into a few textures. The bake goes out in bands, and each band waits for the last to finish, so a slow GPU never builds up a queue. After that a frame is two passes: the brush trail (320 × 200) and one composite. When nothing is moving the loop stops itself.

**No GPU work below the fold.** An `IntersectionObserver` stops the stage as soon as `#top` leaves the viewport, and starts it again from the same textures on the way back. Opening a project link directly draws nothing until the visitor scrolls up. To check it, open the console and compare `__stage.stats.frames` before and after scrolling `#work`.

**Nothing on `:root` animates.** Each spread sets its own pigment on its own section, so scrolling never restyles the document.

With `prefers-reduced-motion` the stage draws one finished picture and never loops. Without WebGL 2 the page shows `media/atelier-still.jpg` and keeps all text and demos. Sound is off by default and uses only the recorded files in `arsenal/sfx/`.

## Adding a project

1. Add an entry to `SN.projects` in `data/profile.js`. It needs a lowercase hyphenated `id`, `title`, `short`, `summary` and `facts`, in English and Chinese. That is enough for a full spread in `#work`, a line in `#index` and in the reader, and a row on the résumé.
2. Optional: a `stage` block sets the `pigment`, `accent` and `caption`, and names a `widget` from `atelier/widgets/`. Without a widget, the bench shows the project’s own media, facts and features. No shader code is involved.
3. Optional: a row with the same `id` in `data/portfolio.js` adds the longer copy (`role`, `pitch`, `built`, `evidence`). `draft: true` hides that row, but everything deployed is public.
4. If the Chinese copy changed, rebuild the display font with `python3 scripts/subset-cjk.py path/to/NotoSerifSC.ttf`. Characters outside the subset fall back to the system serif.
5. Refresh the text fallback, Schema.org profile and `llms.txt`:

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
- Keep project IDs stable, because published links use them.
- Focus the reel waveform and use ← or → to step one frame, Shift + arrow to step one second, or Space to play or pause. Reduced-motion and data-saving preferences disable autoplay.
- Contact drafts live in memory for the current page only. Visitors can copy the draft and contact Sun Ning via email, WeChat or LinkedIn. If clipboard access is blocked, the WeChat button offers a selectable ID in place.
- The practice platform is live in production. Its 163 of 163 result refers to the automated smoke tests. The demos on this site use sample data.
- Keep the waveform samples and chapter frame numbers in `data/profile.js` in sync with the reel. Refresh `media/social-preview.png` (1200 × 630) when changing the spatial gallery.
