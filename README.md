# sunning.dev

Sun Ning’s bilingual portfolio: six projects on one focus ring. A static site with no build step, no package install and no third-party requests. Every script, font, image, video and sound is served from this repository.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
# open http://localhost:8000/
```

Serve it over HTTP to see the lens. Opened as a file, the page still works, with a still photograph in place of the WebGL picture.

## Pages

| Path | What it is |
|---|---|
| `index.html` | The portfolio, with two views of the same content |
| `resume.html?lang=en`, `resume.html?lang=zh` | One-page résumé, prints on A4 |
| `gallery.html` | Redirects to `index.html`. Old `#room-N`, `?lang=` and `?focus=` links still land on the right project |

**Depth** is the default view. Scrolling moves the camera from room to room. It stops on reading positions, where the text has no blur and no transform. **Reader** is the flat version: an overview table and full case notes. The header switches between them and keeps your place.

Below 1024 px wide or 600 px tall, Depth becomes a normal page scroll with the lens showing between projects. Without WebGL the photograph stays still. Reduced motion replaces camera moves with cuts and turns autoplay off.

## Links and controls

- `?lang=en` or `?lang=zh` sets the language, `?view=reader` or `?view=spatial` the view.
- `#work/dual-rag` opens a project, `#offers` and `#contact` open the last two rooms.
- `?focus=dual-rag,motion-engine` moves up to three projects to the front. Unknown and duplicate IDs are ignored.
- Ctrl/Cmd + K searches projects, technologies and actions.
- ↑ ↓, Page Up/Down, Space, Home and End move between rooms. The ring at the bottom can be clicked or dragged.
- On the entry screen, click the picture to pull focus. *Peaking* outlines whatever is sharp.
- On the reel waveform, ← → step one frame, Shift + arrow one second, Space plays or pauses.
- Sound is off until the visitor turns it on. Interface sounds are the four recordings in `arsenal/sfx/`.

## Where things live

| File | Holds |
|---|---|
| `data/profile.js` | Identity, principles, offers, contact parts, and `SN.projects`: the six project slots, in display order |
| `data/portfolio.js` | Longer case copy, matched to projects by `id` |
| `data/proofs.js` | Sample data for the interactive proofs |
| `js/proofs.js` | The proofs: motion, grading, cadence, guardrail, retrieval, postmortem |
| `js/optics.js` | The lens: Three.js, with shaders that read the colour and depth plates in `arsenal/plates/` |
| `js/ui.js` | Language switching, Chinese line breaking, icons, sound |
| `app.js` | Rooms, camera, focus ring, reader view, search |
| `js/resume.js` | Résumé content, built from the same data |
| `style.css` | All styles for `index.html` |

## Adding a project

1. Append an object to `SN.projects` in `data/profile.js`. Copy a neighbour and give it a stable, lowercase, hyphenated `id`.
2. Add case copy with the same `id` to `data/portfolio.js`.
3. Run the build check below.

The room, ring mark, reader row, search entry and résumé line all come from the data, so no layout code changes. `proof` names an interactive proof. Leave it out and the room shows an evidence sheet instead. A new proof is one function, `PROOFS.<name>`, in `js/proofs.js`.

Text is always an `{ en, zh }` pair. Wrap a phrase in `{…}` to keep it on one line. Everything deployed is public, so keep private drafts and client names out of the repository.

To describe a single release on the meal-picker timeline, add `note: { en, zh }` to its entry in `deploys`.

```sh
node scripts/portfolio.mjs          # writes the no-script HTML, structured data, résumé and llms.txt
node scripts/portfolio.mjs --check  # fails if anything is untranslated, missing, external or out of date
```

The script also runs the 34 sample policy cases.

If a new Chinese title uses characters that are not yet on the site, rebuild the headline font with `scripts/subset-cjk.sh`. Without that, those characters fall back to a system font.

Refresh `media/social-preview.png` (1200 × 630) when the entry screen changes.

## What the proofs show

The reel is the real 1920 × 1080, 60 fps render. Dragging the waveform switches to a 1280 × 720 copy in which every frame is a keyframe, so any frame opens at once. The other proofs use sample text and simplified rules that run in the browser. They contain no client records, private index entries or real policy files, and nothing a visitor types leaves the page.

## Licences

Fraunces, Instrument Sans, JetBrains Mono, IBM Plex Mono and Noto Serif SC are under the SIL Open Font License, with a copy beside each font. Three.js and GSAP are in `arsenal/vendor/`.
