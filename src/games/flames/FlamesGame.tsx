/* eslint-disable */
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import SubmitScoreModal from "@/components/SubmitScoreModal";
import {
  Flame,
  Heart,
  Users,
  Sparkles,
  Swords,
  Smile,
  ArrowLeftRight,
  RotateCcw,
  Volume2,
  VolumeX,
  Trophy,
  FastForward,
  Wand2,
  History,
} from "lucide-react";

type FlamesKey = "F" | "L" | "A" | "M" | "E" | "S";

interface FlamesOutcome {
  key: FlamesKey;
  label: string;
  emoji: string;
  tagline: string;
  description: string;
  color: string;
  bgGradient: string;
  border: string;
  points: number;
}

const FLAMES_DATA: Record<FlamesKey, FlamesOutcome> = {
  F: {
    key: "F",
    label: "Friends",
    emoji: "🤝",
    tagline: "Besties for Life!",
    description: "Unbreakable camaraderie, endless inside jokes, and loyal support through thick and thin.",
    color: "text-sky-400",
    bgGradient: "from-sky-500/20 to-blue-600/20",
    border: "border-sky-400/50",
    points: 250,
  },
  L: {
    key: "L",
    label: "Love",
    emoji: "❤️",
    tagline: "Sparks Are Flying!",
    description: "Deep romantic chemistry and magnetic attraction. Every moment together feels electric!",
    color: "text-rose-400",
    bgGradient: "from-rose-500/20 to-pink-600/20",
    border: "border-rose-400/50",
    points: 450,
  },
  A: {
    key: "A",
    label: "Affection",
    emoji: "🥰",
    tagline: "Warm & Caring Bond!",
    description: "Sweet, gentle fondness filled with thoughtful gestures, comfort, and genuine warmth.",
    color: "text-amber-400",
    bgGradient: "from-amber-500/20 to-orange-500/20",
    border: "border-amber-400/50",
    points: 350,
  },
  M: {
    key: "M",
    label: "Marriage",
    emoji: "💍",
    tagline: "Wedding Bells Ahead!",
    description: "Ultimate lifelong partnership! A match written in the stars with forever energy.",
    color: "text-fuchsia-400",
    bgGradient: "from-fuchsia-500/20 to-purple-600/20",
    border: "border-fuchsia-400/50",
    points: 500,
  },
  E: {
    key: "E",
    label: "Enemy",
    emoji: "⚔️",
    tagline: "Fierce Rivalry!",
    description: "Playful banter, competitive sparks, and dramatic plot twists—never a dull moment!",
    color: "text-red-400",
    bgGradient: "from-red-500/20 to-orange-700/20",
    border: "border-red-400/50",
    points: 150,
  },
  S: {
    key: "S",
    label: "Siblings",
    emoji: "🫂",
    tagline: "Partner-in-Crime Energy!",
    description: "Chaotic, protective, and hilarious—the kind of bond that feels just like family.",
    color: "text-emerald-400",
    bgGradient: "from-emerald-500/20 to-teal-600/20",
    border: "border-emerald-400/50",
    points: 200,
  },
};

const FLAMES_ORDER: FlamesKey[] = ["F", "L", "A", "M", "E", "S"];

const FUN_PAIRS: [string, string][] = [
  ["Romeo", "Juliet"],
  ["Barbie", "Ken"],
  ["Sherlock", "Watson"],
  ["Harry", "Ginny"],
  ["Mario", "Peach"],
  ["Taylor", "Travis"],
];

interface LetterTile {
  char: string;
  cancelled: boolean;
  active: boolean;
}

interface HistoryEntry {
  name1: string;
  name2: string;
  resultKey: FlamesKey | "TWIN";
  label: string;
  emoji: string;
  count: number;
  points: number;
}

