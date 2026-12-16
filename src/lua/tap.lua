-- Negeri Wars tap script. One EVALSHA per tap batch: atomic, one round trip.
-- The war runs for a week (Mon 00:00 MYT to Sun 23:59 MYT). Anti-spam caps stay daily.
--
-- KEYS[1] cfg hash      nw:cfg
-- KEYS[2] device/day    nw:dev:{day}:{deviceId}    fields: n (daily cap count), last (ms of last batch)
-- KEYS[3] ip/day        nw:ip:{day}:{ipHash}       daily cap count
-- KEYS[4] week board    nw:week:{week}             state -> total
-- KEYS[5] player/week   nw:pl:{week}:{deviceId}    fields: state, switches, mine (this week's count)
--
-- ARGV[1] state code
-- ARGV[2] n (taps in this batch, already validated as a positive integer)
-- ARGV[3] now in ms
-- ARGV[4] device/ip TTL seconds (a bit over a day)
-- ARGV[5] week TTL seconds (board + player, a bit over a week)
-- ARGV[6] "1" when the session is the game admin's (unlimited state switches), else "0"
--
-- Returns { status, accepted, mine, myState, flushMs, pollMs, weekHashFlat, maxPerBatch }
-- status: ok | capped | paused | slow | switch_denied
-- Defaults must match src/lib/gameConfig.ts.

local raw = redis.call('HGETALL', KEYS[1])
local cfg = {}
for i = 1, #raw, 2 do cfg[raw[i]] = raw[i + 1] end
local function num(k, d)
  local v = tonumber(cfg[k])
  if v == nil then return d end
  return v
end

local paused        = num('paused', 0)
local maxPerBatch   = num('maxPerBatch', 50)
local minIntervalMs = num('minIntervalMs', 1000)
local deviceCap     = num('deviceCap', 5000)
local ipCap         = num('ipCap', 250000)
local flushMs       = num('flushMs', 3000)
local pollMs        = num('pollMs', 3000)

local state   = ARGV[1]
local n       = tonumber(ARGV[2])
local now     = tonumber(ARGV[3])
local devTtl  = tonumber(ARGV[4])
local weekTtl = tonumber(ARGV[5])
local isAdmin = ARGV[6] == '1'

local dev  = redis.call('HMGET', KEYS[2], 'n', 'last')
local devN = tonumber(dev[1]) or 0
local last = tonumber(dev[2]) or 0

local pl = redis.call('HMGET', KEYS[5], 'state', 'switches', 'mine')
local plState  = pl[1]
local switches = tonumber(pl[2]) or 0
local mine     = tonumber(pl[3]) or 0
if not plState then plState = '' end

local function reply(status, accepted, myState)
  return { status, accepted, mine, myState, flushMs, pollMs, redis.call('HGETALL', KEYS[4]), maxPerBatch }
end

if paused == 1 then return reply('paused', 0, plState) end
if now - last < minIntervalMs then return reply('slow', 0, plState) end

-- State switch: allowed once per week (the admin: unlimited). The personal weekly count restarts;
-- the daily device cap (n) does not, so switching can't dodge the cap.
if plState ~= '' and plState ~= state then
  if switches >= 1 and not isAdmin then return reply('switch_denied', 0, plState) end
  switches = switches + 1
  mine = 0
  redis.call('HSET', KEYS[5], 'state', state, 'switches', switches, 'mine', 0)
end

local ipN = tonumber(redis.call('GET', KEYS[3])) or 0
local accepted = math.min(n, maxPerBatch, deviceCap - devN, ipCap - ipN)
if accepted <= 0 then
  return reply('capped', 0, state)
end

-- Upstash bills every redis.call, so TTLs are set only when a key is born (its counter
-- equals what we just added) and the player's state is written only when new.
if redis.call('HINCRBY', KEYS[2], 'n', accepted) == accepted then redis.call('EXPIRE', KEYS[2], devTtl) end
redis.call('HSET', KEYS[2], 'last', now)
if redis.call('INCRBY', KEYS[3], accepted) == accepted then redis.call('EXPIRE', KEYS[3], devTtl) end
if plState == '' then
  mine = accepted
  redis.call('HSET', KEYS[5], 'state', state, 'mine', accepted)
  redis.call('EXPIRE', KEYS[5], weekTtl)
else
  mine = redis.call('HINCRBY', KEYS[5], 'mine', accepted)
end
if redis.call('HINCRBY', KEYS[4], state, accepted) == accepted then redis.call('EXPIRE', KEYS[4], weekTtl) end

return reply('ok', accepted, state)
