# QA report: depth-v3, live shader window

## The frame-time gate has not been measured on the target GPU

The gate asks for a GTX 1050 Ti class GPU. The machine that built this branch has no GPU: Chromium draws through SwiftShader, on 4 CPU cores. **So whether avgFps >= 57, p95 <= 18 ms and zero frames above 50 ms hold on a GTX 1050 Ti is unknown.** The numbers below only compare versions and check behaviour.

To measure it, on a computer with that GPU and Node 18 or later:

```
npm install --no-save playwright && npx playwright install chromium
node scripts/perf.mjs --strict
```

It prints the figures and a pass or fail verdict, and `--strict` makes a fail exit non-zero. Opening `/?perf` shows a live readout on the page.

## Measured in software, 1920 × 1080

`node scripts/perf.mjs --swiftshader`, first second left out, nothing else running. Milliseconds unless noted.

| | avgFps | p50 | p90 | p95 | p99 | maxMs | frames over 50 ms |
|---|---|---|---|---|---|---|---|
| v3, wheel | 22.7 | 33.4 | 83.3 | 83.4 | 116.7 | 116.7 | 25 of 97 |
| v3, sweep over the window | 39.9 | 33.2 | 33.4 | 33.4 | 33.4 | 33.4 | 0 of 241 |
| **v3, total** | **32.8** | **33.3** | **50.0** | **66.6** | **83.4** | **116.7** | **25 of 338** |
| v2, wheel | 26.2 | 33.4 | 50.1 | 66.7 | 66.8 | 83.3 | 16 of 107 |
| v2, pointer (it has no window) | 17.7 | 50.0 | 66.7 | 66.7 | 83.4 | 100.0 | 45 of 106 |
| v2, total | 21.1 | 50.0 | 66.7 | 66.7 | 83.3 | 100.0 | 61 of 213 |

- **Scrolling is slower than in v2.** The corridor's new light costs more. At a fixed 1920 × 1080, one corridor draw took 39 to 109 ms by room, against 25 to 58 ms in v2: 1.2 to 2.2 times as long.
- In both versions the corridor had already lowered itself to 960 × 540 to keep up, and the window had picked its cheapest quality level. A real GPU will run both higher.
- Three v3 runs of this code gave total avgFps 30.6, 34.2 and 32.8. The table shows the last. The wheel arrived every 44 ms here, not every 35, because the browser was saturated.

## Checked by the same runs

| | Result |
|---|---|
| Frames in which two WebGL contexts drew | 0 |
| Shaders compiled or linked during input | 0 |
| Draws in one second at rest | 0 |
| All programs linked | 568 ms after navigation, before the first paint |
| Horizontal overflow at 390, 1440 and 1920 | none |
| Requests to other hosts | none |
| `node scripts/portfolio.mjs --check` | passes |

- Building a drawing runs in short steps. The longest single block was 5 to 19 ms, and 29 ms for the first drawing while the page loads.
- Also tried: leaving a room mid-bake and coming back, changing drawings quickly, switching language, resizing, losing and regaining the GPU, no WebGL 2, and reduced motion.
- On a phone the reel's loupe now sits inside the picture, clear of the playback bar (`mobile-reel.jpg`).

## Known defects and limits

1. The gate above is unmeasured. If it fails, the corridor light is the first thing to cut: `render()` and `HAZE_F` in `field.js`.
2. Only Chromium was tested. Safari, Firefox and real phones were not. The mobile shots are an emulated 390 × 844 screen.
3. The browser here offers neither a GPU timer nor `KHR_parallel_shader_compile`, so the code that uses them has never run with them present.
4. The reel's own frames have a warm paper background. That is in the video file, which was not re-rendered.
5. The contact room still names a field of study (`person.study`). That is existing v2 copy, kept because all bilingual copy was to stay.
6. Letters and small plates in the drawing soften at the cheapest quality level.

## Screenshots

Final code, looked at one by one, after a first round that led to fixes. Saved as JPEG.

| Files | What they show |
|---|---|
| `entry-1920-{en,zh}-window-{before,after}` | The entry room before and after a pointer sweep |
| `entry-1440-en-*` | The same at 1440 × 900, and the reel tab |
| `window-depth-channel` | The depth channel on |
| `corridor-1-2`, `corridor-4-5`, `corridor-6-7` | Between rooms, driven by the wheel |
| `room-*` | Every other room at 1920 × 1080 |
| `mobile-*` | 390 × 844 |
| `edge-reduced-motion`, `edge-no-webgl2` | The finished still in both cases |

"Before" already shows one stroke: the window paints it once by itself, to hint at the gesture.