function computeFlamesPlan(raw1: string, raw2: string) {
  const clean1 = raw1.replace(/[^a-zA-Z]/g, "").toUpperCase().split("");
  const clean2 = raw2.replace(/[^a-zA-Z]/g, "").toUpperCase().split("");

  const used2 = new Array(clean2.length).fill(false);
  const cancelPairs: { i1: number; i2: number }[] = [];

  for (let i = 0; i < clean1.length; i++) {
    for (let j = 0; j < clean2.length; j++) {
      if (!used2[j] && clean1[i] === clean2[j]) {
        used2[j] = true;
        cancelPairs.push({ i1: i, i2: j });
        break;
      }
    }
  }

  const remainingCount = clean1.length - cancelPairs.length + (clean2.length - cancelPairs.length);

  // Compute elimination steps on FLAMES
  const eliminationSteps: {
    remaining: FlamesKey[];
    pointerIdx: number;
    eliminated: FlamesKey | null;
  }[] = [];

  if (remainingCount > 0) {
    const active = [...FLAMES_ORDER];
    let currentIdx = 0;
    while (active.length > 1) {
      const targetIdx = (currentIdx + remainingCount - 1) % active.length;
      const eliminated = active[targetIdx];
      eliminationSteps.push({
        remaining: [...active],
        pointerIdx: targetIdx,
        eliminated,
      });
      active.splice(targetIdx, 1);
      currentIdx = targetIdx % active.length;
    }
    eliminationSteps.push({
      remaining: [...active],
      pointerIdx: 0,
      eliminated: null,
    });
  }

  const finalKey: FlamesKey | "TWIN" =
    remainingCount === 0
      ? "TWIN"
      : eliminationSteps[eliminationSteps.length - 1].remaining[0];

  return {
    clean1,
    clean2,
    cancelPairs,
    remainingCount,
    eliminationSteps,
    finalKey,
  };
}

