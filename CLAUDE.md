# CLAUDE.md

Instructions for Claude Code working in this repo. Read this every session.

## Project

**Negeri Wars**: a no-login, mobile-first web game. One live map of Malaysia; every tap scores a point for your state (16 teams: 13 states + 3 Federal Territories). Live leaderboard and tug-of-war ring; **weekly** wars reset Monday 00:00 MYT, last week's winner gets a crown 👑. Cozy original pixel-art look, kerbau mascot.

Full plan: `docs/PRD.md`, `docs/DESIGN.md`, `docs/TECH_STACK.md`, `docs/ROADMAP.md`. If something here conflicts with those, ask.

## Repo layout

```
negeri-wars/
├── CLAUDE.md
├── README.md
├── docs/                    # PRD, DESIGN, TECH_STACK, ROADMAP
├── src/
│   ├── app/                 # Next.js App Router pages + api/ routes
│   ├── components/
│   ├── config/states.ts     # 16 teams: code, name, colour, text colour, population
│   ├── lib/                 # redis, session cookie, mytDay, turnstile
│   ├── hooks/useGame.ts     # tap batching + polling
│   └── lua/tap.lua          # the single tap script (+ board.lua read)
├── public/flags/*.svg       # real state flags + CREDITS.md
├── public/map/malaysia.svg  # simplified map (v2)
├── vercel.json              # region
└── .env.example
```

## Stack

