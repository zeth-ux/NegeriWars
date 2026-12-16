import type { Metadata, Viewport } from "next";
import { Pixelify_Sans } from "next/font/google";
import Scene from "@/components/Scene";
import "./globals.css";

const pixel = Pixelify_Sans({ variable: "--font-pixel", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "Negeri Wars: tarik tali untuk negeri kau",
  description: "Pilih negeri, tekan kerbau laju-laju, tarik tali ke arah negeri kau. Perang mingguan, reset tiap Isnin 12 pagi MYT.",
};

export const viewport: Viewport = {
  themeColor: "#3f86d8",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ms" className={`${pixel.variable} h-full`}>
      <body className="min-h-full font-sans">
        <Scene />
        {children}
      </body>
    </html>
  );
}
