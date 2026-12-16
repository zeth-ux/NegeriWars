# Design: Negeri Wars

UI/UX for the building agent. Mobile first, playful, unmistakably Malaysian.

## Principles

- **Phone first, portrait, one thumb.** Most people arrive from a Threads / TikTok / stream link. Design at 390 × 844, check at 360 wide.
- **Tap within 5 seconds.** Open link → pick state → tapping. No splash, no tutorial, no sign-up.
- **The tap button is the hero.** Biggest thing on screen, bottom third, thumb zone.
- **Always show the war.** You should see your state's rank change while you tap.
- **Feels fast even when the server isn't.** Your own taps count up instantly on the device; the server catches up every ~2 s.
- **Banter, not hate.** Copy teases the scoreboard, never the people (see PRD section 8).

## Look and feel

> **Update 16 Dec 2026 — cozy pixel kampung (current).** Original pixel art drawn in code (`src/pixel/`): a procedural kampung (padi terraces, rumah kampung, coconut trees, wau, pond) with ordered-dither texture, sky following the MYT clock (dawn/day/dusk/night). Mascot: a chibi **kerbau** (`src/pixel/kerbau.ts`) that is the tap button, wearing a bandana in your state's colour; squash spring, pop sound, moo every 25 taps, combo counter. Centre of the arena: a **tug-of-war ring** of 16 stakes (`RING_ORDER`) whose knot leans by weekly share + live momentum (`src/lib/tug.ts`). UI: Pixelify Sans, notched wood/parchment panels (`pixel-panel`, `pixel-btn`, `pixel-chip`), pixel icons. Share card: 1080×1350 PNG drawn client-side (`src/lib/shareCard.ts`). Real state flags everywhere. Earlier looks below are history.


- **Sticker / pasar malam energy:** chunky rounded cards, thick dark outlines (2 to 3 px), slight drop shadows, bold numbers, emoji used sparingly but proudly (👑 🔥 😤).
- **Background:** warm cream `#FFF8EC` in light mode. `/tv` streamer view uses dark `#0B1020`.
- **Ink:** `#111827` for text and outlines.
- **Accent (app brand):** jalur gemilang-ish red `#E11D48` + blue `#1E3A8A` + yellow `#FACC15`, used for the logo and primary chrome only. Each state brings its own colour.
- **Fonts (Google Fonts, free):** `Baloo 2` (800) for numbers, headings and the tap button; `Inter` for body text. Use tabular numbers for counters so they don't jiggle.
- **No royal crests, coats of arms or political symbols.** Colours and names only.

### State colours

One colour per team, inspired by its flag or a local icon. Tweak freely, but keep them distinguishable and always pair colour with a label (never colour alone).

| Code | Team | Colour | Text on it | Why |
|---|---|---|---|---|
| JHR | Johor | `#1E3A8A` navy | white | flag |
| KDH | Kedah | `#84CC16` padi green | ink | rice bowl |
| KTN | Kelantan | `#E11D48` red | white | flag |
| MLK | Melaka | `#B45309` brick | white | red Stadthuys |
| NSN | Negeri Sembilan | `#FACC15` yellow | ink | flag |
| PHG | Pahang | `#15803D` forest | white | Taman Negara |
| PRK | Perak | `#94A3B8` silver | ink | perak = silver |
| PLS | Perlis | `#F59E0B` mango | ink | Harumanis |
| PNG | Pulau Pinang | `#38BDF8` sky | ink | flag |
| SBH | Sabah | `#0D9488` teal | white | sea + rainforest |
| SWK | Sarawak | `#EA580C` hornbill | white | hornbill casque |
| SGR | Selangor | `#7F1D1D` maroon | white | flag red, darker |
| TRG | Terengganu | `#0F172A` ink black | white | flag |
| KUL | WP Kuala Lumpur | `#8B5CF6` violet | white | city lights |
| LBN | WP Labuan | `#2563EB` blue | white | island |
| PJY | WP Putrajaya | `#EC4899` pink | white | pink mosque dome |

Keep these in one config file (`src/config/states.ts`) with code, name, short name, colour, text colour, and population (for the later per-capita board).

## Screens

### 1. Pilih negeri (first visit only)

- Title: **"Kau wakil negeri mana?"**
- 4 × 4 grid of chunky state chips (colour + name). Tap one → confirm sheet "Wakil **Kelantan**? Boleh tukar sekali je sehari." → **"Jom!"**
- Turnstile runs invisibly in the background while they choose.
- Choice saved in `localStorage` (`nw.state`, `nw.stateChangedOn`).

### 2. Arena (main screen)

Top to bottom, portrait:

| Zone | Content |
|---|---|
| Top bar (56 px) | Logo "Negeri Wars", countdown **"Reset 06:12:44"**, chip **"👑 Semalam: Kelantan"** |
| Middle (about 40% height) | **MVP:** top-5 leaderboard + your state's row pinned. **v2:** the Malaysia map (see below) with a 3-row mini board under it |
| Status line | "**Kelantan #3** · 12,840 lagi nak potong Johor" (gap to the state above) |
| Tap zone (bottom third) | Giant round button (180 to 220 px), your state's colour, label **"TEKAN!"**, your taps today underneath, small "Tukar negeri" link |

