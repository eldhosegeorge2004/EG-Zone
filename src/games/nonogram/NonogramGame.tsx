/* eslint-disable */
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import SubmitScoreModal from "@/components/SubmitScoreModal";
import { RotateCcw, Trophy, Heart, Lightbulb, Volume2, VolumeX, Play, Square, X } from "lucide-react";

type Difficulty = "easy" | "medium" | "hard";
type CellMark = "empty" | "filled" | "cross";

const DIFFICULTIES: Record<Difficulty, { label: string; size: number; basePts: number; fillRate: number }> = {
  easy: { label: "5×5", size: 5, basePts: 500, fillRate: 0.62 },
  medium: { label: "8×8", size: 8, basePts: 1100, fillRate: 0.58 },
  hard: { label: "10×10", size: 10, basePts: 1800, fillRate: 0.55 },
};

const CURATED_5X5: { name: string; grid: number[][] }[] = [
  {
    name: "Heart",
    grid: [
      [0, 1, 0, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
    ],
  },
  {
    name: "Smiley",
    grid: [
      [0, 1, 0, 1, 0],
      [0, 1, 0, 1, 0],
      [0, 0, 0, 0, 0],
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0],
    ],
  },
  {
    name: "Rocket",
    grid: [
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [0, 1, 0, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 0, 1, 0, 1],
    ],
  },
  {
    name: "Crown",
    grid: [
      [1, 0, 1, 0, 1],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 0, 0, 0, 0],
    ],
  },
];

function computeClues(line: number[]): number[] {
  const clues: number[] = [];
  let run = 0;
  for (const val of line) {
    if (val === 1) {
      run++;
    } else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues.length > 0 ? clues : [0];
}

function generateNonogram(diff: Difficulty): { solution: number[][]; name: string } {
  const { size, fillRate } = DIFFICULTIES[diff];
  if (diff === "easy" && Math.random() < 0.7) {
    const pick = CURATED_5X5[Math.floor(Math.random() * CURATED_5X5.length)];
    return { solution: pick.grid.map((r) => [...r]), name: pick.name };
  }

  // Generate balanced puzzle avoiding completely empty rows/cols
  const grid: number[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => (Math.random() < fillRate ? 1 : 0))
  );

  for (let r = 0; r < size; r++) {
    if (grid[r].every((v) => v === 0)) {
      grid[r][Math.floor(Math.random() * size)] = 1;
    }
  }
  for (let c = 0; c < size; c++) {
    if (grid.every((row) => row[c] === 0)) {
      grid[Math.floor(Math.random() * size)][c] = 1;
    }
  }

  return { solution: grid, name: `${size}×${size} Pattern` };
}

