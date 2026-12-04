/* eslint-disable */
import FlamesGame from "@/games/flames/FlamesGame";
import GameSEO from "@/components/GameSEO";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Play FLAMES Game Online Free — Name Compatibility Calculator | EG ZONE",
  description:
    "Play the classic FLAMES game online for free! Enter two names, watch common letters cancel out step by step, and discover Friends, Love, Affection, Marriage, Enemy, or Siblings.",
};

export default function FlamesPage() {
  return (
    <div className="max-w-4xl mx-auto px-2 sm:px-4 lg:px-6 pt-3 pb-12">
      <div className="flex items-center justify-between mb-4">
        <Link
          href="/games"
          className="inline-flex items-center text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Games
        </Link>
        <div className="text-right">
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-none">
            FLAMES
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium hidden sm:block">
            Classic pen-and-paper name compatibility predictor
          </p>
        </div>
      </div>

      <FlamesGame />

      <div className="mt-12">
        <GameSEO
          gameName="FLAMES"
          description="FLAMES is the beloved nostalgic pen-and-paper relationship game brought to life with interactive animations. Enter any two names and watch the classic algorithm in action: matching letters between both names are crossed out one by one, the remaining uncancelled letters are counted, and that magic number cycles through F-L-A-M-E-S (Friends, Love, Affection, Marriage, Enemy, Siblings) until only your destiny remains."
          howToPlay={[
            "Enter Two Names: Type the first and second names into the input fields, or click Surprise Pair to test a famous duo.",
            "Reveal Destiny: Press Reveal Destiny to start the animated letter-cancellation process.",
            "Watch Letter Cancellation: Matching letters found in both names are highlighted and struck through one-for-one.",
            "Count Remaining Letters: The total number of uncancelled letters determines the step count around the FLAMES wheel.",
            "See Your Result: Letters in FLAMES are eliminated one by one until a single outcome—Friends, Love, Affection, Marriage, Enemy, or Siblings—remains.",
            "Build Your Score: Each match awards Destiny Points based on the outcome and remaining letter count. Save your cumulative session score to the global leaderboard!"
          ]}
          features={[
            "Authentic step-by-step letter cancellation and FLAMES circular elimination animations",
            "Instant Skip button for rapid-fire testing without waiting for animations",
            "Special Twin Flames outcome when two names cancel out completely (0 remaining letters)",
            "Built-in Swap Names and Surprise Pair quick actions",
            "Session match history log and cumulative Destiny Score tracking",
            "Synthesized Web Audio sound effects with a quick mute toggle",
            "Global leaderboard integration via Save Score"
          ]}
          faqs={[
            {
              question: "What does FLAMES stand for?",
              answer:
                "FLAMES is an acronym for six relationship outcomes: Friends (F), Love (L), Affection (A), Marriage (M), Enemy (E), and Siblings (S)."
            },
            {
              question: "How is the FLAMES result calculated?",
              answer:
                "First, common letters appearing in both names are cancelled out one-for-one. Next, the remaining uncancelled letters are counted (N). Starting from F, we count N steps through F-L-A-M-E-S, eliminating whichever letter we land on, and continue from the next letter until only one letter is left."
            },
            {
              question: "What happens if all letters cancel out?",
              answer:
                "If both names share the exact same letters (leaving 0 remaining letters), you unlock the rare Twin Flames result!"
            },
            {
              question: "Are spaces or capitalization counted?",
              answer:
                "No. Just like the traditional paper game, spaces and letter casing are ignored—only alphabetic characters A through Z are counted."
            }
          ]}
        />
      </div>
    </div>
  );
}
