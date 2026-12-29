# MUG — Design Rework Plan: “Night Studio”

Planning artifact written before implementation, on branch `feat/design-rework`.
It audits the current build, sets one design direction, specifies every screen
and every animation, and briefs the remake of the 13 looks.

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

### 1.3 The 13 looks (before)

Live renders show a coherent but heavy-handed set: every look is the same blue-violet
illustrated demo backdrop (sky gradient, pink arch, checkerboard patch, lime squiggle,
stars) with orange subject, then a pile of overlays.

- **Systemic:** the demo source itself bakes in decorative props (checkerboard, squiggle, star, arch) that bleed through 11 of 13 filters; 10 of 13 end up blue-violet + orange; nearly every look stamps extra lettering or badges (“GOLDEN HOUR”, “DISCO NAP”, “FLOWER POWER”, “RIOT!”, “ROYAL MESS”, “c’est magnifique”, “meow!”, “HUD” readouts); most looks add 8–15 sticker elements (sparkles, stars, squiggles, hearts, floating flowers) with no focal hierarchy; frames, ribbons, torn edges and thick outlines stack on top of each other; several optics (bloom, rays, washes) are barely visible under the sticker layer.
- **Per look:** strongest raw ideas are Film Club (real gate), Doodle Bug (notebook print), Royal Mess (powdered wig + crown), Paper Riot (riso cut-paper burst), Cloud Nine (cloud bank), Cosmic Kid (space wash + helmet), Static FM / Neon Arcade (frame re-slicing). Weakest are Off Duty (blue background + pink ring, no grade to speak of), Golden Hour (halo + rays + timestamp + sparkles, no tonal shift), Bear Hug (gingham ribbon + paws + hearts + twinkles + tag = five competing motifs).

Full remake briefs are in §6. The demo source is rebuilt in §7.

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
| Technical | **DM Mono** 400–500, uppercase, tracking .12–.18em, 9.5–11px | Eyebrows, counters (`02/13`), kbd hints, tags, timestamps, OSD. Never for sentences. |

Scale (desktop → mobile): overlay look name 20 → 16px / 1.0; modal H2 34 → 28px; body 13.5 → 13px / 1.55; UI labels 12.5px; buttons 14px; mono labels 10px; mono micro 9.5px.

### 2.3 Geometry & surfaces

- Radii: `2px` tag/kbd · `4px` buttons/inputs/tiles/thumbnails · `5px` small surfaces · `6px` brand mark · `10px` stage · `12px` modals. **No pill shapes.**
- Borders: 1px hairlines everywhere; active/selected = paper or signal keyline (never both outline + offset shadow).
- Elevation: flat surfaces separated by hairlines and luminance steps. Only modals cast a shadow (`0 24px 80px rgba(0,0,0,.55)`).
- Spacing: 4 / 8 / 12 / 16 / 20 / 24 / 32. Shell max-width **1400px** (inner 1360px with 20px side padding). The studio column (top bar + stage + deck) is capped at `min(100%, calc((100dvh - 244px) * 16 / 9))`, so the 16:9 viewfinder and the 13-card deck fit the viewport height without page scroll at 1440×900 and smaller laptops; extra vertical space splits evenly above the top bar and below the deck.
- Focus: `outline: 2px solid var(--paper); outline-offset: 2px` (signal on signal-filled elements); never removed.
- Selection: signal background, signal-ink text.

### 2.4 Layout

**Desktop (≥761px).** One centered studio column: top bar → stage unit → filter deck. Camera first — there is no sidebar, no demo headline and no inline privacy copy.
- Top bar 46px, hairline bottom: brand left; roll (label + count + newest-first thumbnail strip) and the About button right.
- Stage unit: one framed 16:9 object whose chrome is overlaid on the image — a top strip (status chip + status text left; active look name + `LOOK 02/13` + category right) and a bottom console (Stop camera / device pick / Shuffle left; primary CTA center; Mirror / Sound right), each on a gradient scrim so controls stay legible over any look.
- Deck: a framed contact-sheet panel (tabs left; inline intensity slider + deck arrows right; one row of 80px cards with a 4:5 thumb, a mono `01`–`13` plate edge and the look name). At 1440×900 the studio column is ~1180px wide, so all 13 cards fit with no deck scroll, the arrows stay hidden, and the whole page is one viewport tall.
- Extra vertical space is split above the top bar and below the deck via auto margins (safe: they collapse to 0 when content is taller than the viewport).

