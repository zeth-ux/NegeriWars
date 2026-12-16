"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { STATES, type StateCode } from "@/config/states";
import type { BoardResponse } from "@/lib/api";
import { rankBoard } from "@/lib/board";
import Flag from "./Flag";
import { CrownIcon, FlameIcon, InfoIcon, SoundOffIcon, SoundOnIcon } from "./Icons";
import { loadMusicOn, refreshMusic, saveMusicOn, setMusicLevel } from "@/lib/music";
import { loadSoundOn, saveSoundOn } from "@/lib/feedback";
import { KerbauPortrait } from "./Picker";
import Countdown from "./Countdown";
import Num from "./Num";

type Props = { mine: StateCode | null; rally?: StateCode; onStart: () => void };

const noop = () => {};

type Live = { total: number; leader: StateCode | null; crown: StateCode | null };

/** First screen: a few words, a live taste of the war, one big MULA button. */
export default function Landing({ mine, rally, onStart }: Props) {
  const [live, setLive] = useState<Live | null>(null);
  const [music, setMusic] = useState(() => loadMusicOn() && loadSoundOn());
  // Short screens (small phones, landscape) get a smaller kerbau so MULA! stays in view.
  const [short, setShort] = useState(() => window.innerHeight < 720);
  useEffect(() => {
    const on = () => setShort(window.innerHeight < 720);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  useEffect(() => {
    setMusicLevel(0.55); // starts on the first touch (browser rule)
  }, []);

  const toggleMusic = () => {
    const on = !music;
    setMusic(on);
    saveMusicOn(on);
    if (on) saveSoundOn(true);
    refreshMusic();
  };

  useEffect(() => {
    // One CDN-cached board read (no Redis hit for most visitors).
    let alive = true;
    fetch("/api/board")
      .then((r) => (r.ok ? (r.json() as Promise<BoardResponse>) : null))
      .then((d) => {
        if (!alive || !d) return;
        const rows = rankBoard(d.board);
        const total = rows.reduce((a, r) => a + r.total, 0);
        setLive({ total, leader: total > 0 ? rows[0].code : null, crown: d.crown?.state ?? null });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const colour = mine ? STATES[mine].colour : rally ? STATES[rally].colour : "#e8173f";
  const nf = new Intl.NumberFormat("en-MY");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-center [@media(max-height:720px)]:gap-2">
      <div className="flex w-full justify-between">
        <button
          onClick={toggleMusic}
          aria-label={music ? "Tutup muzik" : "Buka muzik"}
          aria-pressed={music}
          className="pixel-btn flex h-10 items-center gap-1.5 px-3 text-[13px] font-bold [--btn:#f7e6c0] [--btn-d:#d9b97a]"
        >
          {music ? <SoundOnIcon size={18} /> : <SoundOffIcon size={18} />}
          Muzik
        </button>
        <Link href="/about" aria-label="Pasal game ni" className="pixel-btn flex size-10 items-center justify-center [--btn:#f7e6c0] [--btn-d:#d9b97a]">
          <InfoIcon size={16} />
        </Link>
      </div>

      <h1 className="title-pixel text-[52px] leading-[0.9] font-bold [@media(max-height:720px)]:text-[40px]">
        NEGERI
        <br />
        WARS
      </h1>
      {rally ? (
        <p className="pixel-chip flex items-center gap-2 text-[15px] font-bold">
          <Flag code={rally} width={28} className="pixel-ring" />
          {mine && mine !== rally ? `Geng ${STATES[rally].short} ajak kau!` : `Geng ${STATES[rally].short} panggil kau!`}
        </p>
      ) : (
        <p className="pixel-chip text-[15px] font-bold">Tarik tali untuk negeri kau</p>
      )}

      <div className="mt-1">
        <KerbauPortrait colour={colour} scale={short ? 3 : 4} />
      </div>

      <section className="pixel-panel flex w-full flex-col gap-2 p-4 text-left text-[15px] leading-snug [@media(max-height:720px)]:gap-1.5 [@media(max-height:720px)]:p-3 [@media(max-height:720px)]:text-[14px]">
        <p>
          <b>1.</b> Pilih negeri kau.
        </p>
        <p>
          <b>2.</b> Tekan kerbau laju-laju. Setiap tap tarik tali ke arah negeri kau.
        </p>
        <p>
          <b>3.</b> Negeri paling banyak tap bila minggu habis dapat mahkota 👑
        </p>
      </section>

      <div className="flex w-full flex-wrap items-center justify-center gap-2 text-[13px]">
        {live && live.total > 0 && (
          <span className="pixel-chip flex items-center gap-1.5">
            <FlameIcon size={14} />
            <Num text={nf.format(live.total)} /> tap minggu ni
          </span>
        )}
        {live?.leader && (
          <span className="pixel-chip flex items-center gap-1.5">
            <Flag code={live.leader} width={20} />
            {STATES[live.leader].short} depan
          </span>
        )}
        {live?.crown && (
          <Link href="/juara" className="pixel-chip flex items-center gap-1.5 underline decoration-dotted underline-offset-2">
            <CrownIcon size={14} color="#c98f17" />
            Juara lepas: {STATES[live.crown].short}
          </Link>
        )}
        <Countdown onReset={noop} />
      </div>

      {/* Sticky: on a short screen the start button stays in view while the rest scrolls. */}
      <div className="sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-10 mt-auto w-full pt-1">
        <button
          onClick={onStart}
          className="pixel-btn anim-pulse w-full py-3 text-[30px] font-bold tracking-[2px] [--btn:#ffd23f] [--btn-d:#c98f17] [@media(max-height:720px)]:py-2 [@media(max-height:720px)]:text-[26px]"
        >
          {mine ? "SAMBUNG!" : "MULA!"}
        </button>
      </div>
      <p className="text-[12px] opacity-80">Tak payah daftar. Percuma. Reset tiap Isnin 12 pagi.</p>
    </main>
  );
}
