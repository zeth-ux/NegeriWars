# Roadmap: Negeri Wars

Rule: **ship the MVP on day 1 even if it's ugly**, then make it pretty. Don't post the link publicly until v1 (anti-bot + caps + kill switch) is done.

## Day 1: MVP (playable, no map)

- [ ] Scaffold Next.js + TS + Tailwind; `src/config/states.ts` with the 16 teams and colours.
- [ ] Upstash Redis dev database; `mytDay()` helper + tests.
- [ ] Lua tap script (clamp, device cap, increment, return board) + `POST /api/tap`.
- [ ] `GET /api/board` with CDN cache headers.
- [ ] State picker (localStorage).
- [ ] Arena: big TEKAN! button, local instant count, 2 s batching, flush on hide.
- [ ] Leaderboard list (all 16) + your state highlighted + gap to the state above.
- [ ] Countdown to 00:00 MYT.
- [ ] Deploy to Vercel (`sin1`), play on a real phone, send to 3 friends.

**Done when:** two phones on different states see each other's taps move the board within ~3 s.

## Days 2 to 3: v1 (safe to share)

- [ ] Turnstile + `/api/session` + signed `nw_s` cookie; tap route requires it.
- [ ] Per-IP cap, min interval, once-a-day state switch (in the Lua script).
- [ ] `nw:cfg` knobs + kill switch; client respects `flushMs` / `pollMs` / `paused`.
- [x] Weekly crown in Redis (`nw:hist`), no cron or Supabase (16 Dec 2026).
- [ ] "Minggu lepas" history page from `nw:hist`.
- [ ] System states: capped, paused, offline, Turnstile failed.
- [ ] Vercel Web Analytics. Usage alerts noted for Vercel + Upstash.
- [ ] `/security-review`.
- [ ] **Soft launch:** Threads post + group chats. Watch usage for 2 to 3 days.

## Week 1 to 2: Map + polish

- [ ] Malaysia SVG (simplified, licensed, credited), portrait layout with Borneo inset, FT bubbles.
- [ ] Map fills by share of total, scoring pulse, crown on yesterday's winner, "KAU" pin.
- [ ] Tap feel: press animation, +1 floaters, haptics, sound toggle, milestones, reduced-motion support.
- [ ] Share card (`next/og`), story + feed sizes.
- [ ] `/tv` streamer view (landscape, dark, QR, transparent bg option).
- [ ] Banter ticker from a fixed reviewed list.
- [ ] **Before pinging streamers:** Upstash pay-as-you-go with a US$5 to 10 budget; decide on Vercel Pro + Spend Management (see TECH_STACK.md).
- [ ] **Big launch:** Threads / TikTok post, DM a few Malaysian streamers with the `/tv` link.

## After launch (not scheduled)

- Per kepala (per-capita) board.
- Streaks and crown history page.
- Rally links (`?rally=SBH`).
- Event days (Merdeka 31 Aug, Malaysia Day 16 Sep).
- Hourly snapshots → race replay timelapse.
- Write-up: "Building a live state-vs-state game on free tiers" for LinkedIn / Threads.

## Risks

| Risk | Mitigation |
|---|---|
| **Viral spike = Hobby limits hit → site paused for weeks** | Pay-as-you-go Upstash with budget + Vercel Pro spend cap before streamer pushes; `flushMs` / `pollMs` knobs |
| Bots / autoclickers | Turnstile, server clamps, device + IP caps; accept some cheating |
| Toxic banter | No user text; fixed copy list; scoreboard-only jokes |
| Big states always win (Selangor, Johor) | Fine for launch; per-capita board later gives small states a win |
| Nobody opens the site at the week change | Crown is computed on the first read whenever it comes; last week's hash lives 9 days |
| Scope creep | MVP → v1 → map, in order. Everything else is "after launch" |
