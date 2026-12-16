"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STATES, type StateCode } from "@/config/states";
import { gapAbove, rankBoard, type Board } from "@/lib/board";
import { fanfare, loadSoundOn, saveSoundOn } from "@/lib/feedback";
import { shareCard, sharePotong } from "@/lib/shareCard";
import { potong, potongLine } from "@/lib/potong";
import PotongPopup, { type Moment } from "./PotongPopup";
import RallySheet from "./RallySheet";
import LiveChip from "./LiveChip";
import { newsFor, pushNews, type News, type Snap } from "@/lib/ticker";
import { useGame, type Banner } from "@/hooks/useGame";
import Countdown from "./Countdown";
import Flag from "./Flag";
import { InfoIcon, ListIcon, MapIcon, RopeIcon, ShareIcon, SoundOffIcon, SoundOnIcon, SwapIcon, TrophyIcon, WifiOffIcon } from "./Icons";
import Kerbau from "./Kerbau";
import { FullBoardSheet } from "./Leaderboard";
import TugRing from "./TugRing";
import { refreshMusic, setMusicLevel } from "@/lib/music";
import MapView from "./MapView";
import type { TerritoryMode } from "@/lib/territory";
import Num from "./Num";
import { useAchievements, type MissionView } from "@/hooks/useAchievements";
import type { Stats } from "@/lib/achievements";
import Fireworks from "./Fireworks";
import AchievementToast from "./AchievementToast";
import RecordSheet from "./RecordSheet";

const nf = new Intl.NumberFormat("en-MY");

const BANNER_COPY: Record<Exclude<Banner, null>, string> = {
  capped: "Kerbau penat! Had tap hari ni dah habis. Sambung esok!",
  paused: "Jap, server tengah rehat. Kejap lagi sambung.",
  offline: "Line lemah… tap kau disimpan, nanti hantar.",
  not_configured: "Server belum siap. Tap kau disimpan dulu.",
  human: "Check manusia tak lepas. Tap kau disimpan, cuba lagi jap.",
};

type Props = {
  state: StateCode;
  notice: string | null;
  onDismissNotice: () => void;
  onSwitch: () => void;
  onSwitchDenied: (serverState: StateCode | null) => void;
};

/** Who passed us between the last two server boards, if anyone. */
type View = "tali" | "peta";

function loadPref<T extends string>(key: string, ok: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key) as T | null;
    return v && ok.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

function savePref(key: string, v: string) {
  try {
    localStorage.setItem(key, v);
  } catch {}
}

/** Phone on its side (or a short, wide window): ring/map left, controls right. */
const isLandscape = () => window.innerWidth > window.innerHeight && window.innerHeight < 560;

/** Height of the ring's caption row (lean + crown chips) under the ring. */
const RING_CAPTION = 46;
const KERBAU_H = (k: number) => 32 * k + 6; // sprite + ground shadow

/**
 * The ring's flags sit just outside the ring itself (TugRing puts them at 0.34·size + 30 px
 * from the centre), so a small ring spills past its own box. This is how far, per side.
 */
const ringSpill = (r: number) => Math.max(0, Math.ceil(46 - 0.16 * r));
/** Height the ring really takes: spill above (plus room for the crown) and below. */
const ringBox = (r: number) => r + 2 * ringSpill(r) + 10;

/** Biggest ring that fits w x h (flags included), between 150 and max. */
function fitRing(w: number, h: number, max: number): number {
  for (let r = Math.floor(Math.min(max, w - 16)); r > 150; r--) if (ringBox(r) <= h && r + 2 * ringSpill(r) <= w - 4) return r;
  return 150;
}

/**
 * Biggest ring and kerbau that fit the measured stage together: bigger kerbau first,
 * shrinking it before the ring gets too small to read.
 */
function fitTali(w: number, h: number, maxRing: number): { ring: number; k: number } {
  for (const k of [6, 5, 4, 3]) {
    const ring = fitRing(w, h - KERBAU_H(k) - RING_CAPTION - 8, maxRing);
    if (ring >= 230 || k === 3) return { ring, k };
  }
  return { ring: 150, k: 3 };
}