**Mobile (≤760px).** 4:5 viewport. Order: top bar 48px (mark + wordmark; roll thumbnails; About, kbd hidden) → stage (strip keeps chip, status text and look name; hides look counter/category) → overlaid console (icon-only Stop, Shuffle, Mirror, Sound; centered primary CTA “Turn on camera” / “Snap a photo”) → deck (framed contact sheet: tabs row with edge fades, full-width intensity row, 80px horizontally swiped cards, arrows hidden). No intro, CTA block or privacy copy on the main screen. At 390×844 the whole page fits one screen without vertical scroll.

### 2.5 Voice

Dry, confident, concise. Studio attendant, not mascot. No exclamation marks, no “vibe”, “cozy”, “cute” in chrome copy (the look descriptions can be wry). Sentence case for everything except mono technical labels.

- About title: “A small studio in your *tab.*” (opened by `About` / `?`).
- About lead: “MUG is a camera studio that runs entirely in this browser tab. Turn on the camera and shoot with thirteen looks, or let the demo reel play first. The camera feed, the face tracking and every photo you snap stay on your device — there is no server behind the curtain.”
- About privacy points: “Nothing is uploaded.” / “Your roll lives in memory.” / “You’re in charge.”
- Roll: mono `ROLL` + `empty` / `1 shot` / `2 shots` in the top bar.
- Toasts: “Shuffled: Cloud Nine”, “Snapped — added to your roll.”, “Download started.”, “Shot deleted.”
- Error card: eyebrow `CAMERA OFFLINE`, serif “The camera is blocked.” / “No camera in reach.”, buttons “Try again” / “Browse demo looks”, fine print “Your camera stays off unless you ask.”

### 2.6 Iconography

Single 20px grid, 1.5px stroke, round caps/joins, no filled decorative glyphs. Redraw all icons to this rule. Brand mark: 26px signal square (`radius 6px`) with paper mug glyph, next to “MUG” in Instrument Serif 30px and a hairline divider + mono “FACE FILTER STUDIO”. No rotation, no shadow, no hover wiggle.

---

## 3. Motion principles & tokens

1. **The photograph is the only thing allowed to be theatrical.** Chrome moves like equipment: short, damped, precise.
2. **Every motion has a cause and a destination.** Feedback originates where the action happened (shutter at the frame, print lands in the roll, dialog rises from the overlay).
3. **One idea at a time.** No simultaneous spins, bounces or pulses. Stagger only when a set enters together, and never more than 30ms per item.
4. **Nothing idles.** Only three things may loop: the live status dot (only while camera is on), the demo-reel progress hairline (only while auto-advance is armed), and the spinner while waiting. No hovering wiggles, breathing cards, floating decorations.
5. **Hover changes tone, not position.** Hover may change colour, keyline or opacity. Press compresses 1px. Only the slider thumb scales on hover.
6. **Motion respects `prefers-reduced-motion`.** Transforms/animations are removed (not slowed); opacity fades ≤ 120ms or instant; auto-advance stays off; in-canvas time freezes on a composed frame.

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
- Right `.strip-right`: `.now-name` serif 20px / 1.0 `--paper` (re-keyed on `filter.id` with a 6px rise-in), `.strip-look` mono 9.5px `rgba(paper,.64)` text exactly `LOOK 02/13`, `.strip-cat` mono 9.5px category.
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
| Live, tracking ready, face found | `LIVE` | `Face locked` | corners; ok-dot micro state in console |
| Live, tracking ready, no face | `LIVE` | `Find your face in frame` | corners |
| Live, tracker error | `LIVE` | `Filters on · face tracking off` | corners |
| Switching camera | `LIVE` | `Switching camera…` | waiting overlay “Switching camera…” |
| Denied / error (overlay) | `OFFLINE` | `Camera blocked` / `Camera unavailable` | error card over viewport + console |
| Error dismissed | `DEMO REEL` | `Browsing in demo mode` | auto-advance resumes |

### 4.3 Controls outside the stage

There is no inspector sidebar. Everything the main screen needs besides the image lives either overlaid on the stage or in the deck:

