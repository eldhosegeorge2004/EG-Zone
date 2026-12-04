/* eslint-disable */
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import SubmitScoreModal from "@/components/SubmitScoreModal";
import { Undo2, RotateCcw, Trophy, Volume2, VolumeX } from "lucide-react";

const COLORS = [
  "#e63946",
  "#f4a261",
  "#f1d302",
  "#2a9d8f",
  "#3a86ff",
  "#8338ec",
  "#ff70a6",
  "#6a994e",
  "#8d5524",
  "#00b4d8",
];

const CAP = 4;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Tube = number[];

function generateTubes(level: number): Tube[] {
  const cols = Math.min(3 + level, COLORS.length);
  const pool: number[] = [];
  for (let c = 0; c < cols; c++) {
    for (let i = 0; i < CAP; i++) pool.push(c);
  }

  let t: Tube[] = [];
  for (let attempt = 0; attempt < 30; attempt++) {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    t = [];
    for (let i = 0; i < cols; i++) {
      t.push(pool.slice(i * CAP, i * CAP + CAP));
    }
    if (!t.some((x) => x.every((v) => v === x[0]))) break;
  }
  t.push([], []);
  return t;
}

function runLen(t: Tube): number {
  let n = 0;
  for (let i = t.length - 1; i >= 0 && t[i] === t[t.length - 1]; i--) n++;
  return n;
}

function isSolved(tubes: Tube[]): boolean {
  return tubes.every((t) => t.length === 0 || (t.length === CAP && t.every((v) => v === t[0])));
}

