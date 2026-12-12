# sunning.dev

Personal site & spatial portfolio of **Sun Ning (孙柠)** — AI-native product & 60fps programmatic video builder.

Live: **[https://sunning.dev](https://sunning.dev)**

## Architecture

- **Hand-projected Z-axis spatial gallery (`app.js`, `style.css`)**: Zero runtime dependencies, zero 3D libraries, zero build step. Every placard and stage is projected per frame (`scale = focal / distance`, atmospheric fog, focal-plane reading plateaus, velocity-driven dust streaks), gracefully adapting into a pocket spatial mode below `1024px` and honoring `prefers-reduced-motion` / flat reading mode.
- **Live multi-aspect preview & verification lens**: Interactive `16:9 / 1:1 / 9:16` parametric launch-frame sketch powered by analytical spring curves (`CSS linear()`), paired with an inspection lens that maps every headline metric to its engineering significance and proof.
- **Single bilingual source of truth (`data/profile.js`)**: Every project, figure, capability and EN / 中文 string lives in one structured data module (`?lang=zh` / `?lang=en` deep-linkable).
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
- Contact drafts live in memory for the current page only. The visitor copies a message and sends it through LinkedIn.
- The example project’s 149 checks refer to a December 2026 local workflow simulation. The counter replays that snapshot.
- Keep the waveform samples and chapter frame numbers in `data/profile.js` in sync with the reel. Refresh `media/social-preview.png` (1200 × 630) when changing the front page.