- **Look name / count / category**: `.now-name`, `.strip-look`, `.strip-cat` in the stage strip.
- **Intensity**: compact inline `.intensity` in `.deck-head`: mono `Intensity` label, 108px `.range` input (2px track, `--signal` fill, 14px paper thumb with 2px `--bg` ring, hover/active scale 1.1 only), mono `.intensity-value` (`100%`) rendered as a quiet reset button: below 100 it is underlined/dotted and clicking it snaps intensity back to 100%; at 100 it is disabled. On mobile it takes its own row under the tabs and the slider flexes to fill the width.
- **Primary action**: `.panel-actions` inside the stage console (see 4.2). Exactly one camera/shutter primary button on screen at any time.
- **Shuffle**: `.console-toggle.shuffle-btn` on the console left (icon-only 36px button on mobile).
- **Roll**: in the top bar (see 4.1). Newest-first 30px tiles, capped width with horizontal scroll, `.roll-new` dot + signal border on the newest; opens PhotoModal.
- **Privacy, the 13-look guide, keyboard shortcuts, credits**: live in the About dialog (4.6).

### 4.4 Filter deck (`.deck`)

The deck is a framed "contact sheet" panel that echoes the stage card: `--bg-2` surface, 1px `--line` hairline, radius 10px, padding `0 12px 4px`.

- `.deck-head`: flex between, hairline bottom. Left `.deck-tabs-wrap` → `.deck-tabs` (scrollable, gap 18px desktop / 15px mobile, no scrollbar): `.deck-tab` mono 10px uppercase tracking .12em `--paper-2`, padding 10px 0 9px, 9px `--paper-3` count; hover `--paper`; active `--paper` + 2px signal bottom bar + `--paper-2` count. No pills, no dots. A `ResizeObserver` + scroll listener adds `.fade-left` / `.fade-right` mask fades to `.deck-tabs` and `.deck-row` only on edges that hide content. The active tab scrolls into view on narrow screens.
- `.deck-tools`: inline `.intensity` + `.deck-arrows` (26px hairline square `.round-btn`s, 5px gap). The arrows are present only when the row actually overflows (`.deck-arrows.is-idle` → `display: none`); at 1440×900 and wider, or in 1–2 card categories, there are no dead arrows. Buttons disable at the ends of the scroll range. Arrows are hidden ≤780px (touch swipe rules).
- `.deck-row`: flex, `justify-content: flex-start`, gap 8px desktop / 10px mobile, padding 7px 0 2px, overflow-x auto, snap x proximity, 4px thin scrollbar. Cards flow from the left so a 2-card category (Cute, Cool) sits together, while the 13-card All view fills the same 1180px row edge to edge. Category change remounts the row (key = category) with 180ms opacity + 4px rise (`--ease-out`).
- `.filter-card`: flexible 80–92px desktop (80px at 1440) / fixed 80px mobile; no background/border/padding. `.filter-thumb-wrap` holds `.filter-thumb` canvas 4:5 (radius 4, 1px `--line`, opacity .76, saturate .88, hover opacity .96 + `--line-2` + 1px lift) and the `.filter-num` plate: top-left 4px glass chip (`rgba(12,11,9,.66)`, paper 82%, 8.5px mono tabular) numbered `01`–`13` in All order. Active: opacity 1, border `--signal`, `box-shadow: 0 0 0 1px var(--signal), 0 6px 18px rgba(255,90,51,.16)`, plate inverts to signal background + `--signal-ink` text. Below: `.filter-card-meta` single line — `.filter-card-name` 11.5px `--paper-2` truncate; hover `--paper`; active `--paper` 600. No check badge, no gradient shade, no overlay title.
- Active card scrolls into view when changed by keyboard, click, or auto-advance.

### 4.5 Photo modal (`.photo-modal`)

