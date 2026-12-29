# MUG — Face Filter Studio

**Live:** <https://mug.wert-coder.workers.dev>

MUG is a small photographic studio that lives in a browser tab: a dark-room interface, a demo reel of thirteen hand-built looks, and live face tracking when you turn on the camera. Everything — the camera feed, face tracking, filters and snapshots — runs locally in the tab. Nothing is uploaded, and there is no server or backend.

## Highlights

- **13 hand-built looks** across six moods — Clean (1), Dreamy (2), Retro (3), Wild (3), Cute (2) and Cool (2). Each one is a real frame-level effect (pro-mist bloom, sun rays, 35mm film gate, riso misprint, VHS re-slicing, arcade scanlines) rather than a colour wash with stickers on top.
- **Live face tracking** with MediaPipe Face Landmarker (WASM + vendored model) for halos, crowns, aviators, berets, cat ears, bear ears and visors that sit on your face.
- **Camera-first stage** — the viewfinder fills most of the page, with the primary “Turn on camera” / “Snap a photo” action, Shuffle, Stop camera, Mirror and Sound overlaid directly on the frame. Roll thumbnails sit in the top bar; intensity and the 13-look filter deck sit right below the stage.
- **Demo reel** that plays the looks on an illustrated studio portrait before you ever turn on a camera. A thin progress rail shows the next advance; it pauses while you browse, while a dialog is open, or in a single-look category, and stops entirely under reduced motion.
- **Photo roll** — snap filtered frames, browse the whole roll from the lightbox with `←` / `→` or the overlaid prev/next buttons, share or download the keepers, and delete the rest. Deleting always asks first (“Delete this photo?” with **Keep photo** focused by default); once confirmed, the viewer stays on the next photo in roll order and only returns to the studio when the last photo goes. The viewer keeps a `1 / N` counter and an always-visible shortcut cue alongside the photo. Snaps live in memory for the tab session.
- **Postcard Studio sharing** — the **Share** button in the viewer opens a small card workshop. Pick **Postcard**, **Polaroid**, **Showbill** or **Just snap**; add a note (or hit **Surprise me**); watch the 1080 × 1350 card redraw live in the browser. Send the actual image file through the system share sheet (Web Share API with files), copy it to the clipboard as an image, or save it. Every successful send, copy or save fills a stamp in your Postcard Passport (five stamps, from *First-class debut* to *Postmaster general*, remembered locally). When file sharing is unavailable, the image is saved instead — never a text-only fallback.
- **Deliberate controls** — intensity slider, mirror for demo and live frames, category tabs, shuffle, keyboard shortcuts, stacked focus-trapped dialogs and persisted preferences in `localStorage`. Privacy notes, the full look guide and shortcuts live in the **About** dialog (`?`).
- **Soft Studio design** — warm dusk-plum surfaces with peach, lavender and blush ambient light, one soft coral accent, pill-shaped controls, generous 8–28 px radii, frosted-glass overlays, layered shadows and a single faint grain layer. Typography stays editorial: Instrument Serif look names, Bricolage Grotesque interface copy and DM Mono technical labels. Motion remains short and camera-like: a 180 ms dissolve between looks, a 150 ms shutter flash, a print settling into the roll.

## Getting started

Requires Node.js 20+.

```sh
npm install
npm run dev
```

Open `http://127.0.0.1:5173`. Camera access needs `localhost` / `127.0.0.1` or any HTTPS origin — the demo reel and every look work without a camera.