export default function WaterSortGame() {
  const [level, setLevel] = useState(1);
  const [tubes, setTubes] = useState<Tube[]>([]);
  const [initial, setInitial] = useState<Tube[]>([]);
  const [hist, setHist] = useState<Tube[][]>([]);
  const [sel, setSel] = useState<number>(-1);
  const [moves, setMoves] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [mixing, setMixing] = useState(true);
  const [busy, setBusy] = useState(false);
  const [won, setWon] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // Pouring animation state
  const [streamStyle, setStreamStyle] = useState<{
    visible: boolean;
    color: string;
    left: number;
    top: number;
    height: number;
    opacity: number;
  }>({ visible: false, color: COLORS[0], left: 0, top: 0, height: 0, opacity: 1 });

  const tubeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const init = generateTubes(1);
    setTubes(init.map((t) => [...t]));
    setInitial(init.map((t) => [...t]));
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const playTone = useCallback(
    (freq: number, dur = 0.08, type: OscillatorType = "sine") => {
      if (muted) return;
      try {
        if (!audioCtxRef.current) {
          const AC = window.AudioContext || (window as any).webkitAudioContext;
          audioCtxRef.current = new AC();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.07, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
      } catch {}
    },
    [muted]
  );

  const canPour = useCallback(
    (a: number, b: number, currentTubes: Tube[], mixMode: boolean) => {
      if (a === b || !currentTubes[a]?.length || currentTubes[b]?.length >= CAP) return false;
      return (
        mixMode ||
        currentTubes[b].length === 0 ||
        currentTubes[b][currentTubes[b].length - 1] === currentTubes[a][currentTubes[a].length - 1]
      );
    },
    []
  );

  const startLevel = useCallback((lvl: number, copy?: Tube[]) => {
    const nextTubes = (copy || generateTubes(lvl)).map((t) => [...t]);
    setLevel(lvl);
    setTubes(nextTubes);
    if (!copy) setInitial(nextTubes.map((t) => [...t]));
    setSel(-1);
    setMoves(0);
    setHist([]);
    setBusy(false);
    setWon(false);
  }, []);

  const pour = async (a: number, b: number) => {
    const A = tubeRefs.current[a];
    const B = tubeRefs.current[b];
    if (!A || !B) return;

    setBusy(true);
    setHist((prev) => [...prev, tubes.map((t) => [...t])]);
    setSel(-1);

    // Measure before transform
    A.style.transition = "none";
    void A.offsetWidth;
    const ra = A.getBoundingClientRect();
    const rb = B.getBoundingClientRect();
    const dir = ra.left < rb.left ? 1 : -1;
    const ox = dir > 0 ? ra.right : ra.left;
    const oy = ra.top;
    const rimY = rb.top - 42;
    const rimX = rb.left + rb.width / 2 + dir * 9;

    const workingTubes = tubes.map((t) => [...t]);
    const colorIdx = workingTubes[a][workingTubes[a].length - 1];
    const count = Math.min(runLen(workingTubes[a]), CAP - workingTubes[b].length);

    A.style.zIndex = "30";
    A.style.transformOrigin = dir > 0 ? "100% 0" : "0 0";
    void A.offsetWidth;
    A.style.transition = "transform 0.45s ease-in-out";
    A.style.transform = `translate(${rimX - ox}px, ${rimY - oy}px) rotate(${dir * 68}deg)`;

    await wait(460);
    if (!mountedRef.current) return;

    const unit = (rb.height - 3) / CAP;
    const floor = rb.bottom - 3;

    for (let k = 0; k < count; k++) {
      if (!mountedRef.current) return;
      const surf = floor - (workingTubes[b].length + 1) * unit;
      setStreamStyle({
        visible: true,
        color: COLORS[colorIdx],
        left: rb.left + rb.width / 2,
        top: rimY,
        height: Math.max(8, surf - rimY),
        opacity: 1,
      });

      workingTubes[a].pop();
      workingTubes[b].push(colorIdx);
      setTubes(workingTubes.map((t) => [...t]));
      playTone(460 + k * 55, 0.09);
      await wait(300);
    }

    if (!mountedRef.current) return;
    setStreamStyle((s) => ({ ...s, opacity: 0 }));
    await wait(140);
    if (!mountedRef.current) return;
    setStreamStyle((s) => ({ ...s, visible: false, height: 0 }));

    A.style.transition = "transform 0.45s ease-in-out";
    A.style.transform = "";
    await wait(460);
    if (!mountedRef.current) return;

    A.style.zIndex = "";
    A.style.transformOrigin = "";
    A.style.transition = "";

    const nextMoves = moves + 1;
    setMoves(nextMoves);
    setBusy(false);

    if (isSolved(workingTubes)) {
      const lvlPts = level * 200 + Math.max(50, 300 - nextMoves * 5);
      setTotalScore((prev) => prev + lvlPts);
      setWon(true);
      playTone(523, 0.14, "triangle");
      setTimeout(() => playTone(659, 0.14, "triangle"), 110);
      setTimeout(() => playTone(784, 0.25, "triangle"), 220);

      if (level % 3 === 0) {
        setShowSubmitModal(true);
      }
    }
  };

  const handleTap = (i: number) => {
    if (busy || won || showSubmitModal) return;
    if (sel === -1) {
      if (tubes[i].length) {
        setSel(i);
        playTone(400, 0.05);
      }
      return;
    }
    if (sel === i) {
      setSel(-1);
      return;
    }
    if (canPour(sel, i, tubes, mixing)) {
      pour(sel, i);
    } else if (tubes[i].length) {
      setSel(i);
      playTone(400, 0.05);
    } else {
      setSel(-1);
    }
  };

  const handleUndo = () => {
    if (!hist.length || busy || won) return;
    const prev = hist[hist.length - 1];
    setHist((h) => h.slice(0, -1));
    setTubes(prev);
    setMoves((m) => Math.max(0, m - 1));
    setSel(-1);
    playTone(300, 0.07);
  };

  const sortedCount = tubes.filter((t) => t.length === CAP && t.every((v) => v === t[0])).length;
  const nonEmptyCount = tubes.filter((t) => t.length > 0).length;
  const anyMovesLeft = tubes.some((_, a) => tubes.some((__, b) => canPour(a, b, tubes, mixing)));

  const helpText = !anyMovesLeft && !won
    ? "No moves left. Undo or restart."
    : mixing
    ? "Mixing is on: pour onto any tube with room."
    : "Mixing is off: pour only onto the same color or an empty tube.";

  return (
    <>
      <div
        className="relative w-full max-w-2xl mx-auto flex flex-col items-center select-none rounded-3xl p-4 sm:p-6 shadow-xl border border-cyan-200/80 text-[#0f2d38]"
        style={{
          background: "radial-gradient(120% 80% at 50% 0%, #eaf7f9, #bfe3ee)",
        }}
      >
        {/* Top Stats & Controls Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-2.5">
          <span className="bg-white/75 backdrop-blur-sm px-3.5 py-1.5 rounded-xl font-semibold text-xs sm:text-sm shadow-sm">
            Level {level}
          </span>
          <span className="bg-white/75 backdrop-blur-sm px-3.5 py-1.5 rounded-xl font-semibold text-xs sm:text-sm shadow-sm">
            Moves {moves}
          </span>
          <span className="bg-white/75 backdrop-blur-sm px-3.5 py-1.5 rounded-xl font-semibold text-xs sm:text-sm shadow-sm">
            Sorted {sortedCount}/{nonEmptyCount}
          </span>
          <span className="bg-white/75 backdrop-blur-sm px-3.5 py-1.5 rounded-xl font-bold text-xs sm:text-sm text-[#0f7c8f] shadow-sm">
            {totalScore.toLocaleString()} pts
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!hist.length || busy || won}
            className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-white/80 hover:bg-white text-[#0f2d38] font-semibold text-xs sm:text-sm shadow-sm disabled:opacity-40 transition-all cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={() => !busy && startLevel(level, initial)}
            disabled={busy}
            className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-white/80 hover:bg-white text-[#0f2d38] font-semibold text-xs sm:text-sm shadow-sm disabled:opacity-40 transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restart
          </button>
          <button
            type="button"
            onClick={() => {
              if (busy) return;
              setMixing((m) => !m);
              setSel(-1);
            }}
            aria-pressed={mixing}
            className={`px-3.5 py-1.5 rounded-xl font-semibold text-xs sm:text-sm shadow-sm transition-all cursor-pointer ${
              mixing
                ? "bg-[#0f7c8f] text-white"
                : "bg-white/80 text-[#0f2d38] hover:bg-white"
            }`}
          >
            Mixing: {mixing ? "On" : "Off"}
          </button>
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            className="p-1.5 rounded-xl bg-white/80 hover:bg-white text-[#0f2d38] shadow-sm transition-all cursor-pointer"
            title="Toggle Sound"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#0f7c8f]" />}
          </button>
          {totalScore > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowSubmitModal(true);
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white text-[#0f7c8f] font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-500" /> Save Score
            </button>
          )}
        </div>

        {/* Status / Help Message */}
        <div className="text-xs sm:text-sm text-[#4f7380] font-medium text-center min-h-[20px]">
          {helpText}
        </div>

        {/* Tubes Board */}
        <div className="flex flex-wrap gap-x-5 gap-y-12 sm:gap-x-6 sm:gap-y-16 justify-center max-w-[600px] pt-16 pb-6 px-2">
          {tubes.map((tube, i) => {
            const isSelected = sel === i;
            const isDone = tube.length === CAP && tube.every((v) => v === tube[0]);
            return (
              <div
                key={i}
                ref={(el) => {
                  tubeRefs.current[i] = el;
                }}
                role="button"
                tabIndex={0}
                aria-label={`Tube ${i + 1}`}
                onClick={() => handleTap(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleTap(i);
                  }
                }}
                className={`relative w-[54px] h-[180px] flex flex-col-reverse overflow-hidden cursor-pointer transition-transform duration-200 border-[3px] border-t-0 rounded-b-[30px] ${
                  isDone
                    ? "border-[#0f7c8f] shadow-[0_0_18px_rgba(15,124,143,0.45),0_14px_14px_-8px_rgba(15,60,80,0.22)]"
                    : "border-[rgba(70,125,145,0.7)] shadow-[0_14px_14px_-8px_rgba(15,60,80,0.22),inset_0_0_10px_rgba(255,255,255,0.3)]"
                } ${isSelected ? "-translate-y-6 shadow-[0_30px_20px_-12px_rgba(15,60,80,0.3)]" : ""}`}
                style={{
                  background:
                    "linear-gradient(90deg, rgba(255,255,255,0.55), rgba(255,255,255,0.12) 40%, rgba(255,255,255,0.12) 70%, rgba(255,255,255,0.55))",
                }}
              >
                {/* Glass highlight reflections */}
                <div
                  className="absolute left-[7px] top-[10px] bottom-[30px] w-[6px] rounded-full pointer-events-none z-10"
                  style={{ background: "linear-gradient(rgba(255,255,255,0.75), rgba(255,255,255,0.05))" }}
                />
                <div className="absolute right-[7px] top-[14px] bottom-[40px] w-[3px] rounded-full bg-white/25 pointer-events-none z-10" />

                {tube.map((colorIdx, layerIdx) => (
                  <div
                    key={layerIdx}
                    className="w-full h-1/4 flex-none transition-all duration-300"
                    style={{
                      backgroundColor: COLORS[colorIdx],
                      backgroundImage:
                        "linear-gradient(90deg, rgba(255,255,255,0.35), rgba(255,255,255,0) 30%, rgba(0,0,0,0.16))",
                      boxShadow:
                        "inset 0 4px 0 rgba(255,255,255,0.32), inset 0 -1px 0 rgba(0,0,0,0.08)",
                    }}
                  />
                ))}
              </div>
            );
          })}
        </div>

        {/* Win Overlay */}
        {won && (
          <div className="absolute inset-0 bg-[rgba(8,28,36,0.6)] backdrop-blur-xs rounded-3xl flex items-center justify-center p-6 z-40">
            <div className="bg-[#eaf7f9] text-[#0f2d38] px-8 py-7 rounded-3xl text-center shadow-2xl max-w-xs w-full">
              <h2 className="text-2xl font-bold mb-1">Level {level} complete!</h2>
              <p className="text-sm text-[#4f7380] mb-5">
                Solved in {moves} moves · {totalScore.toLocaleString()} pts
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => startLevel(level + 1)}
                  className="w-full py-2.5 rounded-xl bg-[#0f7c8f] hover:brightness-110 text-white font-semibold text-sm shadow-md transition-all cursor-pointer"
                >
                  Next level
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowSubmitModal(true);
                  }}
                  className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-50 text-[#0f2d38] font-semibold text-sm shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-amber-500" /> Save Score
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Pouring Liquid Stream */}
      {streamStyle.visible && (
        <div
          style={{
            position: "fixed",
            left: streamStyle.left,
            top: streamStyle.top,
            width: "7px",
            marginLeft: "-3px",
            height: streamStyle.height,
            background: streamStyle.color,
            borderRadius: "4px",
            zIndex: 50,
            pointerEvents: "none",
            opacity: streamStyle.opacity,
            transition: "height 0.25s ease-in, opacity 0.15s",
            boxShadow: "inset 2px 0 0 rgba(255,255,255,0.35)",
          }}
        />
      )}

      <SubmitScoreModal
        isOpen={showSubmitModal}
        score={totalScore}
        gameId="watersort"
        onClose={() => setShowSubmitModal(false)}
      />
    </>
  );
}
