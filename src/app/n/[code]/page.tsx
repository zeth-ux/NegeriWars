import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import ClientGame from "@/components/ClientGame";
import { STATES, STATE_CODES } from "@/config/states";
import { parseRallyCode } from "@/lib/rally";

// Invite link for one state, e.g. /n/KDH: its own link preview (public/og/KDH.png) and the
// state pre-picked for new players. Same game otherwise.
type Props = { params: Promise<{ code: string }> };

export function generateStaticParams() {
  return STATE_CODES.map((code) => ({ code }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = parseRallyCode((await params).code);
  if (!code) return {};
  const s = STATES[code];
  const title = `Geng ${s.short} panggil kau! · Negeri Wars`;
  const description = `Tolong ${s.name} tarik tali minggu ni. Tekan kerbau laju-laju. Tak payah daftar, percuma.`;
  const images = [{ url: `/og/${code}.png`, width: 1200, height: 630, alt: `Negeri Wars: geng ${s.name} panggil kau` }];
  return {
    title,
    description,
    openGraph: { type: "website", siteName: "Negeri Wars", locale: "ms_MY", url: `/n/${code}`, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default function RallyPage({ params }: Props) {
  // params is URL data: read it inside Suspense (Cache Components). The 16 codes are
  // prerendered by generateStaticParams, so the fallback barely shows.
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center">
          <p className="font-display title-lime text-4xl font-black">Negeri Wars…</p>
        </main>
      }
    >
      <Rally params={params} />
    </Suspense>
  );
}

async function Rally({ params }: Props) {
  const raw = (await params).code;
  const code = parseRallyCode(raw);
  if (!code) notFound();
  if (raw !== code) redirect(`/n/${code}`);
  return <ClientGame rally={code} />;
}
