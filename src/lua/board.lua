-- Board read: this week's totals + config + last week's crown, in one round trip.
-- The crown is frozen lazily: the first read of a new week works out last week's
-- winner from last week's hash (still alive, TTL 9 days) and stores it forever in
-- the history hash. No cron, no other database.
--
-- KEYS[1] week hash      nw:week:{week}
-- KEYS[2] cfg hash       nw:cfg
-- KEYS[3] last week hash nw:week:{lastWeek}
-- KEYS[4] history hash   nw:hist             lastWeek -> "CODE:total" ("-:0" = nobody tapped)
-- ARGV[1] last week id (always a finished week)
--
-- Returns { weekHashFlat, pollMs-or-false, paused-or-false, crown }

local cfg = redis.call('HMGET', KEYS[2], 'pollMs', 'paused')
local crown = redis.call('HGET', KEYS[4], ARGV[1])
if not crown then
  local raw = redis.call('HGETALL', KEYS[3])
  local best, bestN = '-', 0
  for i = 1, #raw, 2 do
    local n = tonumber(raw[i + 1]) or 0
    -- highest total wins; a tie goes to the alphabetically first code (stable)
    if n > bestN or (n == bestN and n > 0 and raw[i] < best) then
      best, bestN = raw[i], n
    end
  end
  crown = best .. ':' .. bestN
  redis.call('HSET', KEYS[4], ARGV[1], crown)
end
return { redis.call('HGETALL', KEYS[1]), cfg[1], cfg[2], crown }
