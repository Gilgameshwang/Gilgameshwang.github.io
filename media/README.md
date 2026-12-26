# media/

Real samples live here. Every concept reads the paths from `data/profile.js`.

| File | Field in `data/profile.js` | Status |
|---|---|---|
| `motion-reel.mp4` | `motion-engine` → `media.video` | in place — 1920×1080, 60fps, 1080 frames |
| `motion-reel-poster.jpg` | `motion-engine` → `media.poster` | in place |
| `motion-reel-strip.jpg` | `motion-engine` → `media.strip` (twelve evenly spaced frames for the timeline) | in place |
| `atelier-card.jpg` | sharing card for `index.html` (1200 × 630), captured from the live stage | in place |
| `atelier-still.jpg` | shown on the homepage when WebGL 2 is missing | in place |
| `voice-a-reference.mp3` | `voice-lab` → `media.a` (my own read) | not published yet |
| `voice-b-synth.mp3` | `voice-lab` → `media.b` (the synthesized take) | not published yet |

While `media.a` / `media.b` are empty, no concept shows a placeholder or a debug notice. Each one renders the
voice-lab **direction sheet** instead (`voice-lab` → `spec`): one Mandarin line with stress, pause and pitch in
milliseconds, which visitors can play as tones. As soon as both paths are filled in, every concept swaps the
sheet for two real `<audio>` players.

Write the path relative to the site root, e.g. `"media/voice-a-reference.mp3"`.
Keep files web-sized: H.264 MP4, 1080p, 60fps for the reel; MP3 or AAC for audio.
Only add media you have the right to publish, and nothing that identifies the client.

---

真实样片放在这里，路径统一写在 `data/profile.js`。动效样片与封面已就位；人声 A/B 尚未公开。人声文件为空时，六套方案都不会显示占位或调试提示，而是渲染 voice-lab 的“导演单”（`spec`）：一句普通话台词的重音、停顿与音高（毫秒级），访客可以点播放、用音调听节奏。两条路径都填好后，导演单会自动换成两个真实的 `<audio>` 播放器。只放有权公开、且不暴露客户身份的素材。
