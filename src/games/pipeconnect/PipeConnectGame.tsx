/* eslint-disable */
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import SubmitScoreModal from "@/components/SubmitScoreModal";
import { RotateCcw, Trophy, Volume2, VolumeX, Play } from "lucide-react";

// Directions: 0=Top, 1=Right, 2=Bottom, 3=Left
type PipeType = "source" | "drain" | "straight" | "elbow" | "tee" | "cross" | "block" | "empty";

interface Cell {
  type: PipeType;
  rot: number; // 0, 1, 2, 3 (logical 90 deg steps)
  visualRot: number; // monotonic rotation counter for smooth clockwise CSS spin
  filled: boolean;
}

const BASE_OPENINGS: Record<PipeType, boolean[]> = {
  // [Top, Right, Bottom, Left] at rot = 0
  source: [false, true, false, false],
  drain: [false, false, false, true],
  straight: [false, true, false, true],
  elbow: [true, true, false, false],
  tee: [true, true, false, true],
  cross: [true, true, true, true],
  block: [false, false, false, false],
  empty: [false, false, false, false],
};

function getOpenings(type: PipeType, rot: number): boolean[] {
  const base = BASE_OPENINGS[type];
  const r = ((rot % 4) + 4) % 4;
  return [
    base[(0 - r + 4) % 4],
    base[(1 - r + 4) % 4],
    base[(2 - r + 4) % 4],
    base[(3 - r + 4) % 4],
  ];
}

const DIRS: [number, number][] = [
  [-1, 0], // Top
  [0, 1],  // Right
  [1, 0],  // Bottom
  [0, -1], // Left
];

function computeFlow(
  board: Cell[][],
  startR: number,
  startC: number
): { nextBoard: Cell[][]; reachedDrain: boolean } {
  const N = board.length;
  const nextBoard = board.map((row) => row.map((c) => ({ ...c, filled: false })));
  const queue: [number, number][] = [[startR, startC]];
  nextBoard[startR][startC].filled = true;
  let reachedDrain = false;

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    const cell = nextBoard[r][c];
    if (cell.type === "drain") {
      reachedDrain = true;
    }
    const open = getOpenings(cell.type, cell.rot);

    for (let d = 0; d < 4; d++) {
      if (!open[d]) continue;
      const nr = r + DIRS[d][0];
      const nc = c + DIRS[d][1];
      if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue;
      if (nextBoard[nr][nc].filled) continue;
      const neighborOpen = getOpenings(nextBoard[nr][nc].type, nextBoard[nr][nc].rot);
      if (neighborOpen[(d + 2) % 4]) {
        nextBoard[nr][nc].filled = true;
        queue.push([nr, nc]);
      }
    }
  }

  return { nextBoard, reachedDrain };
}

function shapeFromConnections(conns: boolean[]): { type: PipeType; rot: number } {
  const count = conns.filter(Boolean).length;
  if (count === 4) return { type: "cross", rot: 0 };
  if (count === 3) {
    for (let rot = 0; rot < 4; rot++) {
      const o = getOpenings("tee", rot);
      if (o.every((v, i) => v === conns[i])) return { type: "tee", rot };
    }
  }
  if (count === 2) {
    if ((conns[0] && conns[2]) || (conns[1] && conns[3])) {
      return { type: "straight", rot: conns[0] ? 1 : 0 };
    }
    for (let rot = 0; rot < 4; rot++) {
      const o = getOpenings("elbow", rot);
      if (o.every((v, i) => v === conns[i])) return { type: "elbow", rot };
    }
  }
  return { type: "elbow", rot: 0 };
}

