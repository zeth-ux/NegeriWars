import type { Metadata } from "next";
import HallOfChampions from "@/components/HallOfChampions";

export const metadata: Metadata = {
  title: "Dewan Juara · Negeri Wars",
  description: "Semua juara mingguan Negeri Wars, dan negeri mana paling banyak mahkota.",
  openGraph: { title: "Dewan Juara · Negeri Wars", description: "Negeri mana paling banyak mahkota?", url: "/juara", images: ["/og.png"] },
};

export default function Juara() {
  return <HallOfChampions />;
}
