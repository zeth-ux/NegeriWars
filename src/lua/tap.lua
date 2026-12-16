-- Negeri Wars tap script. One EVALSHA per tap batch: atomic, one round trip.
--
-- KEYS[1] cfg hash      nw:cfg
-- KEYS[2] device hash   nw:dev:{day}:{deviceId}   fields: n (cap count), mine (count for current state), state, switches, last
-- KEYS[3] ip counter    nw:ip:{day}:{ipHash}
-- KEYS[4] day hash      nw:day:{day}              state -> total
--
-- ARGV[1] state code
-- ARGV[2] n (taps in this batch, already validated as a positive integer)
-- ARGV[3] now in ms
-- ARGV[4] device/ip TTL seconds
-- ARGV[5] day TTL seconds
--
-- Returns { status, accepted, mine, myState, flushMs, pollMs, dayHashFlat }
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
local ipCap         = num('ipCap', 30000)
local flushMs       = num('flushMs', 2000)
local pollMs        = num('pollMs', 3000)

local state  = ARGV[1]
local n      = tonumber(ARGV[2])
local now    = tonumber(ARGV[3])
local devTtl = tonumber(ARGV[4])
local dayTtl = tonumber(ARGV[5])

local dev = redis.call('HMGET', KEYS[2], 'n', 'mine', 'state', 'switches', 'last')
local devN     = tonumber(dev[1]) or 0
local mine     = tonumber(dev[2]) or 0
local devState = dev[3]
local switches = tonumber(dev[4]) or 0
local last     = tonumber(dev[5]) or 0
if not devState then devState = '' end

local function reply(status, accepted, myState)
  return { status, accepted, mine, myState, flushMs, pollMs, redis.call('HGETALL', KEYS[4]) }
end

if paused == 1 then return reply('paused', 0, devState) end
if now - last < minIntervalMs then return reply('slow', 0, devState) end

-- State switch: allowed once per day. Personal count for the day restarts;
-- the device cap (n) does not, so switching can't be used to dodge the cap.
if devState ~= '' and devState ~= state then
  if switches >= 1 then return reply('switch_denied', 0, devState) end
  switches = switches + 1
  mine = 0
  redis.call('HSET', KEYS[2], 'state', state, 'switches', switches, 'mine', 0)
end

local ipN = tonumber(redis.call('GET', KEYS[3])) or 0
local accepted = math.min(n, maxPerBatch, deviceCap - devN, ipCap - ipN)
if accepted <= 0 then
  return reply('capped', 0, state)
end

redis.call('HINCRBY', KEYS[2], 'n', accepted)
mine = redis.call('HINCRBY', KEYS[2], 'mine', accepted)
redis.call('HSET', KEYS[2], 'state', state, 'last', now)
redis.call('EXPIRE', KEYS[2], devTtl)
redis.call('INCRBY', KEYS[3], accepted)
redis.call('EXPIRE', KEYS[3], devTtl)
redis.call('HINCRBY', KEYS[4], state, accepted)
redis.call('EXPIRE', KEYS[4], dayTtl)

return reply('ok', accepted, state)
