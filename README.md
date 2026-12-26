# sunning.dev

Sun Ning’s bilingual portfolio. Static files, no build step, no package installs, no database and no request to any other host.

## Pages

- `index.html` is the portfolio: a headline with its own millisecond timing sheet, six projects that each run in the page, method, services and contact. Press Ctrl/Cmd + K for the command palette.
- `resume.html?lang=en` and `resume.html?lang=zh` are one-page A4 résumés, written from the same data.
- `gallery.html` keeps the earlier nine-room presentation. Old `#room-0` to `#room-8` links redirect there.

Links that work on the home page:

- `?lang=en` or `?lang=zh` sets the language.
- `#work/<project id>` opens a project, for example `?lang=zh#work/dual-rag`.
- `?focus=dual-rag,campus-meal` moves up to three projects to the front.

## Preview

```sh
python3 -m http.server 8000 --bind 127.0.0.1
# open http://localhost:8000/
```

## Where things live

| Path | What it holds |
|---|---|
| `data/profile.js` | Identity, contact parts, method, services, and `SN.projects`: the order, facts, stack, status and links of every project |
| `data/portfolio.js` | Case copy for each project id, as `[English, Chinese]` pairs |
| `data/site.js` | Interface copy and the sample data inside the six benches |
| `site/core.js` | Language, DOM builder, sound, scroll, sliders and scrubbers |
| `site/bench-*.js` | One playable bench per project, registered with `KD.bench(id, fn)` |
| `site/main.js` | Header, hero, project slots, method, contact, page timeline, palette |
| `site/resume.js` | The résumé sheet, shared by `resume.html` and the export script |
| `arsenal/` | GSAP, the all-intra scrub reel, the Cycles plate and the recorded sound effects |

## Adding or swapping a project

1. Add an entry to `SN.projects` in `data/profile.js`. The page follows that order.
2. Add the case copy with the same `id` to `data/portfolio.js`.
3. Optional: add `site/bench-<name>.js` with `KD.bench("<id>", …)` and load it in `index.html`. A project without a bench renders as a text case.

Every text field needs English and Chinese. Everything in this repository is public, so private notes and client names stay out of it.

Then refresh the no-script HTML, the structured data and `llms.txt`, and check them:

```sh
node scripts/portfolio.mjs
node scripts/portfolio.mjs --check
```

The check covers both languages, the headline beats, project ids and that both pages load only files from this repository.

## Chinese type

The Chinese display and text faces are subsets of Noto Serif SC and Noto Sans SC (SIL OFL). They hold only the characters the site uses, so new Chinese copy can need characters that are not in them yet. Until the subset is rebuilt those characters fall back to the visitor’s system font.

```sh
python3 scripts/subset-cjk.py --check
python3 scripts/subset-cjk.py --src <folder with the static Noto TTFs>
```

## Notes

- `arsenal/video/motion-reel-scrub.mp4` holds 540 frames at 30 fps. It stands in for the 1,080-frame, 60 fps master (`media/motion-reel.mp4`) while scrubbing, so one scrub step is two master frames. The readout shows the master frame number printed in the picture.
- Sound is off until the visitor turns it on. The interface sounds are the recordings in `arsenal/sfx/`.
- Keep the waveform samples and chapter frames in `data/profile.js` in sync with the reel.
- `media/og-card.jpg` (1200 × 630) is the sharing card for the home page, `media/social-preview.png` the one for the gallery.
- `portfolio.css`, `portfolio.js`, `covers.js`, `stack.js`, `practice-demo.html` and `media/builder.png` belong to the previous home page. Nothing loads them now.
