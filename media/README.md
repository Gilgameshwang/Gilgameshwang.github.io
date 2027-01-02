# media/

| File | Used by | Notes |
|---|---|---|
| `motion-reel.mp4` | `motion-engine` → `media.video` in `data/profile.js` | 1920×1080, 60 fps, 1,080 frames |
| `motion-reel-poster.jpg` | `motion-engine` → `media.poster` | First frame shown while the reel loads |
| `reel-slitscan.webp` | `motion-engine` → `media.strip` | The reel as one image: one pixel column per frame, 1,080 wide. Top half is the column at 22% of the width, bottom half the one at 50%. Rebuild it if the reel changes. |
| `platform-*.webp`, `platform-*.mp4` | `voice-edu-platform` → `media.surfaces` | Captures of the live website, Mini Program and grading console. Names, phone numbers, schools and filing numbers are removed from every frame. `platform-trio.webp` is the three of them together, for the fold on the sheet |
| `tour-film.mp4`, `tour-*.webp` | `chinatour-promo-v2` → `media.screen` | The accepted film, 58 s, 720p60. Staff names on the awards card are blurred |
| `campus-*.webp`, `campus-aerial-*.mp4` | `campus-twin` → `media` | Real-time renders and flights, two offline renders. `campus-sentinel2.webp` and `campus-terrain.webp` are the two map plates under the layers of `data/survey.js` |
| `naiguang-*`, `homespun-*`, `inkbloom-*`, `atelier-*`, `yifang-*` | the cinema wing → `media.screen`, `media.passes` | Excerpts and stills. `naiguang` and `yifang` are excerpts and studies only. Never add their full cuts |
| `atelier-excerpt.mp4`, `yifang-excerpt.mp4` | `media.screen.slot` | Not here yet. Add one, run `node scripts/portfolio.mjs`, and it replaces the stills |
| `fold/<id>-line.webp`, `fold/<id>-paint.webp` | The folded sheet | One graphite and one oil plate per project. Written by `scripts/bake-plates.mjs`. Run it again when a `fold.cover` changes |
| `gallery/<id>-line.webp`, `gallery/<id>-paint.webp` | The easel, where the live version can’t run | 800×600, one chalk and one oil plate per project. Written by `scripts/bake-gallery.mjs` |
| `gallery/thumbs.webp` | The easel’s thumbnails | One 288×216 tile per project, in order. Written by the same script |
| `social-preview.png` | `og:image` in `index.html` | 1200×630 capture of the sheet |
| `builder.png` | Earlier homepage | Not linked |

The scrub proxy lives in `arsenal/video/motion-reel-scrub.mp4`. Voice recordings are private and are not published here.
Only add media you have the right to publish, with no personal names, phone numbers, prices, payment figures or filing numbers in any frame.

---

动效样片、封面和分享图放在这里，路径写在 `data/profile.js`。逐帧拖动用的代理视频在 `arsenal/video/`。人声录音不公开。只放有权公开的素材，画面里不能出现个人姓名、电话、价格、付款数字或备案号。`naiguang` 和 `yifang` 只放节选与习作，不放完整成片。补上 `atelier-excerpt.mp4` 或 `yifang-excerpt.mp4` 后运行 `node scripts/portfolio.mjs`，影片会自动替换静帧。
