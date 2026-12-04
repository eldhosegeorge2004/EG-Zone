/* eslint-disable */
import NonogramGame from "@/games/nonogram/NonogramGame";
import GameSEO from "@/components/GameSEO";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Play Nonogram Online Free — Picross Logic Grid Puzzle | EG ZONE",
  description:
    "Play Nonogram (Picross) online for free! Deduce which squares to fill using row and column number clues across 5x5, 8x8, and 10x10 logic puzzles.",
};

export default function NonogramPage() {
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
            Nonogram
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium hidden sm:block">
            Follow row and column number clues to fill the logic grid
          </p>
        </div>
      </div>

      <NonogramGame />

      <div className="mt-12">
        <GameSEO
          gameName="Nonogram"
          description="Nonogram (also known as Picross, Griddlers, or Paint by Numbers) is a classic visual deduction puzzle. Numbers along the top and left edges tell you the exact lengths of consecutive filled-in square groups in every row and column. By cross-referencing horizontal and vertical clues, marking empty cells with an X, and filling confirmed blocks, you systematically uncover the hidden pattern without guessing!"
          howToPlay={[
            "Read the Number Clues: A clue like '3 1' means there is a group of 3 filled squares, at least one empty space, and then 1 filled square in that order.",
            "Switch Between Fill & Mark X: Use Fill mode (or left-click) to color in confirmed squares. Switch to Mark X mode (or right-click on desktop) to cross out cells you know are empty.",
            "Watch Completed Clues: Once you fill every required square in a row or column, its clues automatically dim so you can focus on the remaining lines.",
            "Protect Your 3 Hearts: Attempting to fill an empty cell costs one heart and marks it with an X. Lose all 3 hearts and the puzzle resets.",
            "Use Hints Wisely: Stuck on a tough deduction? Click Hint to safely reveal a confirmed square.",
            "Choose Your Grid Size: Start with quick 5×5 patterns, then step up to 8×8 and 10×10 grids for deeper logic challenges."
          ]}
          features={[
            "Three difficulty tiers: 5×5 (Easy), 8×8 (Medium), and 10×10 (Hard) with 5×5 sub-grid dividers",
            "Automatic clue dimming when a row or column's target squares are completed",
            "Dedicated mobile-friendly Fill / Mark X toggle plus instant right-click X marking on desktop",
            "3-heart mistake protection and up to 3 strategic hints per puzzle",
            "Speed, accuracy, and grid-size scoring with global leaderboard submission",
            "Crisp, distraction-free light-mode board with audio feedback"
          ]}
          faqs={[
            {
              question: "What does a clue of '0' mean in Nonogram?",
              answer:
                "A '0' clue means that entire row or column contains zero filled squares—you can safely mark every cell in that line with an X!"
            },
            {
              question: "Do multiple numbers in a clue have to be separated?",
              answer:
                "Yes! Whenever there are two or more numbers in a clue (like '2 2'), there must be at least one empty square between those groups."
            },
            {
              question: "How is my Nonogram score calculated?",
              answer:
                "Your score is based on grid size (500 for 5×5, 1100 for 8×8, 1800 for 10×10), remaining hearts (+150 each), completion speed bonus, minus a small deduction for any hints used."
            },
            {
              question: "Can I mark X cells on mobile without right-clicking?",
              answer:
                "Yes! Tap the 'Mark X' button below the grid to switch your tap action to placing and removing X marks."
            }
          ]}
        />
      </div>
    </div>
  );
}