Overlay `rgba(8,7,6,.80)` + `backdrop-filter: blur(8px)` fade 180ms. Dialog: `--bg-2`, 1px `--line-2`, radius 12px, width min(900px, 92vw), overflow hidden; open anim opacity 0→1 + translateY(8px)+scale(.985)→none 240ms `--ease-out`. `.photo-frame`: relative wrapper, background `#0A0908`, padding 14px, image max-height 66vh, radius 4, centered; the image is keyed by shot id so a 180ms opacity fade plays when browsing (none under reduced motion). When the roll holds 2+ photos, two 36px glass `.photo-nav` buttons (`photo-nav--prev` / `photo-nav--next`, ChevronLeft/Right icons, 1px paper-22% border, radius 4, blur 10px, vertically centered 24px from the frame edges) overlay the image; `aria-label` “Previous photo” / “Next photo”, `title` shows the `←` / `→` shortcut. Both wrap around, so they are never disabled; a single-photo roll renders no nav. `.photo-meta` footer hairline top, padding 14px 18px, flex between: left `.photo-info` mono eyebrow `FROM YOUR ROLL` with a `.photo-count` `n / N` segment separated by a 1px `--line-2` rule (only when multiple), serif name 26px, `.photo-sub` mono 10px `--paper-3` (`Mar 12, 6:42 PM · 1280 × 720`); right `.photo-actions`: Delete = ghost text button trash icon `--paper-3` hover `--danger`; Download = primary signal 38px with download icon (downloads the photo currently shown). `.photo-foot`: always-present shortcut cue row (hairline top, 9px mono uppercase `--paper-3`, flex between) — left `←` `→` “Browse roll” when multiple (or “One photo in the roll”), right `Esc` “Close”; the `.kbd` chips are 19px min. A visually hidden `role=status aria-live=polite` line announces `Photo n of N: <look>` on every step. `.modal-close`: 30px square hairline, top-right 10px, hover `--surface-2` (no rotation). Deleting the shown photo keeps the viewer open on the next available photo in roll order (falling back to the previous one when deleting the oldest); deleting the last remaining photo closes the viewer. Focus trap + restore; `ArrowLeft` / `ArrowRight` step the roll while the dialog is open and never change the stage look.

### 4.6 About dialog (`.info-modal`)

Same overlay. Dialog width min(760px, 94vw), max-height 92vh, flex column; `.info-scroll` is the scroll container (`min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding 26px 26px 20px`), so the `.modal-close` button stays fixed at the top-right. Header `.info-head`: brand mark + mono eyebrow `ABOUT MUG`, serif h2 34px “A small studio in your *tab.*” (italic `--signal`). `.info-lead` 14px `--paper-2`. `.info-points`: three hairline rows — `.info-num` mono signal 10px (`01`–`03`), 14px `--paper` heading, 13px `--paper-2` body (Nothing is uploaded / Your roll lives in memory / You’re in charge). `.look-guide`: heading `THE LOOKS` + count `13 looks · 6 moods`; `<ol>` list of all 13 looks in two columns (one on mobile) with signal mono number, serif name 20px + mono category, description, and mono tag line. `.info-shortcuts`: hairline top, mono `KEYBOARD SHORTCUTS`, 6 rows in a two-column grid (kbd chips left, description right): `Space` Snap / start camera · `←` `→` Change look · browse photos · `M` Mirror the feed · `R` Shuffle a look · `?` This panel · `Esc` Close dialogs. `.info-fine` 11.5px `--paper-3` credits. `.info-footer` flex between: lock badge mono `ON-DEVICE, ALWAYS` + primary “Back to the studio”.

### 4.7 Toast (`.toast`)

Fixed bottom-center (24px desktop, 18px mobile + safe-area), z above modals: `--surface`, 1px `--line-2`, radius 4, padding 10px 14px, 12.5px `--paper`, leading 5px signal dot. Enter opacity + translateY(6px) 180ms `--ease-out`; leave opacity 140ms. `role=status aria-live=polite` stays.

### 4.8 Mobile (≤760px)

