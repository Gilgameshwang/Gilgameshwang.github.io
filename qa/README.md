The current review is in [`v5/`](v5/README.md). Everything else here describes earlier versions, whose corridor is gone: [`depth-v4/`](depth-v4/README.md), and below it depth v3. [`resume/`](resume/README.md) is the résumé’s own review.

# QA report, depth v3

## The 1050 Ti gate has not been measured

The gate (avgFps >= 57, p95 <= 18 ms, nothing above 50 ms, GTX 1050 Ti class, 1920x1080) is **open**. This branch was built on a machine without a GPU, where the browser draws on four CPU cores, so no frame rate below says anything direct about a real card. To settle it, run this on the target machine:

```
node scripts/perf-scroll.mjs --channel=chrome --headed
```

It prints avgFps, p50, p90, p95, p99 and maxMs, judges the gate, and exits with 1 if it fails. `?perf` shows the same figures live in the page.

## Measured on the CPU renderer

SwiftShader, 1920x1080, headless, one 120 px wheel notch every 35 ms across the whole site plus pointer sweeps, first second left out, six passes. Both versions ran back to back on the same machine.

| | v2 | v3 |
|---|---|---|
| avgFps | 25.8 | 8.9 |
| p50 | 33.4 ms | 100 ms |
| p90 | 66.6 ms | 150 ms |
| p95 | 66.7 ms | 216.6 ms |
| p99 | 100.1 ms | 350 ms |
| maxMs | 116.7 ms | 350 ms |
| WebGL contexts | 3 | 1 |
| Shaders compiled or linked while scrolling | 0 | 0 |
| Draw calls in 1.5 s at rest, room 04 | 0 | 0 |
| Hosts contacted other than its own | 0 | 0 |

**v3 costs about three times as much per frame as v2 on this renderer.** The page's script is no heavier (below), so the extra is drawing. If the gate fails on the 1050 Ti, lower the moving scene scale in `field.js` first (`1 - .28 * rush`, floor `.5`).

The page's own script does not depend on the GPU. During a 12 s wheel run it took 0.4 ms per frame at the median, 0.7 ms at p95 and 1.0 ms at worst (v2: 0.5, 1.0 and 9.5).

## Checked

- Horizontal overflow is 0 px at 390, 1440 and 1920 wide, in the corridor, the Reading view, with reduced motion, and without WebGL. No page errors in any of the twelve.
- Reduced motion opens the static Reading view with the reel paused and no animation running.
- `node scripts/portfolio.mjs` passes.
- No `filter` or `backdrop-filter` in `style.css`.
- The round reel loupe that overlapped the playback bar on phones is gone, along with the player it belonged to.

## Screenshots

Every image was looked at, fixed and taken again. The second round fixed wall figures running into the text of room 05, rail labels covering the heading while the camera moves, a code plate hiding the outlines in motion, and the frame counter touching the timeline in short windows.

| File | What it shows |
|---|---|
| `entry-rest-zh-1920x1080`, `entry-rest-en-1920x1080`, `entry-1440x900` | Entry at rest |
| `entry-motion-en-1920x1080` | Entry with the layers coming apart |
| `corridor-1.45-zh`, `corridor-2.50-en`, `corridor-4.50-en` | Between rooms, looking ahead |
| `room-02-zh-1440x900`, `room-03-en`, `room-04-zh`, `room-05-en` | Rooms at rest |
| `mobile-entry-zh-390x844`, `mobile-entry-reel-en-390x844` | Phone |

The motion and corridor images hold the camera at a fixed point and switch on the moving state by hand, so they do not show the lens fringing that appears at speed. The reel is paused on a chosen frame in the desktop entry shots.

## Known limits

- The 1050 Ti gate, as above.
- Only Chromium was tested. Safari, Firefox and a physical phone were not.
- Halfway between rooms 02 and 03, the faint title of room 03 crosses the distant wall figures of room 06 for a moment (`corridor-2.50-en`).
- In windows narrower than 1120 px or shorter than 540 px the page is the column layout, and on the entry the dock covers part of the reel's timeline until you scroll.
- Without WebGL the corridor is a plain line drawing.
- Opened straight from disk (`file://`), the entry uses the flat version of the layers, because the browser refuses to use a local video as a texture.
- The Reading view stays light. It is the light theme.