function generatePuzzle(level: number): { board: Cell[][]; startR: number; startC: number } {
  const N = level <= 2 ? 5 : level <= 5 ? 6 : 7;
  const startR = Math.floor(Math.random() * N);
  const startC = 0;
  const endR = Math.floor(Math.random() * N);
  const endC = N - 1;

  let path: [number, number][] = [];
  for (let attempt = 0; attempt < 30; attempt++) {
    const visited = Array.from({ length: N }, () => Array(N).fill(false));
    const curPath: [number, number][] = [[startR, startC]];
    visited[startR][startC] = true;

    const dfs = (r: number, c: number): boolean => {
      if (r === endR && c === endC) return curPath.length >= Math.floor(N * N * 0.52);
      const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      for (const d of order) {
        const nr = r + DIRS[d][0];
        const nc = c + DIRS[d][1];
        if (nr >= 0 && nr < N && nc >= 0 && nc < N && !visited[nr][nc]) {
          if (nr === endR && nc === endC && curPath.length < Math.floor(N * N * 0.45)) continue;
          visited[nr][nc] = true;
          curPath.push([nr, nc]);
          if (dfs(nr, nc)) return true;
          curPath.pop();
        }
      }
      return false;
    };

    if (dfs(startR, startC)) {
      path = curPath;
      break;
    }
  }

  if (path.length === 0) {
    let r = startR;
    let c = startC;
    path.push([r, c]);
    while (c < endC) {
      c++;
      path.push([r, c]);
    }
    while (r !== endR) {
      r += r < endR ? 1 : -1;
      path.push([r, c]);
    }
  }

  const conns: boolean[][][] = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => [false, false, false, false])
  );

  for (let i = 0; i < path.length - 1; i++) {
    const [r1, c1] = path[i];
    const [r2, c2] = path[i + 1];
    for (let d = 0; d < 4; d++) {
      if (r1 + DIRS[d][0] === r2 && c1 + DIRS[d][1] === c2) {
        conns[r1][c1][d] = true;
        conns[r2][c2][(d + 2) % 4] = true;
      }
    }
  }

  const pathSet = new Set(path.map(([r, c]) => `${r},${c}`));
  const board: Cell[][] = Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (__, c) => {
      if (r === startR && c === startC) {
        const firstStepDir = conns[r][c].findIndex(Boolean);
        const rot = (firstStepDir - 1 + 4) % 4;
        return { type: "source" as PipeType, rot, visualRot: rot, filled: true };
      }
      if (r === endR && c === endC) {
        const lastStepDir = conns[r][c].findIndex(Boolean);
        const rot = (lastStepDir - 3 + 4) % 4;
        return { type: "drain" as PipeType, rot, visualRot: rot, filled: false };
      }
      if (pathSet.has(`${r},${c}`)) {
        const { type, rot } = shapeFromConnections(conns[r][c]);
        const scramble = type === "straight" ? (Math.random() < 0.7 ? 1 : 0) : 1 + Math.floor(Math.random() * 3);
        const initRot = (rot + scramble) % 4;
        return { type, rot: initRot, visualRot: initRot, filled: false };
      }
      if (level >= 2 && Math.random() < 0.25) {
        return { type: "block" as PipeType, rot: 0, visualRot: 0, filled: false };
      }
      return { type: "empty" as PipeType, rot: 0, visualRot: 0, filled: false };
    })
  );

  const { nextBoard, reachedDrain } = computeFlow(board, startR, startC);
  if (reachedDrain) {
    const mid = path[Math.floor(path.length / 2)];
    nextBoard[mid[0]][mid[1]].rot = (nextBoard[mid[0]][mid[1]].rot + 1) % 4;
    nextBoard[mid[0]][mid[1]].visualRot += 1;
    return { board: computeFlow(nextBoard, startR, startC).nextBoard, startR, startC };
  }
  return { board: nextBoard, startR, startC };
}

