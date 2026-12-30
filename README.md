<p align="center">
  <img src="docs/assets/banner.svg" alt="MUG: 17 looks. 3 react to your smile, mouth or palm." width="100%">
</p>

<p align="center">
  <img src="docs/assets/badge-looks.svg" alt="17 looks, 6 moods">
  <img src="docs/assets/badge-reactive.svg" alt="3 reactive looks: smile, mouth, palm">
  <img src="docs/assets/badge-on-device.svg" alt="On-device only">
  <img src="docs/assets/badge-stack.svg" alt="React, TypeScript, Vite">
</p>

**Live:** <https://mug.wert-coder.workers.dev>

MUG is a camera studio that runs in a browser tab. It opens on a demo reel: 17 hand-built looks playing on an illustrated studio portrait. Turn on the camera and the same looks run live on your face. Three of them react when you smile, open your mouth or raise an open palm.

Camera frames, tracking and snaps stay on your device. There is no backend.

![MUG studio with the demo reel playing Cloud Nine and the look deck below](docs/assets/studio.jpg)

*The demo reel on desktop, with the look deck underneath.*

## What it does

- **17 looks across six moods.** Clean (1), Dreamy (2), Retro (3), Wild (5), Cute (3) and Cool (3). Each look is a frame-level canvas effect (pro-mist bloom, sun rays, a 35mm film gate, riso misprint, pool-water refraction, comic pop-art, VHS tearing, CRT scanlines), not a colour wash with stickers on top.
- **Three reactive looks.** Say Cheese pops a photo-booth flash, a swirl of hearts and a CHEESE! sticker when you smile. Mind Blown bursts a neon galaxy and a MIND BLOWN! banner when you open your mouth. High Five slaps a neon shockwave and a HI-FIVE! over an open palm. With the camera off, all three perform on a loop in the demo reel; thumbnails and reduced-motion frames show the popped pose.
- **On-device face and hand tracking.** MediaPipe Face Landmarker positions anything worn on the face (aviators, a crown, a beret, bear ears, a holo visor) and reads smile and jaw signals. MediaPipe Hand Landmarker loads lazily, and only for High Five.
- **Camera-first stage.** The viewfinder takes most of the page. The main button turns the camera on and then snaps a photo; Shuffle, Mirror, Sound and Stop camera sit on the frame. Intensity (0–100%) and the look deck sit below it, and roll thumbnails sit in the top bar.
- **Photo roll.** Snap filtered frames (JPEG) and open any of them in the viewer, where ← / → step through the roll newest-first. Download the JPEG, send it to Postcard Studio, or delete it; deleting asks first with Keep photo focused. Up to 30 snaps stay in memory for the tab session.
- **Postcard Studio.** Turn a snap into a Postcard, Polaroid or Showbill card (1080 × 1350), write a note of up to 64 characters or hit Surprise me, and watch the card redraw live. Share the image file through the system share sheet, copy it as PNG, or save it; Just snap sends the original JPEG. Each send, copy or save fills a stamp in a five-stamp Postcard Passport, from "Blank passport, big plans" to "Postmaster general". If file sharing or clipboard images aren't available, the image is saved instead.
- **Preferences and accessibility.** Look, mood, intensity, mirror and sound persist in localStorage. Dialogs trap focus, make the page behind them inert and return focus on close. Reduced motion stops the demo reel and the look-change dissolve, and freezes the reactive looks in their popped pose.

## The looks

