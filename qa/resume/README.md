# QA report, living résumé (depth v4)

Covers `resume.html`, `resume.css`, `resume.js` and `covers.js`. Checked in headless Chromium against a local server that answers byte ranges, as GitHub Pages does. Every image here was looked at.

## Results

| Check | Result |
|---|---|
| `node scripts/portfolio.mjs --check` | passes |
| Requests to other hosts, console errors, failed requests | 0 |
| Horizontal overflow, EN and ZH, at 320, 390, 768, 1021, 1241, 1440 and 1920 wide | 0 px |
| Horizontal overflow inside all six case files, at 390 and 768 wide | 0 px |
| Print, EN and ZH, also with a case file open | 1 A4 page |
| Cumulative layout shift on load, 1920x1080 | 0 |
| Wheel scrolling for 9 s, 1920x1080, CPU renderer | 60 fps on average, p95 16.7 ms, longest frame 16.8 ms, no long tasks |
| Script per frame while scrolling | 0.2 ms |
| Chinese characters missing from the bundled font | 0 |
| Hero copy: no student or broadcasting lead. Page: no outdated test count, no named voice model, client anonymous | passes |

Also exercised: copying the email, WeChat ID, bio and briefs, and the manual box when the clipboard is blocked; language switch, its URL and its memory; filters; `Ctrl+K` and `/`, including `/` typed inside a field; opening, stepping through and closing case files by click, Esc, Back and direct link; an unknown project id; each of the six benches; reel play, mute, scrub and autoplay; reduced motion; `#work/<id>` links landing on the right project in the gallery.

## Two review passes

First pass, fixed:

- The three-format title was measured while its own oversized text was stretching the frames, so it overflowed.
- The metrics rule overhung the page grid, and the figures used a slab "1".
- The printed page left a fifth of the sheet empty. Spacing was opened up and the meal picker now carries its lesson.
- Evidence notes mentioned "this room", which only makes sense in the gallery.

Second pass, fixed:

- The pause slider stopped working after its first move.
- The utility row overflowed at 320 px.
- The 34 cases wrapped into uneven rows on phones. They are now 17 by 2.
- Keyboard hints showed on touch screens, and stressed words had low contrast.
- Sentence splitting used a regular expression that Safari before 16.4 can't parse.

## Files

| File | What it shows |
|---|---|
| `desktop-en-1440`, `desktop-zh-1440` | Full page |
| `hero-en-1920x1080` | First screen on a large display |
| `filter-products-1920x1080` | Filter pills in use |
| `case-guardrails-en`, `case-dual-rag-zh`, `mobile-case-en` | Case files with their bench |
| `search-en-1440x900` | `Ctrl+K` |
| `mobile-*-390x844`, `mobile-*-390-full` | Phone, first screen and full page |
| `print-en-a4`, `print-zh-a4` | The printed sheet, rendered from the PDF |

## Known limits

- Only Chromium was tested. Safari, Firefox, a physical phone and a real printer were not.
- Only the meal picker has a `retro` in `data/profile.js`. The other five retros quote sentences that already stand in that file (`RETRO` in `resume.js`). Adding a `retro` to a project there replaces its quotes.
- "AI systems" is not a field in `profile.js`. The three projects in that filter are listed at the top of `resume.js`.
- The root `README.md` still says to edit the résumé by hand and lists `covers.js` as unused. It was outside this branch's file scope.
