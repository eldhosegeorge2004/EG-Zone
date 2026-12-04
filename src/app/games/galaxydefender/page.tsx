/* eslint-disable */
import GalaxyDefenderGame from "@/games/galaxydefender/GalaxyDefenderGame";
import GameSEO from "@/components/GameSEO";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Play Galaxy Defender Online Free — Retro Space Invaders Arcade | EG ZONE",
  description:
    "Play Galaxy Defender online for free! Blast waves of descending alien invaders, take cover behind destructible shields, and snipe mystery UFOs.",
};

export default function GalaxyDefenderPage() {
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
            Galaxy Defender
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium hidden sm:block">
            Blast descending alien waves and protect Earth behind destructible shields
          </p>
        </div>
      </div>

      <GalaxyDefenderGame />

      <div className="mt-12">
        <GameSEO
          gameName="Galaxy Defender"
          description="Galaxy Defender is a classic pixel-art arcade space shooter inspired by golden-age alien invader cabinets. Pilot your neon-green defense cannon across the bottom of the screen, dodging alien plasma bolts while taking shelter beneath four destructible energy bunkers. As you thin out the 45-ship formation, the remaining invaders accelerate relentlessly—and mystery pink UFOs sweep across the top for up to 300 bonus points!"
          howToPlay={[
            "Move Your Cannon: Use Left/Right Arrow keys, A/D, or the on-screen touch buttons to dodge incoming plasma.",
            "Fire Laser Bolts: Press Spacebar, W, Up Arrow, or tap the green FIRE button to shoot.",
            "Use Destructible Bunkers: Four pixel-destructible shields absorb both enemy and player shots—carve smart firing slits to stay protected.",
            "Snipe the Mystery UFO: Watch for the flashing pink saucer crossing the top of the screen for 50 to 300 bonus points.",
            "Clear Every Wave: Eliminate all 45 invaders before they descend to ground level to advance to faster waves and earn extra lives every 2,000 points."
          ]}
          features={[
            "Authentic pixel-art alien sprites with 2-frame march animation and escalating tempo heartbeat",
            "4 pixel-eroding defense bunkers that dynamically crumble under weapon fire",
            "3 distinct invader tiers (10, 20, and 30 points) plus mystery bonus UFOs",
            "Extra life awarded every 2,000 points (up to 5 lives)",
            "Synthesized retro Web Audio laser, explosion, and UFO hum sound effects",
            "Full desktop keyboard and mobile touch-pad controls with global leaderboard"
          ]}
          faqs={[
            {
              question: "Do the shields repair between waves?",
              answer:
                "Yes! Every time you clear a full wave of 45 invaders, all four destructible bunkers are restored for the next wave."
            },
            {
              question: "Why do the aliens speed up as I destroy them?",
              answer:
                "Just like classic arcade invaders, the fleet's horizontal march speed scales inversely with the number of surviving aliens—making the final few ships super fast!"
            },
            {
              question: "How do I earn extra lives?",
              answer:
                "You earn an extra ship every 2,000 points scored, up to a maximum of 5 lives."
            },
            {
              question: "Can I play Galaxy Defender on mobile?",
              answer:
                "Yes, dedicated Left, Right, and FIRE touch buttons sit right below the arcade screen."
            }
          ]}
        />
      </div>
    </div>
  );
}
