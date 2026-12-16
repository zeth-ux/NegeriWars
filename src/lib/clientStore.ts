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
/** Week id of the last state switch (one switch per week). */
export function saveChangedOn(week: string) {
  set(K.changedOn, week);
}

type Counted = { week: string; state: StateCode; n: number };

/** Taps not yet sent, so a refresh doesn't lose them. */
export function loadPending(week: string, state: StateCode): number {
  const p = getJson<Counted>(K.pending);
  return p && p.week === week && p.state === state && p.n > 0 ? p.n : 0;
}
export function savePending(week: string, state: StateCode, n: number) {
  set(K.pending, n > 0 ? JSON.stringify({ week, state, n }) : null);
}

/** Last server-confirmed personal count this week. */
export function loadMine(week: string, state: StateCode): number {
  const p = getJson<Counted>(K.mine);
  return p && p.week === week && p.state === state ? p.n : 0;
}
export function saveMine(week: string, state: StateCode, n: number) {
  set(K.mine, JSON.stringify({ week, state, n }));
}

/** UI mirror of the admin session flag (the server enforces it; this only unlocks the picker). */
export function isAdminDevice(): boolean {
  try {
    return localStorage.getItem("nw.admin") === "1";
  } catch {
    return false;
  }
}

export function setAdminDevice(on: boolean) {
  try {
    if (on) localStorage.setItem("nw.admin", "1");
    else localStorage.removeItem("nw.admin");
  } catch {}
}