- Top bar 48px, shell padding 0 12px 16px. Brand mark 24px + wordmark 26px, no sub-brand/divider. Right: roll thumbnail strip (28px tiles, max-width 98px, labels hidden) + About button (34px, no `?` kbd).
- Stage: 4:5 canvas. `.stage-strip` padding 8px 10px 22px; hides `.strip-look` and `.strip-cat`, keeps chip, `.strip-text` (11.5px) and `.now-name` (16px). `.stage-console` is a 3-column grid `minmax(0,1fr) auto minmax(0,1fr)` with padding 28px 7px 7px: left = optional ok-dot + 38px icon-only Stop camera, 38px icon-only Shuffle (`.device-pick` hidden); center = primary CTA (42px tall, auto width, 13px; centered exactly on the canvas via equal side columns; icon + `Space` kbd hidden ≤359px); right = 38px icon-only Mirror and Sound. Text labels stay in the DOM (visually hidden via CSS) so accessible names are unchanged. `.track-ok` tightens margin.
- Deck: `.deck-head` wraps (`flex-wrap`), tabs occupy a full-width row with a bottom hairline and horizontal fade masks, `.deck-tools` takes the next row with the full-width intensity slider; no arrows. `.deck-row` is a left-aligned horizontal swipe with 80px cards, 10px gap and a right fade hint.
- Sizing: with the 244px chrome constant, the 4:5 canvas + deck (~720px total content) fit inside a 390×844 viewport without vertical scroll; 320×700 also fits without horizontal overflow.
- Dialogs: overlay padding 12px; About scrolls inside `.info-scroll` with the close button fixed and the looks list single-column; photo image max-height 58vh with stacked meta, 38px nav buttons inset 16px, and a compact `.photo-foot` cue row.
- `.demo-intro`, `.mobile-cta`, the inspector panel and the privacy note no longer exist at any width; the primary camera/shutter CTA lives in the stage console at every breakpoint.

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
| 8 | Tracker wake / face lock | Strip text updates; the ok-dot in the console switches on when `Face locked` (140ms colour); no reticle animation on canvas. | colour only | same |
| 9 | Snap | 150ms shutter flash over canvas; button presses 1px; when blob resolves (~100ms), new tile enters the top-bar roll: opacity 0→1, translateY(-8px) rotate(-1.2deg) → settle at 0,0 over 320ms `--ease-out`; older tiles shift without animation; count updates; toast confirms. | flash 150ms; tile 320ms | flash opacity .35 for 80ms; tile fades 120ms |
| 10 | Roll tile hover/focus | Border colour `--line` → `--paper-3` 140ms; no lift, no rotate. | `--dur-2` | same |
| 11 | Photo modal open/close/browse | Overlay fade 180ms + blur; dialog 240ms rise 8px / scale .985→1. Browsing swaps the keyed image with a 180ms opacity fade; counter and live region update; nav buttons hover 140ms. Close unmounts immediately; focus returns to invoking tile. | `--ease-out` | opacity 100ms, no transform; image swap instant |
| 12 | Delete shot | Tile removed from layout immediately. If other photos remain, the viewer stays open on the next available photo in roll order (counter and live region update, image fades in); when the last photo is deleted the modal closes and focus falls back to a visible control. Toast “Shot deleted.” | instant (image fade 180ms) | same |
| 13 | Download | Toast “Download started.”; no other motion. | toast only | same |
| 14 | About modal | Same overlay/dialog entrance as #11. | | |
| 15 | Error / waiting overlay | Card fades + rises 6px 200ms. | `--ease-out` | opacity only |
| 16 | Toast | In: opacity + `translateY(6px)` 180ms; out: opacity 140ms. | | opacity only |
| 17 | Button press | `transform: translateY(1px)`; background darkens 4%. No shadow tricks. | `--dur-1` | no transform |
| 18 | In-canvas looks | Only the motions listed in §6 — one primary and at most one secondary per look, seamless loops. | seconds | `time` frozen at 2.6s |

