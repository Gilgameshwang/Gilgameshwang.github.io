# QA report, depth v4: gallery corridor

## The 1050 Ti gate has not been measured

The gate (avgFps >= 58, p95 <= 18 ms, no frame above 50 ms after the first second, GTX 1050 Ti, 1920x1080) is **open**, for the corridor and for painting in the atelier. This branch was built on a machine without a GPU, where the browser draws on four CPU cores. No frame rate below says anything direct about a real card. To settle it, run this on the target machine:

```
node scripts/perf-scroll.mjs --channel=chrome --headed
```

It takes about a minute, judges both parts and exits with 1 if anything fails. `?perf` shows the corridor's figures live in the page.

## Measured on the CPU renderer

SwiftShader, 1920x1080, headless, first second of each part left out. v3 and v4 ran one after the other on the same machine: `--passes=4`, one 120 px wheel notch every 35 ms plus pointer sweeps, then six seconds of brushing.

| | v3 corridor | v4 corridor | v4 atelier |
|---|---|---|---|
| avgFps | 16.4 | 13.5 | 40.6 |
| p50 | 66.5 ms | 66.7 ms | 16.8 ms |
| p90 | 83.3 ms | 100 ms | 33.4 ms |
| p95 | 83.4 ms | 116.6 ms | 33.4 ms |
| p99 | 100.1 ms | 216.6 ms | 33.4 ms |
| maxMs | 116.6 ms | 216.6 ms | 33.4 ms |

**v4 costs more per corridor frame than v3.** With the camera held at a point and the scene drawn in its moving state, a frame takes 81 to 87 ms between rooms (v3: 53 to 75). The picture walls are the difference. If the corridor misses the gate on the 1050 Ti, lower the moving scene scale in `field.js` first. If the atelier misses it, start it at a lower level with `LEVELS` in `shader-window/engine.js`. It already steps down by itself when frames run long.

These do not depend on the GPU, and `scripts/perf-scroll.mjs` fails if one of them breaks:

| | Result |
|---|---|
| Shaders compiled or programs linked after the page is lit | 0 |
| Frames in which both WebGL contexts drew | 0 |
| Easel draws while the camera moves | 0 |
| Draws and requested frames in 1.5 s at rest, room 04 | 0 and 0 |
| Draws and requested frames in 1.5 s at rest, atelier | 0 and 0 |
| Requests to other hosts | 0 |
| Page's own script per frame, 14 s on the wheel | 0.3 ms median, 0.5 ms p95, 1.4 ms worst (v3: 0.3, 0.5, 1.9) |

## Checked

- In rooms 01 to 10 every card at rest has the transform `translate3d(0,0,0) rotateX(0deg) rotateY(0deg) scale(1)` and opacity 1, every other card is at opacity .0004, and all of them stay promoted.
- Horizontal overflow is 0 px at 390, 1440 and 1920 wide, in English and Chinese, with reduced motion, and without WebGL.
- Reduced motion opens the Reading view: no folds, no running animation, the reel paused, the easel showing the finished painting.
- Without WebGL2, and from `file://`, the atelier shows the finished pictures and says so.
- Both contexts recover after being lost, one after the other.
- The atelier opens from a wall frame, from a project's details, from the gauge, the keys and the wheel. All of them lead out of it again.
- Switching language redraws the easel's lettering.
- A seventh project with only `id`, `title` and `summary` gets its room, portal, wall frames, easel drawing and thumbnail slot. Its frames stay empty, with a 404 for each missing plate, until `scripts/bake-gallery.mjs` has run.
- `node scripts/portfolio.mjs --check` passes. `resume.html`, `covers.js` and `take.js` are unchanged.

## Two review passes

Every image was looked at, fixed and taken again.

First pass:
- Stepped edges round the recesses, brown and muddy plaster, and chalk too dim to read from a distance.
- The haze had turned grey-brown along the whole corridor. It is cool again, and warms only round the atelier.
- Cards ran into the header and the focus ring on their way out. Both now have a dark fade behind them.
- 颜 fell back to a system font. The Chinese subset was rebuilt.
- The picture walls took a moving frame from about 60 ms to 160 on the CPU renderer. Their shader was rewritten and now adds about 25 ms.

Second pass:
- The gauge's labels sat on departing headings. They are hidden whenever the camera is between rooms.
- The readout stayed on "Preparing" after a drawing had arrived.
- The easel kept the old language after a switch.
- A seventh project shifted every thumbnail.
- The fallback text blamed WebGL 2 when the page had only been opened from disk.

## Screenshots

| File | What it shows |
|---|---|
| `entry-rest-en-1920x1080`, `entry-rest-zh-1440x900` | Entry at rest, optical split unchanged |
| `gallery-1.38-en`, `gallery-4.45-zh` | Between rooms: chalk left, oil right |
| `gallery-6.42-en` | The bay before the atelier, all six at once |
| `fold-01-doors` to `fold-09-fan` | Each room partway through its departure |
| `fold-10-letter` | The contact room unfolding as you arrive |
| `atelier-1-line`, `atelier-2-brushed`, `atelier-3-painted` | The easel before, during and after painting |
| `room-05-rest-zh-1440x900` | A room at rest |
| `mobile-entry-zh`, `mobile-atelier-zh` | 390x844 |

The gallery and fold images hold the camera at a fixed point, so they do not show the lens fringing that appears at speed.

## Known limits

- The 1050 Ti gate, as above.
- Only Chromium was tested. Safari, Firefox and a physical phone were not.
- The easel was drawn at 678x509 here because without a GPU it starts on its smallest sheet. With one it starts on the largest and looks sharper.
- Letters on the easel can cover each other in some drawings, for example 163/163 in room 02's.
- On a phone the corridor walls carry no pictures. The atelier is there.
