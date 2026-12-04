/* eslint-disable */
import BlockPuzzleGame from "@/games/blockpuzzle/BlockPuzzleGame";
import GameSEO from "@/components/GameSEO";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Play Block Puzzle 1010! Online Free — 10x10 Grid Logic Game | EG ZONE",
  description:
    "Play Block Puzzle 1010! online for free! Drag and drop colorful polyomino blocks onto the 10x10 grid, complete rows and columns, and score massive line-clear combos.",
};

export default function BlockPuzzlePage() {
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
            Block Puzzle 1010!
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium hidden sm:block">
            Fit polyomino blocks onto the 10×10 board and clear full lines
          </p>
        </div>
      </div>

      <BlockPuzzleGame />

      <div className="mt-12">
        <GameSEO
          gameName="Block Puzzle 1010!"
          description="Block Puzzle 1010! is an addictive spatial logic game where you fit varied geometric block shapes into a 10×10 grid. Unlike traditional falling-block games, there is no timer pressure—you receive three pieces at a time in your tray and place them anywhere they fit. Filling an entire horizontal row or vertical column clears all 10 tiles in a flash, freeing up space and awarding exponential multi-line combo bonuses. Plan ahead to keep room for large 3×3 squares and 5-tile bars!"
          howToPlay={[
            "Inspect Your 3 Pieces: Each round deals three colorful polyomino blocks into the tray below the board.",
            "Drag or Tap to Place: Drag a piece smoothly onto any open space on the 10×10 grid (or tap to select a piece, then tap the target cell).",
            "Clear Full Rows & Columns: Completely filling any row or column immediately clears those blocks and awards bonus points.",
            "Chain Multi-Line Combos: Clearing two or more rows and columns in a single placement multiplies your line bonus exponentially.",
            "Refresh the Tray: Once all three pieces in your tray are placed, three fresh blocks are dealt.",
            "Keep Space Open: The game ends when none of your remaining tray pieces can fit anywhere on the board."
          ]}
          features={[
            "Crisp 10×10 dark-mode puzzle grid with glowing ghost placement previews",
            "Dual input support: fluid drag-and-drop (with touch offset so your finger never hides the piece) plus tap-to-place",
            "23 classic polyomino shapes including singles, lines, L-shapes, T-blocks, and 3×3 squares",
            "Exponential multi-line clear combo scoring system",
            "Global leaderboard score submission and local personal best tracking",
            "Synthesized tactile audio feedback for placements, line clears, and game-over"
          ]}
          faqs={[
            {
              question: "Can I rotate blocks in Block Puzzle 1010!?",
              answer:
                "Just like classic 1010!, blocks have fixed orientations—part of the strategy is keeping both horizontal and vertical lanes open for long pieces."
            },
            {
              question: "How are combo points calculated?",
              answer:
                "You earn 10 points per block cell placed, plus 100 × (lines cleared)² whenever you clear one or more lines at once. Clearing 3 lines in one move awards 900 bonus points!"
            },
            {
              question: "What is the best strategy to get a high score?",
              answer:
                "Always try to leave a 3×3 open zone on the board in case a large 3×3 square is dealt, and avoid leaving isolated single-tile gaps."
            },
            {
              question: "Does it work well on mobile touchscreens?",
              answer:
                "Yes! When dragging on a touchscreen, the piece floats slightly above your finger so you can see exactly which grid cells it will land on."
            }
          ]}
        />
      </div>
    </div>
  );
}
