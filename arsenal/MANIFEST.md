# `sunning.dev` Multi-Tool Offline Arsenal Manifest (`feat/v2-base-20261226`)

Every asset below is 100% local, zero-CDN (fast in both Mainland China and globally), and pre-verified.

## 1. Three.js `0.188.0` + Post-Processing (`EffectComposer`, `BokehPass`, `UnrealBloomPass`)
Include this native ES Module import map in `<head>` (no bundler needed):
```html
<script type="importmap">
{
  "imports": {
    "three": "./arsenal/vendor/three/build/three.module.js",
    "three/addons/": "./arsenal/vendor/three/jsm/"
  }
}
</script>
```
Available addons under `three/addons/`:
- `postprocessing/EffectComposer.js`, `postprocessing/RenderPass.js`, `postprocessing/UnrealBloomPass.js`, `postprocessing/BokehPass.js`, `postprocessing/ShaderPass.js`, `postprocessing/FilmPass.js`, `postprocessing/OutputPass.js`
- `environments/RoomEnvironment.js`, `controls/OrbitControls.js`, `shaders/*`, `geometries/*`, `objects/*`, `math/*`, `utils/*`

## 2. GSAP `3.15.0` Full Motion & Physics Suite (Standard No-Charge License)
Load offline scripts as needed:
- `arsenal/vendor/gsap/gsap.min.js`
- `arsenal/vendor/gsap/ScrollTrigger.min.js`
- `arsenal/vendor/gsap/ScrollSmoother.min.js`
- `arsenal/vendor/gsap/ScrollToPlugin.min.js`
- `arsenal/vendor/gsap/Flip.min.js`
- `arsenal/vendor/gsap/SplitText.min.js`
- `arsenal/vendor/gsap/ScrambleTextPlugin.min.js`
- `arsenal/vendor/gsap/CustomEase.min.js`
- `arsenal/vendor/gsap/Observer.min.js`
- `arsenal/vendor/gsap/Draggable.min.js`

## 3. Offline Variable & Editorial Typography (`assets/fonts/`)
- `assets/fonts/fraunces/fraunces-latin-wght-italic.woff2` & `fraunces-latin-standard-normal.woff2` (Optical variable display serif)
- `assets/fonts/instrument-sans/instrument-sans-latin-wght-normal.woff2` (Variable geometric sans)
- `assets/fonts/jetbrains-mono/jetbrains-mono-latin-wght-normal.woff2` (Variable engineering mono)
- `assets/fonts/ibm-plex-mono/ibm-plex-mono-latin-{400,500,600}-normal.woff2`
- `assets/fonts/ibm-plex-serif/ibm-plex-serif-latin-{400,400-italic,600}-normal.woff2`
- `assets/fonts/barlow/` & `assets/fonts/barlow-condensed/`

## 4. Pre-Rendered Optical & Video Masters
- `media/motion-reel.mp4` (`1920×1080 @ 60fps`, 18s real Remotion programmatic motion master) + `media/motion-reel-poster.jpg`
- `arsenal/video/motion-reel-scrub.mp4` (`1280×720`, **All-Intra `-g 1` every-frame keyframe** stream specifically encoded for zero-latency scroll-linked `<video>.currentTime` frame scrubbing)
- `arsenal/plates/cycles-85mm-color.jpg` (`1600×900` Blender Cycles `85mm f/1.4` path-traced brass clockwork & creamy bokeh optical plate)
- `arsenal/plates/cycles-85mm-depth.jpg` (`800×450` normalized Z-depth map: `1.0` white = near focal plane, `0.0` black = far bokeh background — ready for custom GLSL 2.5D depth parallax & lens focus-pull shaders)
- `arsenal/plates/reel-strip.jpg` (still frames from `motion-reel.mp4`, used for the film strip in the `motion-engine` drawing)

## 5. Genuine Recorded Physical Micro-Foley SFX (`arsenal/sfx/`)
*(Keep muted by default with an optional subtle sound toggle in the header; NEVER synthesize cheap WebAudio oscillator bleeps for UI clicks)*
- `arsenal/sfx/detent-click.mp3` (4.5 KB — mechanical lens ring detent tick)
- `arsenal/sfx/focus-lock.mp3` (15 KB — crystal optical focus lock)
- `arsenal/sfx/paper-settle.mp3` (17 KB — warm card settle)
- `arsenal/sfx/switch-tap.mp3` (9 KB — crisp toggle tap)

## 6. Single Source of Truth & All 6 Extensible Project Slots (`data/profile.js` & `data/portfolio.js`)
- Preserve **all 6 project slots** in `data/profile.js` (`motion-engine`, `voice-edu-platform`, `voice-lab`, `campus-meal`, `dual-rag`, `resilient-ops`) in a clean data-driven array architecture so future projects can be added or swapped by editing one object in `data/profile.js`.
- **Upgrade plain-text slots into live interactive micro-artifacts** so every single one of the 6 slots is verifiable and tactile in the browser!
