// localStorage helpers (client only). Keys from docs/DESIGN.md: nw.state, nw.stateChangedOn.
import { isStateCode, type StateCode } from "@/config/states";

const K = {
  state: "nw.state",
  changedOn: "nw.stateChangedOn",
  pending: "nw.pending",
  mine: "nw.mine",
};

function get(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function set(key: string, v: string | null) {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, v);
  } catch {
    // private mode / quota: play on without persistence
  }
}
function getJson<T>(key: string): T | null {
  const raw = get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadState(): StateCode | null {
  const v = get(K.state);
  return isStateCode(v) ? v : null;
}
export function saveState(code: StateCode) {
  set(K.state, code);
}

export function loadChangedOn(): string | null {
  return get(K.changedOn);
}
export function saveChangedOn(day: string) {
  set(K.changedOn, day);
}

type Counted = { day: string; state: StateCode; n: number };

/** Taps not yet sent, so a refresh doesn't lose them. */
export function loadPending(day: string, state: StateCode): number {
  const p = getJson<Counted>(K.pending);
  return p && p.day === day && p.state === state && p.n > 0 ? p.n : 0;
}
export function savePending(day: string, state: StateCode, n: number) {
  set(K.pending, n > 0 ? JSON.stringify({ day, state, n }) : null);
}

/** Last server-confirmed personal count today. */
export function loadMine(day: string, state: StateCode): number {
  const p = getJson<Counted>(K.mine);
  return p && p.day === day && p.state === state ? p.n : 0;
}
export function saveMine(day: string, state: StateCode, n: number) {
  set(K.mine, JSON.stringify({ day, state, n }));
}
