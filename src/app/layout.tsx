import type { Metadata, Viewport } from "next";
import { Inter, Rubik } from "next/font/google";
import Scene from "@/components/Scene";
import "./globals.css";

const rubik = Rubik({ variable: "--font-rubik", subsets: ["latin"], weight: ["600", "800", "900"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Negeri Wars: tekan untuk negeri kau",
  description: "Pilih negeri, tekan laju-laju, tengok negeri kau naik leaderboard. Reset tiap malam 12 MYT.",
};

export const viewport: Viewport = {
  themeColor: "#0B3F6B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ms" className={`${rubik.variable} ${inter.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <Scene />
        {children}
      </body>
    </html>
  );
}
