-- Read-only board read: this week's totals + the poll interval in one round trip.
-- KEYS[1] week hash nw:week:{week}
-- KEYS[2] cfg hash  nw:cfg
-- Returns { weekHashFlat, pollMs-or-false, paused-or-false }
local cfg = redis.call('HMGET', KEYS[2], 'pollMs', 'paused')
return { redis.call('HGETALL', KEYS[1]), cfg[1], cfg[2] }