- Swipe up / tap the board → **full leaderboard sheet** (all 16, rank, total, change arrows ▲▼ since last poll, crown on yesterday's winner).
- Your state's row is always highlighted with a thick outline.

### 3. Semalam (yesterday)

- Winner hero card: big crown, state colour, total taps.
- Full final table for yesterday.
- Later: last 7 days crowns strip.

### 4. System states

| State | Copy | Behaviour |
|---|---|---|
| Daily cap reached | "Rehat dulu, jari kau dah panas 🔥 Sambung esok!" | Button disabled, board still live |
| Game paused (kill switch) | "Jap, server tengah cool down. Kejap lagi sambung 🙏" | Button disabled |
| Offline / errors | "Line lemah… tap kau disimpan, nanti hantar." | Keep counting locally, retry with backoff |
| Rate-limited | (silent) | Client slows down; don't nag |
| Turnstile failed | "Kau robot ke? 🤖 Cuba refresh." | Retry button |

### 5. `/tv` streamer view (v2)

- Landscape 1920 × 1080, dark background, no tap button.
- Big map left, leaderboard right, countdown top, QR code + short URL bottom ("Tekan untuk negeri korang!").
- `?bg=transparent` for OBS overlays. `?state=SBH` highlights the streamer's state.

### 6. About (tiny page)

Rules in 5 lines, fair play note, privacy: "Tak ada login. Kami simpan ID rawak dalam phone kau je, untuk had tap harian."

## The map (v2)

- **Inline SVG, no map library, no tiles.** Each state is a `<path id="KTN">`. Free, fast, styleable with CSS.
- **Source:** an openly licensed admin-1 boundary set for Malaysia (e.g. geoBoundaries `MYS` ADM1, CC BY 4.0; credit it on the About page). Simplify with mapshaper to keep the SVG under ~60 KB. Done once at dev time; commit the SVG, not the raw GeoJSON.
- **Portrait layout:** Peninsula top-left, Sabah + Sarawak shifted below-right as an inset (common in Malaysian infographics). Landscape (`/tv`): real east-west layout.
- **Tiny territories:** KL and Putrajaya get labelled bubbles with a short leader line off Selangor; Labuan a bubble off Sabah. Bubbles are tappable/hoverable like states.
- **Fill:** state colour; opacity scales with share of today's total (0.35 to 1.0) so leaders look "lit".
- **Scoring pulse:** when a state's total rises between polls, pulse its outline once (scale 1.0 → 1.03, 300 ms). Cap pulses so the map doesn't seizure during a spike.
- **Crown:** 👑 (or a simple SVG crown) at yesterday's winner's centroid, gentle bob animation.
- **Your state:** thicker outline + small "KAU" pin.
- Tap a state on the map → small card with rank, total, gap.

## Tap feel

- Button press: scale to 0.94 on press, spring back. Ripple in a lighter tint.
- **+1 floaters** from the tap point, max ~12 on screen at once.
- **Haptics:** `navigator.vibrate(8)` where supported (Android); silently skip on iOS.
- **Sound:** off by default, toggle in the top bar. Short "tok" sound, max one play per 50 ms.
- Milestones for your own count (100, 500, 1,000…): quick confetti burst + "Padu! 1,000 tap untuk Kelantan 🔥".
- Respect `prefers-reduced-motion`: no floaters, no pulses, no confetti.
- Prevent double-tap zoom and text selection on the button (`touch-action: manipulation`, `user-select: none`).

## Copy

Manglish / casual BM by default. Short, loud, friendly.

| Where | Copy |
|---|---|
| Tap button | TEKAN! |
| Picker title | Kau wakil negeri mana? |
| Confirm | Jom! |
| Gap line | 12,840 lagi nak potong Johor |
| Leading | Kelantan tengah lead! Pertahankan! 🛡️ |
| Being overtaken | Alamak, Johor potong! 😤 |
| Countdown | Reset dalam 06:12:44 |
| Crown chip | 👑 Semalam: Kelantan |
| Share (v2) | Kelantan #1 hari ni 👑 Aku sumbang 842 tap. Negeri kau? |

**Banter ticker lines (v2):** fixed, reviewed list with placeholders, e.g. "{A} potong {B}!", "{A} tidur ke? 😴", "{A} tinggal {n} je lagi!", "Last 10 minit! {A} vs {B} 🔥". No lines about people, race, religion, accents, food-shaming or royalty.

## Accessibility

- Contrast: text on every state colour must pass WCAG AA (use the "text on it" column).
- Never rely on colour alone: names / codes always visible on board and map.
- Tap button is a real `<button>` with an `aria-label` ("Tekan untuk Kelantan"); counters update an `aria-live="polite"` region at most every few seconds.
- Keyboard: Space / Enter on the button counts as a tap (desktop players will do this anyway; same caps apply).

## Share card (v2)

- 1080 × 1920 (story) and 1080 × 1350 (feed). Generated with Next.js `ImageResponse` (`next/og`).
- State colour background, big rank and crown, "Aku sumbang 842 tap", short URL. No personal data.