| # | Look | Mood | Effect | Reacts to |
| :-: | --- | --- | --- | --- |
| 01 | **Off&nbsp;Duty** | Clean | A quiet studio portrait. Warm window light, soft halation, nothing added. | — |
| 02 | **Golden&nbsp;Hour** | Dreamy | Last light spilling in from the corner. Amber grade, long rays, a thin halo. | — |
| 03 | **Cloud&nbsp;Nine** | Dreamy | Pastel fog, soft cloud banks and a few soap bubbles. Lighter than air. | — |
| 04 | **Disco&nbsp;Nap** | Retro | A 1974 record sleeve: burnt orange sunburst, spinning vinyl, amber aviators. | — |
| 05 | **Flower&nbsp;Power** | Retro | Screen-printed garden poster: wavy tie-dye rings, falling petals, a daisy crown. | — |
| 06 | **Film&nbsp;Club** | Retro | Kodak Gold contact frame: 35mm gate, edge codes, soft halation, a black beret. | — |
| 07 | **Paper&nbsp;Riot** | Wild | Two-colour riso print: a cut-paper starburst behind your head, slightly off-register. | — |
| 08 | **Cosmic&nbsp;Kid** | Wild | Deep-field portrait in midnight indigo: a bubble helmet, antennae, a small ringed planet. | — |
| 09 | **Royal&nbsp;Mess** | Wild | Old-master lighting, a powdered wig, a five-arch crown, candle bokeh. Regal nonsense. | — |
| 10 | **Ripple&nbsp;Room** | Wild | Sunlit pool water bends the whole frame under drifting caustic light webs and rising bubbles. | — |
| 11 | **Mind&nbsp;Blown** | Wild | Pop-art comic panel with a detonating idea: open your mouth and a neon galaxy bursts out of the top of your head. | Open mouth |
| 12 | **Doodle&nbsp;Bug** | Cute | Pasted into a ruled notebook page and doodled on with a fat marker. Holds still. | — |
| 13 | **Bear&nbsp;Hug** | Cute | A gingham quilt border, two fuzzy paws squeezing in, bear ears and a soft muzzle. | — |
| 14 | **Say&nbsp;Cheese** | Cute | A sunny photo-booth print that pops a flash, a swirl of hearts and a big CHEESE! the moment you smile. | Smile |
| 15 | **Neon&nbsp;Arcade** | Cool | Midnight CRT, a synthwave grid floor and a glass visor with a slow shimmer. | — |
| 16 | **Static&nbsp;FM** | Cool | Washed VHS with a rolling tracking band, camcorder OSD and the real clock. | — |
| 17 | **High&nbsp;Five** | Cool | A neon arcade palm scanner: raise an open hand and it slaps a glowing HI-FIVE! across the screen with a shockwave. | Open palm (hand tracking) |

While face tracking is live, the stage strip appends the active reactive look's cue to the status text, such as "smile to pop the flash".

## How it works

![How a frame moves through MUG: inputs feed the trackers, renderScene draws the look on the stage canvas, a snap becomes a JPEG in the photo roll, then a Postcard Studio card or the original photo leaves through share, copy or save](docs/assets/architecture.svg)