function PipeSVG({ cell }: { cell: Cell }) {
  if (cell.type === "empty") {
    return null;
  }

  if (cell.type === "block") {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-200 rounded-lg border border-slate-300">
        <div className="w-4 h-4 rounded-sm bg-slate-400/70" />
      </div>
    );
  }

  const strokeColor = cell.filled ? "#0369a1" : "#64748b";
  const pipeFill = cell.filled ? "#0ea5e9" : "#94a3b8";
  const innerLine = cell.filled ? "#bae6fd" : "#cbd5e1";

  return (
    <svg
      viewBox="0 0 100 100"
      className="w-full h-full transition-transform duration-150 ease-out"
      style={{ transform: `rotate(${cell.visualRot * 90}deg)` }}
    >
      {cell.type === "source" && (
        <>
          <rect x="46" y="34" width="54" height="32" fill="#0369a1" />
          <rect x="46" y="38" width="54" height="24" fill="#0ea5e9" />
          <rect x="46" y="45" width="54" height="10" fill="#bae6fd" />
          <rect x="92" y="30" width="8" height="40" rx="2" fill="#0369a1" />
          {/* Warm brass tap wheel */}
          <circle cx="46" cy="50" r="28" fill="#d97706" stroke="#92400e" strokeWidth="4" />
          <line x1="25" y1="50" x2="67" y2="50" stroke="#fef3c7" strokeWidth="4" strokeLinecap="round" />
          <line x1="46" y1="29" x2="46" y2="71" stroke="#fef3c7" strokeWidth="4" strokeLinecap="round" />
          <circle cx="46" cy="50" r="9" fill="#fef3c7" stroke="#92400e" strokeWidth="2.5" />
        </>
      )}

      {cell.type === "drain" && (
        <>
          <rect x="0" y="34" width="54" height="32" fill={strokeColor} />
          <rect x="0" y="38" width="54" height="24" fill={pipeFill} />
          <rect x="0" y="45" width="54" height="10" fill={innerLine} />
          <rect x="0" y="30" width="8" height="40" rx="2" fill={strokeColor} />
          <circle
            cx="54"
            cy="50"
            r="28"
            fill={cell.filled ? "#16a34a" : "#e2e8f0"}
            stroke={cell.filled ? "#15803d" : "#64748b"}
            strokeWidth="4"
          />
          <circle
            cx="54"
            cy="50"
            r="12"
            fill={cell.filled ? "#dcfce7" : "#cbd5e1"}
          />
        </>
      )}

      {cell.type === "straight" && (
        <>
          <rect x="0" y="34" width="100" height="32" fill={strokeColor} />
          <rect x="0" y="38" width="100" height="24" fill={pipeFill} />
          <rect x="0" y="45" width="100" height="10" fill={innerLine} />
          <rect x="0" y="30" width="7" height="40" rx="1.5" fill={strokeColor} />
          <rect x="93" y="30" width="7" height="40" rx="1.5" fill={strokeColor} />
        </>
      )}

      {cell.type === "elbow" && (
        <>
          <path d="M 50 0 L 50 50 L 100 50" fill="none" stroke={strokeColor} strokeWidth="32" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 50 0 L 50 50 L 100 50" fill="none" stroke={pipeFill} strokeWidth="24" strokeLinecap="butt" strokeLinejoin="round" />
          <circle cx="50" cy="50" r="12" fill={pipeFill} />
          <path d="M 50 0 L 50 50 L 100 50" fill="none" stroke={innerLine} strokeWidth="10" strokeLinejoin="round" />
          <circle cx="50" cy="50" r="5" fill={innerLine} />
          <rect x="30" y="0" width="40" height="7" rx="1.5" fill={strokeColor} />
          <rect x="93" y="30" width="7" height="40" rx="1.5" fill={strokeColor} />
        </>
      )}

      {cell.type === "tee" && (
        <>
          <rect x="0" y="34" width="100" height="32" fill={strokeColor} />
          <rect x="34" y="0" width="32" height="50" fill={strokeColor} />
          <rect x="0" y="38" width="100" height="24" fill={pipeFill} />
          <rect x="38" y="0" width="24" height="50" fill={pipeFill} />
          <rect x="0" y="45" width="100" height="10" fill={innerLine} />
          <rect x="45" y="0" width="10" height="50" fill={innerLine} />
          <rect x="0" y="30" width="7" height="40" rx="1.5" fill={strokeColor} />
          <rect x="93" y="30" width="7" height="40" rx="1.5" fill={strokeColor} />
          <rect x="30" y="0" width="40" height="7" rx="1.5" fill={strokeColor} />
        </>
      )}

      {cell.type === "cross" && (
        <>
          <rect x="0" y="34" width="100" height="32" fill={strokeColor} />
          <rect x="34" y="0" width="32" height="100" fill={strokeColor} />
          <rect x="0" y="38" width="100" height="24" fill={pipeFill} />
          <rect x="38" y="0" width="24" height="100" fill={pipeFill} />
          <rect x="0" y="45" width="100" height="10" fill={innerLine} />
          <rect x="45" y="0" width="10" height="100" fill={innerLine} />
          <rect x="0" y="30" width="7" height="40" rx="1.5" fill={strokeColor} />
          <rect x="93" y="30" width="7" height="40" rx="1.5" fill={strokeColor} />
          <rect x="30" y="0" width="40" height="7" rx="1.5" fill={strokeColor} />
          <rect x="30" y="93" width="40" height="7" rx="1.5" fill={strokeColor} />
        </>
      )}
    </svg>
  );
}

