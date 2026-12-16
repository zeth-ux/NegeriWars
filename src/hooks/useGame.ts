"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { StateCode } from "@/config/states";
import type { BoardResponse, Crown, TapResponse } from "@/lib/api";
import { emptyBoard, type Board } from "@/lib/board";
import { CLIENT_MAX_TAPS_PER_SEC, DEFAULT_CONFIG } from "@/lib/gameConfig";
import { mytWeek } from "@/lib/mytDay";
import { loadMine, loadPending, saveMine, savePending } from "@/lib/clientStore";
import { ensureHuman, humanCheckOn } from "@/lib/humanCheck";

export type Banner = "capped" | "paused" | "offline" | "not_configured" | "human" | null;

const IDLE_AFTER_MS = 60_000;
const IDLE_POLL_MS = 10_000;
const TICK_MS = 250;
const MAX_BACKOFF_MS = 30_000;

type Opts = {
  state: StateCode;
  /** Server refused a state switch; it tells us which state this device is really on this week. */
  onSwitchDenied: (serverState: StateCode | null) => void;
};

/**
 * Tap batching + board polling.
 * - Taps count locally at once; every flushMs (only if pending > 0) one POST /api/tap.
 * - Tap responses carry the board, so tapping clients don't poll.
 * - Watchers poll /api/board every pollMs while visible, slower when idle, never while hidden.
 */
