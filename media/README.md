# media/

| File | Used by | Notes |
|---|---|---|
| `motion-reel.mp4` | `motion-engine` → `media.video` in `data/profile.js` | 1920×1080, 60 fps, 1,080 frames |
| `motion-reel-poster.jpg` | `motion-engine` → `media.poster` | First frame shown while the reel loads |
| `reel-slitscan.webp` | `motion-engine` → `media.strip` | The reel as one image: one pixel column per frame, 1,080 wide. Top half is the column at 22% of the width, bottom half the one at 50%. Rebuild it if the reel changes. |
| `gallery/<id>-line.webp`, `gallery/<id>-paint.webp` | Corridor walls, and the easel where the live version can’t run | 800×600, one chalk and one oil plate per project. Written by `scripts/bake-gallery.mjs` |
| `gallery/thumbs.webp` | Atelier thumbnails | One 192×144 tile per project, in order. Written by the same script |
| `social-preview.png` | `og:image` in `index.html` | 1200×630 capture of the entry room |
| `builder.png` | Earlier homepage | Not linked |

The scrub proxy lives in `arsenal/video/motion-reel-scrub.mp4`. Voice recordings are private and are not published here.
Only add media you have the right to publish, and nothing that identifies the client.

---

动效样片、封面和分享图放在这里，路径写在 `data/profile.js`。逐帧拖动用的代理视频在 `arsenal/video/`。人声录音不公开。只放有权公开、且不暴露客户身份的素材。