export default function PipeConnectGame() {
  const [level, setLevel] = useState(1);
  const [board, setBoard] = useState<Cell[][]>([]);
  const [startPos, setStartPos] = useState<[number, number]>([0, 0]);
  const [moves, setMoves] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [gameState, setGameState] = useState<"ready" | "play" | "completing" | "win">("ready");
  const [muted, setMuted] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const winTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  useEffect(() => {
    try {
      setBestScore(Number(localStorage.getItem("pipeconnect_best") || 0));
    } catch {}
    const { board: initBoard, startR, startC } = generatePuzzle(1);
    setBoard(initBoard);
    setStartPos([startR, startC]);

    return () => {
      if (winTimeoutRef.current) clearTimeout(winTimeoutRef.current);
    };
  }, []);

  const startLevel = useCallback((lvl: number, resetScore = false) => {
    if (winTimeoutRef.current) {
      clearTimeout(winTimeoutRef.current);
      winTimeoutRef.current = null;
    }
    const { board: nextB, startR, startC } = generatePuzzle(lvl);
    setLevel(lvl);
    setBoard(nextB);
    setStartPos([startR, startC]);
    setMoves(0);
    if (resetScore) setTotalScore(0);
    setGameState("play");
  }, []);

  const handleCellClick = (r: number, c: number) => {
    if (gameState !== "play" || showSubmitModal) return;
    const cell = board[r][c];
    if (cell.type === "source" || cell.type === "drain" || cell.type === "block" || cell.type === "empty") return;

    const updated = board.map((row, ri) =>
      row.map((item, ci) =>
        ri === r && ci === c
          ? { ...item, rot: (item.rot + 1) % 4, visualRot: item.visualRot + 1 }
          : item
      )
    );

    const { nextBoard, reachedDrain } = computeFlow(updated, startPos[0], startPos[1]);
    setBoard(nextBoard);
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    playTone(360 + ((updated[r][c].rot * 45) % 180), 0.06);

    if (reachedDrain) {
      const N = nextBoard.length;
      const lvlPts = level * 200 + Math.max(50, N * N * 12 - nextMoves * 6);
      const newTotal = totalScore + lvlPts;
      setTotalScore(newTotal);
      if (newTotal > bestScore) {
        setBestScore(newTotal);
        try {
          localStorage.setItem("pipeconnect_best", String(newTotal));
        } catch {}
      }

      // Lock board and keep completed pipes visible for 2 seconds before win overlay
      setGameState("completing");
      playTone(523, 0.14, "sine");
      setTimeout(() => playTone(659, 0.14, "sine"), 110);
      setTimeout(() => playTone(784, 0.25, "sine"), 220);

      winTimeoutRef.current = setTimeout(() => {
        setGameState("win");
        if (level % 3 === 0) {
          setShowSubmitModal(true);
        }
      }, 2000);
    }
  };

  const N = board.length || 5;

  return (
    <>
      <div className="relative w-full max-w-lg mx-auto flex flex-col items-center select-none bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-lg text-slate-800">
        {/* Top HUD */}
        <div className="w-full flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 bg-sky-100 text-sky-800 rounded-lg text-xs sm:text-sm font-bold">
              Level {level}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-500">
              Moves: <strong className="text-slate-800">{moves}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-bold text-slate-800 mr-1">
              {totalScore.toLocaleString()} pts
            </span>
            <button
              type="button"
              onClick={() => setMuted(!muted)}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
              title="Toggle Sound"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => startLevel(level, false)}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
              title="New Layout"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status Banner during 2-second flow reveal */}
        {gameState === "completing" && (
          <div className="w-full mb-2.5 py-1.5 px-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold text-center">
            Connected! Water flowing to drain...
          </div>
        )}

        {/* Pipe Grid */}
        <div className="relative w-full aspect-square max-w-[420px] bg-slate-100 p-2 sm:p-2.5 rounded-xl border border-slate-200">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${N}, minmax(0, 1fr))`,
              gap: "4px",
            }}
            className="w-full h-full"
          >
            {board.map((row, r) =>
              row.map((cell, c) => {
                const isFixed =
                  cell.type === "source" || cell.type === "drain" || cell.type === "block" || cell.type === "empty";
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleCellClick(r, c)}
                    disabled={isFixed || gameState !== "play"}
                    className={`relative w-full h-full rounded-lg overflow-hidden transition-colors ${
                      cell.type === "empty"
                        ? "bg-slate-100/60 border border-slate-200/70"
                        : cell.filled
                        ? "bg-sky-50 ring-1 ring-sky-300"
                        : "bg-white ring-1 ring-slate-200"
                    } ${
                      !isFixed && gameState === "play"
                        ? "hover:bg-slate-50 cursor-pointer active:scale-95"
                        : "cursor-default"
                    }`}
                    aria-label={`Pipe cell ${r + 1},${c + 1}`}
                  >
                    <PipeSVG cell={cell} />
                  </button>
                );
              })
            )}
          </div>

          {/* Ready Overlay */}
          {gameState === "ready" && (
            <div className="absolute inset-0 bg-white/95 rounded-xl flex flex-col items-center justify-center p-6 text-center z-20">
              <h2 className="text-3xl font-black mb-2 text-slate-900">Pipe Connect</h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xs mb-6 leading-relaxed">
                Tap pipe tiles to rotate them 90°. Connect a continuous path from the brass valve to the green drain!
              </p>
              <button
                type="button"
                onClick={() => startLevel(1, true)}
                className="px-7 py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl text-base shadow-sm active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" /> Play
              </button>
            </div>
          )}

          {/* Win Overlay */}
          {gameState === "win" && (
            <div className="absolute inset-0 bg-white/95 rounded-xl flex flex-col items-center justify-center p-6 text-center z-20 animate-in fade-in duration-200">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-1">
                Level {level} Cleared
              </div>
              <h3 className="text-3xl font-black mb-2 text-slate-900">Flow Connected!</h3>
              <p className="text-xs sm:text-sm text-slate-600 mb-6">
                Score: <span className="text-slate-900 font-bold">{totalScore.toLocaleString()}</span> · Best:{" "}
                <span className="text-emerald-600 font-bold">{bestScore.toLocaleString()}</span>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startLevel(level + 1, false)}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm shadow-sm active:scale-95 transition-all cursor-pointer"
                >
                  Next Level
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowSubmitModal(true);
                  }}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-sm shadow-sm active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-amber-400" /> Save Score
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Info */}
        <div className="w-full flex items-center justify-between text-xs text-slate-500 mt-3 px-1">
          <span>Tap any pipe tile to rotate 90° clockwise</span>
          {totalScore > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowSubmitModal(true);
              }}
              className="text-sky-600 hover:text-sky-700 font-bold flex items-center gap-1 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-500" /> Save Score
            </button>
          )}
        </div>
      </div>

      <SubmitScoreModal
        isOpen={showSubmitModal}
        score={totalScore}
        gameId="pipeconnect"
        onClose={() => setShowSubmitModal(false)}
      />
    </>
  );
}
