import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Trophy } from "lucide-react";
import { findGameBySlug } from "@/lib/challenge";
import ChallengeActions from "@/components/ChallengeActions";

export const dynamic = "force-dynamic";

interface ChallengePageProps {
  searchParams: Promise<{ game?: string; score?: string; by?: string }>;
}

function parseScore(raw?: string): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num);
}

export async function generateMetadata({
  searchParams,
}: ChallengePageProps): Promise<Metadata> {
  const sp = await searchParams;
  const game = sp.game ? findGameBySlug(sp.game) : undefined;
  const score = parseScore(sp.score);
  const challenger = sp.by?.trim().slice(0, 20) || "A player";

  if (!game) {
    return {
      title: "Score Challenge | EG ZONE",
      description: "Challenge your friends to beat your high score on EG ZONE mini-games.",
    };
  }

  const title = `${challenger} challenged you to beat ${score.toLocaleString()} in ${game.title}!`;
  const description = `Think you can top ${score.toLocaleString()} points in ${game.title}? Accept the challenge and play free on EG ZONE.`;

  return {
    title: `${title} | EG ZONE`,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ChallengePage({ searchParams }: ChallengePageProps) {
  const sp = await searchParams;
  const game = sp.game ? findGameBySlug(sp.game) : undefined;
  const score = parseScore(sp.score);
  const playerName = sp.by?.trim().slice(0, 20) || "A Challenger";

  if (!game) {
    return (
      <div className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full rounded-3xl bg-white border border-gray-200 shadow-sm p-8 text-center space-y-4">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 mx-auto">
            <Trophy className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-gray-900">Challenge Not Found</h1>
          <p className="text-sm text-gray-500">
            This score challenge link looks incomplete. Pick any game and set a new record to challenge your friends!
          </p>
          <Link
            href="/games"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition-colors"
          >
            Browse All Games
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[82vh] bg-gray-50 py-12 sm:py-16 px-4 sm:px-6 flex items-center justify-center">
      <div className="max-w-lg w-full space-y-5">
        {/* Clean Light Score Card */}
        <div className="rounded-3xl bg-white border border-gray-200 shadow-lg overflow-hidden">
          {/* Game Banner */}
          <div className="relative w-full h-48 sm:h-52 bg-gray-100">
            <Image
              src={game.image}
              alt={game.title}
              fill
              sizes="(max-width: 640px) 100vw, 512px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
            <div className="absolute top-4 left-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-gray-900 text-xs font-bold shadow-sm">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                Score Challenge
              </span>
            </div>
            <div className="absolute top-4 right-4">
              <span className="px-3 py-1 rounded-full bg-white text-gray-900 text-xs font-bold shadow-sm">
                {game.category}
              </span>
            </div>
          </div>

          {/* Card Content */}
          <div className="p-6 sm:p-8 text-center">
            <p className="text-sm font-semibold text-gray-500">
              <span className="text-gray-900 font-bold">{playerName}</span> challenged you to beat
            </p>

            {/* Clean Score Box */}
            <div className="my-5 rounded-2xl bg-gray-50 border border-gray-200 px-6 py-5">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                High Score
              </p>
              <p className="mt-1 text-5xl sm:text-6xl font-black text-gray-900 tabular-nums tracking-tight">
                {score.toLocaleString()}
              </p>
            </div>

            <h1 className="text-2xl font-black text-gray-900">
              {game.title}
            </h1>
            <p className="mt-2 text-sm text-gray-500 max-w-sm mx-auto leading-relaxed">
              {game.description}
            </p>

            <div className="mt-7 flex flex-col sm:flex-row items-center gap-3">
              <Link
                href={`/games/${game.slug}`}
                className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition-colors shadow-sm"
              >
                Accept Challenge &amp; Play
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/games"
                className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-3.5 rounded-xl bg-white border border-gray-200 text-gray-700 text-sm font-bold hover:bg-gray-50 transition-colors"
              >
                All Games
              </Link>
            </div>
          </div>
        </div>

        {/* Share Card Controls */}
        <div className="rounded-2xl bg-white border border-gray-200 shadow-sm p-4 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 text-center">
            Share this score card
          </p>
          <ChallengeActions
            gameId={game.slug}
            gameTitle={game.title}
            category={game.category}
            score={score}
            playerName={playerName}
          />
        </div>
      </div>
    </div>
  );
}
