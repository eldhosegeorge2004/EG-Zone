/* eslint-disable */
"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import SubmitScoreModal from "@/components/SubmitScoreModal";
import { Pause, Play, Volume2, VolumeX, Trophy, RotateCcw } from "lucide-react";

const MAP = [
  "###################",
  "#........#........#",
  "#o##.###.#.###.##o#",
  "#.................#",
  "#.##.#.#####.#.##.#",
  "#....#...#...#....#",
  "####.###.#.###.####",
  "####.#       #.####",
  "####.# ##-## #.####",
  "    .  #GGG#  .    ",
  "####.# ##### #.####",
  "####.#       #.####",
  "####.# ##### #.####",
  "#........#........#",
  "#.##.###.#.###.##.#",
  "#o.#.....P.....#.o#",
  "##.#.#.#####.#.#.##",
  "#....#...#...#....#",
  "#.######.#.######.#",
  "#.................#",
  "###################",
];

const W = 19;
const H = 21;
const T = 24;
const DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

interface Ghost {
  c: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  p: number;
  st: "house" | "out";
  t: number;
  scared: boolean;
}

interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  l: number;
  col?: string;
  t?: string | number;
}

export default function MunchMazeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [gameState, setGameState] = useState<"ready" | "play" | "dying" | "over">("ready");
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const showModalRef = useRef(false);
  const mutedRef = useRef(false);
  const pausedRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Mutable game state refs for 60fps loop
  const stateRef = useRef({
    grid: [] as string[][],
    pellets: 0,
    score: 0,
    hi: 0,
    lives: 3,
    level: 1,
    mode: "ready" as "ready" | "play" | "dying" | "over",
    pac: { x: 9, y: 15, dx: 0, dy: 0, p: 0, ang: Math.PI, alt: false },
    ghosts: [] as Ghost[],
    power: 0,
    combo: 0,
    want: [0, 0] as [number, number],
    freeze: 0,
    deadT: 0,
    fx: [] as FxParticle[],
    wallCv: null as HTMLCanvasElement | null,
    swiping: false,
    sx: 0,
    sy: 0,
  });

  useEffect(() => {
    showModalRef.current = showSubmitModal;
  }, [showSubmitModal]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const snd = useCallback((f: number, d: number, type: OscillatorType = "square", v = 0.05, sl?: number) => {
    if (mutedRef.current) return;
    try {
      if (!audioCtxRef.current) {
        const AC = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new AC();
      }
      const AC = audioCtxRef.current;
      if (AC.state === "suspended") AC.resume();
      const o = AC.createOscillator();
      const g = AC.createGain();
      const t = AC.currentTime;
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (sl) o.frequency.exponentialRampToValueAtTime(sl, t + d);
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      g.connect(AC.destination);
      o.start(t);
      o.stop(t + d);
    } catch {}
  }, []);

  const newBoard = () => {
    const s = stateRef.current;
    s.grid = MAP.map((r) => r.replace(/[PG]/g, " ").split(""));
    s.pellets = 0;
    s.grid.forEach((r) =>
      r.forEach((c) => {
        if (c === "." || c === "o") s.pellets++;
      })
    );
  };

  const resetPos = () => {
    const s = stateRef.current;
    s.pac = { x: 9, y: 15, dx: 0, dy: 0, p: 0, ang: Math.PI, alt: false };
    s.want = [0, 0];
    s.power = 0;
    s.combo = 0;
    const cols = ["#ff3b3b", "#ffb6e6", "#37e6ff", "#ffb347"];
    s.ghosts = cols.map((c, i) => ({
      c,
      x: [9, 9, 8, 10][i],
      y: 9,
      dx: 0,
      dy: 0,
      p: 0,
      st: "house",
      t: 2 + i * 2.5,
      scared: false,
    }));
  };

  const syncHud = () => {
    const s = stateRef.current;
    setScore(s.score);
    setHighScore(Math.max(s.hi, s.score));
    setLevel(s.level);
    setLives(s.lives);
    setGameState(s.mode);
  };

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.score = 0;
    s.lives = 3;
    s.level = 1;
    s.fx = [];
    newBoard();
    resetPos();
    s.mode = "play";
    s.freeze = 1.2;
    setPaused(false);
    pausedRef.current = false;
    setShowSubmitModal(false);
    showModalRef.current = false;
    syncHud();
  }, []);

  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (s.mode === "play" || s.mode === "dying") {
      setPaused((p) => {
        pausedRef.current = !p;
        return !p;
      });
    }
  }, []);

  const setDir = useCallback(
    (dx: number, dy: number) => {
      if (showModalRef.current || pausedRef.current) return;
      const s = stateRef.current;
      if (s.mode === "ready" || s.mode === "over") startGame();
      s.want = [dx, dy];
    },
    [startGame]
  );

  useEffect(() => {
    try {
      const savedHi = Number(localStorage.getItem("mm-hi") || 0);
      stateRef.current.hi = savedHi;
      setHighScore(savedHi);
    } catch {}

    newBoard();
    resetPos();
    syncHud();

    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * T * dpr;
    cv.height = H * T * dpr;
    ctx.scale(dpr, dpr);

    const cellAt = (x: number, y: number) => {
      const s = stateRef.current;
      return y < 0 || y >= H ? "#" : s.grid[y][(x + W) % W];
    };

    const canGo = (x: number, y: number, g: boolean) => {
      const c = cellAt(x, y);
      return c !== "#" && (c !== "-" || g);
    };

    const isW = (x: number, y: number) => {
      const s = stateRef.current;
      return x >= 0 && x < W && y >= 0 && y < H && s.grid[y][x] === "#";
    };

    const burst = (x: number, y: number, col: string, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28;
        const sp = 30 + Math.random() * 60;
        stateRef.current.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 0.55, col });
      }
    };

    const pop = (x: number, y: number, t: number) => {
      stateRef.current.fx.push({ x, y, vx: 0, vy: -26, l: 0.9, t });
    };

    const eat = () => {
      const s = stateRef.current;
      const c = s.grid[s.pac.y][s.pac.x];
      if (c === ".") {
        s.score += 10;
        s.pellets--;
        s.pac.alt = !s.pac.alt;
        snd(s.pac.alt ? 520 : 410, 0.05, "triangle", 0.05);
      } else if (c === "o") {
        s.score += 50;
        s.pellets--;
        snd(180, 0.45, "sawtooth", 0.05, 700);
        burst((s.pac.x + 0.5) * T, (s.pac.y + 0.5) * T, "#ffe9c4", 10);
        s.power = 6.5;
        s.combo = 0;
        s.ghosts.forEach((g) => {
          if (g.st === "out") {
            g.scared = true;
            g.dx = -g.dx;
            g.dy = -g.dy;
            g.p = 1 - g.p;
            if (g.p >= 1) g.p = 0;
          }
        });
      } else {
        return;
      }

      s.grid[s.pac.y][s.pac.x] = " ";
      if (s.pellets <= 0) {
        s.level++;
        newBoard();
        resetPos();
        s.freeze = 1.5;
      }
      syncHud();
    };

    const stepPac = (dt: number) => {
      const s = stateRef.current;
      const pac = s.pac;
      const want = s.want;

      if (pac.dx || pac.dy) {
        if ((want[0] && want[0] === -pac.dx) || (want[1] && want[1] === -pac.dy)) {
          pac.x = (pac.x + pac.dx + W) % W;
          pac.y += pac.dy;
          pac.dx = -pac.dx;
          pac.dy = -pac.dy;
          pac.p = 1 - pac.p;
        }
      } else if ((want[0] || want[1]) && canGo(pac.x + want[0], pac.y + want[1], false)) {
        pac.dx = want[0];
        pac.dy = want[1];
      }

      if (!(pac.dx || pac.dy)) return;
      pac.ang = Math.atan2(pac.dy, pac.dx);
      pac.p += 6.6 * dt;
      while (pac.p >= 1) {
        pac.p -= 1;
        pac.x = (pac.x + pac.dx + W) % W;
        pac.y += pac.dy;
        eat();
        if ((want[0] || want[1]) && canGo(pac.x + want[0], pac.y + want[1], false)) {
          pac.dx = want[0];
          pac.dy = want[1];
        } else if (!canGo(pac.x + pac.dx, pac.y + pac.dy, false)) {
          pac.dx = 0;
          pac.dy = 0;
          pac.p = 0;
          break;
        }
      }
    };

    const pickDir = (g: Ghost, i: number) => {
      const s = stateRef.current;
      let opts = DIRS.filter((d) => !(d[0] === -g.dx && d[1] === -g.dy) && canGo(g.x + d[0], g.y + d[1], false));
      if (!opts.length) opts = DIRS.filter((d) => canGo(g.x + d[0], g.y + d[1], false));
      let d = opts[0] || [1, 0];

      if (g.scared || Math.random() < 0.12) {
        d = opts[Math.floor(Math.random() * opts.length)];
      } else {
        const px = s.pac.x;
        const py = s.pac.y;
        const tg =
          i === 0
            ? [px, py]
            : i === 1
            ? [px + s.pac.dx * 4, py + s.pac.dy * 4]
            : i === 2
            ? [2 * px - s.ghosts[0].x, 2 * py - s.ghosts[0].y]
            : Math.hypot(px - g.x, py - g.y) > 6
            ? [px, py]
            : [1, 19];
        let best = 1e9;
        opts.forEach((o) => {
          const dd = Math.hypot(g.x + o[0] - tg[0], g.y + o[1] - tg[1]);
          if (dd < best) {
            best = dd;
            d = o;
          }
        });
      }
      g.dx = d[0];
      g.dy = d[1];
    };

    const stepGhost = (g: Ghost, i: number, dt: number) => {
      const s = stateRef.current;
      if (g.st === "house") {
        g.t -= dt;
        if (g.t <= 0) {
          g.st = "out";
          g.x = 9;
          g.y = 7;
          g.dx = Math.random() < 0.5 ? 1 : -1;
          g.dy = 0;
          g.p = 0;
        }
        return;
      }
      g.p += (g.scared ? 3.2 : 4.4 + s.level * 0.2) * dt;
      while (g.p >= 1) {
        g.p -= 1;
        g.x = (g.x + g.dx + W) % W;
        g.y += g.dy;
        pickDir(g, i);
      }
    };

    const collide = () => {
      const s = stateRef.current;
      const px = s.pac.x + s.pac.dx * s.pac.p;
      const py = s.pac.y + s.pac.dy * s.pac.p;
      for (const g of s.ghosts) {
        if (g.st !== "out") continue;
        if (Math.hypot(g.x + g.dx * g.p - px, g.y + g.dy * g.p - py) < 0.65) {
          if (g.scared) {
            const pts = 200 * 2 ** Math.min(s.combo, 3);
            s.score += pts;
            s.combo++;
            pop((g.x + g.dx * g.p + 0.5) * T, (g.y + g.dy * g.p + 0.5) * T, pts);
            burst((g.x + g.dx * g.p + 0.5) * T, (g.y + g.dy * g.p + 0.5) * T, g.c, 14);
            snd(300, 0.25, "square", 0.06, 900);
            g.st = "house";
            g.scared = false;
            g.x = 9;
            g.y = 9;
            g.dx = g.dy = 0;
            g.t = 2.5;
            syncHud();
          } else {
            s.mode = "dying";
            s.deadT = 0;
            setGameState("dying");
            snd(480, 1.3, "sawtooth", 0.06, 50);
            return;
          }
        }
      }
    };

    const buildWalls = () => {
      const s = stateRef.current;
      const wc = document.createElement("canvas");
      wc.width = W * T * dpr;
      wc.height = H * T * dpr;
      const c = wc.getContext("2d");
      if (!c) return;
      c.scale(dpr, dpr);

      const gr = c.createLinearGradient(0, 0, 0, H * T);
      gr.addColorStop(0, "#0b1470");
      gr.addColorStop(1, "#14246f");
      c.fillStyle = gr;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (s.grid[y][x] === "#") c.fillRect(x * T, y * T, T, T);
        }
      }

      c.strokeStyle = "#6a86ff";
      c.lineWidth = 2.5;
      c.lineCap = "round";
      c.shadowColor = "#3d5afe";
      c.shadowBlur = 8;
      c.beginPath();
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (s.grid[y][x] !== "#") continue;
          const X = x * T;
          const Y = y * T;
          if (!isW(x, y - 1)) {
            c.moveTo(X + 2, Y + 2);
            c.lineTo(X + T - 2, Y + 2);
          }
          if (!isW(x, y + 1)) {
            c.moveTo(X + 2, Y + T - 2);
            c.lineTo(X + T - 2, Y + T - 2);
          }
          if (!isW(x - 1, y)) {
            c.moveTo(X + 2, Y + 2);
            c.lineTo(X + 2, Y + T - 2);
          }
          if (!isW(x + 1, y)) {
            c.moveTo(X + T - 2, Y + 2);
            c.lineTo(X + T - 2, Y + T - 2);
          }
        }
      }
      c.stroke();
      s.wallCv = wc;
    };

    const update = (dt: number) => {
      const s = stateRef.current;
      for (const p of s.fx) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.l -= dt;
      }
      s.fx = s.fx.filter((p) => p.l > 0);
      if (pausedRef.current) return;
      if (s.mode === "ready" || s.mode === "over") return;

      if (s.mode === "dying") {
        s.deadT += dt;
        if (s.deadT > 1.6) {
          s.lives--;
          if (s.lives <= 0) {
            s.mode = "over";
            s.hi = Math.max(s.hi, s.score);
            try {
              localStorage.setItem("mm-hi", String(s.hi));
            } catch {}
            syncHud();
            if (s.score > 0) {
              setShowSubmitModal(true);
              showModalRef.current = true;
            }
          } else {
            resetPos();
            s.mode = "play";
            s.freeze = 1.2;
            syncHud();
          }
        }
        return;
      }

      if (s.freeze > 0) {
        s.freeze -= dt;
        return;
      }
      stepPac(dt);
      s.ghosts.forEach((g, i) => stepGhost(g, i, dt));
      if (s.power > 0) {
        s.power -= dt;
        if (s.power <= 0) s.ghosts.forEach((g) => (g.scared = false));
      }
      collide();
    };

    const draw = (now: number) => {
      const s = stateRef.current;
      if (!s.wallCv) buildWalls();

      ctx.fillStyle = "#05060f";
      ctx.fillRect(0, 0, W * T, H * T);
      if (s.wallCv) ctx.drawImage(s.wallCv, 0, 0, W * T, H * T);

      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const c = s.grid[y][x];
          const cx = (x + 0.5) * T;
          const cy = (y + 0.5) * T;
          if (c === ".") {
            ctx.fillStyle = "#ffd9a8";
            ctx.beginPath();
            ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
            ctx.fill();
          } else if (c === "o") {
            ctx.fillStyle = "#ffe9c4";
            ctx.beginPath();
            ctx.arc(cx, cy, 5 + Math.sin(now / 130) * 1.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (c === "-") {
            ctx.fillStyle = "#ff9ad5";
            ctx.fillRect(x * T, cy - 2, T, 4);
          }
        }
      }

      // Draw Ghosts
      if (s.mode !== "dying") {
        s.ghosts.forEach((g) => {
          const gx = (g.x + g.dx * g.p + 0.5) * T;
          const gy = (g.y + g.dy * g.p + 0.5) * T + (g.st === "house" ? Math.sin(now / 180 + g.t) * 2 : 0);
          const r = T * 0.46;
          ctx.fillStyle = g.scared ? (s.power < 2 && Math.floor(now / 180) % 2 ? "#fff" : "#2a3cff") : g.c;
          ctx.beginPath();
          ctx.arc(gx, gy - 1, r, Math.PI, 0);
          ctx.lineTo(gx + r, gy + r);
          for (let k = 1; k <= 6; k++) ctx.lineTo(gx + r - (k * r) / 3, gy + r - (k % 2 ? 0 : 5));
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(gx - r * 0.7, gy - r * 0.55);
          ctx.lineTo(gx - r * 0.55, gy - r * 1.3);
          ctx.lineTo(gx - r * 0.15, gy - r * 0.9);
          ctx.moveTo(gx + r * 0.7, gy - r * 0.55);
          ctx.lineTo(gx + r * 0.55, gy - r * 1.3);
          ctx.lineTo(gx + r * 0.15, gy - r * 0.9);
          ctx.fill();

          if (g.scared) {
            ctx.fillStyle = "#ffd6d6";
            [-1, 1].forEach((side) => {
              ctx.beginPath();
              ctx.arc(gx + side * r * 0.38, gy - r * 0.2, 2, 0, Math.PI * 2);
              ctx.fill();
            });
          } else {
            ctx.fillStyle = "#fff";
            ctx.beginPath();
            ctx.arc(gx, gy - r * 0.15, r * 0.42, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#1a2cff";
            ctx.beginPath();
            ctx.arc(gx + g.dx * 3, gy - r * 0.15 + g.dy * 3, r * 0.2, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      // Draw Pac / Muncher
      if (s.mode !== "over") {
        const px = (s.pac.x + s.pac.dx * s.pac.p + 0.5) * T;
        const py = (s.pac.y + s.pac.dy * s.pac.p + 0.5) * T;
        const r = T * 0.46;
        const m =
          s.mode === "dying"
            ? Math.min(Math.PI, s.deadT * 2.2)
            : s.pac.dx || s.pac.dy
            ? Math.abs(Math.sin(now / 70)) * 0.38
            : 0.2;

        ctx.fillStyle = "#3ddc97";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.arc(px, py, r, s.pac.ang + m, s.pac.ang + Math.PI * 2 - m);
        ctx.closePath();
        ctx.fill();

        if (s.mode !== "dying") {
          ctx.fillStyle = "#06281c";
          ctx.beginPath();
          ctx.arc(px + Math.cos(s.pac.ang - 1.15) * r * 0.5, py + Math.sin(s.pac.ang - 1.15) * r * 0.5, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Particles & Floating Scores
      for (const p of s.fx) {
        ctx.globalAlpha = Math.min(1, p.l * 2);
        if (p.t !== undefined) {
          ctx.fillStyle = "#fff";
          ctx.font = "bold 11px monospace";
          ctx.textAlign = "center";
          ctx.fillText(String(p.t), p.x, p.y);
        } else {
          ctx.fillStyle = p.col || "#fff";
          ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
        }
      }
      ctx.globalAlpha = 1;

      if (s.freeze > 0 && s.mode === "play") {
        ctx.fillStyle = "#3ddc97";
        ctx.font = "900 15px monospace";
        ctx.textAlign = "center";
        ctx.fillText("READY!", (W * T) / 2, 11 * T + T * 0.7);
      }
    };

    let animId = 0;
    let last = performance.now();
    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - last) / 1000 || 0);
      last = ts;
      update(dt);
      draw(ts);
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);

    const onKeyDown = (e: KeyboardEvent) => {
      if (showModalRef.current) return;
      const m: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        a: [-1, 0],
        A: [-1, 0],
        ArrowRight: [1, 0],
        d: [1, 0],
        D: [1, 0],
        ArrowUp: [0, -1],
        w: [0, -1],
        W: [0, -1],
        ArrowDown: [0, 1],
        s: [0, 1],
        S: [0, 1],
      };
      if (e.key === "p" || e.key === "P" || (e.key === " " && stateRef.current.mode === "play")) {
        e.preventDefault();
        togglePause();
      } else if (m[e.key]) {
        e.preventDefault();
        setDir(m[e.key][0], m[e.key][1]);
      } else if ((e.key === " " || e.key === "Enter") && (stateRef.current.mode === "ready" || stateRef.current.mode === "over")) {
        e.preventDefault();
        startGame();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [setDir, snd, startGame, togglePause]);

  return (
    <>
      <div className="relative w-full max-w-md mx-auto flex flex-col items-center select-none bg-[#10132e] rounded-3xl p-4 sm:p-5 border-4 border-indigo-950 shadow-2xl text-white">
        {/* Top HUD */}
        <div className="w-full grid grid-cols-4 gap-2 mb-3 text-center">
          <div className="bg-[#05060f] border border-indigo-900/60 rounded-xl py-2 px-1">
            <div className="text-[10px] font-bold text-indigo-300/70 uppercase">Score</div>
            <div className="text-sm sm:text-base font-black text-white">{score}</div>
          </div>
          <div className="bg-[#05060f] border border-indigo-900/60 rounded-xl py-2 px-1">
            <div className="text-[10px] font-bold text-indigo-300/70 uppercase">Best</div>
            <div className="text-sm sm:text-base font-black text-amber-400">{highScore}</div>
          </div>
          <div className="bg-[#05060f] border border-indigo-900/60 rounded-xl py-2 px-1">
            <div className="text-[10px] font-bold text-indigo-300/70 uppercase">Level</div>
            <div className="text-sm sm:text-base font-black text-sky-400">{level}</div>
          </div>
          <div className="bg-[#05060f] border border-indigo-900/60 rounded-xl py-2 px-1">
            <div className="text-[10px] font-bold text-indigo-300/70 uppercase">Lives</div>
            <div className="text-sm sm:text-base font-black text-[#3ddc97]">
              {"●".repeat(Math.max(0, lives)) || "—"}
            </div>
          </div>
        </div>

        {/* Canvas Board */}
        <div className="relative w-full aspect-[19/21] rounded-2xl overflow-hidden bg-[#05060f] border-2 border-indigo-900/80 shadow-inner">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              if (showSubmitModal) return;
              const s = stateRef.current;
              s.sx = e.clientX;
              s.sy = e.clientY;
              s.swiping = true;
              if (s.mode === "ready") startGame();
            }}
            onPointerMove={(e) => {
              const s = stateRef.current;
              if (!s.swiping || showSubmitModal) return;
              const dx = e.clientX - s.sx;
              const dy = e.clientY - s.sy;
              if (Math.hypot(dx, dy) > 18) {
                setDir(
                  Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0,
                  Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy)
                );
                s.sx = e.clientX;
                s.sy = e.clientY;
              }
            }}
            onPointerUp={() => {
              stateRef.current.swiping = false;
            }}
            className="w-full h-full block touch-none cursor-pointer"
          />

          {/* Ready Overlay */}
          {gameState === "ready" && (
            <div className="absolute inset-0 bg-[#05060f]/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-20">
              <h2 className="text-3xl sm:text-4xl font-black mb-2 text-[#3ddc97] tracking-wider">MUNCH MAZE</h2>
              <p className="text-xs sm:text-sm text-indigo-200 max-w-xs mb-6 leading-relaxed">
                Eat every dot in the maze. Grab glowing power pellets to turn ghosts blue and chomp them for bonus
                points!
              </p>
              <button
                type="button"
                onClick={startGame}
                className="px-7 py-3 bg-[#3ddc97] hover:bg-[#32c585] text-[#05060f] font-black rounded-2xl text-base shadow-lg active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-[#05060f]" /> Start Maze
              </button>
            </div>
          )}

          {/* Paused Overlay */}
          {paused && gameState === "play" && (
            <div className="absolute inset-0 bg-[#05060f]/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-20">
              <h3 className="text-2xl font-black text-white mb-4">PAUSED</h3>
              <button
                type="button"
                onClick={togglePause}
                className="px-6 py-2.5 bg-[#3ddc97] text-[#05060f] font-black rounded-xl text-sm cursor-pointer"
              >
                Resume
              </button>
            </div>
          )}

          {/* Game Over Overlay */}
          {gameState === "over" && (
            <div className="absolute inset-0 bg-[#05060f]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20">
              <h3 className="text-3xl font-black text-rose-500 mb-1">GAME OVER</h3>
              <p className="text-xs sm:text-sm text-indigo-200 mb-6">
                Final Score: <span className="text-amber-400 font-black">{score}</span> · Level {level}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startGame}
                  className="px-5 py-2.5 bg-[#3ddc97] hover:bg-[#32c585] text-[#05060f] font-black rounded-xl text-sm shadow-lg active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Play Again
                </button>
                {score > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowSubmitModal(true);
                    }}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl text-sm shadow-lg active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4 text-amber-300" /> Save Score
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Utility Buttons */}
        <div className="flex items-center gap-2 mt-3">
          <button
            type="button"
            onClick={togglePause}
            disabled={gameState !== "play" && gameState !== "dying"}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#05060f] hover:bg-indigo-950 border border-indigo-900/60 text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#05060f] hover:bg-indigo-950 border border-indigo-900/60 text-xs font-bold cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-[#3ddc97]" />}
            Sound: {muted ? "Off" : "On"}
          </button>
        </div>

        {/* Touch D-Pad */}
        <div className="grid grid-cols-3 grid-rows-2 gap-1.5 mt-3 w-[196px]">
          <div />
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setDir(0, -1);
            }}
            className="h-12 rounded-xl bg-[#05060f] active:bg-indigo-900 border border-indigo-900/60 text-lg font-bold flex items-center justify-center cursor-pointer"
            aria-label="Up"
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setDir(-1, 0);
            }}
            className="h-12 rounded-xl bg-[#05060f] active:bg-indigo-900 border border-indigo-900/60 text-lg font-bold flex items-center justify-center cursor-pointer"
            aria-label="Left"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setDir(0, 1);
            }}
            className="h-12 rounded-xl bg-[#05060f] active:bg-indigo-900 border border-indigo-900/60 text-lg font-bold flex items-center justify-center cursor-pointer"
            aria-label="Down"
          >
            ▼
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setDir(1, 0);
            }}
            className="h-12 rounded-xl bg-[#05060f] active:bg-indigo-900 border border-indigo-900/60 text-lg font-bold flex items-center justify-center cursor-pointer"
            aria-label="Right"
          >
            ▶
          </button>
        </div>

        <p className="mt-2.5 text-[11px] text-indigo-300/70 text-center">
          Arrow keys, WASD, swipes, or D-pad to steer.
        </p>
      </div>

      <SubmitScoreModal
        isOpen={showSubmitModal}
        score={score}
        gameId="munchmaze"
        onClose={() => setShowSubmitModal(false)}
      />
    </>
  );
}
