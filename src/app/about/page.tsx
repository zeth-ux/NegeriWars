import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { STATES, type StateCode } from "@/config/states";

export const metadata: Metadata = { title: "Pasal Negeri Wars" };

// Keep in sync with public/flags/CREDITS.md.
const CREDITS: { code: StateCode; file: string; licence: "PD" | "CC BY-SA 3.0"; author: string }[] = [
  { code: "JHR", file: "Flag_of_Johor.svg", licence: "PD", author: "Mrmw, Mike Rohsopht" },
  { code: "KDH", file: "Flag_of_Kedah.svg", licence: "PD", author: "Bukhrin" },
  { code: "KTN", file: "Flag_of_Kelantan.svg", licence: "CC BY-SA 3.0", author: "Mysid" },
  { code: "MLK", file: "Flag_of_Malacca.svg", licence: "PD", author: "Mysid" },
  { code: "NSN", file: "Flag_of_Negeri_Sembilan.svg", licence: "PD", author: "Himasaram" },
  { code: "PHG", file: "Flag_of_Pahang.svg", licence: "PD", author: "Urm" },
  { code: "PRK", file: "Flag_of_Perak.svg", licence: "PD", author: "Urm" },
  { code: "PLS", file: "Flag_of_Perlis.svg", licence: "PD", author: "Urm" },
  { code: "PNG", file: "Flag_of_Penang_(Malaysia).svg", licence: "PD", author: "unknown" },
  { code: "SBH", file: "Flag_of_Sabah.svg", licence: "PD", author: "Mysid" },
  { code: "SWK", file: "Flag_of_Sarawak.svg", licence: "CC BY-SA 3.0", author: "Matthew A. Lockhart" },
  { code: "SGR", file: "Flag_of_Selangor.svg", licence: "CC BY-SA 3.0", author: "Mysid" },
  { code: "TRG", file: "Flag_of_Terengganu.svg", licence: "CC BY-SA 3.0", author: "Mysid" },
  { code: "KUL", file: "Flag_of_Kuala_Lumpur,_Malaysia.svg", licence: "PD", author: "Zscout370" },
  { code: "LBN", file: "Flag_of_Labuan.svg", licence: "PD", author: "Stefan Fussan" },
  { code: "PJY", file: "Flag_of_Putrajaya.svg", licence: "PD", author: "Wikimedia contributors" },
];

export default function About() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pt-7 pb-10">
      <Link href="/" className="pixel-btn self-start px-4 py-2 text-[15px] font-bold [--btn:#f7e6c0] [--btn-d:#d9b97a]">
        ← Balik main
      </Link>
      <h1 className="title-pixel text-[36px] leading-none font-bold">Pasal Negeri Wars</h1>

      <section className="pixel-panel flex flex-col gap-2 p-5 text-[15px] leading-relaxed">
        <h2 className="text-xl font-bold">Cara main</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Pilih negeri kau. Boleh tukar sekali je seminggu.</li>
          <li>Tekan kerbau! Setiap tap = 1 mata untuk negeri kau.</li>
          <li>Tali dalam gelanggang condong ke negeri yang paling kuat tarik: jumlah minggu ni + siapa tengah laju sekarang.</li>
          <li>Perang mingguan: reset tiap Isnin 12:00 pagi MYT.</li>
          <li>Ada had tap harian, supaya adil untuk semua.</li>
          <li>Share kad kau, ajak geng negeri kau tarik sama!</li>
        </ol>
        <h2 className="mt-2 text-xl font-bold">Privasi</h2>
        <p>Art pixel, kerbau, bunyi dan lagu &ldquo;Lagu Kampung&rdquo; semua dilukis/digubah sendiri untuk game ni (lagu asal, dimainkan terus oleh browser, bukan rakaman). Tak ada login. Kami simpan ID rawak dalam phone kau je, untuk had tap harian. IP disimpan dalam bentuk hash, bukan asal.</p>
      </section>

      <section className="pixel-panel flex flex-col gap-2 p-5 text-[15px] leading-relaxed">
        <h2 className="text-xl font-bold">Kredit peta</h2>
        <p>
          Bentuk sempadan negeri dalam paparan Peta dilukis semula jadi piksel daripada data{" "}
          <a className="underline" href="https://www.geoboundaries.org/" target="_blank" rel="noreferrer">
            geoBoundaries
          </a>
          , © OpenStreetMap contributors, di bawah{" "}
          <a className="underline" href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noreferrer">
            ODbL
          </a>
          . Borneo dilukis lebih kecil supaya muat skrin telefon.
        </p>
      </section>

      <section className="pixel-panel flex flex-col gap-2 p-5 text-[15px]">
        <h2 className="text-xl font-bold">Kredit bendera</h2>
        <p className="leading-relaxed">
          Semua bendera dari Wikimedia Commons. Yang bertanda CC BY-SA 3.0 dilesenkan di bawah{" "}
          <a className="font-semibold underline" href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">
            Creative Commons BY-SA 3.0
          </a>
          ; yang lain domain awam. Perubahan: viewBox ditambah supaya boleh skala.
        </p>
        <ul className="flex flex-col gap-1.5">
          {CREDITS.map((c) => (
            <li key={c.code} className="flex items-center gap-2.5">
              <Image src={`/flags/${c.code}.svg`} alt="" width={36} height={18} unoptimized className="pixelated shrink-0 shadow-[0_0_0_2px_#2b2233]" />
              <span className="min-w-0 flex-1">
                <a
                  className="font-semibold underline"
                  href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(c.file)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {STATES[c.code].name}
                </a>{" "}
                <span className="text-ink-soft">
                  · {c.author} · {c.licence === "PD" ? "Domain awam" : c.licence}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
