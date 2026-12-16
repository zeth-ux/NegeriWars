// Test-only: run a Redis Lua script against an in-memory fake, using fengari (Lua in JS).
// Covers just the commands our scripts use. Redis nil becomes Lua false, like real Redis.
import { readFileSync } from "node:fs";
import path from "node:path";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fengari = require("fengari");
const { lua, lauxlib, lualib, to_luastring, to_jsstring } = fengari;

type Val = string | Map<string, string>;

export class FakeRedis {
  data = new Map<string, Val>();
  ttl = new Map<string, number>();

  private hash(key: string, create = false): Map<string, string> | null {
    const v = this.data.get(key);
    if (v instanceof Map) return v;
    if (v !== undefined) throw new Error(`WRONGTYPE ${key}`);
    if (!create) return null;
    const m = new Map<string, string>();
    this.data.set(key, m);
    return m;
  }

  call(cmd: string, args: string[]): unknown {
    const [key, ...rest] = args;
    switch (cmd.toUpperCase()) {
      case "HGETALL": {
        const h = this.hash(key);
        return h ? [...h].flat() : [];
      }
      case "HGET": {
        return this.hash(key)?.get(rest[0]) ?? null;
      }
      case "HMGET": {
        const h = this.hash(key);
        return rest.map((f) => h?.get(f) ?? null);
      }
      case "HSET": {
        const h = this.hash(key, true)!;
        let added = 0;
        for (let i = 0; i < rest.length; i += 2) {
          if (!h.has(rest[i])) added++;
          h.set(rest[i], rest[i + 1]);
        }
        return added;
      }
      case "HINCRBY": {
        const h = this.hash(key, true)!;
        const n = Number(h.get(rest[0]) ?? 0) + Number(rest[1]);
        h.set(rest[0], String(n));
        return n;
      }
      case "GET": {
        const v = this.data.get(key);
        return typeof v === "string" ? v : null;
      }
      case "INCRBY": {
        const n = Number(this.data.get(key) ?? 0) + Number(rest[0]);
        this.data.set(key, String(n));
        return n;
      }
      case "EXPIRE":
        this.ttl.set(key, Number(rest[0]));
        return 1;
      default:
        throw new Error(`fake redis: ${cmd} not supported`);
    }
  }

  /** EVAL a script from src/lua by name. */
  eval(name: string, keys: string[], argv: string[]): unknown {
    const src = readFileSync(path.join(__dirname, `${name}.lua`), "utf8");
    const L = lauxlib.luaL_newstate();
    lualib.luaL_openlibs(L);

    const pushTable = (arr: string[]) => {
      lua.lua_createtable(L, arr.length, 0);
      arr.forEach((v, i) => {
        lua.lua_pushstring(L, to_luastring(v));
        lua.lua_rawseti(L, -2, i + 1);
      });
    };
    lua.lua_createtable(L, 0, 1);
    lua.lua_pushjsfunction(L, (Ls: unknown) => {
      const n = lua.lua_gettop(Ls);
      const parts: string[] = [];
      for (let i = 1; i <= n; i++) parts.push(to_jsstring(lauxlib.luaL_tolstring(Ls, i)));
      lua.lua_settop(Ls, 0);
      const [cmd, ...args] = parts;
      pushReplyOn(Ls, this.call(cmd, args));
      return 1;
    });
    lua.lua_setfield(L, -2, to_luastring("call"));
    lua.lua_setglobal(L, to_luastring("redis"));
    pushTable(keys);
    lua.lua_setglobal(L, to_luastring("KEYS"));
    pushTable(argv);
    lua.lua_setglobal(L, to_luastring("ARGV"));

    function pushReplyOn(Ls: unknown, v: unknown): void {
      if (v === null || v === undefined) lua.lua_pushboolean(Ls, false);
      else if (typeof v === "number") lua.lua_pushinteger(Ls, v);
      else if (typeof v === "string") lua.lua_pushstring(Ls, to_luastring(v));
      else if (Array.isArray(v)) {
        lua.lua_createtable(Ls, v.length, 0);
        v.forEach((x, i) => {
          pushReplyOn(Ls, x);
          lua.lua_rawseti(Ls, -2, i + 1);
        });
      } else throw new Error("bad reply");
    }

    if (lauxlib.luaL_loadstring(L, to_luastring(src)) !== lua.LUA_OK || lua.lua_pcall(L, 0, 1, 0) !== lua.LUA_OK) {
      throw new Error(to_jsstring(lua.lua_tostring(L, -1)));
    }
    return toJs(L, -1);
  }
}

// Lua reply -> JS, following Redis conversion rules (number -> integer, false -> null, table -> array).
function toJs(L: unknown, idx: number): unknown {
  const t = lua.lua_type(L, idx);
  if (t === lua.LUA_TNUMBER) return Math.trunc(lua.lua_tonumber(L, idx));
  if (t === lua.LUA_TSTRING) return to_jsstring(lua.lua_tostring(L, idx));
  if (t === lua.LUA_TBOOLEAN) return lua.lua_toboolean(L, idx) ? 1 : null;
  if (t === lua.LUA_TTABLE) {
    const out: unknown[] = [];
    const abs = lua.lua_absindex(L, idx);
    for (let i = 1; ; i++) {
      lua.lua_rawgeti(L, abs, i);
      if (lua.lua_isnil(L, -1)) {
        lua.lua_pop(L, 1);
        break;
      }
      out.push(toJs(L, -1));
      lua.lua_pop(L, 1);
    }
    return out;
  }
  return null;
}