/** Watches an element's content size. */
function useBox(deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.floor(entry.contentRect.width);
      const h = Math.floor(entry.contentRect.height);
      setBox((b) => (b && b.w === w && b.h === h ? b : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return [ref, box] as const;
}

export default function Arena({ state, notice, onDismissNotice, onSwitch, onSwitchDenied }: Props) {
  const me = STATES[state];
  const game = useGame({ state, onSwitchDenied });
  const [sheet, setSheet] = useState(false);
  const [sound, setSound] = useState(loadSoundOn);
  const [view, setView] = useState<View>(() => loadPref<View>("nw.view", ["tali", "peta"], "tali"));
  const [mapMode, setMapMode] = useState<TerritoryMode>(() => loadPref<TerritoryMode>("nw.mapMode", ["total", "capita"], "total"));
  // Layout follows the screen live (rotation, split screen, address bar), not just the first size.
  const [land, setLand] = useState(isLandscape);
  useEffect(() => {
    const on = () => setLand(isLandscape());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  // The stage is whatever space is left between the top bits and the bottom panel.
  const [stageRef, stage] = useBox([view, land]);
  // Landscape: the kerbau gets its own slot in the right column.
  const [slotRef, slot] = useBox([land]);

  const pickView = (v: View) => {
    setView(v);
    savePref("nw.view", v);
  };
  const flipMapMode = () => {
    const next = mapMode === "total" ? "capita" : "total";
    setMapMode(next);
    savePref("nw.mapMode", next);
  };
  const [sharing, setSharing] = useState<string | null>(null);

  const rows = useMemo(() => rankBoard(game.board), [game.board]);
  const prevRanks = useMemo(() => {
    if (!game.prevBoard) return null;
    return Object.fromEntries(rankBoard(game.prevBoard).map((r) => [r.code, r.rank])) as Record<StateCode, number>;
  }, [game.prevBoard]);
  const myRow = rows.find((r) => r.code === state)!;
  const gap = gapAbove(rows, state);
  // Potong! moments, worked out while rendering each new server board (no extra effect pass).
  // At most one every 8 board updates (~25 s), so a seesaw battle doesn't spam.
  const [pt, setPt] = useState<{ seen: Board; updates: number; lastAt: number; nextId: number; moment: Moment | null }>(() => ({
    seen: game.serverBoard,
    updates: 0,
    lastAt: -99,
    nextId: 1,
    moment: null,
  }));
  if (pt.seen !== game.serverBoard) {
    const ev = potong(game.prevBoard, game.serverBoard, state);
    const updates = pt.updates + 1;
    if (ev && updates - pt.lastAt >= 8) {
      const rank = rankBoard(game.serverBoard).find((r) => r.code === state)?.rank ?? 0;
      setPt({ seen: game.serverBoard, updates, lastAt: updates, nextId: pt.nextId + 1, moment: { ...ev, id: pt.nextId, rank } });
    } else {
      setPt({ ...pt, seen: game.serverBoard, updates });
    }
  }
  const moment = pt.moment;

  // Live ticker news, from the same board updates. Keeps ~2 minutes of boards for the speed check.
  const [tk, setTk] = useState<{ seen: Board; history: Snap[]; queue: News[] }>(() => ({ seen: game.serverBoard, history: [], queue: [] }));
  if (tk.seen !== game.serverBoard) {
    const t = game.boardAt;
    const fresh = newsFor(tk.history, game.prevBoard, game.serverBoard, state, t);
    const history = [...tk.history.filter((h) => t - h.t <= 150_000), { t, board: game.serverBoard }];
    setTk({ seen: game.serverBoard, history, queue: pushNews(tk.queue, fresh, t) });
  }
  const dismissMoment = useCallback(() => setPt((p) => ({ ...p, moment: null })), []);
  const potongBurst = useMemo(
    () => (moment?.kind === "gain" ? { id: 10_000 + moment.id, colours: [STATES[state].colour, "#ffd23f", "#ffffff"], big: false } : null),
    [moment, state],
  );
  useEffect(() => {
    if (moment?.kind === "gain" && sound) fanfare(false);
  }, [moment, sound]);
  const disabled = game.banner === "capped" || game.banner === "paused";
  const ach = useAchievements({ state, board: game.serverBoard, week: game.week, rank: myRow.total > 0 ? myRow.rank : 0, sound });
  const { onHit: achHit, onPotong } = ach;
  const onMapHit = useCallback((combo: number) => achHit(combo, true), [achHit]);
  useEffect(() => {
    if (moment?.kind === "gain") onPotong();
  }, [moment, onPotong]);
  const [misView, setMisView] = useState<MissionView | null>(null);
  const [rec, setRec] = useState<Stats | null>(null);

  const toggleSound = () => {
    const on = !sound;
    setSound(on);
    saveSoundOn(on);
    refreshMusic();
  };

  useEffect(() => {
    setMusicLevel(0.16); // quiet under the taps
  }, []);
  const switchState = async () => {
    await game.flushNow();
    onSwitch();
  };
  const [rally, setRally] = useState(false);
  const sharePotongCard = async () => {
    if (!moment) return;
    const { other, rank } = moment;
    dismissMoment();
    setSharing("Tengah lukis kad…");
    try {
      const line = potongLine(STATES[state].short, STATES[other].short, rank);
      const res = await sharePotong({ state, other, rank }, line);
      setSharing(res === "downloaded" ? "Kad dah download. Post kat story!" : null);
      ach.onShare();
    } catch {
      setSharing("Alamak, tak jadi. Cuba lagi.");
    }
    setTimeout(() => setSharing(null), 2500);
  };
  const share = async () => {
    setRally(false);
    setSharing("Tengah lukis kad…");
    try {
      const res = await shareCard({ state, myWeek: game.myWeek, rank: myRow.total > 0 ? myRow.rank : 0 });
      setSharing(res === "downloaded" ? "Kad dah download. Post kat story!" : null);
      ach.onShare();
    } catch {
      setSharing("Alamak, tak jadi. Cuba lagi.");
    }
    setTimeout(() => setSharing(null), 2500);
  };

  let status: React.ReactNode;
  if (!game.hasBoard) status = <>Tengah sambung ke server…</>;
  else if (myRow.total === 0) status = <>Belum ada tap untuk {me.short}. Jadi yang pertama!</>;
  else if (!gap) status = <><b>{me.short} #1</b> minggu ni! Pertahankan!</>;
  else
    status = (
      <>
        <b>
          {me.short} <Num text={`#${myRow.rank}`} bold />
        </b>{" "}
        · <Num text={nf.format(gap.gap)} /> lagi potong {STATES[gap.above].short}
      </>
    );

  const kerbau = (k: number, onHit: (combo: number) => void) => (
    <Kerbau me={me} disabled={disabled} sound={sound} onTap={game.tap} onHit={onHit} gear={ach.gear} scale={k} />
  );
  const maxRing = stage && stage.w >= 500 ? 440 : 340;
  const tali = stage ? (land ? { ring: fitRing(stage.w, stage.h - RING_CAPTION - 8, 440), k: 0 } : fitTali(stage.w, stage.h, maxRing)) : null;
  const ring = tali && (
    <div style={{ width: tali.ring, paddingTop: ringSpill(tali.ring) + 10, paddingBottom: ringSpill(tali.ring) }}>
      <TugRing board={game.board} mine={state} size={tali.ring} crown={game.crown} />
    </div>
  );
  const mapStage = (floatKerbau: boolean) => (
    <div ref={stageRef} className={`pixel-ring relative min-h-0 overflow-hidden ${land ? "" : "-mx-3 flex-1"}`}>
      {stage && <MapView board={game.board} mine={state} width={stage.w} height={stage.h} mode={mapMode} crown={game.crown} />}
      <button
        onClick={flipMapMode}
        aria-label={mapMode === "total" ? "Kira ikut jumlah tap. Tekan untuk ikut per kepala" : "Kira ikut tap per kepala. Tekan untuk ikut jumlah"}
        className="pixel-btn absolute top-2 left-2 z-[5] flex h-9 items-center px-2 text-[12px] leading-tight font-bold [--btn:#8fd3ff] [--btn-d:#4f9fcf]"
      >
        {mapMode === "total" ? "Ikut: Jumlah" : "Ikut: Per kepala"}
      </button>
      {floatKerbau && stage && <div className="absolute right-1 bottom-1 z-[6]">{kerbau(stage.h < 360 ? 3 : stage.w >= 380 ? 5 : 4, onMapHit)}</div>}
    </div>
  );
  // Landscape kerbau: as big as its slot allows.
  const slotK = slot ? Math.max(2, Math.min(6, Math.floor((slot.h - 6) / 32), Math.floor(slot.w / 32))) : 3;
  const pad = "pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]";

  return (
    <>
      {land ? (
        <main
          className={`grid h-screen h-dvh grid-cols-[minmax(0,1fr)_minmax(290px,340px)] gap-3 overflow-hidden pr-[max(0.75rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))] ${pad}`}
        >
          {view === "tali" ? (
            <div ref={stageRef} className="flex min-h-0 items-center justify-center">
              {ring}
            </div>
          ) : (
            mapStage(false)
          )}
          <div className="flex min-h-0 flex-col gap-2">
            <header className="flex items-start justify-between gap-2">
              <h1 className="title-pixel shrink-0 text-[22px] leading-[0.85] font-bold tracking-wide min-[360px]:text-[26px]">
                NEGERI
                <br />
                WARS
              </h1>
              <div className="flex min-w-0 items-center gap-1 min-[360px]:gap-1.5">
                <Countdown onReset={game.refresh} />
                <button onClick={toggleSound} aria-label={sound ? "Tutup bunyi" : "Buka bunyi"} aria-pressed={sound} className="pixel-btn flex size-10 shrink-0 items-center justify-center [--btn:#f7e6c0] [--btn-d:#d9b97a]">
                  {sound ? <SoundOnIcon size={20} /> : <SoundOffIcon size={20} />}
                </button>
                <Link href="/about" aria-label="Pasal game ni" className="pixel-btn flex size-10 shrink-0 items-center justify-center [--btn:#f7e6c0] [--btn-d:#d9b97a]">
                  <InfoIcon size={16} />
                </Link>
              </div>
            </header>

            {notice && (
              <button onClick={onDismissNotice} className="pixel-chip text-left text-sm">
                {notice} <span className="opacity-60">✕</span>
              </button>
            )}
            {game.banner && (
              <p role="status" className="pixel-chip flex items-center gap-2 text-sm">
                {(game.banner === "offline" || game.banner === "not_configured") && <WifiOffIcon size={16} />}
                {BANNER_COPY[game.banner]}
              </p>
            )}

            <LiveChip status={status} news={tk.queue} />

            <div className="mx-auto flex gap-1.5" role="tablist" aria-label="Pilih paparan">
              {(["tali", "peta"] as const).map((v) => (
                <button
                  key={v}
                  role="tab"
                  aria-selected={view === v}
                  onClick={() => pickView(v)}
                  className={`pixel-btn flex h-10 items-center px-3 text-[14px] font-bold ${view === v ? "[--btn:#ffd23f] [--btn-d:#c98f17]" : "[--btn:#f7e6c0] [--btn-d:#d9b97a]"}`}
                >
                  <span className="flex items-center gap-1.5">
                    {v === "tali" ? <RopeIcon size={14} /> : <MapIcon size={16} />}
                    {v === "tali" ? "Tarik Tali" : "Rebut Tanah"}
                  </span>
                </button>
              ))}
            </div>

            <div ref={slotRef} className="flex min-h-0 flex-1 items-end justify-center overflow-hidden">
              {kerbau(slotK, view === "peta" ? onMapHit : ach.onHit)}
            </div>
            <section className="pixel-panel flex shrink-0 items-center gap-2 px-3 py-3 min-[360px]:px-4">
              <button
                onClick={() => {
                  setMisView(ach.missionSnapshot());
                  setRec(ach.snapshot());
                }}
                aria-label="Rekod dan lencana kau"
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                <span className="relative">
                  <Flag code={state} width={34} className="pixel-ring" />
                  <span
                    className={`absolute -top-3 -left-2 flex items-center px-1 py-0.5 text-[10px] leading-none shadow-[0_0_0_2px_#2b2233] ${ach.missionsDone >= 3 ? "bg-[#6fbf4a]" : "bg-lime"}`}
                    aria-label={`Misi hari ni: ${ach.missionsDone} daripada 3`}
                  >
                    <Num text={`${ach.missionsDone}/3`} px={1} />
                  </span>
                  <span className="absolute -right-2 -bottom-3 flex items-center gap-0.5 bg-gold px-1 py-0.5 text-[10px] leading-none shadow-[0_0_0_2px_#2b2233]">
                    <TrophyIcon size={9} />
                    <Num text={String(ach.unlockedCount)} px={1} />
                  </span>
                </span>
                <div className="flex min-w-0 flex-1 flex-col leading-none">
                  <span className="text-[11px] whitespace-nowrap text-ink-soft min-[360px]:text-[12px]">Tap kau minggu ni</span>
                  <span className="mt-1 flex">
                    <Num text={nf.format(game.myWeek)} px={game.myWeek >= 100_000 ? 2 : 3} />
                  </span>
                  <span className="sr-only" aria-live="polite">
                    {nf.format(game.myConfirmed)} tap untuk {me.name}
                  </span>
                </div>
              </button>
              <button onClick={() => setRally(true)} aria-label="Panggil geng" className="pixel-btn flex size-10 shrink-0 items-center justify-center min-[360px]:size-11 [--btn:#ffd23f] [--btn-d:#c98f17]">
                <ShareIcon size={18} />
              </button>
              <button onClick={() => setSheet(true)} aria-label="Papan markah" className="pixel-btn flex size-10 shrink-0 items-center justify-center min-[360px]:size-11 [--btn:#8fd3ff] [--btn-d:#4f9fcf]">
                <ListIcon size={18} />
              </button>
              <button onClick={switchState} aria-label="Tukar negeri" className="pixel-btn flex size-10 shrink-0 items-center justify-center min-[360px]:size-11 [--btn:#f7e6c0] [--btn-d:#d9b97a]">
                <SwapIcon size={18} />
              </button>
            </section>
          </div>
        </main>
      ) : (
        <main className={`mx-auto flex h-screen h-dvh max-w-md flex-col gap-2 overflow-hidden px-3 md:max-w-xl ${pad}`}>
          <header className="flex items-start justify-between gap-2">
            <h1 className="title-pixel shrink-0 text-[22px] leading-[0.85] font-bold tracking-wide min-[360px]:text-[26px]">
              NEGERI
              <br />
              WARS
            </h1>
            <div className="flex min-w-0 items-center gap-1 min-[360px]:gap-1.5">
              <Countdown onReset={game.refresh} />
              <button onClick={toggleSound} aria-label={sound ? "Tutup bunyi" : "Buka bunyi"} aria-pressed={sound} className="pixel-btn flex size-10 shrink-0 items-center justify-center [--btn:#f7e6c0] [--btn-d:#d9b97a]">
                {sound ? <SoundOnIcon size={20} /> : <SoundOffIcon size={20} />}
              </button>
              <Link href="/about" aria-label="Pasal game ni" className="pixel-btn flex size-10 shrink-0 items-center justify-center [--btn:#f7e6c0] [--btn-d:#d9b97a]">
                <InfoIcon size={16} />
              </Link>
            </div>
          </header>

          {notice && (
            <button onClick={onDismissNotice} className="pixel-chip text-left text-sm">
              {notice} <span className="opacity-60">✕</span>
            </button>
          )}
          {game.banner && (
            <p role="status" className="pixel-chip flex items-center gap-2 text-sm">
              {(game.banner === "offline" || game.banner === "not_configured") && <WifiOffIcon size={16} />}
              {BANNER_COPY[game.banner]}
            </p>
          )}

          <LiveChip status={status} news={tk.queue} />

          <div className="mx-auto flex gap-1.5" role="tablist" aria-label="Pilih paparan">
            {(["tali", "peta"] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => pickView(v)}
                className={`pixel-btn flex h-10 items-center px-3 text-[14px] font-bold ${view === v ? "[--btn:#ffd23f] [--btn-d:#c98f17]" : "[--btn:#f7e6c0] [--btn-d:#d9b97a]"}`}
              >
                <span className="flex items-center gap-1.5">
                  {v === "tali" ? <RopeIcon size={14} /> : <MapIcon size={16} />}
                  {v === "tali" ? "Tarik Tali" : "Rebut Tanah"}
                </span>
              </button>
            ))}
          </div>


          {view === "tali" ? (
            <div ref={stageRef} className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
              {ring}
              {tali && kerbau(tali.k, ach.onHit)}
            </div>
          ) : (
            mapStage(true)
          )}

          <section className="pixel-panel flex shrink-0 items-center gap-2 px-3 py-3 min-[360px]:px-4">
            <button
              onClick={() => {
                setMisView(ach.missionSnapshot());
                setRec(ach.snapshot());
              }}
              aria-label="Rekod dan lencana kau"
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
            >
              <span className="relative">
                <Flag code={state} width={34} className="pixel-ring" />
                <span
                  className={`absolute -top-3 -left-2 flex items-center px-1 py-0.5 text-[10px] leading-none shadow-[0_0_0_2px_#2b2233] ${ach.missionsDone >= 3 ? "bg-[#6fbf4a]" : "bg-lime"}`}
                  aria-label={`Misi hari ni: ${ach.missionsDone} daripada 3`}
                >
                  <Num text={`${ach.missionsDone}/3`} px={1} />
                </span>
                <span className="absolute -right-2 -bottom-3 flex items-center gap-0.5 bg-gold px-1 py-0.5 text-[10px] leading-none shadow-[0_0_0_2px_#2b2233]">
                  <TrophyIcon size={9} />
                  <Num text={String(ach.unlockedCount)} px={1} />
                </span>
              </span>
              <div className="flex min-w-0 flex-1 flex-col leading-none">
                <span className="text-[11px] whitespace-nowrap text-ink-soft min-[360px]:text-[12px]">Tap kau minggu ni</span>
                <span className="mt-1 flex">
                  <Num text={nf.format(game.myWeek)} px={game.myWeek >= 100_000 ? 2 : 3} />
                </span>
                <span className="sr-only" aria-live="polite">
                  {nf.format(game.myConfirmed)} tap untuk {me.name}
                </span>
              </div>
            </button>
            <button onClick={() => setRally(true)} aria-label="Panggil geng" className="pixel-btn flex size-10 shrink-0 items-center justify-center min-[360px]:size-11 [--btn:#ffd23f] [--btn-d:#c98f17]">
              <ShareIcon size={18} />
            </button>
            <button onClick={() => setSheet(true)} aria-label="Papan markah" className="pixel-btn flex size-10 shrink-0 items-center justify-center min-[360px]:size-11 [--btn:#8fd3ff] [--btn-d:#4f9fcf]">
              <ListIcon size={18} />
            </button>
            <button onClick={switchState} aria-label="Tukar negeri" className="pixel-btn flex size-10 shrink-0 items-center justify-center min-[360px]:size-11 [--btn:#f7e6c0] [--btn-d:#d9b97a]">
              <SwapIcon size={18} />
            </button>
          </section>
        </main>
      )}

      {sharing && (
        <p role="status" className="pixel-chip fixed bottom-24 left-1/2 z-30 -translate-x-1/2 text-sm">
          {sharing}
        </p>
      )}
      <Fireworks burst={ach.burst} />
      <Fireworks burst={potongBurst} />
      {moment && !ach.toast && (
        <PotongPopup
          moment={moment}
          state={state}
          onShare={sharePotongCard}
          onRally={() => {
            dismissMoment();
            setRally(true);
          }}
          onDone={dismissMoment}
        />
      )}
      <AchievementToast toast={ach.toast} onDone={ach.dismissToast} />
      {rec && misView && <RecordSheet stats={rec} missions={misView} state={state} gear={ach.gear} onToggleGear={ach.toggleGear} onClose={() => setRec(null)} />}
      {sheet && <FullBoardSheet rows={rows} mine={state} prevRanks={prevRanks} onClose={() => setSheet(false)} />}
      {rally && <RallySheet state={state} rows={rows} onCard={share} onShared={ach.onShare} onClose={() => setRally(false)} />}
    </>
  );
}