- **Rendering** (`src/lib/renderer.ts`): one Canvas 2D pipeline per frame. The camera frame or demo portrait is cover-cropped and colour-graded with `ctx.filter`, optionally screen-blended with a soft glow, then handed to the look's `draw(ctx, scene)`. Looks that need the graded pixels set `needsBase: true`; the renderer keeps a cover-cropped copy in `scene.base` so a look can blur, split, warp or re-slice it. The desktop stage is 1280 × 720; the compact layout (≤ 760 px) switches to a 1080 × 1350 portrait canvas.
- **Optics toolkit** (`src/lib/fx.ts`): shared frame effects used by the looks. `bloom` (downscaled blur, screen-blended), `chromaSplit`, `glitchScan` / `resliceBase` for VHS wobble and tears, `baseInRect` / `inMappedRect` for drawing a photo inside a film gate or pasted print while face-tracked props stay aligned, plus sun rays, bokeh, lens flare, starfield and cloud shapes. Each scales with the stage and blends with the intensity slider.
- **Face tracking** (`src/lib/tracker.ts`): MediaPipe Face Landmarker in `VIDEO` mode, loaded lazily when the camera starts, trying GPU first and falling back to CPU. `useStudio` runs detection at most every 42 ms (~24 fps). The renderer maps the 478 landmarks through the same crop and mirror as the video and builds a face pose for props. Expression signals are `jawOpen` and the mean of the left and right smile blendshapes, with a landmark-ratio fallback when blendshapes are missing.
- **Reactive gate** (`src/lib/reactive.ts`): the shared state machine behind Say Cheese (`smile`), Mind Blown (`jaw-drop`) and High Five (`palm`). Live frames pass the real signal through thresholds, hysteresis and a short dwell, smoothed into a fast attack and softer release. With the camera off, a ghost beat loops on a per-look period. Thumbnails and reduced-motion frames return the popped pose frozen. State is keyed per canvas, so deck thumbnails never disturb the stage.
- **Hand tracking** (`src/lib/handTracker.ts`): MediaPipe Hand Landmarker in `VIDEO` mode, loaded lazily and only for looks with `needsHands` (High Five), GPU first with CPU fallback. Detection runs at most every 84 ms (~12 fps) and clears the hand after two misses. The renderer maps the 21 normalized landmarks through the same crop and mirror and estimates an open palm (palm centre, wrist, size).
- **Looks** (`src/lib/filters/`): one typed module per look with metadata (name, mood, description, tags, swatch, grade) and `draw(ctx, scene)`. The newer looks live in `rippleRoom.ts`, `sayCheese.ts`, `mindBlown.ts` and `highFive.ts`; `popText.ts` draws the sticker lettering. Every look also draws without a detected face, with the frame mirrored, and on the demo source; with no tracked hand, High Five draws an illustrated one on the ghost beat.
- **Demo source** (`src/lib/demo.ts`): a 1280 × 720 illustrated studio portrait with 478 synthetic landmarks, so previews and thumbnails work before camera permission. Deck thumbnails are 288 × 360 renders from the same engine.
- **Postcard Studio** (`src/lib/postcard.ts`, `src/lib/share.ts`): Postcard, Polaroid and Showbill are drawn at 1080 × 1350 in Canvas 2D from the snap, look name and mood, palette swatch, note (default "Wish you were here"), shot date and a four-digit serial derived from the snap time. Export prepares a PNG card (or the original JPEG for Just snap) as a file for `navigator.share({ files })`, copies a PNG through the clipboard API, or downloads it. Aborted shares count as cancellations; unsupported browsers fall back to saving the image.
- **Bundled assets**: the MediaPipe WASM runtime, `face_landmarker.task` (~3.8 MB) and `hand_landmarker.task` (~7.8 MB) are vendored under `public/mediapipe/` and served from the same origin. Bricolage Grotesque, Instrument Serif and DM Mono are bundled through `@fontsource`.

## Controls

Everything is on screen, and the keyboard works too:

| Key | Action |
| --- | --- |
| `Space` | Snap a photo, or turn the camera on when it is off |
| `←` / `→` | Previous / next look; in the photo viewer, previous / next photo |
| `M` | Mirror the feed |
| `R` | Shuffle a look |
| `?` | Open About |
| `Esc` | Close the top dialog |

Shortcuts ignore key repeat, modifier keys and text fields. When a button or the intensity slider has focus, `Space` stays with that control, and `←` / `→` stay with the slider. In the viewer, `←` / `→` wrap through the roll newest-first. `Esc` peels one layer at a time: delete confirmation, then Postcard Studio, then the viewer or About.

The demo reel plays on its own with the camera off, advancing every 5.2 seconds. It waits after you pick a look, change mood or shuffle, pauses behind dialogs and in hidden tabs, and stops in a single-look mood or under reduced motion.

## Privacy

- Camera access is requested only when you press **Turn on camera**.
- Camera frames, face landmarks, blendshapes and hand landmarks are processed in the tab and never leave it.
- Snaps live in memory as object URLs until you delete them or close or refresh the tab.
- Postcards are composited locally. Nothing leaves until you press Share, Copy or Save, and then only to the target you pick: the system share sheet, the clipboard, or a downloaded file.
- `localStorage` holds preferences and the Postcard Passport count: `mug.filter`, `mug.category`, `mug.amount`, `mug.mirror`, `mug.sound` and `mug.postcards`.
- No accounts, no analytics, no backend. The tracking runtime, models and fonts are served from the same site as the app.