export function useGame({ state, onSwitchDenied }: Opts) {
  const [week, setWeek] = useState(() => mytWeek());
  const [boards, setBoards] = useState<{ board: Board; prev: Board | null; at: number }>(() => ({ board: emptyBoard(), prev: null, at: 0 }));
  const board = boards.board;
  const prevBoard = boards.prev;
  const boardAt = boards.at;
  const [hasBoard, setHasBoard] = useState(false);
  const [myConfirmed, setMyConfirmed] = useState(() => loadMine(mytWeek(), state));
  const [unsent, setUnsent] = useState(() => loadPending(mytWeek(), state)); // pending + in flight, for display
  const [banner, setBanner] = useState<Banner>(null);
  const [crown, setCrown] = useState<Crown>(null);

  const r = useRef({
    pending: loadPending(mytWeek(), state),
    inflight: 0,
    week: mytWeek(),
    flushMs: DEFAULT_CONFIG.flushMs,
    pollMs: DEFAULT_CONFIG.pollMs,
    // Follows the server, so slower presets (bigger batches) don't cap fast tappers.
    maxPerBatch: DEFAULT_CONFIG.maxPerBatch,
    lastFlush: 0,
    lastBoard: 0,
    lastTap: 0, // set on mount
    polling: false,
    backoff: 0,
    retryAt: 0,
    tapWindowStart: 0,
    tapWindowCount: 0,
    blocked: null as Banner,
    checking: false, // Turnstile running; taps keep counting locally meanwhile
    onSwitchDenied,
  });

  useEffect(() => {
    r.current.onSwitchDenied = onSwitchDenied;
  }, [onSwitchDenied]);

  useEffect(() => {
    r.current.lastTap = Date.now(); // poll at full speed for the first minute
  }, []);

  // Bot check once per session, started early so the first flush rarely waits.
  const runCheck = useCallback((force: boolean) => {
    const s = r.current;
    if (s.checking) return;
    s.checking = true;
    ensureHuman(force)
      .then(() => {
        s.retryAt = 0;
        setBanner((b) => (b === "human" ? s.blocked : b));
      })
      .catch(() => {
        s.retryAt = Date.now() + 10_000;
        setBanner("human");
      })
      .finally(() => {
        s.checking = false;
      });
  }, []);

  useEffect(() => {
    runCheck(false);
  }, [runCheck]);

  const syncUnsent = useCallback(() => {
    const s = r.current;
    setUnsent(s.pending + s.inflight);
    savePending(s.week, state, s.pending + s.inflight);
  }, [state]);

  const applyBoard = useCallback((next: Board, nextWeek: string) => {
    const s = r.current;
    s.lastBoard = Date.now();
    setHasBoard(true);
    if (nextWeek !== s.week) {
      // Monday 00:00 MYT passed: new war.
      s.week = nextWeek;
      s.pending = 0;
      setWeek(nextWeek);
      setMyConfirmed(0);
      setBoards({ board: next, prev: null, at: Date.now() });
      if (s.blocked === "capped") {
        s.blocked = null;
        setBanner(null);
      }
      return;
    }
    setBoards((cur) => ({ board: next, prev: cur.board, at: Date.now() }));
  }, []);

  const netFail = useCallback((notConfigured = false) => {
    const s = r.current;
    s.backoff = Math.min(MAX_BACKOFF_MS, s.backoff ? s.backoff * 2 : 2000);
    s.retryAt = Date.now() + s.backoff;
    setBanner(notConfigured ? "not_configured" : "offline");
  }, []);

  const netOk = useCallback(() => {
    const s = r.current;
    if (s.backoff) {
      s.backoff = 0;
      s.retryAt = 0;
    }
    setBanner((b) => (b === "offline" || b === "not_configured" ? s.blocked : b));
  }, []);

  const flush = useCallback(
    async (keepalive = false) => {
      const s = r.current;
      if (s.inflight > 0 || s.pending <= 0 || s.checking) return;
      const n = Math.min(s.pending, s.maxPerBatch);
      s.pending -= n;
      s.inflight = n;
      s.lastFlush = Date.now();
      let res: Response;
      try {
        res = await fetch("/api/tap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ state, n, seq: s.lastFlush }),
          keepalive,
        });
      } catch {
        s.pending += n;
        s.inflight = 0;
        syncUnsent();
        netFail();
        return;
      }
      if (res.status === 401 && humanCheckOn) {
        // Session missing/expired: check again, then the taps go out on the next flush.
        s.pending += n;
        s.inflight = 0;
        syncUnsent();
        runCheck(true);
        return;
      }
      if (!res.ok) {
        s.pending += n;
        s.inflight = 0;
        syncUnsent();
        netFail(res.status === 503 || res.status === 401);
        return;
      }
      const data = (await res.json()) as TapResponse;
      s.inflight = 0;
      s.flushMs = data.flushMs;
      s.pollMs = data.pollMs;
      s.maxPerBatch = data.maxPerBatch;
      netOk();
      switch (data.status) {
        case "ok":
          // Anything over the batch clamp is dropped, not retried.
          s.blocked = null;
          setBanner(null);
          setMyConfirmed(data.myWeek);
          saveMine(data.week, state, data.myWeek);
          break;
        case "slow":
          s.pending += n; // try again next flush
          break;
        case "capped":
          s.pending = 0;
          s.blocked = "capped";
          setBanner("capped");
          setMyConfirmed(data.myWeek);
          break;
        case "paused":
          s.pending = 0;
          s.blocked = "paused";
          setBanner("paused");
          break;
        case "switch_denied":
          s.pending = 0;
          s.onSwitchDenied(data.myState);
          break;
      }
      syncUnsent();
      applyBoard(data.board, data.week);
    },
    [state, applyBoard, netFail, netOk, syncUnsent, runCheck],
  );

  const poll = useCallback(async () => {
    const s = r.current;
    if (s.polling) return;
    s.polling = true;
    try {
      const res = await fetch("/api/board");
      if (!res.ok) {
        netFail(res.status === 503);
        return;
      }
      const data = (await res.json()) as BoardResponse;
      s.pollMs = data.pollMs;
      netOk();
      if (data.paused && s.blocked !== "paused") {
        s.blocked = "paused";
        setBanner("paused");
      } else if (!data.paused && s.blocked === "paused") {
        s.blocked = null;
        setBanner(null);
      }
      setCrown(data.crown ?? null);
      applyBoard(data.board, data.week);
    } catch {
      netFail();
    } finally {
      s.polling = false;
    }
  }, [applyBoard, netFail, netOk]);

  // One scheduler loop for flushing and polling.
  useEffect(() => {
    const id = setInterval(() => {
      const s = r.current;
      const now = Date.now();
      if (now < s.retryAt) return;
      const visible = document.visibilityState === "visible";
      if (s.pending > 0 && now - s.lastFlush >= s.flushMs) {
        void flush();
        return;
      }
      if (!visible || s.inflight > 0) return;
      const every = now - s.lastTap > IDLE_AFTER_MS ? IDLE_POLL_MS : s.pollMs;
      if (now - s.lastBoard >= every) void poll();
    }, TICK_MS);
    return () => clearInterval(id);
  }, [flush, poll]);

  // Flush when the tab hides or the page goes away.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush(true);
    };
    const onPageHide = () => void flush(true);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [flush]);

  const tap = useCallback(() => {
    const s = r.current;
    if (s.blocked) return false;
    const now = Date.now();
    if (now - s.tapWindowStart >= 1000) {
      s.tapWindowStart = now;
      s.tapWindowCount = 0;
    }
    if (s.tapWindowCount >= CLIENT_MAX_TAPS_PER_SEC) return false;
    s.tapWindowCount++;
    s.lastTap = now;
    s.pending++;
    syncUnsent();
    return true;
  }, [syncUnsent]);

  /** Send what's pending right now (used before switching state). */
  const flushNow = useCallback(() => flush(), [flush]);

  /** Force a board refresh (e.g. countdown hit zero). */
  const refresh = useCallback(() => {
    r.current.lastBoard = 0;
  }, []);

  // Optimistic view: own state's total and own count include taps not yet confirmed.
  const shownBoard: Board = { ...board, [state]: (board[state] ?? 0) + unsent };

  return {
    week,
    board: shownBoard,
    serverBoard: board,
    prevBoard,
    /** When serverBoard arrived (ms). */
    boardAt,
    hasBoard,
    crown,
    myWeek: myConfirmed + unsent,
    myConfirmed,
    banner,
    tap,
    flushNow,
    refresh,
  };
}
