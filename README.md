# sunning.dev

Sun Ning’s bilingual AI portfolio. Open `index.html` directly or serve this directory locally. The homepage, case studies and résumé work without a database, API key, package installation or external fonts.

## Main pages

- `index.html` loads the AI portfolio and projects. Drag the layer stack, click a plate to open a case, or press Ctrl/Cmd + K to search.
- `resume.html?lang=en` and `resume.html?lang=zh` are one-page résumés with print styles and a copyable bio.
- `?lang=en&focus=motion-engine,dual-rag,voice-edu-platform` moves up to three cases to the front. Their order controls the illustration, introduction and project sequence. Unknown and duplicate IDs are ignored.
- `?lang=zh#work/dual-rag` opens the retrieval case directly. The demo uses sample text and local keyword matching. Private indexes stay offline.
- `practice-demo.html` is an isolated, silent, sample workflow. It never accesses the microphone.
- `gallery.html` preserves the nine-room presentation. Historic `#room-0` through `#room-8` links still work.
- The homepage hero plays the real 18-second 60 fps render (`media/motion-reel.mp4`, muted, paused off-screen and under reduced motion). `stack.js` (the projected layer stack) is kept but no longer loaded. `covers.js` generates the six covers. They respond to display size and require no WebGL driver.

## Adding a case

Copy a row in `data/portfolio.js`. Give it a stable lowercase, hyphenated ID, an existing group (`ai`, `product`, `lab`) and English/Chinese pairs for title, category, role, pitch, built and evidence. Use the actual scope and outcome. Supply a local `cover` path (around 960 × 658), `stack` array and optional HTTPS `url`. Omit `demo` for a standard case. `draft: true` hides an entry from the visible list, but all deployed code is public. Keep private drafts outside the repository.

After changes run

```sh
node scripts/portfolio.mjs
node scripts/portfolio.mjs --check
```

This refreshes the readable HTML fallback, Schema.org profile and `llms.txt` from the same public entries. The check validates required translations, assets, IDs and résumé links. The résumé is a deliberate four-case selection and can be edited separately. The main sharing card is `media/builder.png`. Review page previews before publishing.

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
- `?lang=en#work/motion-engine` opens a case study. Keep the six project IDs stable. The drawer copies public URLs using the canonical domain in `index.html`.
- Focus the reel waveform and use ← or → to step one frame, Shift + arrow to step one second, or Space to play or pause. Reduced-motion and data-saving preferences disable autoplay.
- Contact drafts live in memory for the current page only. Visitors can copy the draft and contact Sun Ning via email, WeChat or LinkedIn. If clipboard access is blocked, the WeChat button offers a selectable ID in place.
- The example project’s 149 checks refer to a December 2026 local workflow simulation. The counter replays that snapshot.
- Keep the waveform samples and chapter frame numbers in `data/profile.js` in sync with the reel. Refresh `media/social-preview.png` (1200 × 630) when changing the spatial gallery.
