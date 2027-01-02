# Review, V5: the folded sheet

V5 replaces the corridor of 18 rooms. The site owner saw two problems on the live V4.4: the corridor was so long that visitors gave up before the end, and so many controls competed that they didn’t know what to press.

## The frame-time gate has not been measured

This branch was built on a machine without a GPU, where the browser draws on the CPU (SwiftShader). Frame times here say nothing direct about a GTX 1050 Ti, so the gate (avgFps ≥ 58, p95 ≤ 18 ms, nothing above 50 ms, 1920 × 1080) is **open**. To settle it, on the target machine:

```
npm i --no-save playwright
node scripts/perf-scroll.mjs --channel=chrome --headed
```

It judges the gate for each part and exits with 1 if one fails.

## Measured here

`node scripts/perf-scroll.mjs`, 1920 × 1080, headless, SwiftShader.

| Holds on any renderer | Result |
|---|---|
| Shaders compiled or programs linked after the page is lit | 0 |
| Frames in which both WebGL contexts draw | 0 |
| Folds that open under the pointer | 13 of 13 |
| Work pages that show their work | 13 of 13 |
| Silent film loops that offer their play button | 3 of 3 |
| Draws and requested frames in 1.5 s at rest: sheet, work page, easel | 0 and 0 |
| Sheet draws behind a work page, easel draws after leaving it | 0 |
| Requests to other hosts, script errors | 0 |

| Frame times, CPU renderer, for comparing two versions only | avgFps | p95 | max |
|---|---|---|---|
| Crossing the folds | 17 | 100 ms | 117 ms |
| Scrolling the home page | 57.6 | 16.8 ms | 50 ms |
| Six works, in and out | 30.3 | 67 ms | 183 ms |
| Painting on the easel | 25.9 | 50 ms | 50 ms |

Also checked by hand or with a one-off script: keyboard (arrows, Enter, Escape), browser back, direct links to `#work/<id>`, old `#room-N` links, language switch, the brief’s copy button, the ledger’s submit and grade round trip, the enlarged captures, play with sound, tap on a phone, reduced motion, no WebGL2, widths of 390, 760, 820, 1024, 1100, 1440 and 1920 px with no sideways scroll, and the résumé on one A4 page in both languages.

## The two complaints, asked again

**Does it still feel long?** All thirteen works are on the first screen, and the whole home page is about two screens. A work page is one decision away and one key back. The longest one, the client platform, is long because its bench is under the captures. Nobody has to scroll it to have seen the work.

**Are there still too many choices?** On the sheet there is one picture in colour and one red button. A work page opens with its picture, two sentences and one thing to press. Secondary links are plain text.

What the first version got wrong, and what changed:

- Folded pictures were blurred into stripes. They are now drawn sharper and cropped less, so the works can be recognised while folded.
- Facts were repeated in the headline, the bench and the list below. Each is now said once.
- Some pages had two red buttons. Now one.
- On phones the tools came before the title. Now the title is first.
- Captures, text and benches had different left edges. Now one.
- The client platform’s dense console sat in the first screen. The three captures come first, and the console waits under “Try it yourself”.
- Films looped silently and the button to play them was hidden. It is back, in the lower left corner, and the script above now checks it.

## Screens

| | |
|---|---|
| Home at rest | [EN 1440](home-en-1440x900.jpg) · [ZH 1920](home-zh-1920x1080.jpg) · [EN phone](home-en-390x844.jpg) |
| A fold taking paint | [EN 1440](home-painting-en-1440x900.jpg) |
| Another fold open on a phone | [ZH](home-open-zh-390x844.jpg) |
| A film | [EN 1440](work-homespun-en-1440x900.jpg) · [ZH phone](work-naiguang-zh-390x844.jpg) |
| Stills | [ZH 1440](work-atelier-zh-1440x900.jpg) |
| The client platform’s bench | [EN 1440](work-platform-bench-en-1440x900.jpg) |
| Motion engine, prosody lab | [ZH 1440](work-motion-zh-1440x900.jpg) · [EN phone](work-prosody-en-390x844.jpg) |
| Work with me | [ZH 1440](brief-zh-1440x900.jpg) |
