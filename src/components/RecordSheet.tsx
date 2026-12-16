"use client";

import { useState } from "react";
import { STATES, type StateCode } from "@/config/states";
import { BADGES, GEAR, type Gear, type Stats } from "@/lib/achievements";
import type { MissionView } from "@/hooks/useAchievements";
import { BadgeTile } from "./Badge";
import Num, { NumText } from "./Num";
import { KerbauPortrait } from "./Picker";

const nf = new Intl.NumberFormat("en-MY");

type Props = {
  stats: Stats;
  missions: MissionView;
  state: StateCode;
  gear: Gear[];
  onToggleGear: (g: Gear) => void;
  onClose: () => void;
};

/** "Rekod kau": lifetime numbers, every badge (locked ones show what to do), and kerbau gear. */
export default function RecordSheet({ stats, missions, state, gear, onToggleGear, onClose }: Props) {
  const [pick, setPick] = useState(BADGES.find((b) => !stats.unlocked[b.id])?.id ?? BADGES[0].id);
  const ctxLess = { rank: 0, mapShare: -1, hour: 12, msToReset: 1e9 };
  const picked = BADGES.find((b) => b.id === pick)!;
  const got = BADGES.filter((b) => stats.unlocked[b.id]).length;
  const [have, goal] = picked.progress(stats, ctxLess);

  return (
    <div className="fixed inset-0 z-20 flex items-end bg-[#2b2233]/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rec-title"
        className="pixel-panel anim-sheet mx-auto !mb-0 flex max-h-[90dvh] w-full max-w-md flex-col gap-3 overflow-y-auto px-4 pt-4 pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="rec-title" className="text-[24px] font-bold">
            Rekod kau
          </h2>
          <button autoFocus onClick={onClose} className="pixel-btn min-h-10 px-4 text-[15px] font-bold [--btn:#f7e6c0] [--btn-d:#d9b97a]">
            Tutup
          </button>
        </div>

        <section aria-labelledby="mis-title" className="flex flex-col gap-1.5">
          <h3 id="mis-title" className="flex items-baseline justify-between text-[17px] font-bold">
            Misi hari ni
            <span className="text-[13px] font-normal text-ink-soft">
              {missions.streak > 0 ? (
                <>
                  Streak <Num text={String(missions.streak)} /> hari 🔥
                </>
              ) : (
                "Siapkan semua untuk mula streak"
              )}
            </span>
          </h3>
          <ul className="flex flex-col gap-1.5">
            {missions.items.map((m) => (
              <li key={m.id} className={`paper flex items-center gap-2 px-2.5 py-1.5 shadow-[0_0_0_2px_#2b2233] ${m.done ? "opacity-80" : ""}`}>
                <span
                  aria-hidden
                  className={`flex size-5 shrink-0 items-center justify-center text-[13px] font-bold shadow-[0_0_0_2px_#2b2233] ${m.done ? "bg-[#6fbf4a] text-white" : "bg-white"}`}
                >
                  {m.done ? "✓" : ""}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className={`text-[13px] leading-tight ${m.done ? "line-through" : ""}`}>
                    <NumText text={m.text} />
                  </span>
                  {!m.done && m.goal > 1 && (
                    <span className="relative h-2 bg-parch-d shadow-[0_0_0_2px_#2b2233]">
                      <span className="absolute inset-y-0 left-0 bg-[#6fbf4a]" style={{ width: `${(m.have / m.goal) * 100}%` }} />
                    </span>
                  )}
                </span>
                {!m.done && m.goal > 1 && (
                  <span className="shrink-0 text-[11px]">
                    <Num text={`${nf.format(m.have)}/${nf.format(m.goal)}`} px={1} />
                  </span>
                )}
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-ink-soft">Misi baru tiap hari, 12 pagi MYT.</p>
        </section>

        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            ["Tap semua", nf.format(stats.taps)],
            ["Combo terbaik", nf.format(stats.bestCombo)],
            ["Hari main", nf.format(stats.days.length)],
          ].map(([k, v]) => (
            <div key={k} className="paper flex flex-col items-center gap-1.5 px-1 py-2 shadow-[0_0_0_2px_#2b2233]">
              <dt className="text-[11px] leading-none text-ink-soft">{k}</dt>
              <dd>
                <Num text={v} px={v.length > 6 ? 2 : 3} />
              </dd>
            </div>
          ))}
        </dl>

        <section aria-labelledby="badges-title" className="flex flex-col gap-2">
          <h3 id="badges-title" className="flex items-baseline justify-between text-[17px] font-bold">
            Lencana
            <span className="text-[13px] font-normal text-ink-soft">
              <Num text={`${got}`} /> / <Num text={`${BADGES.length}`} /> dapat
            </span>
          </h3>
          <ul className="grid grid-cols-5 gap-2.5">
            {BADGES.map((b) => (
              <li key={b.id}>
                <button
                  onClick={() => setPick(b.id)}
                  aria-pressed={pick === b.id}
                  aria-label={`${b.name}${stats.unlocked[b.id] ? " (dah dapat)" : ""}`}
                  className={`flex w-full justify-center p-1 ${pick === b.id ? "bg-lime/70 shadow-[0_0_0_2px_#2b2233]" : ""}`}
                >
                  <BadgeTile badge={b} on={!!stats.unlocked[b.id]} size={42} />
                </button>
              </li>
            ))}
          </ul>
          <div className="paper flex flex-col gap-1 px-3 py-2 shadow-[0_0_0_2px_#2b2233]" aria-live="polite">
            <b className="text-[16px]">
              {picked.name} {stats.unlocked[picked.id] ? <span className="text-[13px] font-normal text-green-800">✓ dah dapat</span> : null}
            </b>
            <span className="text-[13px] leading-snug">{picked.desc}</span>
            {picked.bar && !stats.unlocked[picked.id] && (
              <span className="mt-1 flex items-center gap-2">
                <span className="relative h-3 flex-1 bg-parch-d shadow-[0_0_0_2px_#2b2233]">
                  <span className="absolute inset-y-0 left-0 bg-[#6fbf4a]" style={{ width: `${Math.min(100, (have / goal) * 100)}%` }} />
                </span>
                <span className="text-[12px]">
                  <Num text={nf.format(Math.min(have, goal))} /> / <Num text={nf.format(goal)} />
                </span>
              </span>
            )}
          </div>
        </section>

        <section aria-labelledby="gear-title" className="flex flex-col gap-2">
          <h3 id="gear-title" className="text-[17px] font-bold">
            Gaya kerbau
          </h3>
          <div className="flex items-center gap-3">
            <div className="paper flex shrink-0 items-center justify-center p-1 shadow-[0_0_0_2px_#2b2233]">
              <KerbauPortrait colour={STATES[state].colour} scale={3} gear={gear} />
            </div>
            <ul className="flex flex-1 flex-col gap-1.5">
              {GEAR.map((g) => {
                const owned = !!stats.unlocked[g.badge];
                const on = gear.includes(g.id);
                return (
                  <li key={g.id}>
                    <button
                      disabled={!owned}
                      onClick={() => onToggleGear(g.id)}
                      aria-pressed={on}
                      className={`pixel-btn flex w-full flex-col items-start gap-0.5 px-2.5 py-1.5 text-left text-[13px] leading-tight disabled:opacity-60 ${on ? "[--btn:#e4f84a] [--btn-d:#a9bd1f]" : "[--btn:#f7e6c0] [--btn-d:#d9b97a]"}`}
                    >
                      <span className="font-bold">{g.name}</span>
                      <span className="text-[11px]">{owned ? (on ? "✓ Tengah pakai" : "Tekan untuk pakai") : `Dapat dari lencana ${BADGES.find((b) => b.id === g.badge)!.name}`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
        <p className="text-center text-[11px] text-ink-soft">Rekod ni disimpan dalam phone ni je.</p>
      </div>
    </div>
  );
}
