# MUG — Face Filter Studio

A playful, on-device camera studio with 13 face-tracked looks. Everything — the camera feed, face tracking, filters, and snapshots — runs in the browser tab. Nothing is uploaded, and there is no server or backend.

## Highlights

- **13 hand-built looks** across six moods: Clean, Dreamy, Retro, Wild, Cute, and Cool — each one a real frame-level effect (pro-mist bloom, sun rays, 35mm film gate, riso misprint, VHS re-slicing, RGB-split glitches) rather than a colour wash with stickers on top.
- **Live face tracking** with MediaPipe Face Landmarker (WASM + vendored model) for crowns, halos, ears, sunglasses, visors, and stickers that follow your face.
- **Demo reel** that auto-plays the looks on an illustrated portrait before you ever turn on a camera.
- **Photo roll** — snap filtered frames, review them in a lightbox, download the keepers, and delete the rest.
- **Thoughtful controls** — intensity slider, mirror toggle, category filter, shuffle, keyboard shortcuts, and persisted preferences (localStorage).
- **Responsive** from a 16:9 desktop stage to a 4:5 mobile viewport, with reduced-motion support.

## Getting started

Requires Node.js 20+.

```sh
npm install
npm run dev
```

Open the printed local URL (defaults to `http://127.0.0.1:5173`). Camera access works on `localhost` / `127.0.0.1` or any HTTPS origin.

```sh
npm run build      # type-check + production bundle in dist/
npm run preview    # serve the production build
npm run typecheck  # tsc --noEmit
npm run deploy     # build + publish dist/ to Cloudflare Workers
```

## Deploying

MUG is a static single-page app, deployed as a Cloudflare Worker with static assets (no server code). `wrangler.jsonc` points Wrangler at `dist/` with SPA fallback, so the same origin serves the app, the bundled fonts, and the vendored MediaPipe runtime/model under `/mediapipe/`.

```sh
npx wrangler login   # once per machine
npm run deploy       # vite build + wrangler deploy
```

The deploy prints the live `*.workers.dev` URL. Any static host (Cloudflare Pages, Netlify, S3 + CDN) works too — just publish `dist/` and serve `index.html` for unknown paths. Camera access needs HTTPS, which Workers provides by default.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Snap a photo (or start the camera when it's off) |
| `←` / `→` | Previous / next look in the active category |
| `M` | Mirror the feed |
| `R` | Shuffle a look |
| `?` | Open the "How it works" dialog |
| `Esc` | Close dialogs |

## How it works

- **Rendering** (`src/lib/renderer.ts`): one Canvas 2D pipeline per frame. The video (or demo portrait) is cover-cropped and color-graded with `ctx.filter`, an optional soft glow is screen-blended from a scratch canvas, and each filter draws on top in canvas pixel space. Filters that need the graded frame itself set `needsBase: true`; the renderer then keeps a cover-cropped copy in `scene.base` so a look can blur, split, re-frame, or re-slice its own pixels.
- **Optics toolkit** (`src/lib/fx.ts`): shared frame-level post-processing used by the looks — `bloom` (downscaled blur, screen-blended), `chromaSplit` (red/cyan channel offset), `glitchScan` / `resliceBase` (horizontal strip re-slicing for VHS wobble and glitch tears), `baseInRect` + `inMappedRect` (draw the photo inside a film gate or pasted print while keeping face-tracked props aligned), plus `sunRays`, `bokeh`, `lensFlare`, `starfield`, `cloudShape`, and small path helpers. Every helper is scaled by the stage scale and blends with the intensity slider.
- **Face tracking** (`src/lib/tracker.ts`): `FaceLandmarker` in `VIDEO` mode, loaded lazily when the camera starts. The GPU delegate is tried first with a CPU fallback. Landmarks are normalized and transformed with the same cover crop and mirror as the video, then reduced to a face pose (`buildFacePose`) that filters use to position props.
- **Filters** (`src/lib/filters/`): each filter is a small typed module with metadata (name, category, description, tags, swatch, grade) and a `draw(ctx, scene)` function. Every look works with or without a detected face, and with the frame mirrored. The filter deck thumbnails are rendered with the same engine as the stage.
- **Demo mode** (`src/lib/demo.ts`): an illustrated portrait plus 478 synthetic landmarks so every filter can be previewed without a camera.
- **Offline assets**: the MediaPipe WASM runtime and `face_landmarker.task` model are vendored under `public/mediapipe/`; fonts are bundled via `@fontsource`.

## Privacy

- Camera access is requested only when you press a "Turn on camera" button.
- Frames are processed locally and never leave the device.
- Snapshots live in memory as object URLs until you delete them or close the tab.
- Only UI preferences (active filter, category, intensity, mirror, sound) are saved in `localStorage`.

## Project structure

```
public/
  favicon.svg
  mediapipe/            # vendored WASM runtime + face landmarker model
src/
  App.tsx               # layout, modals, keyboard shortcuts
  components/           # TopBar, Stage, FilterDeck, ControlPanel, modals, icons
  hooks/useStudio.ts    # camera lifecycle, render loop, tracking, snapshots
  hooks/useMediaQuery.ts
  hooks/useDialog.ts    # modal focus trap, inert root, focus restore
  lib/
    demo.ts             # illustrated demo portrait + landmarks
    draw.ts             # shared canvas helpers
    fx.ts               # frame-level optics toolkit (bloom, chroma split, VHS, rays…)
    renderer.ts         # frame pipeline + thumbnail renderer
    sound.ts            # synthesized shutter click
    tracker.ts          # MediaPipe FaceLandmarker wrapper
    filters/            # 13 filter definitions by category
  styles.css            # Night Studio design system
wrangler.jsonc          # Cloudflare Workers static-assets deploy config
```

## Browser support

Modern evergreen browsers with `getUserMedia`, Canvas 2D filters, and WebAssembly (Chrome, Edge, Firefox, Safari). Camera access requires a secure context. If face tracking cannot start, filters still run without props and the status strip reports that tracking is offline.

## Credits

- Face tracking: [MediaPipe Tasks Vision](https://developers.google.com/mediapipe) (Apache-2.0)
- Typefaces: Bricolage Grotesque, Instrument Serif, DM Mono via Fontsource (SIL OFL)
