# media/

Real samples live here. The pages read the paths from `data/profile.js`.

| File | Field in `data/profile.js` | Status |
|---|---|---|
| `motion-reel.mp4` | `motion-engine` → `media.video` | in place — 1920×1080, 60fps, 1080 frames |
| `motion-reel-poster.jpg` | `motion-engine` → `media.poster` | in place |
| `og-card.jpg` | sharing card of `index.html` | in place — 1200×630 |
| `social-preview.png` | sharing card of `gallery.html` | in place — 1200×630 |
| `voice-a-reference.mp3` | `voice-lab` → `media.a` (my own read) | not published yet |
| `voice-b-synth.mp3` | `voice-lab` → `media.b` (the synthesized take) | not published yet |

While `media.a` / `media.b` are empty, no page shows a placeholder or a debug notice. The home page renders the
voice-lab **direction sheet** instead (`voice-lab` → `spec`): one Mandarin line with stress, pause and pitch in
milliseconds. Visitors change the pause and the pitch range, and playback marks every beat with a recorded click.

Write the path relative to the site root, e.g. `"media/voice-a-reference.mp3"`.
Keep files web-sized: H.264 MP4, 1080p, 60fps for the reel; MP3 or AAC for audio.
Only add media you have the right to publish, and nothing that identifies the client.

---

真实样片放在这里，路径统一写在 `data/profile.js`。动效样片与封面已就位；人声 A/B 尚未公开。人声文件为空时，页面不会显示占位或调试提示。首页渲染 voice-lab 的“导演单”（`spec`）：一句普通话台词的重音、停顿与音高（毫秒级）。访客可以调整停顿和音高幅度，播放时用实录的机械声标记每一拍。只放有权公开、且不暴露客户身份的素材。