**Hooks to add in `useStudio`:**
- `demoDueAt: number | null` — timestamp when the next auto-advance fires; `null` when not cycling or paused. Drives `.demo-progress` and the recursive timeout scheduler (manual interaction pauses for 15s, shuffle 18s, category 12s).
- `switchFrame(filterId)` dissolve buffer: before drawing a frame with a new filter id, copy the current canvas to a scratch canvas, render the new look, then overlay the scratch at `1 - easeOut(elapsed/180)` while elapsed < 180ms. Skipped on first frame and reduced motion.
- Frozen canvas time under reduced motion (`time: 2600`).
- `snap` sets a `snapTick`/new shot id; `shot.id` keys the tile so CSS enter animation runs only for the newly added tile (existing tiles don't replay). `.roll-new` on newest.

---

## 6. Look remake briefs (raw ideas → authored looks)

Global rules for all 13: max 3–5 key elements; one primary motion (+ at most one secondary), all loops seamless & deterministic; palette must differ materially look to look; **no title/name text stamped on the image** (exceptions: Film Club edge codes, Static FM camcorder OSD); no checkerboard/squiggle/random stars unless specified; `amount` scales every layer; balanced `save`/`restore`; works with `face === null` (face-tracked props simply omitted, background composition holds); must look composed at the thumbnail crop (4:5, focusX .7) and at 16:9.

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
| 10 | **Doodle Bug** (Cute) | Pasted into a real notebook page. | paper `#F3EEDF`, rule blue `#A9C3D9`, margin red `#D96A5A`, ink `#23211E`, washi coral `#F08A6E`, mustard `#E8B84B` | Notebook page base: cream paper, 8mm ruled lines, red margin, 3 punched holes, printed header `MUG NOTEBOOK` + `NO. 06`; photo pasted as print (white border, soft shadow, −1.4° tilt) via `baseInRect`; washi tape strips at two corners; faint paper grain. | notebook page, taped print, 2 margin doodles (one star, one underline) | none — paper stays still (deliberate) | marker cat ears (pink inner), whiskers, round glasses, blush strokes, all mapped inside the print |
| 11 | **Bear Hug** (Cute) | Picnic-blanket warmth. | honey `#E3A15B`, cream `#F7EDDC`, raspberry `#C4515A`, cocoa `#4A2E22` | Soft warm grade (bright 1.04, contrast .98, sat 1.06); warm bloom (r22, a.22); cream wash; vignette .18; grain .10. | gingham woven fabric border (~44px, raspberry/cream, piping + inner shadow); sewn `MUG` fabric tag bottom-right; no hearts/stars/bow | two fuzzy paws squeeze slowly ±6px (3.6s sine, primary) | fuzzy bear ears + soft muzzle/nose/pink cheeks |
| 12 | **Neon Arcade** (Cool) | 1984 arcade cabinet CRT. | midnight `#0A0A2E`, cyan `#23E5F0`, magenta `#FF2E9A`, violet `#5B2BE0`, off-white `#F3F0FF` | Cool high-contrast grade + cyan bloom (r22, a.3); scanlines .14; slight chroma split; vignette .35; periodic `glitchScan` tears (180ms burst every 3.8s). | horizon glow line, perspective synthwave grid floor; **no HUD text/icons** | grid lines scroll toward camera (2.4s loop, primary); visor shimmer; glitch bursts | glass holographic visor (rounded bar, cyan/magenta rim, scan shimmer) |
| 13 | **Static FM** (Cool) | VHS tape paused on a good frame. | tape magenta `#D977A8`, teal `#63B7B0`, black `#0C0C10`, white `#EDEAE2`, OSD `#9BD0FF` | Washed grade (contrast .92, sat 1.08, hue +4, lifted blacks); `glitchScan` strips 64; chroma split 4px; scanlines; grain; vignette .3. | camcorder OSD only: `PLAY ▶` top-left, real date + time bottom-left (DM Mono, `#9BD0FF` with shadow) | rolling tracking band bottom→top 4.2s + micro wobble (primary); tear sliver bursts every ~2.9s | — |

---

## 7. Shared demo source (`src/lib/demo.ts`)

The demo portrait renders the stage in demo mode and every thumbnail, so it must stop injecting a blue-violet scene with props.

- Keep `DEMO_W=1280`, `DEMO_H=720`, subject `cx≈780`, face geometry, and `buildDemoLandmarks()` unchanged (landmarks stay valid).
- Replace the backdrop with a neutral warm-gray seamless studio paper: radial/linear gradient `#D8D0C2 → #AFA596`, soft ivory key glow behind the head, subtle floor shadow, gentle edge vignette. No sun disc, no pink arch, no checkerboard, no squiggle, no stars, no dotted orbit, no plus sign, no dashed line.
- Recolor the sweater from saturated tomato to oatmeal knit (`#E7DCC8` with cool-warm shading) so looks own the color story; keep skin, hair silhouette, freckles, gold hoops. Add a warm rim light on the hair/shoulder and a soft shadow side for editorial depth.
- The portrait should read as a quiet studio photograph so Off Duty is genuinely clean and the other 12 looks can push it anywhere.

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

Order: plan (done) → demo + 5 filter files + markup in parallel → CSS against the real markup → integrate motion hooks → verify → commit/push.

## 9. Verification plan

- `npx tsc --noEmit`, `npm run build`.
- Render contact sheets of all 13 looks at 1280×720 and 1080×1350 (thumbnails included), review every look visually; run robustness sweep (amount 0/0.5/1, no-face, mirror, save/restore balance, per-frame ms).
- Playwright on desktop 1440×900 and mobile 390×844: screenshots of demo, live, info modal, photo modal, roll, error state, category filtering; interaction checks (keyboard, shuffle, mirror, intensity, snap, download, delete, persistence, camera stop, focus trap); reduced-motion pass; no console/page errors.
- Updated e2e selectors: desktop start camera now `.panel-actions .btn-primary`; remove `.demo-card`; strip text strings updated in scripts (`Starting face tracking…`).
