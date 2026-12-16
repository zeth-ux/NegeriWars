# PRD: Negeri Wars

> One live map of Malaysia. Every tap scores a point for your state. Biggest total at midnight wins the crown.

Status: planning. Written 16 Dec 2026. Owner: Imran.

---

## 1. One-line pitch

"Tekan untuk negeri kau 🇲🇾". Pick your state, tap the kerbau as fast as you can, watch your state pull the tug-of-war ring and climb the leaderboard. **Wars run a week** and reset Monday 12:00 AM MYT. Last week's winner wears the crown. *(Changed from daily to weekly on 16 Dec 2026, Imran's call.)*

## 2. Why this works

- **State pride is free marketing.** Kelantan vs Terengganu, Selangor vs KL, Sabah vs Sarawak, Penang vs everyone. People already banter about this.
- **Zero friction.** No login, no form. Open link, pick state, tap. Under 5 seconds to first point.
- **Daily reset = daily reason to come back.** Every day is a new war; yesterday's crown is bragging rights for 24 hours.
- **Streamers can rally chat.** "Chat, Sabah tengah kalah, TEKAN!" A streamer with 2k viewers can swing a state in minutes, which is the whole fun.

## 3. Target users

| User | What they want | What they do |
|---|---|---|
| **Casual Malaysians on Threads / TikTok / X** | A 30-second dopamine hit, rep their state | Tap, check rank, share screenshot |
| **Students away from home** (uni, overseas, Korea) | Rep their kampung | Tap for home state, rally group chats |
| **Streamers / content creators** | Easy interactive moment with chat | Put the board on stream, tell chat to tap |
| **Group chats / friend groups** | Something to argue about | "Negeri aku menang semalam 👑" |

## 4. Goals

1. Ship a playable version on **day 1** and a polished map version within about a week.
2. Survive a viral spike without a surprise bill (hard caps everywhere, see TECH_STACK.md).
3. Keep it **friendly banter, never hate** (see section 8).
4. Portfolio piece: real-time-ish system design, batching, caching, rate limiting, abuse control on free tiers.

### Non-goals (for now)

- No login or accounts. No usernames, no free text, no chat.
- No native app. Web link only.
- No true real-time websockets. Polling every 2 to 3 s is good enough and much cheaper.
- No money, ads or prizes (Vercel Hobby is for non-commercial use anyway).
- No per-person leaderboard. States only.

## 5. Core rules

- **16 teams:** 13 states + 3 Federal Territories.
  Johor, Kedah, Kelantan, Melaka, Negeri Sembilan, Pahang, Perak, Perlis, Pulau Pinang, Sabah, Sarawak, Selangor, Terengganu, WP Kuala Lumpur, WP Labuan, WP Putrajaya.
- **Pick once a week.** State choice is stored on the device. You can switch, but only once per week (stops people hopping to whoever is losing to troll).
- **Every tap = 1 point** for your state.
- **Weekly reset at Monday 00:00 MYT (UTC+8).** Scores for the new week start at 0. Tap caps still reset daily.
- **Crown:** the state with the most taps last week gets a 👑 all week.
- **Per-device cap:** a device can score at most N taps per day (start with 5,000; tune after launch). Hitting the cap shows a friendly "Rehat dulu, jari kau dah panas 🔥" screen.

## 6. Features

### MVP (day 1)

- [ ] **State picker:** grid of 16 states, pick one, saved in `localStorage`.
- [ ] **Tap screen:** big tap button in your state's colour, your taps today, your state's total and rank.
- [ ] **Live leaderboard:** all 16 states sorted, updated every 2 to 3 s.
- [ ] **Countdown** to midnight MYT reset.
- [ ] **Tap batching:** client sends "Kelantan +37" every ~2 s, only when there are new taps.
- [ ] **Server clamps** taps per batch and per device per day.
- [ ] Deployed on Vercel, link works on a phone.

### v1 (days 2 to 3, before sharing the link publicly)

- [x] **Cloudflare Turnstile** check once per 12 h session (`/api/session`, interaction-only widget); `/api/tap` refuses sessions without it.
- [ ] **Rate limits:** per device and per IP.
- [x] **Weekly crown:** last week's winner frozen into Redis (`nw:hist`) on the first board read of the new week. No cron, no Supabase (changed 16 Dec 2026, Imran's call).
- [ ] **Crown** for yesterday's winner.
- [ ] **Kill switch:** one flag that pauses tapping if something goes wrong.
- [ ] **"Semalam" (yesterday) results** view.

### v2: Map + polish (week 1 to 2)

- [ ] **Malaysia map** (Peninsula + Sabah + Sarawak), states coloured and pulsing as they score, crown on the leader.
- [ ] Tap feedback: haptics (where supported), +1 particles, sound toggle.
- [ ] **Share card:** "Kelantan #1 hari ni 👑, aku sumbang 842 tap" image for Threads / IG story.
- [ ] **Streamer view** (`/tv`): big leaderboard + map for OBS browser source, no tap button, transparent background option.
- [ ] Banter ticker: auto-generated scoreboard lines ("Perlis potong Labuan! 😤").

### Later / nice to have (not committed)

- **Per kepala (per capita) board:** taps per 1,000 residents, so Perlis and Labuan can actually win something.
- **Streaks:** your state's winning streak, your own daily streak.
- **History page:** crown count per state, last 30 days chart.
- **Rally links:** `?rally=sabah` link a streamer shares; opens straight on Sabah.
- **Events:** Merdeka Day / Malaysia Day special boards, weekend double points.
- **Hourly snapshots** for a "race replay" timelapse.

## 7. Anti-cheat (good enough, not perfect)

It's a toy. The goal is to make cheating boring, not impossible.

1. **Turnstile** once per session → server issues a signed, HttpOnly session cookie.
2. **Client cap:** UI ignores taps faster than ~20/s.
3. **Server clamp:** max taps per batch (e.g. 50 per 2 s); extra is dropped, not rejected.
4. **Per-device daily cap** (5,000 to start) and **per-IP daily cap** (higher, e.g. 30,000, because campuses and mobile carriers share IPs).
5. **Min interval** between batches per device (~1 s).
6. **Kill switch** + Vercel Attack Mode for emergencies.
7. Accept that a determined person can farm some taps. Log suspicious devices; don't build a fraud system.

## 8. Tone and safety

- **Banter about the scoreboard, never about people.** "Selangor tidur ke? 😴" is fine. Insults about a state's people, race, religion, accent or royalty are not.
- **No user-written text anywhere** in MVP or v1. Nothing to moderate.
- **No royal crests or state coats of arms.** Use colours and names only. Keep it clear of politics and royalty.
- Auto-generated banter lines come from a fixed, reviewed list.

## 9. Success metrics

| Metric | Target (first 2 weeks) |
|---|---|
| Daily active devices | 1,000+ on launch day |
| Day-2 return rate | 25%+ |
| Total taps per day | Track; celebrate milestones publicly (1M taps!) |
| States with any taps | All 16 every day |
| Surprise bill | RM0 |
| At least one streamer uses it | Yes |

## 10. Open questions

- [ ] Final name (Negeri Wars vs Perang Negeri vs something punchier) and domain.
- [ ] Device cap number (5,000?) after seeing real tap rates.
- [ ] Malay-first UI with English toggle, or Manglish mixed by default? (Default: Manglish mix.)
- [ ] Should switching state reset your personal count for the day? (Default: yes.)
- [ ] Upgrade path once it goes viral: Vercel Pro + Upstash pay-as-you-go budget (see TECH_STACK.md).
