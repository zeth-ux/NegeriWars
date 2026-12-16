"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { STATES } from "@/config/states";
import { crownTally, weekLabel, type Champion } from "@/lib/hist";
import { rallyPath } from "@/lib/rally";
import Countdown from "./Countdown";
import Flag from "./Flag";
import { CrownIcon } from "./Icons";
import Num from "./Num";

const nf = new Intl.NumberFormat("en-MY");
const noop = () => {};

/** Dewan Juara: crowns per state, then every past week's winner, newest first. */
export default function HallOfChampions() {
  const [list, setList] = useState<Champion[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/api/hist")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: { champions: Champion[] }) => setList(d.champions))
      .catch(() => setFailed(true));
  }, []);

  const tally = list ? crownTally(list) : [];
  const best = tally[0]?.crowns ?? 0;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pt-7 pb-10">
      <Link href="/" className="pixel-btn self-start px-4 py-2 text-[15px] font-bold [--btn:#f7e6c0] [--btn-d:#d9b97a]">
        ← Balik main
      </Link>
      <h1 className="title-pixel flex items-center gap-3 text-[40px] leading-none font-bold">
        Dewan Juara
      </h1>
      <p className="pixel-chip self-start text-[14px] font-bold">Negeri mana paling banyak mahkota?</p>

      {!list && !failed && <p className="pixel-panel p-5 text-[15px]">Tengah buka pintu dewan…</p>}
      {failed && <p className="pixel-panel p-5 text-[15px]">Alamak, tak dapat buka. Cuba refresh.</p>}

      {list && list.length === 0 && (
        <section className="pixel-panel flex flex-col items-start gap-3 p-5 text-[15px] leading-snug">
          <p>
            Dewan masih kosong. Juara pertama dapat tempat dia kat sini bila minggu ni habis, Isnin 12 pagi.
          </p>
          <Countdown onReset={noop} />
          <Link href="/" className="pixel-btn px-4 py-2 text-[16px] font-bold [--btn:#ffd23f] [--btn-d:#c98f17]">
            Jom rebut mahkota!
          </Link>
        </section>
      )}

      {tally.length > 0 && (
        <section className="pixel-panel flex flex-col gap-2 p-4" aria-labelledby="tally">
          <h2 id="tally" className="text-[20px] font-bold">
            Kiraan mahkota
          </h2>
          <ol className="flex flex-col gap-2">
            {tally.map((t, i) => (
              <li key={t.state} className="flex items-center gap-3">
                <span className="w-6 text-right">
                  <Num text={`${i + 1}`} bold />
                </span>
                <Flag code={t.state} width={36} className="pixel-ring" />
                <Link href={rallyPath(t.state)} className="min-w-0 flex-1 truncate text-[16px] font-bold">
                  {STATES[t.state].short}
                </Link>
                <span className="flex items-center gap-1" aria-label={`${t.crowns} mahkota`}>
                  {Array.from({ length: Math.min(t.crowns, 5) }, (_, k) => (
                    <CrownIcon key={k} size={16} color={t.crowns === best ? "#c98f17" : "#8a7a5a"} />
                  ))}
                  {t.crowns > 5 && <Num text={`x${t.crowns}`} />}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {list && list.length > 0 && (
        <section className="pixel-panel flex flex-col gap-1 p-4" aria-labelledby="weeks">
          <h2 id="weeks" className="text-[20px] font-bold">
            Juara tiap minggu
          </h2>
          <ul className="flex flex-col">
            {list.map((c, i) => (
              <li key={c.week} className="flex items-center gap-3 border-b-2 border-dashed border-ink/15 py-2 last:border-0">
                <Flag code={c.state} width={32} className="pixel-ring" />
                <div className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="flex items-center gap-1.5 text-[16px] font-bold">
                    {i === 0 && <CrownIcon size={14} color="#c98f17" />}
                    {STATES[c.state].name}
                  </span>
                  <span className="text-[12px] text-ink-soft">{weekLabel(c.week)}</span>
                </div>
                <span className="flex flex-col items-end leading-none">
                  <Num text={nf.format(c.total)} />
                  <span className="mt-1 text-[11px] text-ink-soft">tap</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
