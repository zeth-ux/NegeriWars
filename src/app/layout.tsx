import type { Metadata, Viewport } from "next";
import { Pixelify_Sans } from "next/font/google";
import Scene from "@/components/Scene";
import "./globals.css";

const pixel = Pixelify_Sans({ variable: "--font-pixel", subsets: ["latin"], weight: ["400", "700"] });

const TITLE = "Negeri Wars: tarik tali untuk negeri kau";
const DESC = "Pilih negeri, tekan kerbau laju-laju, tarik tali ke arah negeri kau. Perang mingguan, reset tiap Isnin 12 pagi MYT.";
// Link previews (WhatsApp, X, Telegram, Facebook): public/og.png, drawn by scripts/og/make.mjs.
const OG = { url: "/og.png", width: 1200, height: 630, alt: "Negeri Wars: kerbau pixel bertopi, tarik tali untuk negeri kau" };

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://negeri-wars.vercel.app"),
  title: TITLE,
  description: DESC,
  applicationName: "Negeri Wars",
  openGraph: {
    type: "website",
    siteName: "Negeri Wars",
    locale: "ms_MY",
    url: "/",
    title: TITLE,
    description: DESC,
    images: [OG],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: [OG] },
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
