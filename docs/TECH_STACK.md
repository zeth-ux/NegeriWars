# Tech Stack and Architecture: Negeri Wars

Launch cost: **RM0** on free tiers (optional domain about RM50 a year). Read "Free-tier math" before sharing the link with a streamer.

## Architecture at a glance

```
Phone browser (no login)
  │  deviceId (random UUID in localStorage)
  │  taps counted locally, flushed every ~2 s:  POST /api/tap  { state:"KTN", n:37 }
  │  watchers (not tapping) poll:               GET  /api/board   every 3 s
  ▼
Next.js on Vercel  (functions pinned to sin1, Singapore)
  │                                   │
  │ 1 Lua script call per tap batch / board read
  ▼
Upstash Redis (ap-southeast-1, via the Vercel Marketplace)
  weekly board, daily caps, config, crown history (nw:hist)

Cloudflare Turnstile: checked once per session → signed HttpOnly cookie
```

## Components

| Layer | Choice | Why |
|---|---|---|
| App | **Next.js (App Router, latest stable) + TypeScript strict + Tailwind** | One repo for UI + API routes; Imran already ships Next on Vercel |
| Hosting | **Vercel Hobby**, functions in `sin1` | Free, preview deploys; Singapore is closest to MY users |
| Live counters | **Upstash Redis** (`@upstash/redis`, REST) | Serverless-friendly, atomic increments, Lua scripts, pay per command |
| History | **Same Redis**, hash `nw:hist` (week → `CODE:total`) | One store, all on Vercel; a few bytes per week |
| Bot check | **Cloudflare Turnstile** (free, unlimited challenges) | Invisible for most humans; one check per session |
| Validation | **zod** | Validate every request body |
| Map | **Inline SVG** from openly licensed boundaries (see DESIGN.md) | No map library, no tile costs |
| Share images (v2) | `next/og` `ImageResponse` | Built in |
| Tests | **Vitest** for pure logic | MYT day key, clamping, board sorting, cookie signing |
| Analytics | Vercel Web Analytics (free 50k events/month) | Enough for launch |

Don't add other services or big libraries without asking Imran.

## Request flow

### Session (once)

1. Page loads; Turnstile widget runs (managed / invisible).
2. `POST /api/session { turnstileToken, deviceId }` → server calls Turnstile `siteverify` → sets cookie `nw_s` = HMAC-signed `{ deviceId, exp: now + 12h }` (HttpOnly, Secure, SameSite=Lax).
3. All tap requests require a valid `nw_s`. The deviceId used for caps comes **from the cookie**, never from the body.

### Tapping

- Client keeps `pending` taps in memory (and mirrors to `localStorage` so a refresh doesn't lose them).
- Every `flushMs` (default 2,000), **only if `pending > 0`**: `POST /api/tap { state, n, seq }`.
- Also flush on `visibilitychange` → hidden / `pagehide` (use `fetch(..., { keepalive: true })`).
- The response **includes the full board**, so a tapping client never needs to poll separately.
- Client ignores taps faster than ~20/s and caps `n` per batch before sending.

### Watching

- `GET /api/board` with `Cache-Control: public, s-maxage=2, stale-while-revalidate=5`, so the CDN serves most polls and Redis is read at most about once per 2 s.
- Poll every `pollMs` (default 3,000) while visible; 10,000 after 60 s with no taps; stop while the tab is hidden.

### Server-tunable knobs

`flushMs`, `pollMs`, caps and `paused` live in the Redis hash `nw:cfg` and are returned with every response. Under load, Imran can slow everyone down (e.g. flush every 4 s) or pause the game **without a deploy**.

## API

| Route | Method | Body / query | Returns |
|---|---|---|---|
| `/api/session` | POST | `{ turnstileToken, deviceId }` | sets `nw_s` cookie; `{ ok }` |
| `/api/tap` | POST | `{ state, n, seq }` | `{ status: "ok"\|"capped"\|"paused"\|"slow"\|"switch_denied", accepted, myToday, day, board, flushMs, pollMs }` |
| `/api/board` | GET | | `{ week, board, crown: { state, total, week } \| null, serverTime, pollMs, paused }` (CDN cached 2 s) |

`board` = `{ "JHR": 1234, "KDH": 987, ... }` for all 16 codes (missing = 0). The client sorts.

## Redis keys

Prefix every key with `NW_KEY_PREFIX` (e.g. `prod:` / `dev:`) so dev and prod can share one database if needed.

| Key | Type | TTL | Purpose |
|---|---|---|---|
| `nw:day:{YYYY-MM-DD}` | hash state → total | 3 days | Today's (and recent days') totals |
| `nw:dev:{day}:{deviceId}` | hash `{ n, state, switches, last }` | 26 h | Per-device count, chosen state, switch count, last batch time |
| `nw:ip:{day}:{ipHash}` | integer | 26 h | Per-IP daily count (IP hashed with a secret salt, never stored raw) |
| `nw:cfg` | hash | none | `paused`, `deviceCap`, `ipCap`, `maxPerBatch`, `minIntervalMs`, `flushMs`, `pollMs` |
| `nw:crown` | string (JSON) | 48 h | `{ day, state, total }` for yesterday's winner |

