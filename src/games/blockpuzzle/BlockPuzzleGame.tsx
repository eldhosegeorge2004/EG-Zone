/* eslint-disable */
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import SubmitScoreModal from "@/components/SubmitScoreModal";
import { RotateCcw, Trophy, Volume2, VolumeX, Play } from "lucide-react";

const GRID_SIZE = 10;

interface ShapeDef {
  cells: [number, number][]; // [row, col]
  color: string;
}

const PIECE_COLORS = [
  "#f43f5e", // rose
  "#3b82f6", // blue
  "#10b981", // emerald
  "#f59e0b", // amber
  "#8b5cf6", // violet
  "#06b6d4", // cyan
  "#ec4899", // pink
  "#f97316", // orange
];

const SHAPES: [number, number][][] = [
  // Single & Lines
  [[0, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
  [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
  // Squares
  [[0, 0], [0, 1], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
  // Small Ls
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [1, 0]],
  [[0, 0], [0, 1], [1, 1]],
  [[0, 1], [1, 0], [1, 1]],
  // Big Ls
  [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]],
  [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
  [[0, 2], [1, 2], [2, 0], [2, 1], [2, 2]],
  // T / Z / Medium Ls
  [[0, 0], [0, 1], [0, 2], [1, 1]],
  [[0, 0], [0, 1], [1, 1], [1, 2]],
  [[0, 0], [1, 0], [2, 0], [2, 1]],
  [[0, 1], [1, 1], [2, 1], [2, 0]],
];

function randomPiece(): ShapeDef {
  const cells = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  const color = PIECE_COLORS[Math.floor(Math.random() * PIECE_COLORS.length)];
  return { cells, color };
}

function createEmptyGrid(): (string | null)[][] {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
}

function canPlace(grid: (string | null)[][], piece: ShapeDef, row: number, col: number): boolean {
  for (const [dr, dc] of piece.cells) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE || grid[r][c] !== null) {
      return false;
    }
  }
  return true;
}

function hasAnyValidMove(grid: (string | null)[][], tray: (ShapeDef | null)[]): boolean {
  for (const piece of tray) {
    if (!piece) continue;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (canPlace(grid, piece, r, c)) return true;
      }
    }
  }
  return false;
}

function getPieceBounds(cells: [number, number][]) {
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of cells) {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  return { rows: maxR + 1, cols: maxC + 1 };
}

