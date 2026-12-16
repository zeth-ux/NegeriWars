"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { STATES, type StateCode } from "@/config/states";
import type { Board } from "@/lib/board";
import {
  addDay,
  evaluate,
  gearUnlocked,
  MILESTONES,
  milestoneLevel,
  parseStats,
  type Badge,
  type Ctx,
  type Gear,
  type Stats,
} from "@/lib/achievements";
import { fanfare } from "@/lib/feedback";
import { checkMissions, missionsFor, parseMissions, rollDay, type MissionDef, type MissionState } from "@/lib/missions";
import { msUntilWeekReset, mytDay } from "@/lib/mytDay";
import { conquer, landShare, mapData, shares } from "@/lib/territory";
import { STATE_CODES } from "@/config/states";

const STATS_KEY = "nw.stats";
const GEAR_KEY = "nw.gear";
const CP_KEY = "nw.cp";
const MIS_KEY = "nw.mis";

export type Toast =
  | { id: number; kind: "badge"; badge: Badge }
  | { id: number; kind: "milestone"; state: StateCode; value: number }
  | { id: number; kind: "mission"; mission: MissionDef }
  | { id: number; kind: "missions"; streak: number };

/** Today's missions, for the record sheet. */
export type MissionView = { items: { id: string; text: string; have: number; goal: number; done: boolean }[]; streak: number; doneToday: boolean };
export type Burst = { id: number; colours: string[]; big: boolean };

function load<T>(key: string, parse: (raw: string | null) => T): T {
  try {
    return parse(localStorage.getItem(key));
  } catch {
    return parse(null);
  }
}
function save(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
}
function mytHourNow(): number {
  return (new Date().getUTCHours() + 8) % 24;
}

type Opts = { state: StateCode; board: Board; week: string; rank: number; sound: boolean };

/**
 * Badges, kerbau gear and state checkpoints. Everything lives in localStorage and costs no
 * requests. Stats are saved every few seconds (not per tap) and when the page is hidden.
 */
