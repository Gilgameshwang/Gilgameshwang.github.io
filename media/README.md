# media/

Real samples live here. The site reads their paths from `data/profile.js`.

| File | Field in `data/profile.js` | Status |
|---|---|---|
| `motion-reel.mp4` | `motion-engine` → `media.video` | in place — 1920×1080, 60fps, 1080 frames |
| `motion-reel-poster.jpg` | `motion-engine` → `media.poster` | in place |
| `voice-a-reference.mp3` | `voice-lab` → `media.a` (my own read) | not published yet |
| `voice-b-synth.mp3` | `voice-lab` → `media.b` (the synthesized take) | not published yet |

While `media.a` / `media.b` are empty, the page shows no placeholder or debug notice. The voice-lab proof compares
two timings of one Mandarin line instead (`voice-lab` → `spec`): evenly spaced against directed, in milliseconds.
As soon as both paths are filled in, two `<audio>` players appear under the comparison.

Write the path relative to the site root, e.g. `"media/voice-a-reference.mp3"`.
Keep files web-sized: H.264 MP4, 1080p, 60fps for the reel; MP3 or AAC for audio.
Only add media you have the right to publish, and nothing that identifies the client.

---

真实样片放在这里，路径统一写在 `data/profile.js`。动效样片与封面已就位；人声 A/B 尚未公开。人声文件为空时，页面不会显示占位或调试提示，voice-lab 只展示同一句普通话台词的两种节奏对比（`spec`）：均匀停顿与导演过的停顿，精确到毫秒。两条路径都填好后，对比下方会自动出现两个 `<audio>` 播放器。只放有权公开、且不暴露客户身份的素材。