export default function BlockPuzzleGame() {
  const [grid, setGrid] = useState<(string | null)[][]>(() => createEmptyGrid());
  const [tray, setTray] = useState<(ShapeDef | null)[]>(() => [randomPiece(), randomPiece(), randomPiece()]);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [linesCleared, setLinesCleared] = useState(0);
  const [gameState, setGameState] = useState<"ready" | "play" | "gameover">("ready");
  const [muted, setMuted] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // Selection / Dragging state
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [dragging, setDragging] = useState<{
    idx: number;
    x: number;
    y: number;
    isTouch: boolean;
  } | null>(null);
  const [clearingCells, setClearingCells] = useState<Set<string>>(new Set());

  const gridRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playTone = useCallback(
    (freq: number, dur = 0.09, type: OscillatorType = "triangle") => {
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
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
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
      setBestScore(Number(localStorage.getItem("blockpuzzle_best") || 0));
    } catch {}
  }, []);

  const startGame = () => {
    setGrid(createEmptyGrid());
    setTray([randomPiece(), randomPiece(), randomPiece()]);
    setScore(0);
    setLinesCleared(0);
    setSelectedIdx(null);
    setHoverCell(null);
    setDragging(null);
    setClearingCells(new Set());
    setGameState("play");
    playTone(440, 0.1);
  };

  const placePieceAt = useCallback(
    (pieceIdx: number, row: number, col: number) => {
      const piece = tray[pieceIdx];
      if (!piece || gameState !== "play") return false;
      if (!canPlace(grid, piece, row, col)) return false;

      const nextGrid = grid.map((r) => [...r]);
      for (const [dr, dc] of piece.cells) {
        nextGrid[row + dr][col + dc] = piece.color;
      }

      // Check full rows and columns
      const fullRows: number[] = [];
      const fullCols: number[] = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        if (nextGrid[r].every((cell) => cell !== null)) fullRows.push(r);
      }
      for (let c = 0; c < GRID_SIZE; c++) {
        let full = true;
        for (let r = 0; r < GRID_SIZE; r++) {
          if (nextGrid[r][c] === null) {
            full = false;
            break;
          }
        }
        if (full) fullCols.push(c);
      }

      const clearedSet = new Set<string>();
      for (const r of fullRows) {
        for (let c = 0; c < GRID_SIZE; c++) clearedSet.add(`${r},${c}`);
      }
      for (const c of fullCols) {
        for (let r = 0; r < GRID_SIZE; r++) clearedSet.add(`${r},${c}`);
      }

      const linesCount = fullRows.length + fullCols.length;
      const placedPts = piece.cells.length * 10;
      const lineBonus = linesCount > 0 ? linesCount * linesCount * 100 : 0;
      const newScore = score + placedPts + lineBonus;

      if (linesCount > 0) {
        setClearingCells(clearedSet);
        setTimeout(() => setClearingCells(new Set()), 220);
        for (const r of fullRows) {
          for (let c = 0; c < GRID_SIZE; c++) nextGrid[r][c] = null;
        }
        for (const c of fullCols) {
          for (let r = 0; r < GRID_SIZE; r++) nextGrid[r][c] = null;
        }
        setLinesCleared((prev) => prev + linesCount);
        playTone(580 + linesCount * 90, 0.18, "sine");
      } else {
        playTone(340, 0.07);
      }

      setScore(newScore);
      if (newScore > bestScore) {
        setBestScore(newScore);
        try {
          localStorage.setItem("blockpuzzle_best", String(newScore));
        } catch {}
      }

      let nextTray = tray.map((p, i) => (i === pieceIdx ? null : p));
      if (nextTray.every((p) => p === null)) {
        nextTray = [randomPiece(), randomPiece(), randomPiece()];
      }

      setGrid(nextGrid);
      setTray(nextTray);
      setSelectedIdx(null);
      setHoverCell(null);

      if (!hasAnyValidMove(nextGrid, nextTray)) {
        setGameState("gameover");
        setShowSubmitModal(true);
        playTone(170, 0.35, "sawtooth");
      }

      return true;
    },
    [tray, gameState, grid, score, bestScore, playTone]
  );

  // Convert screen coordinates to grid [row, col]
  const getGridCoords = useCallback(
    (clientX: number, clientY: number, piece: ShapeDef, isTouch: boolean): [number, number] | null => {
      if (!gridRef.current) return null;
      const rect = gridRef.current.getBoundingClientRect();
      const cellSize = rect.width / GRID_SIZE;
      const bounds = getPieceBounds(piece.cells);

      // Center piece under pointer, lift slightly on touch so finger doesn't hide it
      const offsetY = isTouch ? -cellSize * 1.4 : 0;
      const relX = clientX - rect.left - (bounds.cols * cellSize) / 2 + cellSize / 2;
      const relY = clientY + offsetY - rect.top - (bounds.rows * cellSize) / 2 + cellSize / 2;

      const col = Math.round(relX / cellSize);
      const row = Math.round(relY / cellSize);

      if (row < -1 || row >= GRID_SIZE || col < -1 || col >= GRID_SIZE) return null;
      return [row, col];
    },
    []
  );

  // Global pointer listeners while dragging
  useEffect(() => {
    if (!dragging) return;

    const handleMove = (e: PointerEvent) => {
      const piece = tray[dragging.idx];
      if (!piece) return;
      setDragging((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
      const coords = getGridCoords(e.clientX, e.clientY, piece, dragging.isTouch);
      setHoverCell(coords);
    };

    const handleUp = (e: PointerEvent) => {
      const piece = tray[dragging.idx];
      if (piece) {
        const coords = getGridCoords(e.clientX, e.clientY, piece, dragging.isTouch);
        if (coords && canPlace(grid, piece, coords[0], coords[1])) {
          placePieceAt(dragging.idx, coords[0], coords[1]);
        }
      }
      setDragging(null);
      setHoverCell(null);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [dragging, tray, grid, getGridCoords, placePieceAt]);

  // Compute preview cells on grid
  const activePieceIdx = dragging ? dragging.idx : selectedIdx;
  const activePiece = activePieceIdx !== null ? tray[activePieceIdx] : null;
  const previewValid =
    activePiece && hoverCell ? canPlace(grid, activePiece, hoverCell[0], hoverCell[1]) : false;
  const previewSet = new Set<string>();
  if (activePiece && hoverCell && previewValid) {
    for (const [dr, dc] of activePiece.cells) {
      previewSet.add(`${hoverCell[0] + dr},${hoverCell[1] + dc}`);
    }
  }

  return (
    <>
      <div className="relative w-full max-w-lg mx-auto flex flex-col items-center select-none bg-slate-900 rounded-3xl p-4 sm:p-5 border-4 border-slate-800 shadow-2xl text-white">
        {/* Top Stats Bar */}
        <div className="w-full flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-4">
            <div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Score</div>
              <div className="text-xl sm:text-2xl font-black text-amber-400 leading-none">{score.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Best</div>
              <div className="text-base sm:text-lg font-black text-emerald-400 leading-none">
                {bestScore.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Lines</div>
              <div className="text-base sm:text-lg font-black text-sky-400 leading-none">{linesCleared}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted(!muted)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors cursor-pointer"
              title="Toggle Sound"
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-sky-400" />}
            </button>
            <button
              type="button"
              onClick={startGame}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors cursor-pointer"
              title="Restart Game"
            >
              <RotateCcw className="w-4 h-4 text-slate-300" />
            </button>
          </div>
        </div>

        {/* 10x10 Grid */}
        <div className="relative w-full aspect-square max-w-[380px] bg-slate-950 p-2 rounded-2xl border-2 border-slate-800 shadow-inner">
          <div ref={gridRef} className="w-full h-full grid grid-cols-10 grid-rows-10 gap-1">
            {grid.map((rowArr, r) =>
              rowArr.map((cellColor, c) => {
                const key = `${r},${c}`;
                const isPreview = previewSet.has(key);
                const isClearing = clearingCells.has(key);
                return (
                  <div
                    key={key}
                    onMouseEnter={() => {
                      if (selectedIdx !== null && !dragging) setHoverCell([r, c]);
                    }}
                    onClick={() => {
                      if (selectedIdx !== null && !dragging) {
                        placePieceAt(selectedIdx, r, c);
                      }
                    }}
                    style={{
                      backgroundColor: isClearing
                        ? "#ffffff"
                        : cellColor
                        ? cellColor
                        : isPreview && activePiece
                        ? activePiece.color
                        : undefined,
                    }}
                    className={`w-full h-full rounded-[4px] transition-all duration-100 ${
                      cellColor
                        ? "shadow-[inset_0_2px_0_rgba(255,255,255,0.35)] border border-black/20"
                        : isPreview
                        ? "opacity-60 scale-95 ring-2 ring-white/50"
                        : "bg-slate-800/80 border border-slate-700/40"
                    }`}
                  />
                );
              })
            )}
          </div>

          {/* Ready Overlay */}
          {gameState === "ready" && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center p-6 text-center z-20">
              <h2 className="text-3xl sm:text-4xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-rose-400">
                Block Puzzle 1010!
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xs mb-6 leading-relaxed">
                Drag blocks onto the 10×10 board. Complete full horizontal or vertical lines to clear them and earn big
                combo points!
              </p>
              <button
                type="button"
                onClick={startGame}
                className="px-7 py-3 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-white font-black rounded-2xl text-base shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" /> Play Now
              </button>
            </div>
          )}

          {/* Game Over Overlay */}
          {gameState === "gameover" && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center p-6 text-center z-20 animate-in fade-in zoom-in-95 duration-200">
              <div className="text-xs font-bold uppercase tracking-widest text-rose-400 mb-1">No Moves Left!</div>
              <h3 className="text-3xl sm:text-4xl font-black mb-1 text-white">Game Over</h3>
              <p className="text-sm text-slate-300 mb-6">
                Final Score: <span className="text-amber-400 font-black">{score.toLocaleString()}</span> · Best:{" "}
                <span className="text-emerald-400 font-bold">{bestScore.toLocaleString()}</span>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startGame}
                  className="px-6 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-black rounded-xl text-sm shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  Play Again
                </button>
                {score > 0 && (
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
                )}
              </div>
            </div>
          )}
        </div>

        {/* 3-Piece Tray */}
        <div className="w-full max-w-[380px] grid grid-cols-3 gap-2 mt-4">
          {tray.map((piece, idx) => {
            if (!piece) {
              return <div key={idx} className="h-24 rounded-2xl bg-slate-950/40 border border-slate-800/50" />;
            }
            const bounds = getPieceBounds(piece.cells);
            const isBeingDragged = dragging?.idx === idx;
            const isSelected = selectedIdx === idx;
            return (
              <div
                key={idx}
                onPointerDown={(e) => {
                  if (gameState !== "play" || showSubmitModal) return;
                  e.preventDefault();
                  setSelectedIdx(idx);
                  setDragging({
                    idx,
                    x: e.clientX,
                    y: e.clientY,
                    isTouch: e.pointerType === "touch",
                  });
                }}
                className={`h-24 rounded-2xl bg-slate-950/80 border-2 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none transition-all ${
                  isBeingDragged
                    ? "opacity-25 border-indigo-500/40"
                    : isSelected
                    ? "border-amber-400 bg-slate-800/80 shadow-md"
                    : "border-slate-800 hover:border-slate-600"
                }`}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateRows: `repeat(${bounds.rows}, 13px)`,
                    gridTemplateColumns: `repeat(${bounds.cols}, 13px)`,
                    gap: "2px",
                  }}
                >
                  {Array.from({ length: bounds.rows }).map((_, r) =>
                    Array.from({ length: bounds.cols }).map((__, c) => {
                      const hasCell = piece.cells.some(([pr, pc]) => pr === r && pc === c);
                      return (
                        <div
                          key={`${r}-${c}`}
                          style={{ backgroundColor: hasCell ? piece.color : "transparent" }}
                          className={`rounded-[3px] ${
                            hasCell ? "shadow-[inset_0_1.5px_0_rgba(255,255,255,0.4)]" : ""
                          }`}
                        />
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-[11px] text-slate-400 font-medium text-center">
          Drag a piece onto the grid (or tap to select, then tap the board).
        </p>
      </div>

      {/* Floating Drag Ghost */}
      {dragging && tray[dragging.idx] && (
        <div
          style={{
            position: "fixed",
            left: dragging.x,
            top: dragging.y + (dragging.isTouch ? -45 : 0),
            transform: "translate(-50%, -50%)",
            pointerEvents: "none",
            zIndex: 60,
          }}
        >
          {(() => {
            const p = tray[dragging.idx]!;
            const b = getPieceBounds(p.cells);
            return (
              <div
                style={{
                  display: "grid",
                  gridTemplateRows: `repeat(${b.rows}, 26px)`,
                  gridTemplateColumns: `repeat(${b.cols}, 26px)`,
                  gap: "3px",
                }}
                className="opacity-90 drop-shadow-2xl"
              >
                {Array.from({ length: b.rows }).map((_, r) =>
                  Array.from({ length: b.cols }).map((__, c) => {
                    const hasCell = p.cells.some(([pr, pc]) => pr === r && pc === c);
                    return (
                      <div
                        key={`${r}-${c}`}
                        style={{ backgroundColor: hasCell ? p.color : "transparent" }}
                        className={`rounded-[5px] ${
                          hasCell ? "shadow-[inset_0_2px_0_rgba(255,255,255,0.45)] border border-black/20" : ""
                        }`}
                      />
                    );
                  })
                )}
              </div>
            );
          })()}
        </div>
      )}

      <SubmitScoreModal
        isOpen={showSubmitModal}
        score={score}
        gameId="blockpuzzle"
        onClose={() => setShowSubmitModal(false)}
      />
    </>
  );
}
