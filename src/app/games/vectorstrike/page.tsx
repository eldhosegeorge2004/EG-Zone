/* eslint-disable */
import VectorStrikeGame from "@/games/vectorstrike/VectorStrikeGame";
import GameSEO from "@/components/GameSEO";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Play Vector Strike Online Free — Neon Asteroids Space Shooter | EG ZONE",
  description:
    "Play Vector Strike online for free! Pilot a zero-gravity vector starfighter, blast splitting asteroids, grab power-ups, and defeat Dreadnought bosses.",
};

export default function VectorStrikePage() {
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
            Vector Strike
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 font-medium hidden sm:block">
            Zero-gravity neon vector shooter with power-ups and boss waves
          </p>
        </div>
      </div>

      <VectorStrikeGame />

      <div className="mt-12">
        <GameSEO
          gameName="Vector Strike"
          description="Vector Strike is a high-octane neon vector space shooter inspired by classic arcade asteroid blasters. Pilot your delta-wing starfighter in frictionless zero gravity—rotating, thrusting, and drifting around splitting space rocks and hostile alien saucers. Chain kills rapidly to build up to a 5x score multiplier, grab glowing Shield, Spread, Rapid-Fire, and Nova shockwave pickups, and brace yourself for a massive Dreadnought boss battle every fifth wave!"
          howToPlay={[
            "Rotate & Thrust: Use Left/Right Arrows (or A/D) to spin your ship and Up Arrow (or W / BOOST) to fire thrusters.",
            "Fire Plasma: Press Spacebar (or K / FIRE) to blast incoming asteroids into smaller, faster fragments.",
            "Emergency Hyperspace Warp: Press H (or Shift / WARP) to teleport to a random safe coordinate—with a 10% risk of malfunction!",
            "Collect Power-Ups: Grab floating glowing orbs: S (Shield), T (Triple Spread Shot), R (Rapid Fire), and N (Nova Shockwave).",
            "Build Kill Combos: Destroy rocks and saucers in quick succession to raise your combo multiplier up to 5x.",
            "Defeat the Dreadnought: Every 5th wave summons an armed Dreadnought boss with radial plasma barrages."
          ]}
          features={[
            "Crisp glowing neon vector graphics with screen-shake and motion-trail rendering",
            "Authentic zero-gravity momentum and wrap-around toroid space physics",
            "4 game-changing power-ups: Shield, Triple Spread, Rapid Fire, and Nova Blast",
            "Aggressive small and large enemy saucers plus multi-phase Dreadnought bosses every 5 waves",
            "5x kill-chain combo multiplier and extra ship awarded every 10,000 points",
            "Full keyboard and mobile touch controls with global leaderboard submission"
          ]}
          faqs={[
            {
              question: "What do the S, T, R, and N pickups do?",
              answer:
                "S grants an 8-second invulnerability shield, T gives triple spread-shot lasers for 10 seconds, R doubles your fire rate for 10 seconds, and N unleashes an instant Nova shockwave that clears nearby rocks and bullets."
            },
            {
              question: "How does Hyperspace Warp work?",
              answer:
                "Pressing H (or tapping WARP) instantly teleports your ship to a random spot on the map with brief invulnerability, though there is a small 10% risk of self-destructing on jump."
            },
            {
              question: "When do bosses appear?",
              answer:
                "A Dreadnought boss spawns every 5th wave (Wave 5, 10, 15, etc.) and rewards 5,000 base points plus double power-up drops when defeated!"
            },
            {
              question: "Can I play Vector Strike on a touchscreen?",
              answer:
                "Yes! Dedicated TURN, WARP, BOOST, and FIRE touch controls are positioned right beneath the radar screen."
            }
          ]}
        />
      </div>
    </div>
  );
}