```sh
npm run build      # type-check + production bundle in dist/
npm run preview    # serve the production build on 127.0.0.1:4173
npm run typecheck  # tsc --noEmit
npm run deploy     # build + publish dist/ to Cloudflare Workers
```

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Snap a photo (or start the camera when it's off) |
| `←` / `→` | Previous / next look in the active category — or previous / next photo while the viewer is open |
| `M` | Mirror the feed |
| `R` | Shuffle a look |
| `?` | Open the About dialog |
| `Esc` | Close dialogs |

Shortcuts ignore key repeat and step aside for modals and text fields. `M`, `R` and `?` still work while the intensity slider has focus; `←` / `→` stay reserved for the slider there. Inside the photo viewer, `←` / `→` step through the roll in displayed order (newest first) and wrap at both ends, so the overlaid arrows never go dead. `Esc` peels the stack one layer at a time: it cancels a delete confirmation first, then closes the share sheet, then the viewer (or About). While a confirmation or share sheet is open, viewer navigation and studio shortcuts are paused.

## How it works

- **Rendering** (`src/lib/renderer.ts`): one Canvas 2D pipeline per frame. The video (or demo portrait) is cover-cropped and colour-graded with `ctx.filter`, an optional soft glow is screen-blended from a scratch canvas, and each filter draws on top in canvas pixel space. Filters that need the graded frame itself set `needsBase: true`; the renderer then keeps a cover-cropped copy in `scene.base` so a look can blur, split, re-frame or re-slice its own pixels.
- **Optics toolkit** (`src/lib/fx.ts`): shared frame-level post-processing used by the looks — `bloom` (downscaled blur, screen-blended), `chromaSplit` (red/cyan channel offset), `glitchScan` / `resliceBase` (horizontal strip re-slicing for VHS wobble and glitch tears), `baseInRect` + `inMappedRect` (draw the photo inside a film gate or pasted print while keeping face-tracked props aligned), plus `sunRays`, `bokeh`, `lensFlare`, `starfield`, `cloudShape` and small path helpers. Every helper is scaled by the stage scale and blends with the intensity slider.
- **Face tracking** (`src/lib/tracker.ts`): `FaceLandmarker` in `VIDEO` mode, loaded lazily when the camera starts. The GPU delegate is tried first with a CPU fallback. Landmarks are normalised and transformed with the same cover crop and mirror as the video, then reduced to a face pose (`buildFacePose`) that filters use to position props.
- **Filters** (`src/lib/filters/`): each filter is a small typed module with metadata (name, category, description, tags, swatch, grade) and a `draw(ctx, scene)` function. Every look works with or without a detected face, and with the frame mirrored. Filter deck thumbnails are rendered with the same engine as the stage.
- **Demo source** (`src/lib/demo.ts`): a neutral illustrated studio portrait plus 478 synthetic landmarks, so every filter can be previewed — and thumbnailed — without a camera.
- **Motion and dialogs** (`src/hooks/useStudio.ts`, `src/hooks/useDialog.ts`): the render loop handles the look-to-look dissolve, a pausable auto-advance scheduler and frozen canvas time under reduced motion. Dialogs share one stacked focus trap: the newest dialog takes focus and Tab, lower dialogs and the app root go `inert`, and focus returns to the opener (or a visible fallback when the opener is gone) on close.
- **Postcards** (`src/lib/postcard.ts`): three fully drawn 1080 × 1350 card styles (plus the untouched snap) rendered with Canvas 2D from the shot, its look name, category, palette swatch, caption, date and a deterministic serial. Paper grain is seeded and cached, text wraps/auto-fits, and fonts are the same bundled Instrument Serif, Bricolage Grotesque and DM Mono used by the UI.
- **Sharing** (`src/lib/share.ts`, `src/components/ShareModal.tsx`): prepares PNG cards or the original JPEG as a `File`, hands it to `navigator.share({ files })` when file sharing is supported, copies a PNG via the Clipboard API, or saves a download. Aborts are treated as cancellations; unsupported browsers fall back to saving the image. The Postcard Passport count lives under `mug.postcards` in `localStorage`.
- **Offline assets**: the MediaPipe WASM runtime and `face_landmarker.task` model are vendored under `public/mediapipe/`; fonts are bundled via `@fontsource`.

## Privacy

- Camera access is requested only when you press **Turn on camera**.
- Frames are processed locally and never leave the device.
- Snapshots live in memory as object URLs until you delete them or close the tab.
- Postcards are composited locally. Nothing is shared until you press a send, copy or save action, and then only to the target you pick (the browser/OS share sheet or clipboard) or to a file you save.
- Only local preferences (active filter, category, intensity, mirror, sound and the Postcard Passport count) are saved in `localStorage`.

## Project structure

```
docs/
  design.md             # Night Studio design, motion and filter briefs
public/
  favicon.svg
  mediapipe/            # vendored WASM runtime + face landmarker model
src/
  App.tsx               # layout, modals, keyboard shortcuts, focus handoff
  components/           # TopBar (roll + About), Stage, FilterDeck, InfoModal (About),
                        # PhotoModal, ConfirmDeleteDialog, ShareModal, icons
  hooks/useStudio.ts    # camera lifecycle, render loop, auto-advance, snapshots
  hooks/useMediaQuery.ts
  hooks/useDialog.ts    # stacked modal focus trap, inert handling, focus restore
  lib/
    demo.ts             # illustrated demo portrait + landmarks
    draw.ts             # shared canvas helpers
    fx.ts               # frame-level optics toolkit (bloom, chroma split, VHS, rays…)
    postcard.ts         # 1080 × 1350 postcard/polaroid/showbill canvas renderer
    renderer.ts         # frame pipeline + thumbnail renderer
    share.ts            # file prep, Web Share / clipboard / download helpers, passport
    sound.ts            # synthesized shutter and confirmation tick
    tracker.ts          # MediaPipe FaceLandmarker wrapper
    filters/            # 13 filter definitions by category
  styles.css            # Soft Studio design system
index.html
wrangler.jsonc          # Cloudflare Workers static-assets deploy config
```

## Browser support

Modern evergreen browsers with `getUserMedia`, Canvas 2D filters and WebAssembly (Chrome, Edge, Firefox, Safari). Camera access requires a secure context. If face tracking cannot start, filters still run without landmarks and the status strip reports that tracking is offline.

Sharing the actual image file uses the Web Share API with files where the browser supports it (most mobile browsers and some desktop browsers). Where it doesn't, **Share** saves the image instead; **Copy image** needs a secure context and clipboard image support, and also falls back to saving. Saving a postcard or the original snap works everywhere downloads do.

## Deployment

MUG is a static single-page app deployed as a Cloudflare Worker with static assets (no server code). `wrangler.jsonc` points Wrangler at `dist/` with SPA fallback, so the same origin serves the app, bundled fonts and the vendored MediaPipe runtime/model under `/mediapipe/`.

```sh
npx wrangler login   # once per machine
npm run deploy       # vite build + wrangler deploy
```

The live site runs at <https://mug.wert-coder.workers.dev>. Any static host works too — publish `dist/` and serve `index.html` for unknown paths. Camera access needs HTTPS.

## Credits

- Face tracking: [MediaPipe Tasks Vision](https://developers.google.com/mediapipe) (Apache-2.0)
- Typefaces: Bricolage Grotesque, Instrument Serif, DM Mono via Fontsource (SIL OFL)
