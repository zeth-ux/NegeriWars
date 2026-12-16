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
  │ 1 Lua script call per batch       │ daily cron (after midnight MYT)
  ▼                                   ▼
Upstash Redis (ap-southeast-1)  ───► Supabase Postgres (ap-southeast-1)
  live counters, caps, config         daily_results: one row per day (history, crown)

Cloudflare Turnstile: checked once per session → signed HttpOnly cookie
```

## Components

| Layer | Choice | Why |
|---|---|---|
| App | **Next.js (App Router, latest stable) + TypeScript strict + Tailwind** | One repo for UI + API routes; Imran already ships Next on Vercel |
| Hosting | **Vercel Hobby**, functions in `sin1` | Free, preview deploys; Singapore is closest to MY users |
| Live counters | **Upstash Redis** (`@upstash/redis`, REST) | Serverless-friendly, atomic increments, Lua scripts, pay per command |
| History | **Supabase Postgres** (`@supabase/supabase-js`, server-only) | Daily winners and totals; room for history/streak features |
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
| `/api/board` | GET | | `{ day, board, crown, serverTime, pollMs }` (CDN cached 2 s) |
| `/api/yesterday` | GET | | `{ day, totals, winner }` (CDN cached 5 min) |
| `/api/cron/finalize` | GET | `Authorization: Bearer CRON_SECRET` | writes yesterday to Supabase, sets crown |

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

## Daily reset (00:00 MYT = 16:00 UTC)

- **No delete at midnight.** Keys are named by MYT date, so a new day starts at 0 automatically.
- One helper, `mytDay(date)`, using `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur' })`. Server time decides the day; the client only shows a countdown.
- **Cron** (`vercel.json`): `"5 16 * * *"` → `/api/cron/finalize`. Hobby crons are daily only and can fire anywhere within the hour, so:
  - Finalize is **idempotent** (upsert by day).
  - **Crown fallback:** if `nw:crown` / Supabase isn't written yet, compute yesterday's winner from `nw:day:{yesterday}` (still in Redis for 3 days).
- Ties: earlier-alphabetical code wins, or share the crown (decide; default share).

## Supabase schema

```sql
create table public.daily_results (
  day          date primary key,          -- MYT date
  totals       jsonb not null,            -- { "JHR": 1234, ... }
  winner       text  not null,            -- state code
  total_taps   bigint not null,
  finalized_at timestamptz not null default now()
);
alter table public.daily_results enable row level security;
-- No anon policies: only the server (secret key) reads and writes.
```

Schema changes go through `supabase/migrations/`. The daily cron write also keeps the free project from pausing (free projects pause after about a week with no activity).

## Anti-abuse summary

| Layer | Default |
|---|---|
| Turnstile | once per 12 h session |
| Client tap rate | ignore > 20 taps/s |
| `maxPerBatch` | 50 |
| `minIntervalMs` | 1,000 |
| `deviceCap` | 5,000 taps/day |
| `ipCap` | 30,000 taps/day (shared campus / carrier IPs) |
| State switching | once per day per device |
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
| `SUPABASE_URL` | server | |
| `SUPABASE_SECRET_KEY` | server | service-role / secret key, **never** `NEXT_PUBLIC_` |
| `CRON_SECRET` | server | Vercel sends it as a Bearer token to cron routes |

Ship `.env.example` with names only. Never commit `.env*`.

## Free-tier limits (checked 16 Dec 2026)

| Service | Free includes | What happens past it |
|---|---|---|
| **Vercel Hobby** | 1M function invocations, 1M CDN requests, 4 active CPU-hours, 100 GB transfer per month; non-commercial only | **No spend management on Hobby.** Over the limit, the feature is usually paused until 30 days have passed. |
| **Upstash Redis free** | 500K commands/month, 256 MB data, 10 GB bandwidth | Upgrade to pay-as-you-go: **US$0.20 per 100K commands**, with a **per-database monthly budget** (under US$1,000 the DB is rate-limited once the budget is hit, not billed more) |
| **Supabase free** | 500 MB database | Pauses after about a week idle (daily cron prevents it). One row a day is nothing. |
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
   - Supabase stays free.
3. Levers before paying more: raise `flushMs` to 3 to 4 s, raise `pollMs`, lower caps.

If it really blows up, the next architecture step is moving the hot path to Cloudflare Workers + Durable Objects or websockets. Not for v1.

## Local dev

- `npm run dev` with the Turnstile test keys and a `dev:` key prefix against an Upstash dev database.
- Vitest for pure functions. Manual test on a real phone via the Vercel preview URL.
- Load test later against a preview deploy with a `loadtest:` prefix (small k6 or autocannon script), never against prod keys.