### The tap script (one command per batch)

All tap logic runs in **one Lua script** (`EVALSHA`), so each batch costs one Redis round trip and is atomic:

1. Read `nw:cfg`; if `paused` → return `paused`.
2. Device hash: if `now - last < minIntervalMs` → return `slow`. If `state` differs from stored state and `switches >= 1` → return `switch_denied`.
3. `accepted = min(n, maxPerBatch, deviceCap - devN, ipCap - ipN)`; if `<= 0` → `capped`.
4. `HINCRBY` device, `INCRBY` ip, `HINCRBY nw:day:{day} state accepted`; set TTLs.
5. `HGETALL nw:day:{day}` and return it with the device total.

Check in the Upstash console during testing how script calls are billed and update the math below if it differs.

## Weekly reset (Monday 00:00 MYT) and the crown

- **No delete at the reset.** The board key is named by week (`nw:week:{monday}`, from `mytWeek()`), so a new week starts at 0 automatically. Anti-spam caps stay keyed by day (`mytDay()`).
- **Crown without a cron:** `board.lua` gets last week's id. If `nw:hist` has no entry for it, the script finds the top state in `nw:week:{lastWeek}` (kept 9 days) and writes `CODE:total` (`-:0` for an empty week) into `nw:hist`, which never expires. Later reads just HGET it. Still one round trip per board read (+1 HGET command).
- Ties: the alphabetically first code wins (stable, tested).
- The board script is no longer read-only (it may write the crown once a week).

## Anti-abuse summary

| Layer | Default |
|---|---|
| Turnstile | once per 12 h session |
| Client tap rate | ignore > 20 taps/s |
| `maxPerBatch` | 50 |
| `minIntervalMs` | 1,000 |
| `deviceCap` | 5,000 taps/day |
| `ipCap` | 30,000 taps/day (shared campus / carrier IPs) |
| State switching | once per week per device |
| Kill switch | `nw:cfg.paused = 1` |
| Emergency | Vercel Attack Mode; WAF IP blocks (Hobby: up to 10) |

## Environment variables

| Name | Where | Notes |
|---|---|---|
| `UPSTASH_REDIS_REST_URL` | server | |
| `UPSTASH_REDIS_REST_TOKEN` | server | |
| `NW_KEY_PREFIX` | server | `dev:` locally, `prod:` in production |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | client | Test key for local: `1x00000000000000000000AA` (always passes) |
| `TURNSTILE_SECRET_KEY` | server | Test secret: `1x0000000000000000000000000000000AA` |
| `SESSION_SECRET` | server | 32+ random bytes, signs `nw_s` |
| `IP_HASH_SALT` | server | random |

Ship `.env.example` with names only. Never commit `.env*`.

## Free-tier limits (checked 16 Dec 2026)

| Service | Free includes | What happens past it |
|---|---|---|
| **Vercel Hobby** | 1M function invocations, 1M CDN requests, 4 active CPU-hours, 100 GB transfer per month; non-commercial only | **No spend management on Hobby.** Over the limit, the feature is usually paused until 30 days have passed. |
| **Upstash Redis free** | 500K commands/month, 256 MB data, 10 GB bandwidth | Upgrade to pay-as-you-go: **US$0.20 per 100K commands**, with a **per-database monthly budget** (under US$1,000 the DB is rate-limited once the budget is hit, not billed more) |
| **Turnstile free** | Unlimited challenges, 20 widgets | |

### Free-tier math (be honest with yourself)

- One active tapper = 1 batch per 2 s = **1,800 requests and about 1,800 Redis commands per hour.**
- Upstash free (500K/month) ≈ **275 tapper-hours a month.** Example: 100 people × 5 min a day ≈ 250 tapper-hours a month. Fine for a soft launch.
- Vercel Hobby (1M invocations) ≈ **550 tapper-hours a month**, before watchers.
- **One streamer with 2,000 viewers tapping for 10 minutes ≈ 600K requests.** That alone blows the Upstash free tier and most of Vercel's monthly allowance, and on Hobby the site could then be paused for weeks.

### Spend-limit plan

1. **Build + soft launch (friends, Threads):** all free. Watch Vercel and Upstash usage daily.
2. **Before the first big push / streamer:**
   - Upstash → **pay-as-you-go with a US$5 to 10 monthly budget**. The 600K-request stream above costs about US$1.20.
   - Vercel → **Pro (US$20/month) with Spend Management on** (hard cap + pause), or accept the Hobby pause risk.
3. Levers before paying more: raise `flushMs` to 3 to 4 s, raise `pollMs`, lower caps.

If it really blows up, the next architecture step is moving the hot path to Cloudflare Workers + Durable Objects or websockets. Not for v1.

## Local dev

- `npm run dev` with the Turnstile test keys and a `dev:` key prefix against an Upstash dev database.
- Vitest for pure functions. Manual test on a real phone via the Vercel preview URL.
- Load test later against a preview deploy with a `loadtest:` prefix (small k6 or autocannon script), never against prod keys.
