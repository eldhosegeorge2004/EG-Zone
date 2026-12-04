/* eslint-disable */
import MunchMazeGame from "@/games/munchmaze/MunchMazeGame";
import GameSEO from "@/components/GameSEO";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Play Munch Maze Online Free — Retro Arcade Maze Runner | EG ZONE",
  description:
    "Play Munch Maze online for free! Navigate the neon labyrinth, gobble up every pellet, grab power orbs to chase ghosts, and climb the global arcade leaderboard.",
};

export default function MunchMazePage() {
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
            Munch Maze
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium hidden sm:block">
            Eat every dot in the neon labyrinth while outsmarting four ghosts
          </p>
        </div>
      </div>

      <MunchMazeGame />

      <div className="mt-12">
        <GameSEO
          gameName="Munch Maze"
          description="Munch Maze is a fast-paced retro arcade maze runner inspired by classic 1980s pellet-chomping games. Steer your mint-green Muncher through a glowing neon blue labyrinth, devouring every small dot while weaving away from four distinct ghost chasers. Grabbing one of the four pulsing corner power orbs temporarily turns the ghosts blue and vulnerable—letting you turn the tables and chomp them for massive combo multipliers!"
          howToPlay={[
            "Start the Run: Tap the board, press Space/Enter, or click Start Maze to launch into the labyrinth.",
            "Steer Smoothly: Use Arrow keys, WASD, touch swipes across the maze, or the on-screen D-pad to queue your next turn.",
            "Gobble Every Pellet: Collect all small dots (10 pts each) across the maze to advance to the next, faster level.",
            "Use Side Tunnels: Slip through the horizontal wrap-around tunnel in the middle row to escape tight ghost traps.",
            "Grab Power Orbs: Eating a large pulsing orb (50 pts) scares all active ghosts for 6.5 seconds—chomp them for 200, 400, 800, and 1,600 combo points!",
            "Protect Your 3 Lives: Avoid touching normal ghosts. Clearing all pellets advances the level and speeds up the chase."
          ]}
          features={[
            "Crisp 60FPS HTML5 Canvas arcade action with glowing neon labyrinth walls",
            "Four distinct ghost AI personalities that ambush, flank, and chase",
            "Combo ghost-eating multiplier (200 → 400 → 800 → 1,600 points) during power mode",
            "Multi-input support: Arrow keys, WASD, touch swipes, and dedicated mobile D-pad",
            "Synthesized retro Web Audio arcade chomp, power-up, and ghost-chomp sound effects",
            "Global leaderboard score submission and persistent local high-score tracking"
          ]}
          faqs={[
            {
              question: "How do I play Munch Maze on mobile?",
              answer:
                "You can either swipe in any direction directly on the maze canvas or tap the responsive on-screen D-pad buttons below the board."
            },
            {
              question: "How does ghost combo scoring work?",
              answer:
                "Each ghost you eat during a single Power Orb duration doubles in value: 200 pts for the first, 400 for the second, 800 for the third, and 1,600 for the fourth!"
            },
            {
              question: "Can I pause the game mid-run?",
              answer:
                "Yes! Press P or Spacebar on your keyboard, or tap the Pause button below the maze at any time."
            },
            {
              question: "What happens when I clear all the dots?",
              answer:
                "The maze resets with fresh pellets and power orbs at the next level, and the ghosts move slightly faster to increase the challenge."
            }
          ]}
        />
      </div>
    </div>
  );
}
