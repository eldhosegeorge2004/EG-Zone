/* eslint-disable */
import PipeConnectGame from "@/games/pipeconnect/PipeConnectGame";
import GameSEO from "@/components/GameSEO";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Play Pipe Connect Online Free — Plumbing Logic Puzzle | EG ZONE",
  description:
    "Play Pipe Connect online for free! Rotate pipe segments to build a continuous water flow from the source valve to the drain. Fun spatial logic puzzle.",
};

export default function PipeConnectPage() {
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
            Pipe Connect
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium hidden sm:block">
            Rotate pipes to guide water from the source valve to the drain
          </p>
        </div>
      </div>

      <PipeConnectGame />

      <div className="mt-12">
        <GameSEO
          gameName="Pipe Connect"
          description="Pipe Connect is a clean, satisfying spatial rotation puzzle game. Every level presents a scrambled grid of straight tubes, 90-degree elbows, T-junctions, and rock obstacles between a pressurized blue water source and a green drain valve. Tap any pipe segment to rotate it clockwise, watch the live water flow illuminate connected paths in real time, and complete the circuit in as few taps as possible!"
          howToPlay={[
            "Locate the Valves: Find the glowing blue Source valve on the left side and the target Drain valve on the right side.",
            "Tap to Rotate Pipes: Click or tap any rotatable pipe tile to turn it 90 degrees clockwise.",
            "Follow Live Water Flow: Any pipe segment connected back to the source automatically fills with bright cyan water.",
            "Navigate Obstacles: Starting from level 2, solid stone blocks appear on the grid—route your pipeline around them.",
            "Connect to the Drain: Complete an unbroken path into the green drain valve to restore flow and clear the level."
          ]}
          features={[
            "Guaranteed-solvable procedural puzzle generator scaling from 5×5 to 7×7 grids",
            "Instant real-time BFS water-flow highlighting as you rotate pipes",
            "Multiple pipe types including straight segments, elbows, and 3-way T-junctions",
            "Efficiency scoring system rewarding fewer taps and higher level streaks",
            "Leaderboard integration with automatic milestones and manual Save Score button",
            "Smooth responsive grid layout for mobile, tablet, and desktop"
          ]}
          faqs={[
            {
              question: "Do I have to use every pipe on the board?",
              answer:
                "No! Only the pipes needed to form an unbroken path from the blue source valve to the green drain valve are required. Extra pipes can remain disconnected."
            },
            {
              question: "Can a puzzle ever be unsolvable?",
              answer:
                "Never. Every level is constructed from a verified valid path between the source and drain before scrambling the pipe rotations."
            },
            {
              question: "How is the score calculated?",
              answer:
                "Each cleared level awards a base level bonus plus an efficiency bonus based on grid size minus total taps. Your score accumulates across consecutive levels."
            },
            {
              question: "How do I reset or get a new layout?",
              answer:
                "Click the circular Restart icon in the top-right corner of the game board at any time to generate a fresh solvable layout."
            }
          ]}
        />
      </div>
    </div>
  );
}