- Next.js (App Router, latest stable), TypeScript strict, Tailwind. Deployed on Vercel, functions in `sin1`.
- Upstash Redis (`@upstash/redis`) for live counters, caps and config.
- **Redis is the only database** (Imran's call, 16 Dec 2026: no Supabase, everything on Vercel). Weekly winners live in the `nw:hist` hash.
- Cloudflare Turnstile for the bot check. zod for validation. Vitest for tests.
- No other services, map libraries, state managers or UI kits without asking.

## Hard rules

1. **Commit and push straight to `main`** when a step is done and checks pass (Imran approved this 16 Dec 2026). Clear commit messages, one feature per commit. Never commit `.env*` or secrets; never force-push.
2. **Ship the MVP first.** Follow `docs/ROADMAP.md` order. No map, sounds or share cards until the day-1 MVP works on a phone.
3. **No login, no accounts, no user-written text.** Device ID is a random UUID in `localStorage`.
4. **Never send one request per tap.** Batch on the client; flush every `flushMs` only when there are pending taps.
5. **Server is the source of truth.** Clamp and cap on the server (Lua script). The deviceId for caps comes from the signed session cookie, not the request body.
6. **One Redis round trip per tap batch** (the Lua script). Don't add extra Redis calls to the hot path without saying what it costs (see free-tier math in TECH_STACK).
7. **MYT everywhere.** Use the single `mytDay()` helper for day keys. Never use `new Date().toISOString().slice(0,10)` (that's UTC).
8. **Secrets stay server-side.** Only `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is public. Never commit `.env*`; keep `.env.example` up to date with names only.
9. **No second database.** History goes in Redis (`nw:hist`). Ask before adding Postgres or any other store.
10. **Mobile first.** Check every screen at 360 and 390 px wide. Tap button must not trigger zoom or text selection.
11. **Tone:** banter about the scoreboard, never about people. No politics, race or religion in copy or art. The official state flags (real files in `public/flags/`, from Wikimedia Commons) are allowed, coats of arms on them included (Imran's call, 16 Dec 2026); no other royal crests or arms. Keep `public/flags/CREDITS.md` and the About page credits in sync.
12. **Don't hard-code state lists** in components; read from `src/config/states.ts`.
13. Small steps. One feature per change. When asked to plan, plan only.

## Domain notes

- Team codes: JHR KDH KTN MLK NSN PHG PRK PLS PNG SBH SWK SGR TRG KUL LBN PJY.
- Defaults (live in Redis `nw:cfg`, tunable without deploy): `flushMs` 3000, `pollMs` 3000, `maxPerBatch` 50, `minIntervalMs` 1000, `deviceCap` 5000, `ipCap` 250000 (high: Malaysian mobile CGNAT shares IPs), `paused` 0.
- Scores are **weekly** (`mytWeek()` = the Monday, MYT). Anti-spam caps (`deviceCap`, `ipCap`) stay **daily** (`mytDay()`).
- State switch allowed once per week per device (enforced in the Lua script). **Exception: the admin** (Imran): `/admin` + `ADMIN_KEY` sets `a: 1` in the signed `nw_s` cookie, and `tap.lua` (ARGV[6]) then allows unlimited switches. Daily caps still apply.
- **Admin panel** (`/admin` after login, `AdminPanel`, `/api/admin/cfg`): pause/resume, load presets Normal/Ramai/Viral (flushMs+pollMs 3/8/15 s, maxPerBatch 60/160/300; the panel refuses a maxPerBatch under 12 taps/s × flush, and tap.lua returns the live maxPerBatch so the phone batches to match), live taps per minute, every nw:cfg knob with ranges in `src/lib/adminCfg.ts`. Needs `a: 1` in the session; POST also checks Origin. Polls every 10 s (3 commands), admin only.
- Bot check: Turnstile once per 12 h session via `/api/session` (`h: 1` in `nw_s`); `/api/tap` returns 401 `need_check` without it when `TURNSTILE_SECRET_KEY` is set.
- **Peta view** (`MapView`, `src/lib/territory.ts`): pixel map in `src/config/mapGrid.ts`, traced from geoBoundaries (© OpenStreetMap, ODbL; credit on About) by `scripts/map/raster.mjs`. Each land pixel goes to argmax of LAMBDA·ln(share) − distance from that state's home land (+ sea penalty between peninsula and Borneo). Modes: total taps or per capita. Client-only, no extra requests.
- **Music** (`src/lib/music.ts`): original tune "Lagu Kampung", synthesized live (flute, bells, kompang, gong, bass), no audio files. Starts on the first touch (browser rule). Levels: landing 0.55, picker 0.45, arena 0.16. Muted by the music toggle (`nw.music`) or the sound toggle; skips scheduling while muted/hidden. Never use or imitate an existing song.
- **Achievements** (`src/lib/achievements.ts`, `useAchievements`): 15 badges, kerbau gear (hat/shades/garland) unlocked by badges, state checkpoints (fireworks when your state passes 1k, 5k, 10k... this week). All localStorage (`nw.stats`, `nw.gear`, `nw.cp`), saved every 3 s not per tap, no extra requests. Record sheet opens from the bottom panel.
- **Daily missions** (`src/lib/missions.ts`, in `useAchievements`): 3 a day (tap goal, combo goal, one of share / 50 taps on the map / Potong!), same for everyone, picked from the MYT day. All three on back-to-back days = streak; badges m1 and m7. localStorage `nw.mis`, saved with the stats every 3 s; the day is re-checked every 30 s, not per tap.
- **Numbers** use the game's own pixel digits (`Num` / `NumText`, glyphs in `src/pixel/digits.ts`), not the UI font.
- **Link preview:** `public/og.png` (1200x630) + `src/app/icon.png`/`apple-icon.png`, drawn from the game's pixel art by `scripts/og/make.mjs` (run: `node --import ./scripts/og/reg.mjs --experimental-strip-types scripts/og/make.mjs`). Tags in `src/app/layout.tsx` metadata.
- **Invite links:** `/n/KDH` per state (`src/app/n/[code]`, `src/lib/rally.ts`): own preview `public/og/{CODE}.png` (flag pixelated from `public/flags` by `scripts/og/make.mjs` via sharp), landing says "Geng X panggil kau!", new players get X pre-selected in the Picker (never auto-switches an existing player). "Panggil geng" sheet in the arena: WhatsApp, copy, share menu, image card.
- **Potong! moments** (`src/lib/potong.ts`, `PotongPopup`): when your state passes another on the weekly board, a popup + fireworks + fanfare and a one-tap brag card (`makePotongCard` in shareCard.ts); when you get passed, "ALAMAK!" with a Panggil geng button. Worked out on the client from board updates, at most one per 8 updates, no extra requests.
- **Live ticker** (`src/lib/ticker.ts`, `LiveChip`): the status chip takes turns with LIVE news (new #1, overtakes between other states, milestones, fastest state per minute), worked out on the phone from board updates (`boardAt` from useGame). No extra space, requests or Redis.
- **Dewan Juara** `/juara`: every past weekly winner from `nw:hist` via `/api/hist` (CDN 10 min, ~1 Redis command per 10 min).
- First screen is the Landing page (once per browser session), then Picker/Arena.
- `/api/tap` responses include the board, so tapping clients don't also poll.
- `/api/board` is CDN-cached (`s-maxage=2, stale-while-revalidate=5`).
- **Crown, no cron:** the first `/api/board` read of a new week computes last week's winner from `nw:week:{lastWeek}` (kept 9 days) and stores it forever in `nw:hist` (`board.lua`, same single round trip). Ties go to the alphabetically first code.
- **Cost:** Upstash bills 1 + every redis.call in a script. tap.lua is ~11 per batch in steady state (TTLs set only on key birth). `/api/tap` turns away a device sending faster than 800 ms (in-memory, `src/lib/throttle.ts`) before Redis; `/api/board` refuses query strings so the CDN cache can't be dodged.
- Hash IPs with `IP_HASH_SALT`; never store raw IPs.
- UI copy is casual Manglish / BM ("TEKAN!", "Kau wakil negeri mana?"). See DESIGN.md copy table.

## Commands

- Dev: `npm run dev` (needs `.env.local`; copy `.env.example`)
- Build: `npm run build`
- Lint / typecheck: `npm run lint && npm run typecheck`
- Tests: `npm test`
- Lua scripts (`src/lua/*.lua`) are unit-tested with fengari against `src/lua/fakeRedis.ts`. Add a case to `tap.test.ts` for every script change.
- Next.js here is 16.x with Cache Components on: read `node_modules/next/dist/docs/` before using an API you're unsure of (see AGENTS.md).

## How to work with Imran

- He's casual; keep explanations short and practical.
- Explain non-obvious choices in a line or two; he reviews the diffs.
- At the end of each step: what changed, how to test it on a phone, and the commit that was pushed.
- Before sharing the link publicly: run `/security-review` and confirm Turnstile, caps, kill switch and spend limits are in place.
