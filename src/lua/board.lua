-- Read-only board read: today's totals + the poll interval in one round trip.
-- KEYS[1] day hash  nw:day:{day}
-- KEYS[2] cfg hash  nw:cfg
-- Returns { dayHashFlat, pollMs-or-false, paused-or-false }
local cfg = redis.call('HMGET', KEYS[2], 'pollMs', 'paused')
return { redis.call('HGETALL', KEYS[1]), cfg[1], cfg[2] }