export default function NonogramGame() {
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [solution, setSolution] = useState<number[][]>([]);
  const [board, setBoard] = useState<CellMark[][]>([]);
  const [puzzleName, setPuzzleName] = useState("Heart");
  const [tool, setTool] = useState<"fill" | "cross">("fill");
  const [lives, setLives] = useState(3);
  const [hints, setHints] = useState(3);
  const [timer, setTimer] = useState(0);
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState<"ready" | "play" | "win" | "gameover">("ready");
  const [muted, setMuted] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const playTone = useCallback(
    (freq: number, dur = 0.08, type: OscillatorType = "triangle") => {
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

  const startGame = useCallback((diff: Difficulty) => {
    const { solution: sol, name } = generateNonogram(diff);
    const size = sol.length;
    setDifficulty(diff);
    setSolution(sol);
    setPuzzleName(name);
    setBoard(Array.from({ length: size }, () => Array<CellMark>(size).fill("empty")));
    setLives(3);
    setHints(3);
    setTimer(0);
    setScore(0);
    setGameState("play");
  }, []);

  useEffect(() => {
    const { solution: sol, name } = generateNonogram("easy");
    setSolution(sol);
    setPuzzleName(name);
    setBoard(Array.from({ length: sol.length }, () => Array<CellMark>(sol.length).fill("empty")));
  }, []);

  useEffect(() => {
    if (gameState !== "play") return;
    const id = setInterval(() => setTimer((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [gameState]);

  const checkSolved = (nextBoard: CellMark[][], sol: number[][]) => {
    for (let r = 0; r < sol.length; r++) {
      for (let c = 0; c < sol.length; c++) {
        if (sol[r][c] === 1 && nextBoard[r][c] !== "filled") return false;
      }
    }
    return true;
  };

  const applyCellAction = (r: number, c: number, action: "fill" | "cross") => {
    if (gameState !== "play" || showSubmitModal) return;
    if (board[r][c] === "filled") return; // already filled

    const nextBoard = board.map((row) => [...row]);

    if (action === "cross") {
      nextBoard[r][c] = nextBoard[r][c] === "cross" ? "empty" : "cross";
      setBoard(nextBoard);
      playTone(280, 0.05);
      return;
    }

    // Action === "fill"
    if (solution[r][c] === 1) {
      nextBoard[r][c] = "filled";
      setBoard(nextBoard);
      playTone(520, 0.08);

      if (checkSolved(nextBoard, solution)) {
        const { basePts } = DIFFICULTIES[difficulty];
        const computedScore = Math.max(
          100,
          basePts + lives * 150 + Math.max(50, 600 - timer * 3) - (3 - hints) * 50
        );
        setScore(computedScore);
        setGameState("win");
        setShowSubmitModal(true);
        playTone(523, 0.14, "sine");
        setTimeout(() => playTone(659, 0.14, "sine"), 110);
        setTimeout(() => playTone(784, 0.25, "sine"), 220);
      }
    } else {
      // Mistake! Auto-mark as cross and deduct a heart
      nextBoard[r][c] = "cross";
      setBoard(nextBoard);
      const nextLives = lives - 1;
      setLives(nextLives);
      playTone(160, 0.2, "sawtooth");
      if (nextLives <= 0) {
        setGameState("gameover");
      }
    }
  };

  const handleHint = () => {
    if (gameState !== "play" || hints <= 0) return;
    const candidates: [number, number][] = [];
    for (let r = 0; r < solution.length; r++) {
      for (let c = 0; c < solution.length; c++) {
        if (solution[r][c] === 1 && board[r][c] !== "filled") {
          candidates.push([r, c]);
        }
      }
    }
    if (candidates.length === 0) return;
    const [hr, hc] = candidates[Math.floor(Math.random() * candidates.length)];
    setHints((h) => h - 1);
    applyCellAction(hr, hc, "fill");
  };

  const size = solution.length || 5;
  const rowClues = solution.map((row) => computeClues(row));
  const colClues = Array.from({ length: size }, (_, c) =>
    computeClues(solution.map((row) => row[c]))
  );

  // Check if a row/col is already fully solved by the user
  const isRowDone = (r: number) =>
    solution[r]?.every((val, c) => (val === 1 ? board[r]?.[c] === "filled" : true));
  const isColDone = (c: number) =>
    solution.every((row, r) => (row[c] === 1 ? board[r]?.[c] === "filled" : true));

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <>
      <div className="relative w-full max-w-xl mx-auto flex flex-col items-center select-none bg-white rounded-3xl p-4 sm:p-6 border-2 border-slate-200 shadow-xl text-slate-800">
        {/* Difficulty & Status Bar */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-1.5">
            {(["easy", "medium", "hard"] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => startGame(d)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  difficulty === d
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {DIFFICULTIES[d].label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${
                    i < lives ? "text-rose-500 fill-rose-500" : "text-slate-300"
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-black text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
              {formatTime(timer)}
            </span>
            <button
              type="button"
              onClick={() => setMuted(!muted)}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              title="Toggle Sound"
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-indigo-600" />}
            </button>
          </div>
        </div>

        {/* Nonogram Board */}
        <div className="relative w-full max-w-[440px] bg-slate-50 p-2 sm:p-3 rounded-2xl border border-slate-200">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `auto repeat(${size}, minmax(0, 1fr))`,
              gap: "3px",
            }}
            className="w-full"
          >
            {/* Top-left corner spacer */}
            <div className="flex items-end justify-center pb-1 pr-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">{size}×{size}</span>
            </div>

            {/* Column Clues */}
            {colClues.map((clues, c) => (
              <div
                key={`col-${c}`}
                className={`flex flex-col items-center justify-end pb-1 rounded-t-lg text-[10px] sm:text-xs font-black leading-tight ${
                  isColDone(c) ? "text-slate-300" : "text-slate-700 bg-slate-100/80"
                }`}
              >
                {clues.map((num, idx) => (
                  <span key={idx}>{num}</span>
                ))}
              </div>
            ))}

            {/* Rows: Row Clue + Cells */}
            {solution.map((row, r) => (
              <div key={`row-wrap-${r}`} className="contents">
                {/* Row Clue */}
                <div
                  className={`flex items-center justify-end gap-1 pr-2 pl-1 rounded-l-lg text-[10px] sm:text-xs font-black ${
                    isRowDone(r) ? "text-slate-300" : "text-slate-700 bg-slate-100/80"
                  }`}
                >
                  {rowClues[r].map((num, idx) => (
                    <span key={idx}>{num}</span>
                  ))}
                </div>

                {/* Cells */}
                {row.map((_, c) => {
                  const mark = board[r]?.[c] || "empty";
                  const thickRight = size >= 8 && (c + 1) % 5 === 0 && c < size - 1;
                  const thickBottom = size >= 8 && (r + 1) % 5 === 0 && r < size - 1;
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => applyCellAction(r, c, tool)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        applyCellAction(r, c, "cross");
                      }}
                      className={`aspect-square w-full rounded-[4px] border flex items-center justify-center transition-all cursor-pointer ${
                        mark === "filled"
                          ? "bg-indigo-600 border-indigo-700 shadow-inner"
                          : mark === "cross"
                          ? "bg-slate-100 border-slate-300 text-rose-400"
                          : "bg-white border-slate-300 hover:bg-indigo-50"
                      } ${thickRight ? "mr-0.5" : ""} ${thickBottom ? "mb-0.5" : ""}`}
                      aria-label={`Row ${r + 1} Col ${c + 1}`}
                    >
                      {mark === "cross" && <X className="w-3/5 h-3/5 stroke-[3]" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Ready Overlay */}
          {gameState === "ready" && (
            <div className="absolute inset-0 bg-slate-900/85 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center p-6 text-center text-white z-20">
              <h2 className="text-3xl sm:text-4xl font-black mb-2">Nonogram</h2>
              <p className="text-xs sm:text-sm text-slate-200 max-w-xs mb-6 leading-relaxed">
                Use the number clues on each row and column to fill the matching squares and reveal the hidden pattern!
              </p>
              <button
                type="button"
                onClick={() => startGame(difficulty)}
                className="px-7 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl text-base shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" /> Start Puzzle
              </button>
            </div>
          )}

          {/* Win Overlay */}
          {gameState === "win" && (
            <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-6 text-center text-white z-20 animate-in fade-in zoom-in-95 duration-200">
              <div className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-1">
                {puzzleName} Solved!
              </div>
              <h3 className="text-3xl font-black mb-2">Mastermind! 🧩</h3>
              <p className="text-xs sm:text-sm text-slate-300 mb-6">
                Score: <span className="text-amber-400 font-black">{score.toLocaleString()}</span> · Time:{" "}
                <span className="text-emerald-400 font-bold">{formatTime(timer)}</span>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startGame(difficulty)}
                  className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black rounded-xl text-sm shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  New Puzzle
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowSubmitModal(true);
                  }}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-sm shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-amber-300" /> Save Score
                </button>
              </div>
            </div>
          )}

          {/* Game Over Overlay */}
          {gameState === "gameover" && (
            <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-6 text-center text-white z-20 animate-in fade-in zoom-in-95 duration-200">
              <h3 className="text-3xl font-black text-rose-400 mb-2">Out of Hearts!</h3>
              <p className="text-xs sm:text-sm text-slate-300 mb-6">
                You made 3 wrong fills. Use the X tool to mark empty spaces safely!
              </p>
              <button
                type="button"
                onClick={() => startGame(difficulty)}
                className="px-6 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-black rounded-xl text-sm shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}
        </div>

        {/* Bottom Tool Controls */}
        <div className="w-full flex flex-wrap items-center justify-center gap-2.5 mt-4">
          <button
            type="button"
            onClick={() => setTool("fill")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
              tool === "fill"
                ? "bg-indigo-600 text-white border-indigo-700 shadow-sm"
                : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
            }`}
          >
            <Square className="w-3.5 h-3.5 fill-current" /> Fill
          </button>
          <button
            type="button"
            onClick={() => setTool("cross")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
              tool === "cross"
                ? "bg-rose-500 text-white border-rose-600 shadow-sm"
                : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
            }`}
          >
            <X className="w-3.5 h-3.5 stroke-[3]" /> Mark X
          </button>
          <button
            type="button"
            onClick={handleHint}
            disabled={hints <= 0 || gameState !== "play"}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-100 text-amber-700 hover:bg-amber-200 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5" /> Hint ({hints})
          </button>
          <button
            type="button"
            onClick={() => startGame(difficulty)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> New
          </button>
        </div>
      </div>

      <SubmitScoreModal
        isOpen={showSubmitModal}
        score={score}
        gameId="nonogram"
        onClose={() => setShowSubmitModal(false)}
      />
    </>
  );
}