## Run locally

Node.js 20.19+ (or 22.12+) is required.

```sh
npm install
npm run dev
```

Open <http://127.0.0.1:5173>. Camera access needs `localhost` or HTTPS; the demo reel and all 17 looks work without a camera.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start Vite on `http://127.0.0.1:5173` |
| `npm run build` | Type-check, then write the production bundle to `dist/` |
| `npm run preview` | Serve `dist/` on `http://127.0.0.1:4173` |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run deploy` | Build, then publish `dist/` with Wrangler |

## Browser support

Modern evergreen browsers with `getUserMedia`, Canvas 2D filters and WebAssembly (current Chrome, Edge, Firefox and Safari). Camera access requires a secure context.

If face tracking cannot start, looks keep rendering without landmarks and the stage strip reads "Filters on · face tracking off". Hand tracking loads on demand for High Five, tries GPU first and falls back to CPU; if it cannot start, High Five still draws its scanner frame and waiting reticle. Reactive looks hold their popped pose under reduced motion.

**Share** uses the Web Share API with files, which is common on mobile browsers and less common on desktop. Where it is unavailable, Share saves the image instead. **Copy image** needs clipboard image support and a secure context, and also falls back to saving. **Save image** and downloading a snap work wherever downloads do.

## Deploying

MUG is a static single-page app deployed as a Cloudflare Worker with static assets and no server code. `wrangler.jsonc` points Wrangler at `dist/` with an SPA fallback, so the same origin serves the app, the bundled fonts and the MediaPipe runtime and models at `/mediapipe/`.

```sh
npx wrangler login   # once per machine
npm run deploy       # build + wrangler deploy
```

Any static host works too: publish `dist/`, serve `index.html` for unknown paths, and use HTTPS so the camera is available. The live site is <https://mug.wert-coder.workers.dev>.

## Project structure

```
docs/
  design.md             # Soft Studio design system, motion spec, look briefs
  assets/               # README banner, badges, architecture diagram, screenshot
public/
  favicon.svg
  mediapipe/            # vendored WASM runtime + face and hand landmarker models
src/
  App.tsx               # layout, modals, keyboard shortcuts, downloads
  components/           # TopBar (roll + About), Stage, FilterDeck, InfoModal,
                        # PhotoModal, ConfirmDeleteDialog, ShareModal, icons
  hooks/
    useStudio.ts        # camera, tracking, render loop, demo reel, snapshots
    useDialog.ts        # stacked focus trap, inert background, focus restore
    useMediaQuery.ts
  lib/
    demo.ts             # illustrated portrait + 478 synthetic landmarks
    draw.ts             # shared canvas helpers
    fx.ts               # optics toolkit (bloom, chroma split, VHS, rays…)
    handTracker.ts      # lazy MediaPipe Hand Landmarker (GPU → CPU)
    postcard.ts         # 1080 × 1350 Postcard / Polaroid / Showbill renderer
    reactive.ts         # gesture gate: hysteresis, dwell, ghost beat, frozen pose
    renderer.ts         # frame pipeline + thumbnail renderer
    share.ts            # file helpers, Web Share / clipboard / download, passport
    sound.ts            # synthesized shutter and tick
    tracker.ts          # lazy MediaPipe Face Landmarker (+ blendshapes)
    filters/            # 17 looks by mood; newer looks + popText in own files
  styles.css            # Soft Studio design tokens and styles
index.html
wrangler.jsonc          # Cloudflare Workers static-assets config
vite.config.ts
```

## Credits

- Face and hand tracking: [MediaPipe Tasks Vision](https://developers.google.com/mediapipe) (Apache-2.0), with the Face Landmarker and Hand Landmarker models vendored under `public/mediapipe/`.
- Typefaces: Bricolage Grotesque, Instrument Serif and DM Mono via [Fontsource](https://fontsource.org/) (SIL OFL 1.1).
- Demo portrait: drawn in Canvas 2D in `src/lib/demo.ts`.
