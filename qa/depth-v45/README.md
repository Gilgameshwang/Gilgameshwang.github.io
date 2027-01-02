# QA report, depth v4.5: the curated walk

## The GPU gate has not been measured

The gate (avgFps >= 58, p95 <= 18 ms, no frame above 50 ms after the first second, GTX 1050 Ti class, 1920x1080) is **open**, for the corridor and for painting in the atelier. This branch was built on a machine without a GPU, where the browser draws on four CPU cores. To settle it, run this on the target machine:

```
node scripts/perf-scroll.mjs --channel=chrome --headed
```

It takes about a minute, judges both parts and exits with 1 if anything fails.

## What changed from v4.4

| | v4.4 | v4.5 |
|---|---|---|
| Rooms | 18 | 8 (an entrance and seven stops) |
| Length of the corridor, in Z units | 46,800 | 20,800 |
| Wheel notches from the entrance to the last room | 68 | 28 |
| Works, all reachable at `#work/<id>` | 13 | 13 |

- The platform, the tour film and the campus twin keep rooms of their own. Five films share the screening room and five tools share the workbench. Each of those has a shelf under it. Picking a work changes the bench, the text, the doorway and the pictures on both walls, without moving the camera.
- The gauge, the focus ring, the dock, the lens and the two rooms of numbers are gone. What is left is the header (All works, Résumé, Contact, language) and one line at the bottom that names the next stop.
- No room has more than one lime button, and it is the thing to do there.
- Benches with several steps show one at a time. Background notes moved to “How it was made”.

## Measured on the CPU renderer

SwiftShader, headless, 1120x630, which opens the 3D view. One 120 px wheel notch every 35 ms plus pointer sweeps. The first second is left out. Both versions ran one after the other on the same machine over a similar distance.

| Corridor | v4.4 | v4.5 |
|---|---|---|
| Frames counted | 315 | 408 |
| avgFps | 22.8 | 27.8 |
| p50 | 49.9 ms | 33.3 ms |
| p95 | 66.6 ms | 50.1 ms |
| maxMs | 66.7 ms | 83.4 ms |

At 1920x1080 this renderer draws 9 frames a second in both versions, too few to compare. None of this predicts a real card.

These do not depend on the GPU. They passed at 1920x1080 and at 1120x630, and the script fails if one of them breaks:

| | Result |
|---|---|
| Shaders compiled or programs linked after the page is lit, with all ten shared works put on show | 0 |
| Frames in which both WebGL contexts drew | 0 |
| Easel draws while the camera moves | 0 |
| Draws and requested frames in 1.5 s at rest, in a room and in the atelier | 0 and 0 |
| Requests to other hosts | 0 |
| Script errors | 0 |

## Checked

- 160 navigation checks at 1440x900 and 390x844, none failed: all 13 `#work/<id>` links in both languages, the older `#room-N`, `#atelier` and `#contact`, the shelf, the line at the bottom, the keys, the directory, the drawer, switching language in place, and the way from every résumé case into the gallery.
- Every room was measured for overlaps and cut text at 1920x1080 and 1440x900, and the tallest ones also at 1366x768, 1366x650, 1366x600, 1280x720 and 1120x640. Below 1120x600 the page becomes one column.
- The grading loop was played through twice and reset. There is exactly one highlighted step at every point.
- Reduced motion, the reading view, and a browser without WebGL.
- `node scripts/portfolio.mjs --check`, and every Chinese character against the bundled font.
- Every second of the client clips was looked at. `media/platform-website.mp4` showed a speaker’s name on a projected slide and a contact address for about a third of a second each. Both are now masked in all frames. Nothing else in the clip was touched.

## Two review passes

First pass:
- Three lime buttons competed on the grading bench. Now only the next step is lime.
- Work numbers, room numbers and wing numbers sat side by side. Only the stop’s number is left.
- On a phone, a link to a late room landed too high, and switching language lost the room.
- Thumbnails in the directory showed slices of their neighbours.

Second pass:
- “Paint it all” did nothing when pressed while the drawing was still being prepared. The press is now kept and carried out.
- On laptops with little height the ledger ran under the line at the bottom.
- The grade badge was black on black in the reading view.
- The header and the line at the bottom were too small at 1920.
- The dark clearing behind that line had hard edges.

## Pictures

| File | What it shows |
|---|---|
| `entry-rest-en-1920x1080`, `entry-rest-zh-1440x900` | The entrance |
| `gallery-1.45-en`, `gallery-4.42-en` | Between rooms, and the bay before the atelier |
| `room-01-platform-en`, `room-01-real-product-zh` | The client platform: the loop, and the real product |
| `room-04-screening-en`, `room-06-workbench-zh` | The two shared rooms |
| `atelier-1-line-en`, `atelier-2-painted-en` | The easel before and after |
| `fold-louvres-zh` | The campus room folding away |
| `directory-en` | All works |
| `mobile-entry-zh`, `mobile-platform-en`, `mobile-screening-zh` | 390x844, at twice the pixels |

## Known limits

- The GPU gate, as above.
- Only Chromium was tested. Safari, Firefox and a physical phone were not.
- `ai-atelier` and `yifang` still show stills until their excerpts are in `media/`.
- The public website’s own text in the clip names schools the client has visited. That is the client’s published page and was left alone.
