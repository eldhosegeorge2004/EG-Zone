/* eslint-disable */
import WaterSortGame from "@/games/watersort/WaterSortGame";
import GameSEO from "@/components/GameSEO";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Play Water Sort Puzzle Online Free — Color Liquid Sorting | EG ZONE",
  description:
    "Play Water Sort Puzzle online for free! Pour colorful liquids between glass tubes to sort every hue into its own bottle. Relaxing brain-training puzzle game.",
};

export default function WaterSortPage() {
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
            Water Sort Puzzle
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium hidden sm:block">
            Sort colored liquids until every tube holds a single matching color
          </p>
        </div>
      </div>

      <WaterSortGame />

      <div className="mt-12">
        <GameSEO
          gameName="Water Sort Puzzle"
          description="Water Sort Puzzle is a soothing yet deeply strategic color-sorting brain teaser. Several transparent test tubes are filled with layered bands of vibrant colored liquids, alongside two empty spare tubes. By tapping a source tube and a destination tube, you transfer matching top layers of liquid from one vessel to another. Plan several pours ahead to avoid deadlocks, free up empty tubes, and group all four layers of each color into its own dedicated bottle."
          howToPlay={[
            "Select a Source Tube: Tap any tube containing liquid to lift it and prepare a pour.",
            "Pour Matching Colors: Tap a second tube to pour the top color band into it. You can only pour if the target tube is empty or its top color matches the liquid you are pouring.",
            "Respect Tube Capacity: Each glass tube holds a maximum of 4 liquid layers and cannot overflow.",
            "Transfer Full Contiguous Bands: If multiple matching layers sit together at the top, they pour smoothly together as long as space permits.",
            "Use Undo & Extra Tube: Stuck in a corner? Tap Undo to step backward, Restart to retry the layout fresh, or +1 Tube to add a temporary spare bottle.",
            "Complete Every Tube: Solve the level once every non-empty tube is filled with 4 matching layers of a single color."
          ]}
          features={[
            "Increasingly challenging levels scaling from 3 up to 8 distinct vibrant liquid colors",
            "Contiguous multi-layer pour logic with crisp glass bottle aesthetics and completion sparkles",
            "Full Undo move history, instant level Restart, and an emergency +1 Extra Tube power-up",
            "Score system rewarding efficiency, fewer moves, and clean clears without extra tubes",
            "Global leaderboard integration and persistent personal best high-score tracking",
            "Relaxing synthesized audio chimes on pours, tube completions, and level victories",
            "Zero-latency mobile touch and desktop click controls"
          ]}
          faqs={[
            {
              question: "Why can't I pour liquid into another tube?",
              answer:
                "You can only pour into a tube if it is completely empty OR if its topmost liquid layer matches the color you are pouring, and there is at least one free slot remaining."
            },
            {
              question: "What should I do if I run out of valid moves?",
              answer:
                "You can use the Undo button to reverse your previous moves, click Restart to reset the current puzzle from scratch, or use the +1 Tube helper once per level for extra breathing room."
            },
            {
              question: "How is my score calculated in Water Sort Puzzle?",
              answer:
                "Clearing a level awards points based on the level number and a move-efficiency bonus. Saving the +1 Tube helper yields a higher score, and your points accumulate across levels!"
            },
            {
              question: "Can I play Water Sort Puzzle on my phone?",
              answer:
                "Yes, the responsive tube grid scales cleanly to fit mobile screens, tablets, and desktop monitors."
            }
          ]}
        />
      </div>
    </div>
  );
}
