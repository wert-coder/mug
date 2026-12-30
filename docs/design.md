# MUG — Design Rework Plan: “Night Studio” → “Soft Studio”

Planning artifact written before implementation, on branch `feat/design-rework`.
It audits the current build, sets one design direction, specifies every screen
and every animation, and briefs the remake of the original 13 looks.

> **Update — Soft Studio (branch `feat/soft-share`).** The original “Night
> Studio” direction below is kept as the record of the first rework. A later
> soft UI pass replaced the hard-edged night-room styling with **Soft Studio**:
> the same room, one lamp warmer. See §2.7 for the current tokens, geometry and
> voice, §4.9 for the delete confirmation, §4.10 for Postcard Studio sharing
> and §5 rows 19–24 for the new motion. Where the older sections conflict with
> §2.7, §2.7 wins.
>
> **Update — Reactive looks (branch `feat/reactive-looks`).** The deck now
> holds **17 looks** across six moods — Clean 1, Dreamy 2, Retro 3, Wild 5,
> Cute 3, Cool 3. Four looks were added: Ripple Room (Wild, non-reactive
> sunlit pool-water warp), Mind Blown (Wild, jaw-drop), Say Cheese (Cute,
> smile) and High Five (Cool, hand-sign scanner reading palm, peace, rock,
> thumbs up, point or fist with on-demand hand tracking; reworked on
> `feat/hand-signs`). See
> §4.11 for the reactive-look contract, hand tracking and privacy/model notes,
> §5 rows 25–28 for motion and reduced motion, and §6 for all 17 look briefs
> (new looks at #10, #11, #14 and #17). Where earlier sections conflict with
> §4.11, §4.11 wins.

---

## 1. Audit — why the current build reads as AI-generated

### 1.1 Shell / visual design

| Tell | Evidence in the current build |
| --- | --- |
| Decorated backdrop | `.app` radial-gradient blob + `.backdrop-blob--a/b` (lime/lavender) + dotted grid mask. Decoration that carries no product meaning. |
| Candy palette | Six bright accents (`tomato #ff5b3a`, `lime #c9f26c`, `butter #ffd86b`, `pink #ffb7d2`, `lavender #d9c8ff`, `cobalt #2f4bff`) + seven category colors, all at full saturation on the same surface. Nothing is allowed to be quiet, so nothing feels chosen. |
| Chunky outline + offset shadow on everything | `border: 1.6px solid ink` + `box-shadow: 2.5px 2.5px 0 ink` on brand mark, buttons, cards, tabs, roll shots; every hover slides the element up-left and the shadow compresses. Comic-strip styling repeated identically at every scale. |
| Pills inside pills | Tabs, chips, tags, badges, kbd hints, close buttons, the category chip, and the “Now” card are all rounded 99px. Radii range from 6 to 22px to 999px with no system. |
| Squiggle + sparkle + rotated stamp | Hand-drawn underline under “whole vibe”, `SparkleIcon` in the roll empty state, `rotate(-4deg)` mug mark that rotates to `+4deg` on hover, a `12deg` rotated asterisk. These are generic “playful” signals. |
| Duplicated CTAs and obstructed hero | “Turn on camera” appears three times (demo card, stage console, right panel). The demo card is pinned over the left half of the stage and permanently covers the photo the user is supposed to evaluate. |
| Weak type system | All three fonts are used almost everywhere (`text-transform: uppercase` appears 15+ times in sans, mono and serif roles); look name is 32px sans while everything else shouts at similar weight. No clear display / interface / technical voice. |
| Filler microcopy | “Your face. But make it a whole vibe.”, “Camera shy?”, “Waking the camera…”, “Got it — let’s play”, “Snuggle up”, “Read the fine print”. Friendly, but generic chatbot-cheerful. |
| Clip-art empty states | Three tilted colored mini-prints + sparkle icon for the empty roll; info cards colored lime/pink/sky with numbered stamps. |
| Misc | Scrollbar-dependent deck, pill arrow buttons, badges with three redundant claims, light cream canvas that competes with the imagery. |

Functional strengths worth keeping: the two-column studio layout (stage + inspector + deck), demo reel that plays before camera permission, filter deck with category tabs, photo roll and lightbox, privacy story, keyboard shortcuts, persisted preferences.

### 1.2 Motion (before)

- Transitions everywhere `0.12–0.22s ease` with `translate(-1.5px,-1.5px)` hover lifts, shadow compression on press, `rotate(8deg)` close-button hover, `scale`/`rotate` logo wiggle.
- Looping animations: `pulse-dot` (scale pulse on 2 status dots), `spin` spinner, `name-in` (6px rise + fade), `roll-in` (6px + `scale(.96)`), `overlay-in`/`modal-in`, toast translate, `shutter-flash` 500ms.
- Motion cues are missing where they matter: no feedback for filter change (only a replay of the name), no pacing cue for the 5.2s auto-advance, no capture-to-roll handoff, no live face-lock acknowledgement, no camera start/stop transition, instant card swaps when category changes, and no reduced-motion alternative for most of the above beyond a blanket block.

### 1.3 The original 13 looks (before)

Live renders show a coherent but heavy-handed set: every look is the same blue-violet
illustrated demo backdrop (sky gradient, pink arch, checkerboard patch, lime squiggle,
stars) with orange subject, then a pile of overlays.

- **Systemic:** the demo source itself bakes in decorative props (checkerboard, squiggle, star, arch) that bleed through 11 of 13 filters; 10 of 13 end up blue-violet + orange; nearly every look stamps extra lettering or badges (“GOLDEN HOUR”, “DISCO NAP”, “FLOWER POWER”, “RIOT!”, “ROYAL MESS”, “c’est magnifique”, “meow!”, “HUD” readouts); most looks add 8–15 sticker elements (sparkles, stars, squiggles, hearts, floating flowers) with no focal hierarchy; frames, ribbons, torn edges and thick outlines stack on top of each other; several optics (bloom, rays, washes) are barely visible under the sticker layer.
- **Per look:** strongest raw ideas are Film Club (real gate), Doodle Bug (notebook print), Royal Mess (powdered wig + crown), Paper Riot (riso cut-paper burst), Cloud Nine (cloud bank), Cosmic Kid (space wash + helmet), Static FM / Neon Arcade (frame re-slicing). Weakest are Off Duty (blue background + pink ring, no grade to speak of), Golden Hour (halo + rays + timestamp + sparkles, no tonal shift), Bear Hug (gingham ribbon + paws + hearts + twinkles + tag = five competing motifs).

Full remake briefs are in §6 (all 17 in deck order; the four newer looks are #10, #11, #14 and #17, with their shared rules in §4.11). The demo source is rebuilt in §7.

---

## 2. Design direction — “Night Studio”

**Premise.** MUG is a small photographic studio that lives in the browser. After dark the room goes matte black, a safelight glows, and the only bright thing in the room is your portrait. The interface is the equipment: warm charcoal metal, paper labels, hairline rules, technical mono annotations, editorial serif for the looks. Nothing decorates the frame; everything has a job. The looks themselves are art-directed film stocks and set pieces — quiet at the “clean” end, theatrical at the “wild” end.

### 2.1 Color tokens

```
--bg:        #11100E   warm charcoal room (never blue-black)
--bg-2:      #161412   stage frame, modals
--surface:   #1C1916   inputs, tiles, toast
--surface-2: #24201C   hover surface
--line:      rgba(241,235,223,.10)
--line-2:    rgba(241,235,223,.20)
--paper:     #F1EBDF   primary text
--paper-2:   #BDB4A5   secondary text
--paper-3:   #8A8172   muted labels (AA on bg/panel)
--paper-4:   #5D564B   faint / decorative meta
--signal:    #FF5A33   safelight — the ONLY accent (primary CTA, active states, live dot)
--signal-2:  #FF7A59   hover
--signal-ink:#1C0C06   text/icons on signal
--ok:        #C6E08A   face-lock dot only
--amber:     #F2B65A   requesting / offline status only
--danger:    #FF7F6B   delete affordance only
```

No gradients on chrome, no colored category dots, no decorative blobs. The filter thumbnails and the stage are the only sources of color. A single static film-grain layer (`body::after`, data-URI noise, opacity .045, `pointer-events:none`) gives the dark surfaces a printed texture.

### 2.2 Type system

| Role | Face | Usage |
| --- | --- | --- |
| Display | **Instrument Serif** 400 (+ italic) | Look names, modal headlines, demo headline. Sentence case, never uppercase. |
| Interface | **Bricolage Grotesque** 500–650 | Body copy, buttons, status text, captions. No uppercase labels, no 700+ except the wordmark. |
| Technical | **DM Mono** 400–500, uppercase, tracking .12–.18em, 9.5–11px | Eyebrows, counters (`02/17`), kbd hints, tags, timestamps, OSD. Never for sentences. |

Scale (desktop → mobile): overlay look name 20 → 16px / 1.0; modal H2 34 → 28px; body 13.5 → 13px / 1.55; UI labels 12.5px; buttons 14px; mono labels 10px; mono micro 9.5px.

### 2.3 Geometry & surfaces

- Radii: `2px` tag/kbd · `4px` buttons/inputs/tiles/thumbnails · `5px` small surfaces · `6px` brand mark · `10px` stage · `12px` modals. **No pill shapes.**
- Borders: 1px hairlines everywhere; active/selected = paper or signal keyline (never both outline + offset shadow).
- Elevation: flat surfaces separated by hairlines and luminance steps. Only modals cast a shadow (`0 24px 80px rgba(0,0,0,.55)`).
- Spacing: 4 / 8 / 12 / 16 / 20 / 24 / 32. Shell max-width **1400px** (inner 1360px with 20px side padding). The studio column (top bar + stage + deck) is capped at `min(100%, calc((100dvh - 244px) * 16 / 9))`, so the 16:9 viewfinder and the 17-card deck fit the viewport height without page scroll at 1440×900 and smaller laptops; extra vertical space splits evenly above the top bar and below the deck.
- Focus: `outline: 2px solid var(--paper); outline-offset: 2px` (signal on signal-filled elements); never removed.
- Selection: signal background, signal-ink text.

### 2.4 Layout

**Desktop (≥761px).** One centered studio column: top bar → stage unit → filter deck. Camera first — there is no sidebar, no demo headline and no inline privacy copy.
- Top bar 46px, hairline bottom: brand left; roll (label + count + newest-first thumbnail strip) and the About button right.
- Stage unit: one framed 16:9 object whose chrome is overlaid on the image — a top strip (status chip + status text left; active look name + `LOOK 02/17` + category right) and a bottom console (Stop camera / device pick / Shuffle left; primary CTA center; Mirror / Sound right), each on a gradient scrim so controls stay legible over any look. Reactive looks append their `gestureHint` to the live status text (§4.11).
- Deck: a framed contact-sheet panel (tabs left; inline intensity slider + deck arrows right; one row of 80px cards with a 4:5 thumb, a mono `01`–`17` plate edge and the look name). At 1440×900 the studio column is ~1180px wide, so the 17-card All row scrolls horizontally with the deck arrows active (1–3 card categories fit without arrows), and the whole page is one viewport tall.
- Extra vertical space is split above the top bar and below the deck via auto margins (safe: they collapse to 0 when content is taller than the viewport).

**Mobile (≤760px).** 4:5 viewport. Order: top bar 48px (mark + wordmark; roll thumbnails; About, kbd hidden) → stage (strip keeps chip, status text and look name; hides look counter/category) → overlaid console (icon-only Stop, Shuffle, Mirror, Sound; centered primary CTA “Turn on camera” / “Snap a photo”) → deck (framed contact sheet: tabs row with edge fades, full-width intensity row, 80px horizontally swiped cards, arrows hidden). No intro, CTA block or privacy copy on the main screen. At 390×844 the whole page fits one screen without vertical scroll.

### 2.5 Voice

Dry, confident, concise. Studio attendant, not mascot. No exclamation marks, no “vibe”, “cozy”, “cute” in chrome copy (the look descriptions can be wry). Sentence case for everything except mono technical labels.

- About title: “A small studio in your *tab.*” (opened by `About` / `?`).
- About lead: “MUG is a camera studio that runs entirely in this browser tab. Turn on the camera and shoot with seventeen looks, or let the demo reel play first. The camera feed, the face tracking and every photo you snap stay on your device — there is no server behind the curtain.” The live About copy also mentions reactive looks; the guide count is derived from `FILTERS.length` (`17 looks · 6 moods`).
- About privacy points: “Nothing is uploaded.” / “Your roll lives in memory.” / “You’re in charge.”
- Roll: mono `ROLL` + `empty` / `1 shot` / `2 shots` in the top bar.
- Toasts: “Shuffled: Cloud Nine”, “Snapped — added to your roll.”, “Download started.”, “Shot deleted.”
- Error card: eyebrow `CAMERA OFFLINE`, serif “The camera is blocked.” / “No camera in reach.”, buttons “Try again” / “Browse demo looks”, fine print “Your camera stays off unless you ask.”

### 2.6 Iconography

Single 20px grid, 1.5px stroke, round caps/joins, no filled decorative glyphs. Redraw all icons to this rule. Brand mark: 26px signal square (`radius 6px`) with paper mug glyph, next to “MUG” in Instrument Serif 30px and a hairline divider + mono “FACE FILTER STUDIO”. No rotation, no shadow, no hover wiggle.

### 2.7 Soft Studio — current visual direction

**Premise.** Same studio, lights dimmed warmer. The matte-black darkroom becomes a warm dusk-plum room lit by three low lamps — peach, lavender and blush — with a soft coral signal. Hard 1px keylines and 4px corners give way to pill-forward controls, generous radii, frosted glass and layered, feathered shadows. Typography, spacing and the one-viewport layout are unchanged so the existing chrome stays cohesive; only the surfaces, light and geometry soften.

**Color tokens (`src/styles.css`).**

```
--bg:        #171214   warm plum room (gradient: #1C1519 → #171214 → #141012)
--bg-2:      #1E181B   panels, modal bodies
--surface:   #251E21   tiles, inputs, toast
--surface-2: #2F262A   hover surface
--surface-3: #3A2F34   pressed / raised surface
--paper:     #FAF2EA   primary text
--paper-2:   #D8C9C0   secondary text
--paper-3:   #AF9D95   muted labels
--paper-4:   #7C6C66   faint meta
--signal:    #FF8763   soft coral accent (primary CTA, active states, live dot)
--signal-2:  #FFA085   hover
--signal-ink:#2A110A   text/icons on signal
--ok:        #BFE6B4   face-lock dot
--amber:     #FFD59E   requesting / offline
--lavender:  #CBB9F2   cool ambient / secondary highlights
--danger:    #FFA59C   delete affordance (blush, never alarm red)
--danger-2:  #FF8F84   destructive solid button
--focus:     #FFD3C2   focus ring on dark surfaces
```

Ambient light: three large fixed radial washes on `body` (peach top-left, lavender top-right, blush bottom), a faint linear vertical gradient, and the static 3% grain layer. No animated background.

**Geometry & surfaces.**

- Radii scale: `--r-xs 8px` chips/kbd · `--r-sm 12px` thumbnails · `--r-md 16px` tiles/inputs · `--r-lg 18px` panels · `--r-xl 24px` cards · `--r-2xl 28px` dialogs/confirm · `--r-pill 999px` every button, tab pill, toggle and status chip. **Pill-forward**: all `.btn` variants, `.pill-btn`, `.deck-tab`, `.console-toggle`, `.photo-nav` and `.modal-close` are round-ended.
- Elevation: layered soft shadows (`--shadow-sm/md/lg/xl`) plus an inset top highlight (`--hi`) on raised surfaces; primary buttons add a coral glow (`--glow-signal`) and an inset white top edge. No hard offset shadows.
- Glass: frosted fills `--glass` / `--glass-2` with `backdrop-filter: blur()` on the stage strip, console controls, photo nav and overlays.
- Focus ring: `2px solid var(--focus)` with offset; primary/danger-solid buttons keep a dark inner ring so the ring reads on coral.
- The one-viewport contract is unchanged: `.studio` width stays `min(100%, calc((100dvh - 244px) * 16 / 9))`, top bar + 16:9 stage + 17-card deck still fit 1440×900 without vertical scroll, and mobile 390×844 has no horizontal overflow.
- Buttons: `.btn-primary` (coral gradient), `.btn-soft` (translucent glass with hairline), `.btn-ghost` (text), `.btn-danger` (ghost blush — cancel-ready delete trigger), `.btn-danger-solid` (only inside the delete confirmation).

**Voice.** Same dry studio attendant, a touch gentler. Confirmation copy asks rather than warns: “Delete this photo?” — “The Static FM shot will be removed from your roll for good. This can’t be undone.” The Postcard Studio is allowed one wink (“Send it out.”, “Surprise me”, passport titles from *Blank passport, big plans* to *Postmaster general*), while export labels stay literal.

---

## 3. Motion principles & tokens

1. **The photograph is the only thing allowed to be theatrical.** Chrome moves like equipment: short, damped, precise.
2. **Every motion has a cause and a destination.** Feedback originates where the action happened (shutter at the frame, print lands in the roll, dialog rises from the overlay).
3. **One idea at a time.** No simultaneous spins, bounces or pulses. Stagger only when a set enters together, and never more than 30ms per item.
4. **Nothing idles.** Only three things in the chrome may loop: the live status dot (only while camera is on), the demo-reel progress hairline (only while auto-advance is armed), and the spinner while waiting. No hovering wiggles, breathing cards, floating decorations. Canvas look motion is content, not chrome; reactive looks add gesture-gated bursts and a demo ghost beat (§4.11, §5 rows 25–28).
5. **Hover changes tone, not position.** Hover may change colour, keyline or opacity. Press compresses 1px. Only the slider thumb scales on hover.
6. **Motion respects `prefers-reduced-motion`.** Transforms/animations are removed (not slowed); opacity fades ≤ 120ms or instant; auto-advance stays off; in-canvas time freezes on a composed frame, and reactive looks freeze their popped pose (§4.11).

Tokens:

```
--dur-1: 90ms    press / micro state
--dur-2: 160ms   hover, toggles, small state changes
--dur-3: 220ms   surfaces: name reveal, toasts, menus
--dur-4: 320ms   overlays, prints settling
--ease-out: cubic-bezier(.22, 1, .36, 1)      entrances & settles
--ease-in-out: cubic-bezier(.65, 0, .35, 1)   moving between two states
--ease-in: cubic-bezier(.4, 0, 1, 1)           exits
```

Canvas motion uses seconds (`scene.t`) with seamless periods (integer multiples of the loop lengths in §6). UI transitions use the tokens above.

---

## 4. Screen & state specification

### 4.1 Top bar (`.topbar`)

- 46px desktop / 48px mobile; hairline bottom; shares the studio column width and sits directly above the stage (6px margin desktop, 8px mobile). Left: `.brand` link to `#top` (mark 26px, wordmark 30px serif, hairline divider, mono `FACE FILTER STUDIO` sub-brand; mark 24px + wordmark 26px + no sub-brand on mobile).
- Right `.topbar-right`: the roll and `.topbar-help`.
  - **Roll** `.roll`: mono `ROLL` label + `.roll-count` (`empty` / `1 shot` / `2 shots`, text content lowercase). When shots exist, `.roll-grid` renders 30px square `.roll-shot` tiles newest-first (`.roll-new` is a 5px signal dot on the newest tile; newest tile gets a signal border and `print-in`), capped at 152px and horizontally scrollable; 28px tiles capped at 98px on mobile; 32px on coarse pointers. Clicking a tile opens PhotoModal. No empty-state card.
  - **About** `.topbar-help`: `.pill-btn` hairline button (30px tall, radius 4), help icon + “About” + `?` kbd (kbd hidden on mobile; 34px tall mobile), hover `--surface-2`, opens the About dialog. Pointer clicks blur so Space keeps its global meaning.

### 4.2 Stage unit (`.stage-card`)

Framed panel (`#0A0908`, 1px `--line`, radius 10px, overflow hidden, position relative) holding only the viewfinder and its overlaid chrome. **No demo card or intro copy ever covers the canvas**; the strip and console are translucent overlays on gradient scrims, not separate rails.

**Viewport.** Canvas fills the card width; 16:9 desktop/tablet, 4:5 compact. Overlays, in order: `.vf-corners` (live only; four 16px L-brackets, 1px `rgba(241,235,223,.72)`, inset 14px, fade in 220ms), `.stage-flash` (snap; 150ms opacity 0→.9→0, `#F4EFE5`), `.stage-waiting` (requesting/switching: centered dark glass chip, radius 6, hairline, 14px bordered spinner with signal top arc, mono status). The console stays visible while waiting with its primary button disabled (“Waking the camera…”).

**Top strip (`.stage-strip`, absolute top, z 30, padding 10px 14px 26px, dark gradient scrim fading to transparent).**
- Left `.strip-status`: `.status-chip` (mono 9.5px uppercase, translucent dark glass `rgba(12,11,9,.58)` + blur 8px, 1px border, radius 2, padding 5px 7px) with 5px `.status-dot` + label:
  - demo: border `--line-2`, text `--paper`, dot `--paper-3`, label `DEMO REEL`
  - requesting/offline: `--amber` border/text, label `HOLD ON` / `OFFLINE`
  - live: signal border, `--paper` text, signal dot with 1.8s opacity pulse (reduced motion: static), label `LIVE`
- `.strip-text` (12px, paper at 88%, ellipsis, soft text shadow): see state matrix; `role=status aria-live=polite`.
- Right `.strip-right`: `.now-name` serif 20px / 1.0 `--paper` (re-keyed on `filter.id` with a 6px rise-in), `.strip-look` mono 9.5px `rgba(paper,.64)` text exactly `LOOK 02/17`, `.strip-cat` mono 9.5px category.
- `.demo-progress`: absolute 2px hairline at the very top edge of the card, only when auto-advance is armed; inner bar `background: var(--signal)` fills linearly over the remaining cycle time (`demoDueAt`). Hidden when paused, live, or reduced motion.

**Console (`.stage-console`, absolute bottom, z 20, grid `minmax(0,1fr) auto minmax(0,1fr)`, padding 34px 12px 10px, bottom-up gradient scrim).**
- Left `.console-left`: live → `.track-ok` 5px ok dot when the face is locked + `.btn-soft.btn-sm.console-stop` “Stop camera” (icon-only on mobile, `aria-label="Stop camera"`); off → `.device-pick` select only when >1 camera (hidden ≤760px). Then the shuffle `.console-toggle.shuffle-btn` (shuffle icon, “Shuffle”, `R` kbd; title “Shuffle a look (R)”, `aria-keyshortcuts="R"`).
- Center `.console-center.panel-actions`: `.snap-actions` (live) primary “Snap a photo” + `Space` kbd, or `.demo-actions` primary “Turn on camera” / “Try camera again” / disabled “Waking the camera…” + spinner. Signal fill, `--signal-ink`, 44px tall, min-width 198px desktop, auto width on mobile.
- Right `.console-right`: `.console-toggle` buttons “Mirror” (`M`) and “Sound” — `aria-pressed`; on = `--paper` text with signal icon; glass surface `rgba(17,16,14,.55)` + 1px `rgba(241,235,223,.16)` + blur 10px, 32px tall; hover brightens. `.console-kbd` renders the `R` hint on desktop.
- Over-image glass rules: console buttons and `.btn-soft` use translucent dark fills with ≥1px paper hairline borders; `.device-pick select` uses the same glass treatment. Mobile swaps text labels for 36–38px icon buttons; the centered primary CTA stays inside the console.

**Error overlay (`.stage-error`, direct child of `.stage-card`, absolute inset 0, z 25 — above the console, below the strip).** Scrim `rgba(10,9,8,.92)` + blur 6px with centered `.error-card` (400px max, 1px `--line-2`, radius 10, `--bg-2`): mono signal eyebrow `CAMERA OFFLINE`, serif h2, body copy, primary “Try again” (`autoFocus`) + ghost “Browse demo looks”, fine print with lock; entrance 200ms `--ease-out` opacity + 6px rise. Because the strip (z 30) stays above it, the `OFFLINE` chip, status text and look name remain readable; the console is set `inert` while the overlay is open so only one “Try again” is reachable.

**State matrix**

| State | Chip | Strip text | Extra |
| --- | --- | --- | --- |
| Camera off (demo) | `DEMO REEL` | `Auto-playing looks` | progress hairline while armed; console: Shuffle, “Turn on camera”, Mirror, Sound |
| Requesting permission | `HOLD ON` | `Waiting for camera permission…` | waiting overlay; primary disabled “Waking the camera…” |
| Live, tracker loading/idle | `LIVE` | `Starting face tracking…` | corners, Stop camera, Shuffle |
| Live, tracking ready, face found | `LIVE` | `Face locked` (+ `· <gestureHint>` for reactive looks) | corners; ok-dot micro state in console |
| Live, tracking ready, no face | `LIVE` | `Find your face in frame` (+ `· <gestureHint>` for reactive looks) | corners |
| Live, tracker error | `LIVE` | `Filters on · face tracking off` | corners |
| Switching camera | `LIVE` | `Switching camera…` | waiting overlay “Switching camera…” |
| Denied / error (overlay) | `OFFLINE` | `Camera blocked` / `Camera unavailable` | error card over viewport + console |
| Error dismissed | `DEMO REEL` | `Browsing in demo mode` | auto-advance resumes |

Reactive looks append their cue to the strip text whenever the camera is on and tracking is ready: `Face locked · smile to pop the flash` (Say Cheese), `Face locked · open your mouth to blow minds` (Mind Blown) and `Face locked · show a palm, peace, rock, thumbs up, point or fist` (High Five). The same suffix follows `Find your face in frame` when no face is locked; non-reactive looks and the loading/error states are unchanged (§4.11).

### 4.3 Controls outside the stage

There is no inspector sidebar. Everything the main screen needs besides the image lives either overlaid on the stage or in the deck:

- **Look name / count / category**: `.now-name`, `.strip-look`, `.strip-cat` in the stage strip.
- **Intensity**: compact inline `.intensity` in `.deck-head`: mono `Intensity` label, 108px `.range` input (2px track, `--signal` fill, 14px paper thumb with 2px `--bg` ring, hover/active scale 1.1 only), mono `.intensity-value` (`100%`) rendered as a quiet reset button: below 100 it is underlined/dotted and clicking it snaps intensity back to 100%; at 100 it is disabled. On mobile it takes its own row under the tabs and the slider flexes to fill the width.
- **Primary action**: `.panel-actions` inside the stage console (see 4.2). Exactly one camera/shutter primary button on screen at any time.
- **Shuffle**: `.console-toggle.shuffle-btn` on the console left (icon-only 36px button on mobile).
- **Roll**: in the top bar (see 4.1). Newest-first 30px tiles, capped width with horizontal scroll, `.roll-new` dot + signal border on the newest; opens PhotoModal.
- **Privacy, the 17-look guide, keyboard shortcuts, credits**: live in the About dialog (4.6).

### 4.4 Filter deck (`.deck`)

The deck is a framed "contact sheet" panel that echoes the stage card: `--bg-2` surface, 1px `--line` hairline, radius 10px, padding `0 12px 4px`.

- `.deck-head`: flex between, hairline bottom. Left `.deck-tabs-wrap` → `.deck-tabs` (scrollable, gap 18px desktop / 15px mobile, no scrollbar): `.deck-tab` mono 10px uppercase tracking .12em `--paper-2`, padding 10px 0 9px, 9px `--paper-3` count; hover `--paper`; active `--paper` + 2px signal bottom bar + `--paper-2` count. No pills, no dots. A `ResizeObserver` + scroll listener adds `.fade-left` / `.fade-right` mask fades to `.deck-tabs` and `.deck-row` only on edges that hide content. The active tab scrolls into view on narrow screens.
- `.deck-tools`: inline `.intensity` + `.deck-arrows` (26px hairline square `.round-btn`s, 5px gap). The arrows are present only when the row actually overflows (`.deck-arrows.is-idle` → `display: none`); 1–3 card categories (Clean, Dreamy, Retro, Cute, Cool) fit without arrows, while the 17-card All view overflows and shows them. Buttons disable at the ends of the scroll range. Arrows are hidden ≤780px (touch swipe rules).
- `.deck-row`: flex, `justify-content: flex-start`, gap 8px desktop / 10px mobile, padding 7px 0 2px, overflow-x auto, snap x proximity, 4px thin scrollbar. Cards flow from the left so the 3-card categories (Retro, Cute, Cool) sit together, while the 17-card All view overflows the same 1180px row and scrolls horizontally (arrows / swipe). Category change remounts the row (key = category) with 180ms opacity + 4px rise (`--ease-out`).
- `.filter-card`: flexible 80–92px desktop (80px at 1440) / fixed 80px mobile; no background/border/padding. `.filter-thumb-wrap` holds `.filter-thumb` canvas 4:5 (radius 4, 1px `--line`, opacity .76, saturate .88, hover opacity .96 + `--line-2` + 1px lift) and the `.filter-num` plate: top-left 4px glass chip (`rgba(12,11,9,.66)`, paper 82%, 8.5px mono tabular) numbered `01`–`17` in All order. Active: opacity 1, border `--signal`, `box-shadow: 0 0 0 1px var(--signal), 0 6px 18px rgba(255,90,51,.16)`, plate inverts to signal background + `--signal-ink` text. Below: `.filter-card-meta` single line — `.filter-card-name` 11.5px `--paper-2` truncate; hover `--paper`; active `--paper` 600. No check badge, no gradient shade, no overlay title. Reactive-look thumbnails render the popped pose frozen (§4.11).
- Active card scrolls into view when changed by keyboard, click, or auto-advance.

### 4.5 Photo modal (`.photo-modal`)

Overlay `rgba(8,7,6,.80)` + `backdrop-filter: blur(8px)` fade 180ms. Dialog: `--bg-2`, 1px `--line-2`, radius 12px, width min(900px, 92vw), overflow hidden; open anim opacity 0→1 + translateY(8px)+scale(.985)→none 240ms `--ease-out`. `.photo-frame`: relative wrapper, background `#0A0908`, padding 14px, image max-height 66vh, radius 4, centered; the image is keyed by shot id so a 180ms opacity fade plays when browsing (none under reduced motion). When the roll holds 2+ photos, two 36px glass `.photo-nav` buttons (`photo-nav--prev` / `photo-nav--next`, ChevronLeft/Right icons, 1px paper-22% border, radius 4, blur 10px, vertically centered 24px from the frame edges) overlay the image; `aria-label` “Previous photo” / “Next photo”, `title` shows the `←` / `→` shortcut. Both wrap around, so they are never disabled; a single-photo roll renders no nav. `.photo-meta` footer hairline top, padding 14px 18px, flex between: left `.photo-info` mono eyebrow `FROM YOUR ROLL` with a `.photo-count` `n / N` segment separated by a 1px `--line-2` rule (only when multiple), serif name 26px, `.photo-sub` mono 10px `--paper-3` (`Mar 12, 6:42 PM · 1280 × 720`); right `.photo-actions` (three buttons, soft radius; see §2.7): **Delete** = `.btn-ghost.btn-danger` with trash icon in blush `--danger` (never a one-click delete — opens §4.9); **Download** = `.btn-soft.photo-download` glass secondary with download icon (downloads the photo currently shown as JPEG; toast “Download started.”); **Share** = `.btn-primary.photo-share` coral primary with share icon, `aria-haspopup="dialog"` (opens Postcard Studio, §4.10). Share is the primary action in the viewer; on mobile the three buttons share the row equally. `.photo-foot`: always-present shortcut cue row (hairline top, 9px mono uppercase `--paper-3`, flex between) — left `←` `→` “Browse roll” when multiple (or “One photo in the roll”), right `Esc` “Close”; the `.kbd` chips are 19px min. A visually hidden `role=status aria-live=polite` line announces `Photo n of N: <look>` on every step. `.modal-close`: 30px square hairline, top-right 10px, hover `--surface-2` (no rotation). After confirmation (§4.9), deleting the shown photo keeps the viewer open on the next available photo in roll order (falling back to the previous one when deleting the oldest); deleting the last remaining photo closes the viewer and focus falls back to a visible studio control. Dialog stack + focus restore; `ArrowLeft` / `ArrowRight` step the roll while the viewer is the top dialog and never change the stage look. Shortcuts are paused while the confirmation or share sheet sits on top.

### 4.6 About dialog (`.info-modal`)

Same overlay. Dialog width min(760px, 94vw), max-height 92vh, flex column; `.info-scroll` is the scroll container (`min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding 26px 26px 20px`), so the `.modal-close` button stays fixed at the top-right. Header `.info-head`: brand mark + mono eyebrow `ABOUT MUG`, serif h2 34px “A small studio in your *tab.*” (italic `--signal`). `.info-lead` 14px `--paper-2`. `.info-points`: three hairline rows — `.info-num` mono signal 10px (`01`–`03`), 14px `--paper` heading, 13px `--paper-2` body (Nothing is uploaded / Your roll lives in memory / You’re in charge). `.look-guide`: heading `THE LOOKS` + count derived from `FILTERS.length` (`17 looks · 6 moods`); `<ol>` list of all 17 looks in All order in two columns (one on mobile) with signal mono number `01`–`17`, serif name 20px + mono category, description, and mono tag line. The About lead mentions reactive looks generally; the guide count stays dynamic from `FILTERS.length`. `.info-shortcuts`: hairline top, mono `KEYBOARD SHORTCUTS`, 6 rows in a two-column grid (kbd chips left, description right): `Space` Snap / start camera · `←` `→` Change look · browse photos · `M` Mirror the feed · `R` Shuffle a look · `?` This panel · `Esc` Close dialogs. `.info-fine` 11.5px `--paper-3` credits. `.info-footer` flex between: lock badge mono `ON-DEVICE, ALWAYS` + primary “Back to the studio”.

### 4.7 Toast (`.toast`)

Fixed bottom-center (24px desktop, 18px mobile + safe-area), z above modals: `--surface`, 1px `--line-2`, radius 4, padding 10px 14px, 12.5px `--paper`, leading 5px signal dot. Enter opacity + translateY(6px) 180ms `--ease-out`; leave opacity 140ms. `role=status aria-live=polite` stays.

### 4.8 Mobile (≤760px)

- Top bar 48px, shell padding 0 12px 16px. Brand mark 24px + wordmark 26px, no sub-brand/divider. Right: roll thumbnail strip (28px tiles, max-width 98px, labels hidden) + About button (34px, no `?` kbd).
- Stage: 4:5 canvas. `.stage-strip` padding 8px 10px 22px; hides `.strip-look` and `.strip-cat`, keeps chip, `.strip-text` (11.5px) and `.now-name` (16px). `.stage-console` is a 3-column grid `minmax(0,1fr) auto minmax(0,1fr)` with padding 28px 7px 7px: left = optional ok-dot + 38px icon-only Stop camera, 38px icon-only Shuffle (`.device-pick` hidden); center = primary CTA (42px tall, auto width, 13px; centered exactly on the canvas via equal side columns; icon + `Space` kbd hidden ≤359px); right = 38px icon-only Mirror and Sound. Text labels stay in the DOM (visually hidden via CSS) so accessible names are unchanged. `.track-ok` tightens margin.
- Deck: `.deck-head` wraps (`flex-wrap`), tabs occupy a full-width row with a bottom hairline and horizontal fade masks, `.deck-tools` takes the next row with the full-width intensity slider; no arrows. `.deck-row` is a left-aligned horizontal swipe with 80px cards, 10px gap and a right fade hint.
- Sizing: with the 244px chrome constant, the 4:5 canvas + deck (~720px total content) fit inside a 390×844 viewport without vertical scroll; 320×700 also fits without horizontal overflow.
- Dialogs: overlay padding 12px; About scrolls inside `.info-scroll` with the close button fixed and the looks list single-column; photo image max-height 58vh with stacked meta, 38px nav buttons inset 16px, and a compact `.photo-foot` cue row.
- `.demo-intro`, `.mobile-cta`, the inspector panel and the privacy note no longer exist at any width; the primary camera/shutter CTA lives in the stage console at every breakpoint.

### 4.9 Delete confirmation (`.confirm-overlay` / `.confirm-card`)

No photo is ever deleted on a single click. The viewer’s **Delete** button only requests confirmation; the actual `deleteShot` runs after the user confirms.

- **Markup.** Rendered in `App.tsx` as a *sibling* of `PhotoModal` (not inside it), so it can take focus while the viewer beneath becomes `inert`. `.confirm-overlay` (fixed inset 0, z-index 140, dark plum scrim + `blur(14px) saturate(1.2)`, fade 180ms) centres `.confirm-card` (width `min(420px, 100%)`, radius 28px, layered plum gradient with a faint blush lamp at the top, `--shadow-xl`, 240ms `dialog-in`).
- **Semantics.** `.confirm-card` is `role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-body"`. Contents: 54px blush icon medallion with trash icon, serif H2 “Delete this photo?”, body “The *<look>* shot will be removed from your roll for good. This can’t be undone.”, then `.confirm-actions` with two equal-width 44px buttons — **Keep photo** (`.btn.btn-soft`, focused on open — the safe action) and **Delete photo** (`.btn.btn-danger-solid`, blush-to-coral filled with dark ink and trash icon).
- **Dismiss.** `Escape`, the **Keep photo** button, and clicking the backdrop all cancel without touching the roll. `Tab` / `Shift+Tab` stay inside the card (two-button loop). Arrow keys, Space and letter shortcuts are blocked while it is open (the viewer is inert).
- **Confirm.** **Delete photo** calls the existing `studio.deleteShot(id)`: toast “Shot deleted.”, viewer moves to the next photo in roll order (or closes when the last one goes). Focus restoration is handled by the dialog stack: if the viewer remains, focus returns to the viewer’s Delete button; if the viewer closed, focus falls back to a visible studio control.
- **Mobile.** Overlay padding 20px, card fits within 390×844, buttons stay side-by-side and unclipped.

### 4.10 Share sheet — Postcard Studio (`.overlay--share` / `.share-modal`)

Opened from the viewer’s **Share** button. The share sheet is a second stacked dialog rendered in `App.tsx` beside `PhotoModal` and `ConfirmDeleteDialog`.

- **Stack & semantics.** `.overlay--share` (z-index 130, scrim + blur 16px) holds `.share-modal`, `role="dialog" aria-modal="true" aria-labelledby="share-title"`, width `min(1040px, 94vw)`, max-height ~92vh, radius 28px, soft plum glass. The viewer beneath is `inert` while the sheet is open; `Esc`, the 36px `.share-close` button, or a backdrop click close only the share sheet and restore focus to **Share**. All viewer and studio shortcuts are paused.
- **Header.** Mono eyebrow `POSTCARD STUDIO`, serif H2 “Send it *out.*” (italic coral “out.”), and a short sub-line: “Pick a card, add a note, and send the picture itself — straight to a chat, a clipboard, or your camera roll.”
- **Body (desktop two columns, ≤980px / mobile single column, scrolling inside `.share-body`).**
  - **Preview** `.share-preview` (left): a tilted card stage. For the three card styles it contains `.share-card` with `<canvas class="share-canvas" width="1080" height="1350">`; for **Just snap** it becomes `.share-card--snap` with an `<img class="share-snap">` showing the untouched shot (the same object URL as the viewer). `.share-postmark` (bottom-right, hidden until a send succeeds; shows `MUG POST` + `SENT` / `COPIED` / `SAVED`) and `.share-confetti` (14 small pastel `<i>` pieces, only during celebration) are anchored to the preview.
  - **Composer** `.share-composer` (right):
    1. **Card style** `.share-styles` — four pressed-state buttons (`.share-style` with `aria-pressed`, `.share-style-name` + `.share-style-sub`): **Postcard** (Classic, default), **Polaroid** (Instant), **Showbill** (Poster), **Just snap** (Original).
    2. **Note on the card** `.share-caption` — label + `.share-input` (single line, `maxLength=64`, placeholder “Wish you were here”, default empty; redraws the preview live, trimmed, renderer falls back to “Wish you were here”) and **Surprise me** (`.share-surprise`, sparkle icon) which picks a different caption idea from a pool of 12 and announces it. Both are disabled for **Just snap**.
    3. **Postcard Passport** `.share-passport` — label `POSTCARD PASSPORT`, serif title (0 “Blank passport, big plans” → 1 “First-class debut” → 2 “Pen-pal in training” → 3 “Postcard regular” → 4 “One stamp from postmaster” → 5+ “Postmaster general”), five stamp dots `.share-stamp` (`.is-filled`, newest `.is-fresh`) and a mono `.share-passport-count` (“N sent”). Persisted in `localStorage` under `mug.postcards` as a JSON number.
    4. **Actions** `.share-actions` — three buttons: **Share postcard / Share polaroid / Share showbill / Share photo** (`.btn.btn-primary.share-send`, submit; spinner + “Sharing…” while working), **Copy image** (`.btn.btn-soft.share-copy`; becomes **Copied** with a check icon for 1.9s), **Save image** (`.btn.btn-soft.share-save`).
    5. **Fine print** `.share-fine`: cards — “Postcards are drawn in your browser — nothing leaves this tab until you send it.”; snap — “Sends the original photo, straight from your roll — no card, no fuss.” A visually hidden `role="status" aria-live="polite"` line announces results (`Postcard shared. Passport stamp N of 5 added.` etc.).
- **What gets exported.** Cards are real 1080×1350 PNG files rendered by `src/lib/postcard.ts` (`drawCard`) in Canvas 2D using the bundled Instrument Serif, Bricolage Grotesque and DM Mono; **Just snap** exports the original shot blob untouched (JPEG) as a `File`. Filenames: `mug-<filterId>-<style>-<serial>.png` for cards, `mug-<filterId>-photo-<serial>.jpg` for the snap (`serial` = 4-digit card serial from the shot timestamp; date label like `29 DEC 2026`). The export blob is pre-warmed 140ms after the card settles so mobile browsers can open the share sheet directly from the tap.
- **Card styles (`src/lib/postcard.ts`).**
  - **Postcard** — warm cream travel card (`#FEF8EF → #F4E6D5`) with soft swatch-tinted corner washes, white-fibred paper grain and a double hairline frame. Upper half: a white mat with a cover-cropped photo. Lower left: swatch-tinted sparkle and mono eyebrow `MUG POSTCARD · <CATEGORY>`, Instrument Serif look name (auto-fit), italic note (2 lines max), and a line–sparkle–line fleuron. Right: a procedurally perforated postage stamp (swatch gradient, keyline, aura rings, smiling mug mascot, `MUG POST`, `✦ <serial> ✦`) under a double-ring `MUG STUDIO · POST` postmark with three wavy cancel lines. Footer: `MUG POST · NO. <serial>` / `SENT ON <date>`.
  - **Polaroid** — blush → peach → lilac pastel backdrop with swatch-tinted bokeh washes, soft light discs and grain. A 760×900 instant print tilted −2.6° with layered warm shadow, a 672×640 photo window, italic note (1–2 lines) on the deep bottom lip, meta line `<CATEGORY> · MUG STUDIO · <date>` plus a swatch-gradient dot and `MUG`. A pinked-end washi-tape strip across the top edge carries the look name (long names truncate); small hand-drawn margin doodles (heart, sparkles, squiggle, ring, dots) frame the print.
  - **Showbill** — aubergine/plum theatre poster with a restrained screen-blended swatch glow, drifting star dust, vignette, double hairline frame and grain. Header: mono `✦ MUG STUDIO PRESENTS ✦` over a huge auto-fit Instrument Serif look name (max 150px, 74px min then ellipsis). Center: a 640×700 theatre arch (semicircular top) inside a 14px cream mat with swatch halo and dark grounding shadow, cover-cropped photo inside, and a swatch-disc seal rotated −12° (`MUG POST / STUDIO` arc text, serial, pips) overlapping the mat’s bottom-right corner. Italic cream-blush note (2 lines max in 800px), footer hairline + `NOW SHOWING · <CATEGORY>` / `<date> · NO. <serial>`.
  - All three compose deterministically (no `Math.random`/time at draw) from the shot, look name, category label, filter swatch, caption, date and serial; static backdrops are cached per style+swatch (LRU 3) with seeded grain, text wraps and auto-fits, and `ctx.save()/restore()` stays balanced. `drawCard` is synchronous and assumes the caller has loaded the webfonts. `formatCardDate` uses local time (`29 DEC 2026`); `formatCardSerial` is the last four digits of the shot timestamp.
- **Actions & outcomes.**
  - **Share** (`navigator.share({ files: [file], title, text })`, only when `navigator.canShare({ files })` says yes): success → toast “Postcard shared.” / “Polaroid shared.” / “Showbill shared.” / “Photo shared.”, postmark `SENT`, confetti, passport stamp. User cancels (`AbortError`) → **no** stamp, no celebration; status “Sharing cancelled.” Unsupported or other failure → falls back to saving the actual image file, postmark `SAVED`, toast “Sharing isn’t available in this browser — image saved instead.” / “The share sheet didn’t open — image saved instead.” (dwell 5s). Title/text: card → `MUG <style> — <look>` / `<note or Wish you were here> — <look> on MUG`; snap → `MUG photo — <look>` / `<look> on MUG`.
  - **Copy image**: writes a PNG `ClipboardItem` via `navigator.clipboard.write`; for **Just snap** the JPEG shot is first redrawn to PNG for clipboard compatibility. Success → button reads “Copied” for 1.9s, postmark `COPIED`, toast “Postcard copied — paste it into any chat.” (noun varies). If `ClipboardItem`/clipboard is unavailable or write fails → saves the image instead, toast “Clipboard unavailable — saved the image instead.”, postmark `SAVED`.
  - **Save image**: downloads the PNG card or original JPEG snap; toast “Postcard saved.” / “Photo saved.”, postmark `SAVED`.
  - Every successful send, copy or save increments the passport (including save fallbacks); cancellation never does. Celebration clears after 1.7s.
- **Mobile (≤980px).** Single-column body: preview on top (card width capped to the sheet), composer below, three action buttons full-width row that wraps cleanly at 390px; the sheet fits the viewport with internal scroll only (no horizontal overflow). At ≤520px the card stage padding tightens and the preview stays fully visible.

### 4.11 Reactive looks, Ripple Room & hand tracking

Three of the four newer looks react to expression or hand signals; Ripple Room is an ambient, non-reactive look. The deck order is fixed at 17 across six moods: Clean 1 (Off Duty), Dreamy 2 (Golden Hour, Cloud Nine), Retro 3 (Disco Nap, Flower Power, Film Club), Wild 5 (Paper Riot, Cosmic Kid, Royal Mess, Ripple Room, Mind Blown), Cute 3 (Doodle Bug, Bear Hug, Say Cheese), Cool 3 (Neon Arcade, Static FM, High Five). Deck plates run `01`–`17`, the stage reads `LOOK 02/17`, and About shows `17 looks · 6 moods` derived from `FILTERS.length`.

**New look behaviour.**

| # | Look (mood) | Trigger | Idle state | Popped pose (live, ghost beat or still) | Live strip hint | Hand model |
| --- | --- | --- | --- | --- | --- | --- |
| 10 | **Ripple Room** (Wild) | none — ambient | two-pass pool-water strip warp (48 horizontal rows + 64 vertical columns) over `scene.base`, cool pool wash, two crossing caustic line families, 13 rising bubbles, 5 surface glints, vignette, grain | — | — | no |
| 11 | **Mind Blown** (Wild) | `jaw-drop` (`gesture.jawOpen`) | comic halftone panel, ink frame, idle thought bubble above the crown, warm comic wash | pop-art starbursts (yellow + pink) around a cyan galaxy atom with three orbits, ink action lines, shed stars and planets, `MIND BLOWN!` banner below the chin | `open your mouth to blow minds` | no |
| 14 | **Say Cheese** (Cute) | `smile` (`gesture.smile`) | warm photo-booth light, 9 drifting hearts/stars/sparkles, cream photo-print border | revolving 18-ray sunburst, pulsing halo rings, 26 hearts/stars/sparkles, brief flash pop, die-cut `CHEESE!` sticker above the forehead | `smile to pop the flash` | no |
| 17 | **High Five** (Cool) | hand sign `hand.sign` (`fingerScores` + `classifyHandSign`: `palm`, `peace`, `rock`, `thumbs-up`, `point`, `fist`) | indigo arcade room, scanlines, thin inset paper frame; idle `SHOW A SIGN` slot (rounded brackets, white palm glyph, mono label) waits on the right until a hand is seen | rounded accent brackets track the smoothed hand box in the sign’s accent, one restrained motif per sign — palm: glow, single ring + 5 fan rays; peace: glow + thick V; rock: glow + diamond echo / outline bolt framing the hand; thumbs-up: glow + 3 rising chevrons; point: glow + ping ring + fingertip reticle on the index tip; fist: glow + ring + impact ticks — plus an accent pill caption (`HI-FIVE!`, `PEACE!`, `ROCK ON!`, `THUMBS UP!`, `ON POINT!`, `FIST BUMP!`); in demo/thumbnails a clean white hand glyph pops with the same motif behind it (rock/fist use solid accent shapes) | `show a palm, peace, rock, thumbs up, point or fist` | yes (`needsHands`) |

**Reactive gate (`src/lib/reactive.ts`).** Shared stateful helper `trigger(ctx, scene, { kind: 'jaw-drop' | 'smile', period?, hold?, on?, off?, dwell? })` returning `{ active, level, elapsed, raw }` for the face-gated looks, and `handSignBeat(ctx, scene, { order, beat?, dwell?, release? })` returning `{ sign, level, elapsed, held }` for High Five. State is stored per canvas in a `WeakMap`, so thumbnails never disturb the stage.

- **Live** (`scene.live`): `trigger` reads a real 0–1 signal (`gesture.smile` or `gesture.jawOpen`) with on/off thresholds, hysteresis and a dwell before firing; the level is smoothed (fast attack, softer release). Look defaults: Say Cheese `smile` on .42 / off .24 / dwell .06s; Mind Blown `jaw-drop` on .44 / off .24 / dwell .06s. `handSignBeat` locks a live sign once it holds steady for `dwell` 0.12s; switching signs dips the level to ≤.25 and resets `elapsed` so the new sign pops in fresh; unclear frames are ignored; a missing hand gets a `release` grace of 0.2s, then the level decays at 5/s (`dt` clamped to 0.1s).
- **Demo (camera off)**: a canned “ghost beat” loops per look (period / hold: Say Cheese 4.4s / 1.5s, Mind Blown 4.0s / 1.35s), so the look still performs on the illustrated portrait in the demo reel. High Five cycles `palm → peace → rock → thumbs-up → point → fist` on a 1.9s beat (0.18s rise, hold to beat − 0.4s, 0.2s fall).
- **Still & reduced motion** (`scene.still` or `scene.reducedMotion`): `trigger` returns the popped pose frozen (`active: true, level: 1, elapsed: 0.24, raw: 1`). `handSignBeat` returns the first sign (`palm`) frozen (`level: 1, elapsed: 0.24, held: true`) when `still` or camera-off reduced motion, and with a live camera under reduced motion freezes whichever sign the hand shows at `level: 1, elapsed: 0.24` (or `none` when idle). `renderThumb` passes `still: true`, so deck thumbnails show the popped pose.
- `wobble(t, seed)` gives deterministic small jitter that freezes with frozen time.

**Signals & scene.**

- `GestureSignals { jawOpen, smile }`: built by `buildGesture(face, blendshapes)` in `src/lib/renderer.ts` from face blendshapes (`jawOpen`, mean of `mouthSmileLeft` / `mouthSmileRight`) when available, otherwise from landmark ratios (mouth gap and mouth-corner width over eye distance).
- `HandPose { openPalm, fingers, sign, palm, wrist, size, pts }`: built by `buildHandPose(landmarks, srcW, srcH, crop, W, mirror)` from 21 normalized hand landmarks mapped through the same cover crop and mirror into rendered-frame pixels. `fingerScores(pts)` in `src/lib/handSigns.ts` scores thumb, index, middle, ring and pinky (0–1) from joint straightness and tip reach; `classifyHandSign(fingers)` maps thresholds (thumb ≥ .45, fingers ≥ .5) to `palm` (four fingers), `peace` (index + middle), `rock` (index + pinky), `point` (index), `thumbs-up` (thumb), `fist` (none) or `none`; `openPalm` averages the five scores. `HandSign` lives in `src/types.ts`. The pose is dropped when hand span falls under 2.5% of frame width.
- `RenderScene` gains `gesture`, `hand`, `live`, `still`, `reducedMotion`; `RenderOptions` gains `live`, `still`, `reducedMotion`, `blendshapes`, `handLandmarks`. `FilterDef` gains optional `gestureHint` (status-strip copy) and `needsHands` (request hand tracking).
- `src/lib/filters/popText.ts` draws the caption lettering: sticker text for Mind Blown and Say Cheese, and High Five’s accent pill captions (with outline, offset ink shadow and optional glow).

**Wiring.**

- `src/lib/tracker.ts`: `FaceLandmarker` set to `outputFaceBlendshapes: true`; `detectFace` returns `{ landmarks, blendshapes }` (blendshape scores keyed by category name).
- `src/hooks/useStudio.ts`: stores the latest blendshapes beside face landmarks; lazily loads/runs the hand tracker only when the current look has `needsHands` on a live camera (~12 fps, 84 ms minimum interval, clears after two misses); passes `live`, `reducedMotion`, `blendshapes` and `handLandmarks` into `renderScene`.
- `src/components/Stage.tsx`: appends the look’s `gestureHint` to the status strip while the camera is on and the face tracker is ready (§4.2).
- `src/components/InfoModal.tsx`: look count derived from `FILTERS.length` and About copy mentions reactive looks generally.
- No new keyboard shortcuts, no new `localStorage` keys.

**Hand tracking (`src/lib/handTracker.ts`).** MediaPipe Hand Landmarker (`@mediapipe/tasks-vision`) in `VIDEO` mode, `numHands: 1`, using the vendored `public/mediapipe/hand_landmarker.task` (~7.8 MB). Lazy: loaded only when a look with `needsHands` (High Five) is active on a live camera. GPU delegate first, CPU fallback. Returns 21 normalized landmarks, or null when no hand is visible. If the model cannot start, High Five still renders its scanner frame and idle `SHOW A SIGN` slot.

**Privacy & model notes.**

| Topic | Contract |
| --- | --- |
| On-device processing | Face blendshapes and hand landmarks are computed in the tab from camera frames and never leave it. No camera, expression or hand data is uploaded. |
| Lazy hand model | `hand_landmarker.task` (~7.8 MB, Apache-2.0 MediaPipe) is vendored beside `face_landmarker.task` and fetched same-origin only when High Five is active on a live camera; same vendoring and licensing as the face model. |
| Demo & thumbnails | Camera off → reactive looks play their ghost beat on the demo portrait; thumbnails render with `still: true` and show the popped pose. |
| Reduced motion | Existing reduced-motion handling freezes canvas time and ambient motion; `trigger` additionally returns the popped pose frozen and never live-retriggers, and `handSignBeat` freezes the held (or first) sign. |
| Persistence & shortcuts | No new keyboard shortcuts; no new `localStorage` keys (preferences and `mug.postcards` unchanged). |

---

## 5. Animation specification

| # | Moment | Motion | Tokens / notes | Reduced motion |
| --- | --- | --- | --- | --- |
| 1 | First paint | Chrome appears static; canvas fades in 240ms after first frame. | opacity only | instant |
| 2 | Demo auto-advance | Progress hairline fills over 5.2s; on advance, old frame dissolves into new over 180ms, look name rises 6px + fades, active card ring moves, card scrolls into view. | `--ease-out`; canvas dissolve linear | disabled (no auto-advance, no bar) |
| 3 | Manual filter change (card / keys / shuffle) | Canvas dissolves old→new 180ms; name rise 220ms; active ring 160ms; card scroll-into-view smooth. | dissolve = snapshot overlay alpha `1 - easeOut(t/180)` | instant swap, no dissolve |
| 4 | Category change | Row fades/rises 4px 180ms, scroll resets to left, edge fades recompute, active filter (if changed) dissolves. Tabs: no slide — colour switches 120ms. | `--ease-out` | instant |
| 5 | Intensity drag | Track fill + readout update live; zero animation on canvas. Thumb scales 1.1 on hover/active. Readout doubles as reset-to-100% button when below 100. | 120ms | same |
| 6 | Mirror / Sound toggle | Icon/text colour 140ms; no slide, no bounce. | `--dur-2` | instant |
| 7 | Start camera | Button label → “Waking the camera…” + spinner; waiting overlay fades in 160ms; on live: overlay out 160ms, corners fade in 220ms, chip swaps to `LIVE` with pulsing dot, console swaps to Stop camera. | opacity only | no pulse, no fade |
| 8 | Tracker wake / face lock | Strip text updates; reactive looks append their `gestureHint` (`Face locked · smile to pop the flash`, etc.); the ok-dot in the console switches on when `Face locked` (140ms colour); no reticle animation on canvas. | colour + text only | same |
| 9 | Snap | 150ms shutter flash over canvas; button presses 1px; when blob resolves (~100ms), new tile enters the top-bar roll: opacity 0→1, translateY(-8px) rotate(-1.2deg) → settle at 0,0 over 320ms `--ease-out`; older tiles shift without animation; count updates; toast confirms. | flash 150ms; tile 320ms | flash opacity .35 for 80ms; tile fades 120ms |
| 10 | Roll tile hover/focus | Border colour `--line` → `--paper-3` 140ms; no lift, no rotate. | `--dur-2` | same |
| 11 | Photo modal open/close/browse | Overlay fade 180ms + blur; dialog 240ms rise 8px / scale .985→1. Browsing swaps the keyed image with a 180ms opacity fade; counter and live region update; nav buttons hover 140ms. Close unmounts immediately; focus returns to invoking tile. | `--ease-out` | opacity 100ms, no transform; image swap instant |
| 12 | Delete shot | Viewer Delete opens the confirmation (row 19) instead of deleting. On confirm, tile removed from layout immediately. If other photos remain, the viewer stays open on the next available photo in roll order (counter and live region update, image fades in); when the last photo is deleted the modal closes and focus falls back to a visible control. Toast “Shot deleted.” | instant (image fade 180ms) | same |
| 13 | Download | Toast “Download started.”; no other motion. | toast only | same |
| 14 | About modal | Same overlay/dialog entrance as #11. | | |
| 15 | Error / waiting overlay | Card fades + rises 6px 200ms. | `--ease-out` | opacity only |
| 16 | Toast | In: opacity + `translateY(6px)` 180ms; out: opacity 140ms. | | opacity only |
| 17 | Button press | `transform: translateY(1px)`; background darkens 4%. No shadow tricks. | `--dur-1` | no transform |
| 18 | In-canvas looks | Only the motions listed in §6 — one primary and at most one secondary per non-reactive look, seamless loops; reactive looks add gesture-gated bursts (rows 25–27). | seconds | `time` frozen at 2.6s; reactive looks frozen in popped pose |
| 19 | Delete confirmation | Overlay fades 180ms; card enters with `dialog-in` 240ms `--ease-out` (opacity + 8px rise + scale .98→1). Cancel/confirm unmounts immediately; underlying viewer is re-activated or closes. | `--dur-3` / `--dur-4` | overlay + card fade only, no transform |
| 20 | Postcard Studio open/close | Same overlay/dialog entrance as #11 (overlay fade 180ms + blur; `.share-modal` `dialog-in` 260ms). Close unmounts immediately and returns focus to Share. | `--ease-out` | opacity only |
| 21 | Style / caption change | Preview redraws on the same 1080×1350 canvas (no crossfade); `.share-style` pressed/active colours and border switch 160ms. Export blob re-warms 140ms after the last edit. | `--dur-2` | same |
| 22 | Send / copy / save celebration | `.share-preview.is-sent`: card sways (`card-sway` / `card-sway-snap` 620ms, ±1.5° + 3.5% scale, returns to rest tilt); `.share-postmark` stamps in with `postmark-thud`; 14 `.share-confetti i` pieces burst outward along per-piece `--dx/--dy/--rot` with `--delay` and fade. Auto-clears after 1700ms. Copy button flips to “Copied” with a check icon for 1900ms. | 620ms `--ease-out`; confetti ≤ 900ms | no sway, no postmark motion, no confetti (`display:none`); state still shows `SENT`/`COPIED`/`SAVED` stamp |
| 23 | Passport stamp | New 26px stamp fills (coral gradient, `.is-fresh` pops in with `stamp-pop` 420ms); title swaps. | `--ease-out` | no transform; state appears instantly |
| 24 | Share sheet busy state | Send/Copy/Save buttons disable while working; active button swaps its icon for the 14px `.spinner` and “Sharing…” / “Copying…” / “Saving…”. | spinner only while awaiting | spinner hidden, label still updates |
| 25 | Reactive look — demo ghost beat | Camera off: `trigger()` loops a canned per-look beat (Say Cheese 4.4s / 1.5s hold, Mind Blown 4.0s / 1.35s) and `handSignBeat` cycles High Five through `palm → peace → rock → thumbs-up → point → fist` on a 1.9s beat, so the looks perform on the demo portrait; thumbnails render the popped pose frozen via `renderThumb` (`still: true`). | seconds; `scene.still` short-circuits to popped pose | popped pose frozen (`level: 1, elapsed: 0.24`); High Five holds the first sign (`palm`); no live retrigger |
| 26 | Reactive look — live gesture trigger | Smile or jaw-drop crosses the `on` threshold, holds through the dwell, then fires (`elapsed` resets) and releases below `off`; the reaction level eases with fast attack / softer release (rate 10 vs 4.5). High Five instead locks a classified hand sign after a 0.12s dwell, dips and re-pops on a sign change, and releases 0.2s after the hand is lost. Stage strip carries the look’s hint; High Five’s idle `SHOW A SIGN` slot waits on the right until a hand is seen. | `trigger()` thresholds / hysteresis / dwell; `handSignBeat()` dwell / release; per-frame canvas time | `trigger()` returns popped pose frozen; `handSignBeat` freezes the held sign (camera off: first sign); ambient canvas time frozen |
| 27 | Hand tracking (High Five) | MediaPipe Hand Landmarker loads lazily only while High Five is active on a live camera; GPU delegate first, CPU fallback; detection at most every 84ms (~12 fps), two misses clear the hand; finger scores classify palm, peace, rock, thumbs-up, point or fist; the overlay draws rounded accent brackets around the smoothed hand box, one accent motif per sign and an accent caption pill (no skeleton, dots or sparks). | ~12 fps; on-device | tracker still supplies a static hand pose / sign if available; canvas time frozen, no pulse |
| 28 | Ripple Room (ambient look) | Two-pass strip warp (48 horizontal rows + 64 vertical columns) driven by slow crossing swells, two drifting caustic line families, 13 rising bubbles, 5 twinkling surface glints. | seconds; seamless loops | `time` frozen at 2.6s (existing in-canvas rule) |

**Hooks to add in `useStudio`:**
- `demoDueAt: number | null` — timestamp when the next auto-advance fires; `null` when not cycling or paused. Drives `.demo-progress` and the recursive timeout scheduler (manual interaction pauses for 15s, shuffle 18s, category 12s).
- `switchFrame(filterId)` dissolve buffer: before drawing a frame with a new filter id, copy the current canvas to a scratch canvas, render the new look, then overlay the scratch at `1 - easeOut(elapsed/180)` while elapsed < 180ms. Skipped on first frame and reduced motion.
- Frozen canvas time under reduced motion (`time: 2600`).
- `snap` sets a `snapTick`/new shot id; `shot.id` keys the tile so CSS enter animation runs only for the newly added tile (existing tiles don't replay). `.roll-new` on newest.
- Reactive wiring (`feat/reactive-looks`): store the latest blendshapes beside face landmarks; lazily load/run `handTracker` only when `filter.needsHands` on a live camera (~12 fps), and pass `live`, `reducedMotion`, `blendshapes` and `handLandmarks` to `renderScene`. Deck thumbnails call `renderThumb` (`still: true`), so reactive looks render their popped pose.

---

## 6. Look remake briefs (raw ideas → authored looks)

Global rules for all 17: max 3–5 key elements; one primary motion (+ at most one secondary), all loops seamless & deterministic; palette must differ materially look to look; **no title/name text stamped on the image** (exceptions: Film Club edge codes, Static FM camcorder OSD, and reactive lettering — `CHEESE!`, `MIND BLOWN!` and High Five’s sign captions `HI-FIVE!`, `PEACE!`, `ROCK ON!`, `THUMBS UP!`, `ON POINT!`, `FIST BUMP!` — drawn with `popText`); no checkerboard/squiggle/random stars unless specified; `amount` scales every layer; balanced `save`/`restore`; works with `face === null` (face-tracked props simply omitted, background composition holds; High Five’s live layer follows the tracked hand box and draws the white hand glyph only in demo/stills); must look composed at the thumbnail crop (4:5, focusX .7) and at 16:9. Reactive looks share `trigger()` (face-gated) and `handSignBeat()` (High Five signs) so live, demo, still and reduced-motion frames use one state machine; hints are lowercase imperative phrases appended to the live stage strip (§4.11).

| # | Look | Art direction | Palette | Frame / optics | Elements (max) | Motion | Face props |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Off Duty** (Clean) | Quiet studio portrait you would actually use. Pure photographic grade, zero stickers. | ivory `#F3EDE1`, sand `#D9CDBB`, umber `#3B2E26` | Bright +3%, contrast +2%, near-neutral saturate; warm highlight halation (radius 14, alpha .2); window-light gradient upper-left (screen ~8%); warm vignette .16; fine grain .10. | none | grain shimmer only (12fps floor of `t`) | — |
| 2 | **Golden Hour** (Dreamy) | Backlit last light. | amber `#FFB45A`, honey `#FFD79A`, sienna `#8A3E1B`, plum `#3A2030` | Warm grade (sepia .12, hue −6, bright 1.05, sat 1.12, contrast 1.04); big warm bloom from top-right (r44, a.42); 7 long soft sun rays from top-right; lens flare streak + 2 ghosts; plume haze; vignette .34; grain .14. | luminous thin halo ring (tracked), 8 slow dust motes in the light, flare ghosts | rays breathe ±8% over 6s; motes drift up (9s loop) | halo |
| 3 | **Cloud Nine** (Dreamy) | Pastel hour, head in the clouds. | blush `#F6D7DA`, lilac `#C9B8E8`, sky `#DCE8F5`, cloud `#FFF6EE`, dusk `#6B5B95` | Lifted soft grade (bright 1.06, contrast .94, sat .92, sepia .04); pastel bloom (r30, a.28); milky top/bottom fog; soft vignette. | 3 layered cloud banks framing bottom corners + top edge (gap around face), 3 iridescent soap bubbles | cloud banks drift horizontally (16–22s seamless); bubbles rise (9s) | — |
| 4 | **Disco Nap** (Retro) | 1974 record sleeve — burnt orange & cream print. | burnt orange `#E2571F`, rust `#9E2F12`, gold `#F2B24A`, cream `#F6E7C8`, espresso `#2B1810` | Warm saturated (sepia .08, sat 1.12, contrast 1.06); warm halation (r24, a.22); grain .14; vignette .28. | (1) two-tone radial sunburst backdrop printed behind head; (2) spinning 12″ vinyl, bottom-left; (3) small gold sparkle? no. | vinyl rotation 2.4s/rev (primary); sunburst still | aviator sunglasses (amber gradient lenses, thin gold frame) |
| 5 | **Flower Power** (Retro) | Screen-printed garden poster. | avocado `#6E7F3C`, marigold `#F0A72B`, tomato `#D9482B`, cream `#F4EBD8`, leaf `#3F5A2E` | Warm sunny (bright 1.04, sat 1.1, sepia .06); soft bloom (r24, a.2); paper grain; vignette .2. | (1) concentric wavy tie-dye rings behind head (marigold/cream/rose, flat screenprint); (2) 10 drifting petals | petals descend + sway (12s loop, primary); rings rotate once per 80s | daisy crown (7–9 daisies + leaves along hairline), kaleidoscope round glasses (thin gold frames) |
| 6 | **Film Club** (Retro) | Kodak Gold 400 contact frame. | film black `#0E0D0B`, amber `#F2A73B`, cream `#F4ECD8`, teal `#16302E` | Grade warm filmic (contrast 1.08, sat 1.05, sepia .05, hue −3); photo reframed into inner 35mm gate via `baseInRect`/`inMappedRect`; halation (r18, a.18); grain .2; dust specks + 2 scratches. | 35mm gate: black borders, 2 perforation rows, mono edge codes `MUG 400` / `06A`; no captions | gate weave ±1px stepped (~8fps, primary); dust flicker | black beret (refined; no pin) |
| 7 | **Paper Riot** (Wild) | Two-colour riso protest print. | riso blue `#2B4ED6`, fluoro pink `#FF4E8A`, paper `#F4EDE0`, ink `#15161A` | Riso treatment: halftone screen overlay, blue multiply shadow + paper screen highlight, pink misregistration edge; grain .12. | cut-paper starburst ring (18 bold uneven points, elliptical face hole, pink + blue off-register plate) centered on face; 2 corner crop/registration marks; 2 small torn-paper corner strips | registration jitter: pink plate nudges 2px then settles every ~4.5s (primary) | tiny cut-paper cheek mark (star or bolt), 2 max |
| 8 | **Cosmic Kid** (Wild) | Deep-field portrait, midnight indigo. | midnight `#0B0E2A`, violet `#5B3BB5`, magenta `#D45AC8`, cyan `#A9E4FF`, planet `#F2B06B` | Deep-space multiply wash (indigo .5/violet .25), starlight soft-light bounce on face (.18), violet-cyan bloom (r26, a.24), Milky Way diagonal band, light grain. | 2 starfields (small/large), ringed planet right, 1 shooting star | stars twinkle/drift slowly; shooting star every ~7s (primary) | bubble helmet ring + highlight arc, 2 antennae with glowing tips, third eye on forehead |
| 9 | **Royal Mess** (Wild) | Old-master portrait, tongue in cheek. | burgundy `#4A1420`, antique gold `#C9A227`, ivory `#F2E9D8`, forest `#1F2E22`, candle `#FFB45A` | Warm chiaroscuro (contrast 1.1, sat .95, sepia .1); warm bloom (r30, a.26); soft upper-left key light; vignette .42; grain .14. | candle bokeh (5 warm orbs right), slim antique-gold double-hairline frame with corner flourishes; **no plaque, no title** | bokeh flicker (5s), occasional glint along crown (6s) | stacked ivory curl rolls both sides, 5-arch gold crown with jewels, ermine collar + ruby brooch |
| 10 | **Ripple Room** (Wild) | Sunlit pool water bends the whole frame. | pool aqua `#7FE0EA`, deep pool teal `#0E5E7A`, deep ink `#062634`, caustic white `#C4F6FF`, bubble cyan `#9FE6FF` | Cool pool grade (bright 1.04, contrast 1.09, sat 1.16); two-pass strip warp from `scene.base` (48 horizontal rows + 64 vertical columns drifting on crossing swells, with stretched edge slivers); cool pool soft-light wash + light glow; cyan bloom (r12, a.16); vignette .3; grain .06. | two crossing caustic line families drifting in opposite directions, 13 rising bubbles, 5 twinkling surface glints | water warp, caustics and bubbles loop seamlessly; non-reactive | — |
| 11 | **Mind Blown** (Wild) | Jaw-drop reactive comic pop-art panel. | comic yellow `#FFD23F`, pop pink `#FF4F87`, ink `#1B1438`, cyan `#2FD6F0`, cream `#FFF9EA` | Bright punchy grade (bright 1.04, contrast 1.1, sat 1.18); warm yellow→pink comic wash, bloom (r12, a.16), Ben-Day halftone, ink panel frame + cream inner rule, vignette .24, grain .08. | idle: thought bubble with trailing dots above the crown; popped: layered yellow/pink comic starbursts, cyan galaxy atom core with three orbits + electrons, 18 ink action lines, 7 twinkles, 12 shed stars/planets, yellow `MIND BLOWN!` banner with ink shadow below the chin | ghost beat in demo / live `jaw-drop` (`jawOpen`, on .44 / off .24, dwell .06s, 4.0s / 1.35s demo beat); starbursts and orbits rotate while held | crown and chin anchor the burst and banner; works without a face (burst centred, banner clamped) |
| 12 | **Doodle Bug** (Cute) | Pasted into a real notebook page. | paper `#F3EEDF`, rule blue `#A9C3D9`, margin red `#D96A5A`, ink `#23211E`, washi coral `#F08A6E`, mustard `#E8B84B` | Notebook page base: cream paper, 8mm ruled lines, red margin, 3 punched holes, printed header `MUG NOTEBOOK` + `NO. 06`; photo pasted as print (white border, soft shadow, −1.4° tilt) via `baseInRect`; washi tape strips at two corners; faint paper grain. | notebook page, taped print, 2 margin doodles (one star, one underline) | none — paper stays still (deliberate) | marker cat ears (pink inner), whiskers, round glasses, blush strokes, all mapped inside the print |
| 13 | **Bear Hug** (Cute) | Picnic-blanket warmth. | honey `#E3A15B`, cream `#F7EDDC`, raspberry `#C4515A`, cocoa `#4A2E22` | Soft warm grade (bright 1.04, contrast .98, sat 1.06); warm bloom (r22, a.22); cream wash; vignette .18; grain .10. | gingham woven fabric border (~44px, raspberry/cream, piping + inner shadow); sewn `MUG` fabric tag bottom-right; no hearts/stars/bow | two fuzzy paws squeeze slowly ±6px (3.6s sine, primary) | fuzzy bear ears + soft muzzle/nose/pink cheeks |
| 14 | **Say Cheese** (Cute) | Smile reactive photo-booth print. | booth yellow `#FFE27A`, blush pink `#FF6B8B`, peach `#FF9A6C`, cream `#FFF8EC`, plum ink `#3A1E28` | Warm booth grade (bright 1.05, contrast 1.02, sat 1.1, sepia .03); yellow/peach/pink soft-light wash + corner lights; bloom (r14, a.18); cream photo-print border with pink rule; vignette .2; grain .07. | idle: 9 drifting hearts, stars and sparkles; popped: revolving 18-ray sunburst behind the face, pulsing halo rings, 26 spiralling hearts/stars/sparkles, full-frame flash pop on the first 0.22s, cream-backed `CHEESE!` sticker above the forehead | ghost beat in demo / live `smile` (`smile`, on .42 / off .24, dwell .06s, 4.4s / 1.5s demo beat); sunburst and halo revolve/pulse while held | eyes, forehead and top anchor the burst and sticker; works without a face |
| 15 | **Neon Arcade** (Cool) | 1984 arcade cabinet CRT. | midnight `#0A0A2E`, cyan `#23E5F0`, magenta `#FF2E9A`, violet `#5B2BE0`, off-white `#F3F0FF` | Cool high-contrast grade + cyan bloom (r22, a.3); scanlines .14; slight chroma split; vignette .35; periodic `glitchScan` tears (180ms burst every 3.8s). | horizon glow line, perspective synthwave grid floor; **no HUD text/icons** | grid lines scroll toward camera (2.4s loop, primary); visor shimmer; glitch bursts | glass holographic visor (rounded bar, cyan/magenta rim, scan shimmer) |
| 16 | **Static FM** (Cool) | VHS tape paused on a good frame. | tape magenta `#D977A8`, teal `#63B7B0`, black `#0C0C10`, white `#EDEAE2`, OSD `#9BD0FF` | Washed grade (contrast .92, sat 1.08, hue +4, lifted blacks); `glitchScan` strips 64; chroma split 4px; scanlines; grain; vignette .3. | camcorder OSD only: `PLAY ▶` top-left, real date + time bottom-left (DM Mono, `#9BD0FF` with shadow) | rolling tracking band bottom→top 4.2s + micro wobble (primary); tear sliver bursts every ~2.9s | — |
| 17 | **High Five** (Cool) | Hand-sign reactive neon arcade scanner. | indigo `#1B1250`, cyan `#4FE8FF`, mint `#9DF2C6`, pink `#FF5BCB`, yellow `#FFD86B`, lime `#B8F26D`, coral `#FF8A6B`, ivory `#FFF6EE`, ink `#140B38` | Indigo arcade grade (bright .99, contrast 1.1, sat 1.14, hue −6); multiply indigo/violet + screen cyan/pink washes, cyan bloom (r13, a.16), scanlines .08, thin inset paper frame (alpha .24), vignette .3, grain .055. | live idle: rounded corner brackets around the smoothed hand box in cyan; empty slot on the right with brackets, white palm glyph and mono `SHOW A SIGN`; popped: rounded brackets in the sign’s accent, one restrained accent motif per sign (palm: glow, single expanding ring + 5 short rays fanned off one frame edge; peace: glow + thick V cradling the frame; rock: glow + diamond echo, and a bolt behind the demo hand / glowing outline bolt framing the live hand; thumbs-up: glow + 3 rising chevrons; point: glow + ping ring + fingertip reticle on the index tip; fist: glow + expanding ring & impact ticks, or a solid accent disc behind the demo fist) and an accent pill caption (`HI-FIVE!`, `PEACE!`, `ROCK ON!`, `THUMBS UP!`, `ON POINT!`, `FIST BUMP!`); demo/thumbnails pop a clean warm-ivory hand glyph (per-sign silhouette, accent halo) with the motif behind it; no skeleton, dots or sparkles | demo ghost beat cycles the 6 signs (1.9s each: 0.18s rise, hold, 0.2s fall); live `handSignBeat` (dwell 0.12s, release 0.2s) with the hand tracker loaded on demand | no face props; uses the tracked hand (`needsHands`, `hand.sign`), with the white hand glyph only in demo/stills |

---

## 7. Shared demo source (`src/lib/demo.ts`)

The demo portrait renders the stage in demo mode and every thumbnail, so it must stop injecting a blue-violet scene with props.

- Keep `DEMO_W=1280`, `DEMO_H=720`, subject `cx≈780`, face geometry, and `buildDemoLandmarks()` unchanged (landmarks stay valid).
- Replace the backdrop with a neutral warm-gray seamless studio paper: radial/linear gradient `#D8D0C2 → #AFA596`, soft ivory key glow behind the head, subtle floor shadow, gentle edge vignette. No sun disc, no pink arch, no checkerboard, no squiggle, no stars, no dotted orbit, no plus sign, no dashed line.
- Recolor the sweater from saturated tomato to oatmeal knit (`#E7DCC8` with cool-warm shading) so looks own the color story; keep skin, hair silhouette, freckles, gold hoops. Add a warm rim light on the hair/shoulder and a soft shadow side for editorial depth.
- The portrait should read as a quiet studio photograph so Off Duty is genuinely clean and the other 16 looks can push it anywhere.

---

## 8. Implementation map (swarm)

File ownership to keep parallel work conflict-free:

| Workstream | Files | Owner |
| --- | --- | --- |
| Plan + integration + shared optics | `docs/design.md`, `src/lib/fx.ts` (additions only), `src/hooks/useStudio.ts` (motion hooks), `src/App.tsx`, verification scripts | lead |
| Demo source | `src/lib/demo.ts` | demo agent |
| Dreamy looks | `src/lib/filters/dreamy.ts` | filter agent A |
| Retro looks | `src/lib/filters/retro.ts` | filter agent B |
| Wild looks | `src/lib/filters/wild.ts` | filter agent C |
| Cute looks | `src/lib/filters/cute.ts` | filter agent D |
| Cool looks | `src/lib/filters/cool.ts` | filter agent E |
| Shell markup + icons + copy | `src/components/*.tsx` (TopBar, Stage, FilterDeck, InfoModal, PhotoModal, icons) | lead / UI agent |
| Visual system + all screen CSS | `src/styles.css` | CSS agent after markup |
| Reactive looks (follow-up, `feat/reactive-looks`; High Five signs on `feat/hand-signs`) | `src/lib/reactive.ts`, `src/lib/handTracker.ts`, `src/lib/handSigns.ts`, `src/lib/filters/rippleRoom.ts`, `sayCheese.ts`, `mindBlown.ts`, `highFive.ts`, `popText.ts`, `public/mediapipe/hand_landmarker.task`, `src/types.ts`, `src/lib/tracker.ts`, `src/lib/renderer.ts`, `src/hooks/useStudio.ts`, `src/components/Stage.tsx`, `InfoModal.tsx` | follow-up pass |

Order: plan (done) → demo + 5 filter files + markup in parallel → CSS against the real markup → integrate motion hooks → verify → commit/push. The reactive-looks pass landed afterwards on `feat/reactive-looks` (§4.11).

## 9. Verification plan

- `npx tsc --noEmit`, `npm run build`.
- Render contact sheets of all 17 looks at 1280×720 and 1080×1350 (thumbnails included), review every look visually; run robustness sweep (amount 0/0.5/1, no-face, mirror, save/restore balance, per-frame ms).
- Playwright on desktop 1440×900 and mobile 390×844: screenshots of demo, live, info modal, photo modal, roll, error state, category filtering; interaction checks (keyboard, shuffle, mirror, intensity, snap, download, delete, persistence, camera stop, focus trap); reduced-motion pass; no console/page errors.
- Counts and guide: `17 looks · 6 moods` in About (derived from `FILTERS.length`), `LOOK nn/17` in the stage strip, plates `01`–`17` in the All deck, category counts Clean 1 / Dreamy 2 / Retro 3 / Wild 5 / Cute 3 / Cool 3; About lead mentions reactive looks generally.
- Reactive looks: camera off plays the ghost beat in the demo reel (High Five cycles all six signs) and thumbnails show the popped pose; live smile (Say Cheese), jaw-drop (Mind Blown) and hand signs (High Five: palm, peace, rock, thumbs up, point, fist) trigger with dwell/hysteresis/release; stage strip appends the look’s `gestureHint`; reduced motion freezes the held pose and ambient motion. High Five loads `hand_landmarker.task` only when active on a live camera, tries GPU then CPU, and drops the hand after two missed detections; Ripple Room stays non-reactive. No new keyboard shortcuts or `localStorage` keys.
- Updated e2e selectors: desktop start camera now `.panel-actions .btn-primary`; remove `.demo-card`; strip text strings updated in scripts (`Starting face tracking…`, plus the reactive hint suffixes from §4.2).