export function useAchievements({ state, board, week, rank, sound }: Opts) {
  // Mutable stats live in a ref (touched only in handlers/effects); render reads snapshots.
  const statsRef = useRef<Stats | null>(null);
  const getStats = useCallback((): Stats => (statsRef.current ??= load(STATS_KEY, parseStats)), []);
  const dirty = useRef(false);
  const ctx = useRef<Ctx>({ rank: 0, mapShare: -1, hour: 12, msToReset: 1e9 });
  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);
  const nextId = useRef(1);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [burst, setBurst] = useState<Burst | null>(null);
  const [gear, setGear] = useState<Gear[]>(() =>
    load(GEAR_KEY, (raw) => {
      const owned = gearUnlocked(load(STATS_KEY, parseStats));
      try {
        const v = JSON.parse(raw ?? "null");
        return Array.isArray(v) ? owned.filter((g) => v.includes(g)) : owned;
      } catch {
        return owned;
      }
    }),
  );
  // Daily missions: same ref + save pattern as stats. The day is re-checked every 30 s, not per tap.
  const misRef = useRef<MissionState | null>(null);
  const misDayAt = useRef(0);
  const getMis = useCallback((): MissionState => {
    const now = Date.now();
    if (!misRef.current) {
      misRef.current = load(MIS_KEY, (raw) => parseMissions(raw, mytDay()));
      misDayAt.current = now;
    } else if (now - misDayAt.current > 30_000) {
      misRef.current = rollDay(misRef.current, mytDay());
      misDayAt.current = now;
    }
    return misRef.current;
  }, []);
  const [missionsDone, setMissionsDone] = useState(() => load(MIS_KEY, (raw) => parseMissions(raw, mytDay())).done.length);

  const [unlockedCount, setUnlockedCount] = useState(() => Object.keys(load(STATS_KEY, parseStats).unlocked).length);

  const celebrate = useCallback(
    (found: Badge[]) => {
      if (!found.length) return;
      dirty.current = true;
      setToasts((t) => [...t, ...found.map((badge) => ({ id: nextId.current++, kind: "badge" as const, badge }))]);
      const big = found.some((b) => b.tier === "gold");
      setBurst({ id: nextId.current++, colours: ["#ffd23f", "#ffffff", STATES[state].colour], big });
      if (soundRef.current) fanfare(big);
      // New gear goes straight on: the reward should be visible right away.
      const newGear = found.flatMap((b) => (b.id === "t1k" ? ["hat"] : b.id === "c150" ? ["shades"] : b.id === "map25" ? ["garland"] : [])) as Gear[];
      if (newGear.length) setGear((g) => [...new Set([...g, ...newGear])]);
      setUnlockedCount(Object.keys(getStats().unlocked).length);
    },
    [state, getStats],
  );

  const checkMis = useCallback(() => {
    const m = getMis();
    const { finished, full } = checkMissions(m, ctx.current.rank === 1);
    if (!finished.length) return;
    dirty.current = true;
    setMissionsDone(m.done.length);
    setToasts((t) => [
      ...t,
      ...finished.map((mission) => ({ id: nextId.current++, kind: "mission" as const, mission })),
      ...(full ? [{ id: nextId.current++, kind: "missions" as const, streak: m.streak }] : []),
    ]);
    if (full) {
      const st = getStats();
      st.misFull++;
      st.misBest = Math.max(st.misBest, m.streak);
      setBurst({ id: nextId.current++, colours: ["#e4f84a", "#ffd23f", "#ffffff", STATES[state].colour], big: true });
      if (soundRef.current) fanfare(true);
      celebrate(evaluate(st, ctx.current));
    }
  }, [getMis, getStats, celebrate, state]);

  // Board updates: refresh rank and map share, and check your state's checkpoints.
  useEffect(() => {
    ctx.current.rank = rank;
    if (!getStats().unlocked.map25) {
      const m = mapData();
      const owner = conquer(m, shares(board, "total"));
      ctx.current.mapShare = landShare(m, owner)[STATE_CODES.indexOf(state)];
    }
    const total = board[state] ?? 0;
    const level = milestoneLevel(total);
    const cp = load(CP_KEY, (raw) => {
      try {
        return JSON.parse(raw ?? "null") as { w: string; s: string; l: number } | null;
      } catch {
        return null;
      }
    });
    if (!cp || cp.w !== week || cp.s !== state) {
      save(CP_KEY, { w: week, s: state, l: level }); // first look this week: no party for old news
    } else if (level > cp.l) {
      save(CP_KEY, { w: week, s: state, l: level });
      setToasts((t) => [...t, { id: nextId.current++, kind: "milestone", state, value: MILESTONES[level - 1] }]);
      setBurst({ id: nextId.current++, colours: [STATES[state].colour, "#ffd23f", "#ffffff", STATES[state].text], big: true });
      if (soundRef.current) fanfare(true);
    }
  }, [board, rank, state, week, getStats]);

  const onHit = useCallback(
    (combo: number, onMap = false) => {
      const m = getMis().counts;
      m.taps++;
      if (combo > m.combo) m.combo = combo;
      if (onMap) m.mapTaps++;
      const s = getStats();
      s.taps++;
      if (combo > s.bestCombo) s.bestCombo = combo;
      dirty.current = true;
      // Cheap checks only on the hot path; the date bits are a few arithmetic ops.
      if (s.taps === 1 || s.taps % 10 === 0 || combo % 10 === 0) addDay(s, mytDay());
      ctx.current.hour = mytHourNow();
      ctx.current.msToReset = msUntilWeekReset();
      celebrate(evaluate(s, ctx.current));
      checkMis();
    },
    [celebrate, getStats, getMis, checkMis],
  );

  const onShare = useCallback(() => {
    getStats().shares++;
    getMis().counts.shares++;
    dirty.current = true;
    celebrate(evaluate(getStats(), ctx.current));
    checkMis();
  }, [celebrate, getStats, getMis, checkMis]);

  /** Your state just overtook another (the Potong! popup). */
  const onPotong = useCallback(() => {
    getMis().counts.potong++;
    dirty.current = true;
    checkMis();
  }, [getMis, checkMis]);

  // Save every few seconds while tapping, and when leaving.
  useEffect(() => {
    const flush = () => {
      if (!dirty.current) return;
      dirty.current = false;
      save(STATS_KEY, getStats());
      if (misRef.current) save(MIS_KEY, misRef.current);
    };
    const id = setInterval(flush, 3000);
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      clearInterval(id);
      flush();
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
    };
  }, [getStats]);

  const missionSnapshot = (): MissionView => {
    const m = getMis();
    const top = ctx.current.rank === 1;
    return {
      items: missionsFor(m.day).map((d) => ({ id: d.id, text: d.text, have: Math.min(d.have(m.counts, top), d.goal), goal: d.goal, done: m.done.includes(d.id) })),
      streak: m.streak,
      doneToday: m.lastFull === m.day,
    };
  };

  const toggleGear = useCallback((g: Gear) => {
    setGear((cur) => {
      const next = cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g];
      save(GEAR_KEY, next);
      return next;
    });
  }, []);

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  return {
    /** A copy of the stats, for showing (call from an event handler). */
    snapshot: () => structuredClone(getStats()),
    /** Today's missions (call from an event handler). */
    missionSnapshot,
    missionsDone,
    onPotong,
    unlockedCount,
    toast: toasts[0] ?? null,
    dismissToast,
    burst,
    gear,
    toggleGear,
    onHit,
    onShare,
  };
}