export default function FlamesGame() {
  const [name1, setName1] = useState("");
  const [name2, setName2] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [phase, setPhase] = useState<"input" | "cancelling" | "eliminating" | "result">("input");
  const [tiles1, setTiles1] = useState<LetterTile[]>([]);
  const [tiles2, setTiles2] = useState<LetterTile[]>([]);
  const [remainingCount, setRemainingCount] = useState(0);

  const [activeFlames, setActiveFlames] = useState<FlamesKey[]>([...FLAMES_ORDER]);
  const [highlightedFlame, setHighlightedFlame] = useState<FlamesKey | null>(null);
  const [eliminatedFlames, setEliminatedFlames] = useState<FlamesKey[]>([]);
  const [finalResult, setFinalResult] = useState<FlamesKey | "TWIN" | null>(null);

  const [totalScore, setTotalScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const timersRef = useRef<NodeJS.Timeout[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const currentPlanRef = useRef<ReturnType<typeof computeFlamesPlan> | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("flames_best_score");
      if (saved) setBestScore(parseInt(saved, 10) || 0);
    } catch {
      // ignore storage errors
    }
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const playTone = useCallback(
    (freq: number, duration = 0.08, type: OscillatorType = "sine", gainVal = 0.08) => {
      if (!soundEnabled) return;
      try {
        if (!audioCtxRef.current) {
          const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtxRef.current = new Ctx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(gainVal, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
      } catch {
        // ignore audio errors
      }
    },
    [soundEnabled]
  );

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const finalizeOutcome = useCallback(
    (plan: ReturnType<typeof computeFlamesPlan>, p1: string, p2: string) => {
      clearTimers();
      // Mark all cancelled tiles
      const cancelled1 = new Set(plan.cancelPairs.map((p) => p.i1));
      const cancelled2 = new Set(plan.cancelPairs.map((p) => p.i2));
      setTiles1(plan.clean1.map((c, idx) => ({ char: c, cancelled: cancelled1.has(idx), active: false })));
      setTiles2(plan.clean2.map((c, idx) => ({ char: c, cancelled: cancelled2.has(idx), active: false })));
      setRemainingCount(plan.remainingCount);

      if (plan.finalKey === "TWIN") {
        setActiveFlames([]);
        setEliminatedFlames([...FLAMES_ORDER]);
      } else {
        setActiveFlames([plan.finalKey]);
        setEliminatedFlames(FLAMES_ORDER.filter((k) => k !== plan.finalKey));
      }

      setHighlightedFlame(null);
      setFinalResult(plan.finalKey);
      setPhase("result");

      const basePoints = plan.finalKey === "TWIN" ? 600 : FLAMES_DATA[plan.finalKey].points;
      const bonusPoints = Math.min(plan.remainingCount * 15, 150);
      const earned = basePoints + bonusPoints;

      setTotalScore((prev) => {
        const next = prev + earned;
        setBestScore((b) => {
          const nb = Math.max(b, next);
          try {
            localStorage.setItem("flames_best_score", String(nb));
          } catch {
            // ignore
          }
          return nb;
        });
        return next;
      });

      const entry: HistoryEntry =
        plan.finalKey === "TWIN"
          ? {
              name1: p1.trim(),
              name2: p2.trim(),
              resultKey: "TWIN",
              label: "Twin Flames",
              emoji: "✨",
              count: 0,
              points: earned,
            }
          : {
              name1: p1.trim(),
              name2: p2.trim(),
              resultKey: plan.finalKey,
              label: FLAMES_DATA[plan.finalKey].label,
              emoji: FLAMES_DATA[plan.finalKey].emoji,
              count: plan.remainingCount,
              points: earned,
            };

      setHistory((prev) => [entry, ...prev].slice(0, 8));

      // Celebration chime
      playTone(523.25, 0.12, "triangle", 0.1);
      setTimeout(() => playTone(659.25, 0.12, "triangle", 0.1), 100);
      setTimeout(() => playTone(783.99, 0.25, "triangle", 0.12), 200);

      // Prompt leaderboard modal after a brief moment to admire the result
      const modalTimer = setTimeout(() => {
        setShowSubmitModal(true);
      }, 1100);
      timersRef.current.push(modalTimer);
    },
    [playTone]
  );

  const startFlames = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const alpha1 = name1.replace(/[^a-zA-Z]/g, "");
    const alpha2 = name2.replace(/[^a-zA-Z]/g, "");

    if (!alpha1 || !alpha2) {
      setErrorMsg("Please enter both names using letters (A–Z).");
      playTone(220, 0.15, "sawtooth", 0.06);
      return;
    }

    setErrorMsg(null);
    clearTimers();

    const plan = computeFlamesPlan(name1, name2);
    currentPlanRef.current = plan;

    setTiles1(plan.clean1.map((c) => ({ char: c, cancelled: false, active: false })));
    setTiles2(plan.clean2.map((c) => ({ char: c, cancelled: false, active: false })));
    setRemainingCount(plan.remainingCount);
    setActiveFlames([...FLAMES_ORDER]);
    setEliminatedFlames([]);
    setHighlightedFlame(null);
    setFinalResult(null);
    setPhase("cancelling");

    let delay = 250;
    const stepTime = plan.cancelPairs.length > 8 ? 220 : 320;

    // Animate cancelling matching letter pairs
    plan.cancelPairs.forEach((pair, idx) => {
      const t1 = setTimeout(() => {
        setTiles1((prev) =>
          prev.map((tile, i) => (i === pair.i1 ? { ...tile, active: true } : { ...tile, active: false }))
        );
        setTiles2((prev) =>
          prev.map((tile, i) => (i === pair.i2 ? { ...tile, active: true } : { ...tile, active: false }))
        );
        playTone(440 + idx * 35, 0.07, "sine", 0.07);
      }, delay);

      const t2 = setTimeout(() => {
        setTiles1((prev) =>
          prev.map((tile, i) => (i === pair.i1 ? { ...tile, cancelled: true, active: false } : tile))
        );
        setTiles2((prev) =>
          prev.map((tile, i) => (i === pair.i2 ? { ...tile, cancelled: true, active: false } : tile))
        );
      }, delay + stepTime * 0.55);

      timersRef.current.push(t1, t2);
      delay += stepTime;
    });

    if (plan.finalKey === "TWIN") {
      const tEnd = setTimeout(() => {
        finalizeOutcome(plan, name1, name2);
      }, delay + 350);
      timersRef.current.push(tEnd);
      return;
    }

    // Transition to FLAMES elimination
    const tElimStart = setTimeout(() => {
      setPhase("eliminating");
    }, delay + 250);
    timersRef.current.push(tElimStart);
    delay += 450;

    // Animate each elimination step
    const elimSteps = plan.eliminationSteps.slice(0, -1); // last one is winner
    elimSteps.forEach((step, idx) => {
      const targetKey = step.eliminated!;
      const tHighlight = setTimeout(() => {
        setHighlightedFlame(targetKey);
        playTone(360 + idx * 45, 0.08, "triangle", 0.08);
      }, delay);

      const tStrike = setTimeout(() => {
        setEliminatedFlames((prev) => [...prev, targetKey]);
        setActiveFlames((prev) => prev.filter((k) => k !== targetKey));
        setHighlightedFlame(null);
        playTone(260, 0.1, "sine", 0.07);
      }, delay + 380);

      timersRef.current.push(tHighlight, tStrike);
      delay += 650;
    });

    const tDone = setTimeout(() => {
      finalizeOutcome(plan, name1, name2);
    }, delay + 200);
    timersRef.current.push(tDone);
  };

  const handleSkip = () => {
    if (currentPlanRef.current && (phase === "cancelling" || phase === "eliminating")) {
      finalizeOutcome(currentPlanRef.current, name1, name2);
    }
  };

  const handleSwap = () => {
    setName1(name2);
    setName2(name1);
    playTone(500, 0.06, "sine", 0.05);
  };

  const handleSurpriseMe = () => {
    const pair = FUN_PAIRS[Math.floor(Math.random() * FUN_PAIRS.length)];
    setName1(pair[0]);
    setName2(pair[1]);
    setErrorMsg(null);
    playTone(580, 0.07, "sine", 0.06);
  };

  const handleReset = () => {
    clearTimers();
    setPhase("input");
    setFinalResult(null);
    setHighlightedFlame(null);
    setEliminatedFlames([]);
    setActiveFlames([...FLAMES_ORDER]);
  };

  const renderResultIcon = (key: FlamesKey | "TWIN") => {
    switch (key) {
      case "F":
        return <Users className="w-8 h-8 text-sky-400" />;
      case "L":
        return <Heart className="w-8 h-8 text-rose-400 fill-rose-400/30" />;
      case "A":
        return <Smile className="w-8 h-8 text-amber-400" />;
      case "M":
        return <Sparkles className="w-8 h-8 text-fuchsia-400" />;
      case "E":
        return <Swords className="w-8 h-8 text-red-400" />;
      case "S":
        return <Users className="w-8 h-8 text-emerald-400" />;
      case "TWIN":
        return <Flame className="w-8 h-8 text-amber-400 fill-amber-400/30" />;
    }
  };

  return (
    <>
      <div className="w-full max-w-2xl mx-auto bg-slate-900 text-white rounded-3xl shadow-2xl border border-slate-800 p-4 sm:p-6 select-none">
        {/* Top HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-500/20">
              <Flame className="w-5 h-5 text-white fill-white/30" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight leading-none bg-gradient-to-r from-rose-400 via-fuchsia-300 to-amber-300 bg-clip-text text-transparent">
                FLAMES
              </h2>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                Classic Relationship Predictor
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="px-3 py-1.5 rounded-xl bg-slate-800/90 border border-slate-700 text-xs font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-slate-400">Score:</span>
              <span className="text-amber-300">{totalScore.toLocaleString()}</span>
            </div>
            <div className="hidden sm:flex px-3 py-1.5 rounded-xl bg-slate-800/90 border border-slate-700 text-xs font-bold items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-slate-400">Best:</span>
              <span className="text-emerald-300">{bestScore.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? "Mute sound" : "Unmute sound"}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>
          </div>
        </div>

        {/* Input Form */}
        {phase === "input" && (
          <form onSubmit={startFlames} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div>
                <label htmlFor="flames-name-1" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  First Name
                </label>
                <input
                  id="flames-name-1"
                  type="text"
                  value={name1}
                  onChange={(e) => {
                    setName1(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="e.g. Alex"
                  maxLength={24}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-800/80 border border-slate-700 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/30 outline-none text-white font-bold placeholder:text-slate-500 transition-all"
                />
              </div>

              <div className="flex justify-center pt-0 sm:pt-5">
                <button
                  type="button"
                  onClick={handleSwap}
                  title="Swap names"
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-all active:scale-95 cursor-pointer"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label htmlFor="flames-name-2" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Second Name
                </label>
                <input
                  id="flames-name-2"
                  type="text"
                  value={name2}
                  onChange={(e) => {
                    setName2(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="e.g. Sam"
                  maxLength={24}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-800/80 border border-slate-700 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 outline-none text-white font-bold placeholder:text-slate-500 transition-all"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs sm:text-sm font-semibold text-rose-400 text-center bg-rose-500/10 border border-rose-500/20 rounded-xl py-2 px-3">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="submit"
                className="flex-1 sm:flex-none px-7 py-3.5 rounded-2xl bg-gradient-to-r from-rose-500 via-fuchsia-600 to-amber-500 hover:from-rose-400 hover:via-fuchsia-500 hover:to-amber-400 text-white font-black text-sm sm:text-base shadow-lg shadow-rose-500/25 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Flame className="w-4 h-4 fill-white" /> Reveal Destiny
              </button>
              <button
                type="button"
                onClick={handleSurpriseMe}
                className="px-4 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Wand2 className="w-4 h-4 text-fuchsia-400" /> Surprise Pair
              </button>
            </div>
          </form>
        )}

        {/* Active Calculation & Result Stage */}
        {phase !== "input" && (
          <div className="space-y-5">
            {/* Step 1: Letter Cancellation Display */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                <span>Step 1 · Cancel Common Letters</span>
                <span className="text-amber-400">
                  Remaining: {remainingCount} {remainingCount === 1 ? "letter" : "letters"}
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {tiles1.map((t, idx) => (
                    <span
                      key={idx}
                      className={`w-8 h-9 sm:w-9 sm:h-10 rounded-xl flex items-center justify-center font-black text-sm sm:text-base border transition-all duration-200 ${
                        t.active
                          ? "bg-amber-500 text-slate-950 border-amber-300 scale-110 shadow-lg shadow-amber-500/40"
                          : t.cancelled
                          ? "bg-slate-800/40 text-slate-600 border-slate-800 line-through decoration-rose-500 decoration-2 scale-90"
                          : "bg-slate-800 text-rose-300 border-slate-700"
                      }`}
                    >
                      {t.char}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {tiles2.map((t, idx) => (
                    <span
                      key={idx}
                      className={`w-8 h-9 sm:w-9 sm:h-10 rounded-xl flex items-center justify-center font-black text-sm sm:text-base border transition-all duration-200 ${
                        t.active
                          ? "bg-amber-500 text-slate-950 border-amber-300 scale-110 shadow-lg shadow-amber-500/40"
                          : t.cancelled
                          ? "bg-slate-800/40 text-slate-600 border-slate-800 line-through decoration-rose-500 decoration-2 scale-90"
                          : "bg-slate-800 text-sky-300 border-slate-700"
                      }`}
                    >
                      {t.char}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 2: FLAMES Elimination Strip */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                <span>Step 2 · Count &amp; Eliminate</span>
                {(phase === "cancelling" || phase === "eliminating") && (
                  <button
                    type="button"
                    onClick={handleSkip}
                    className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 font-bold cursor-pointer"
                  >
                    <FastForward className="w-3.5 h-3.5" /> Skip
                  </button>
                )}
              </div>

              <div className="grid grid-cols-6 gap-2">
                {FLAMES_ORDER.map((key) => {
                  const info = FLAMES_DATA[key];
                  const isEliminated = eliminatedFlames.includes(key);
                  const isHighlighted = highlightedFlame === key;
                  const isWinner = phase === "result" && finalResult === key;

                  return (
                    <div
                      key={key}
                      className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl border transition-all duration-300 ${
                        isWinner
                          ? `bg-gradient-to-b ${info.bgGradient} ${info.border} scale-105 shadow-lg`
                          : isHighlighted
                          ? "bg-rose-500/30 border-rose-400 scale-105"
                          : isEliminated
                          ? "bg-slate-900/40 border-slate-800/60 opacity-30 scale-95"
                          : "bg-slate-800/80 border-slate-700"
                      }`}
                    >
                      <span
                        className={`text-lg sm:text-xl font-black ${
                          isEliminated ? "line-through text-slate-500" : isWinner ? info.color : "text-white"
                        }`}
                      >
                        {key}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 truncate max-w-full">
                        {info.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Final Result Card */}
            {phase === "result" && finalResult && (
              <div
                className={`rounded-2xl p-5 sm:p-6 border bg-gradient-to-br animate-in fade-in zoom-in-95 duration-300 text-center ${
                  finalResult === "TWIN"
                    ? "from-amber-500/20 to-rose-600/20 border-amber-400/50"
                    : `${FLAMES_DATA[finalResult].bgGradient} ${FLAMES_DATA[finalResult].border}`
                }`}
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-900/80 border border-white/10 mb-3 shadow-inner">
                  {renderResultIcon(finalResult)}
                </div>

                <div className="text-xs font-bold uppercase tracking-widest text-slate-300 mb-1">
                  {name1.trim()} &amp; {name2.trim()}
                </div>

                {finalResult === "TWIN" ? (
                  <>
                    <h3 className="text-2xl sm:text-3xl font-black text-amber-300 mb-1">
                      Twin Flames ✨
                    </h3>
                    <p className="text-xs sm:text-sm font-bold text-white/90 mb-2">
                      Zero Remaining Letters — Mirror Souls!
                    </p>
                    <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto mb-5">
                      Every single letter cancelled out! You share an extraordinary, rare cosmic symmetry.
                    </p>
                  </>
                ) : (
                  <>
                    <h3 className={`text-2xl sm:text-3xl font-black mb-1 ${FLAMES_DATA[finalResult].color}`}>
                      {FLAMES_DATA[finalResult].label} {FLAMES_DATA[finalResult].emoji}
                    </h3>
                    <p className="text-xs sm:text-sm font-bold text-white/90 mb-2">
                      {FLAMES_DATA[finalResult].tagline}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto mb-5">
                      {FLAMES_DATA[finalResult].description}
                    </p>
                  </>
                )}

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-black text-sm transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> Try Another Pair
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowSubmitModal(true);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4 text-amber-300" /> Save Score
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Session History */}
        {history.length > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-800">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Recent Matches
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                Session Total: {totalScore.toLocaleString()} pts
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {history.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-800/50 border border-slate-800 text-xs"
                >
                  <span className="font-semibold text-slate-200 truncate mr-2">
                    {item.name1} + {item.name2}
                  </span>
                  <span className="font-black text-amber-300 shrink-0">
                    {item.emoji} {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <SubmitScoreModal
        isOpen={showSubmitModal}
        score={totalScore}
        gameId="flames"
        onClose={() => setShowSubmitModal(false)}
      />
    </>
  );
}
