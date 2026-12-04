/* eslint-disable */
"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import SubmitScoreModal from "@/components/SubmitScoreModal";
import { Pause, Play, Volume2, VolumeX, Trophy, RotateCcw } from "lucide-react";

const W = 480;
const H = 600;
const SX = 38;
const SY = 30;
const AW = 28.6;
const AH = 20.8;
const PY = H - 52;
const BX = 4;

const SP = [
  ["....XXX....", "...XXXXX...", "..XXXXXXX..", ".XX.XXX.XX.", ".XXXXXXXXX.", "..X.XXX.X..", ".X..X.X..X.", "X..X...X..X"],
  ["....XXX....", "...XXXXX...", "..XXXXXXX..", ".XX.XXX.XX.", ".XXXXXXXXX.", "..X.XXX.X..", "..X.X.X.X..", ".X.......X."],
  ["..X.....X..", "X..XXXXX..X", "X.XXXXXXX.X", "XXXX.X.XXXX", ".XXXXXXXXX.", "..XXXXXXX..", "..X.....X..", ".XX.....XX."],
  ["..X.....X..", "..XXXXXXX..", "X.XXXXXXX.X", "XXXX.X.XXXX", ".XXXXXXXXX.", "X.XXXXXXX.X", "X.X.....X.X", "..XX...XX.."],
  ["...XXXXX...", ".XXXXXXXXX.", "XXXXXXXXXXX", "XXX..X..XXX", "XXXXXXXXXXX", "..XX...XX..", ".XX.XXX.XX.", "XX.......XX"],
  ["...XXXXX...", ".XXXXXXXXX.", "XXXXXXXXXXX", "XXX..X..XXX", "XXXXXXXXXXX", "..XX...XX..", "..X.XXX.X..", ".XX.....XX."],
];
const PL = ["......X......", ".....XXX.....", ".....XXX.....", ".XXXXXXXXXXX.", "XXXXXXXXXXXXX", "XXXXXXXXXXXXX"];
const BK = ["..XXXXXXXX..", ".XXXXXXXXXX.", "XXXXXXXXXXXX", "XXXXXXXXXXXX", "XXXXXXXXXXXX", "XXX......XXX", "XX........XX", "XX........XX"];
const COL = ["#ff6bd6", "#7df9ff", "#9dff7a"];
const PTS = [30, 20, 10];

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const hit = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) =>
  ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

export default function GalaxyDefenderGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [lives, setLives] = useState(3);
  const [gameState, setGameState] = useState<"ready" | "play" | "over">("ready");
  const [overMsg, setOverMsg] = useState("GAME OVER");
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const showModalRef = useRef(false);
  const mutedRef = useRef(false);
  const pausedRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const gRef = useRef({
    state: "ready" as "ready" | "play" | "over",
    K: {} as Record<string, boolean>,
    score: 0,
    hi: 0,
    lives: 3,
    level: 1,
    al: [] as { r: number; c: number; t: number; a: boolean }[],
    gx: 60,
    gy: 70,
    dir: 1,
    acc: 0,
    step: 0,
    alive: 45,
    total: 45,
    shootT: 1,
    bul: [] as { x: number; y: number; dead?: boolean }[],
    ebul: [] as { x: number; y: number; dead?: boolean }[],
    bunkers: [] as { x: number; y: number; g: boolean[][] }[],
    parts: [] as { x: number; y: number; vx: number; vy: number; l: number; m: number; col: string }[],
    ufo: null as { x: number; vx: number; v: number } | null,
    ufoT: 15,
    px: W / 2,
    pcool: 0,
    inv: 0,
    respawn: 0,
    pAlive: true,
    clearT: 0,
    banner: 0,
    nextLife: 2000,
    overT: 0,
    hum: 0,
    humAlt: false,
    pops: [] as { x: number; y: number; t: string; l: number }[],
    stars: Array.from({ length: 60 }, () => [
      Math.random() * W,
      Math.random() * H,
      Math.random() * 1.3 + 0.3,
      Math.random() * 0.5 + 0.15,
      rnd(4, 14),
    ]),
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

  const ac = useCallback(() => {
    if (!audioCtxRef.current) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      audioCtxRef.current = new AC();
    }
    if (audioCtxRef.current.state === "suspended") audioCtxRef.current.resume();
    return audioCtxRef.current;
  }, []);

  const snd = useCallback(
    (f: number, d: number, type: OscillatorType = "square", v = 0.04, sl?: number) => {
      if (mutedRef.current) return;
      try {
        const a = ac();
        const o = a.createOscillator();
        const g = a.createGain();
        const t = a.currentTime;
        o.type = type;
        o.frequency.setValueAtTime(f, t);
        if (sl) o.frequency.exponentialRampToValueAtTime(sl, t + d);
        g.gain.setValueAtTime(v, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g);
        g.connect(a.destination);
        o.start(t);
        o.stop(t + d);
      } catch {}
    },
    [ac]
  );

  const boom = useCallback(() => {
    if (mutedRef.current) return;
    try {
      const a = ac();
      const n = Math.floor(a.sampleRate * 0.5);
      const b = a.createBuffer(1, n, a.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = a.createBufferSource();
      const g = a.createGain();
      const f = a.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 600;
      g.gain.value = 0.2;
      s.buffer = b;
      s.connect(f);
      f.connect(g);
      g.connect(a.destination);
      s.start();
    } catch {}
  }, [ac]);

  const syncHud = () => {
    const s = gRef.current;
    setScore(s.score);
    setHighScore(Math.max(s.hi, s.score));
    setWave(s.level);
    setLives(s.lives);
    setGameState(s.state);
  };

  const newBunkers = () => {
    const b = [];
    for (let i = 0; i < 4; i++) {
      b.push({
        x: 60 + i * 120 - 24,
        y: H - 150,
        g: BK.map((r) => [...r].map((ch) => ch === "X")),
      });
    }
    gRef.current.bunkers = b;
  };

  const newFleet = () => {
    const s = gRef.current;
    s.al = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 9; c++) s.al.push({ r, c, t: [0, 1, 1, 2, 2][r], a: true });
    }
    s.gx = 60;
    s.gy = 70 + Math.min(s.level - 1, 6) * 14;
    s.dir = 1;
    s.acc = 0;
    s.alive = s.total = 45;
    s.shootT = 1;
    s.bul = [];
    s.ebul = [];
    s.ufo = null;
    s.ufoT = rnd(12, 20);
    newBunkers();
    s.banner = 1.8;
    syncHud();
  };

  const startGame = useCallback(() => {
    const s = gRef.current;
    s.score = 0;
    s.lives = 3;
    s.level = 1;
    s.nextLife = 2000;
    s.pAlive = true;
    s.px = W / 2;
    s.inv = 1;
    s.clearT = 0;
    s.overT = 0;
    s.parts = [];
    s.pops = [];
    s.state = "play";
    setPaused(false);
    pausedRef.current = false;
    setShowSubmitModal(false);
    showModalRef.current = false;
    newFleet();
    syncHud();
  }, []);

  const togglePause = useCallback(() => {
    if (gRef.current.state === "play") {
      setPaused((p) => {
        pausedRef.current = !p;
        for (const k in gRef.current.K) gRef.current.K[k] = false;
        return !p;
      });
    }
  }, []);

  useEffect(() => {
    try {
      const savedHi = Number(localStorage.getItem("gd-hi") || 0);
      gRef.current.hi = savedHi;
      setHighScore(savedHi);
    } catch {}

    newFleet();

    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;

    const mk = (rows: string[], col: string, p: number) => {
      const pad = 8;
      const w = rows[0].length * p;
      const h = rows.length * p;
      const c = document.createElement("canvas");
      c.width = (w + pad * 2) * dpr;
      c.height = (h + pad * 2) * dpr;
      const g = c.getContext("2d")!;
      g.scale(dpr, dpr);
      g.fillStyle = col;
      g.shadowColor = col;
      g.shadowBlur = 7;
      rows.forEach((r, y) => {
        for (let x = 0; x < r.length; x++) {
          if (r[x] === "X") g.fillRect(pad + x * p, pad + y * p, p - 0.4, p - 0.4);
        }
      });
      return { c, w, h, pad };
    };

    const blit = (s: { c: HTMLCanvasElement; w: number; h: number; pad: number }, x: number, y: number) => {
      ctx.drawImage(s.c, x - s.pad, y - s.pad, s.w + s.pad * 2, s.h + s.pad * 2);
    };

    const AS = [0, 1, 2].map((t) => [mk(SP[t * 2], COL[t], 2.6), mk(SP[t * 2 + 1], COL[t], 2.6)]);
    const PS = mk(PL, "#7dff9a", 3);

    const spark = (x: number, y: number, n: number, col: string) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28;
        const sp = rnd(30, 130);
        gRef.current.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: rnd(0.3, 0.8), m: 0.8, col });
      }
    };

    const erode = (b: { g: boolean[][] }, c: number, r: number) => {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const cc = c + dx;
          const rr = r + dy;
          if (cc < 0 || cc >= 12 || rr < 0 || rr >= 8) continue;
          const d = Math.abs(dx) + Math.abs(dy);
          if (d <= 1 || (d <= 3 && Math.random() < 0.5)) b.g[rr][cc] = false;
        }
      }
    };

    const hitBunker = (x: number, ya: number, yb: number) => {
      const lo = Math.min(ya, yb);
      const up = Math.max(ya, yb);
      for (let y = lo; y <= up + 1; y += 2) {
        for (const b of gRef.current.bunkers) {
          const c = Math.floor((x - b.x) / BX);
          const r = Math.floor((y - b.y) / BX);
          if (c < 0 || c >= 12 || r < 0 || r >= 8) continue;
          if (b.g[r][c]) {
            erode(b, c, r);
            return true;
          }
        }
      }
      return false;
    };

    const clearRect = (x: number, y: number, w: number, h: number) => {
      for (const b of gRef.current.bunkers) {
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 12; c++) {
            if (b.g[r][c] && hit(x, y, w, h, b.x + c * BX, b.y + r * BX, BX, BX)) b.g[r][c] = false;
          }
        }
      }
    };

    const addScore = (p: number) => {
      const s = gRef.current;
      s.score += p;
      if (s.score >= s.nextLife) {
        s.nextLife += 2000;
        s.lives = Math.min(5, s.lives + 1);
        snd(660, 0.4, "triangle", 0.06, 1320);
      }
      syncHud();
    };

    const endGame = (m: string) => {
      const s = gRef.current;
      s.state = "over";
      setOverMsg(m);
      s.hi = Math.max(s.hi, s.score);
      try {
        localStorage.setItem("gd-hi", String(s.hi));
      } catch {}
      syncHud();
      if (s.score > 0) {
        setShowSubmitModal(true);
        showModalRef.current = true;
      }
    };

    const playerHit = () => {
      const s = gRef.current;
      s.lives--;
      s.pAlive = false;
      s.respawn = 1.6;
      spark(s.px, PY, 22, "#7dff9a");
      boom();
      s.ebul = [];
      syncHud();
      if (s.lives <= 0) s.overT = 0;
    };

    const update = (dt: number) => {
      const s = gRef.current;
      for (const p of s.parts) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.l -= dt;
      }
      s.parts = s.parts.filter((p) => p.l > 0);
      for (const p of s.pops) {
        p.y -= 18 * dt;
        p.l -= dt;
      }
      s.pops = s.pops.filter((p) => p.l > 0);
      for (const st of s.stars) {
        st[1] += st[4] * dt;
        if (st[1] > H) st[1] = 0;
      }
      s.banner = Math.max(0, s.banner - dt);
      if (pausedRef.current || s.state !== "play") return;

      if (s.pAlive) {
        s.px += ((s.K.right ? 1 : 0) - (s.K.left ? 1 : 0)) * 270 * dt;
        s.px = Math.max(22, Math.min(W - 22, s.px));
        s.pcool -= dt;
        s.inv -= dt;
        if (s.K.fire && s.pcool <= 0 && s.bul.length < 2) {
          s.bul.push({ x: s.px, y: PY - 14 });
          s.pcool = 0.3;
          snd(900, 0.1, "square", 0.03, 200);
        }
      } else {
        s.respawn -= dt;
        if (s.lives <= 0) {
          s.overT += dt;
          if (s.overT > 1.4) {
            endGame("GAME OVER");
            return;
          }
        } else if (s.respawn <= 0) {
          s.pAlive = true;
          s.px = W / 2;
          s.inv = 1.6;
        }
      }

      for (const b of s.bul) {
        const py0 = b.y;
        b.y -= 520 * dt;
        if (hitBunker(b.x, b.y, py0)) {
          b.dead = true;
          continue;
        }
        if (b.y < -12) {
          b.dead = true;
          continue;
        }
        if (s.ufo && hit(b.x - 1, b.y - 8, 2, 10, s.ufo.x - 16, 40, 32, 14)) {
          addScore(s.ufo.v);
          s.pops.push({ x: s.ufo.x, y: 46, t: String(s.ufo.v), l: 1.1 });
          spark(s.ufo.x, 46, 24, "#ff6bd6");
          boom();
          s.ufo = null;
          b.dead = true;
          continue;
        }
        for (const a of s.al) {
          if (!a.a) continue;
          if (hit(b.x - 1, b.y - 8, 2, 10, s.gx + a.c * SX, s.gy + a.r * SY, AW, AH)) {
            a.a = false;
            s.alive--;
            addScore(PTS[a.t]);
            spark(s.gx + a.c * SX + AW / 2, s.gy + a.r * SY + AH / 2, 12, COL[a.t]);
            snd(260, 0.14, "sawtooth", 0.05, 70);
            b.dead = true;
            break;
          }
        }
      }
      s.bul = s.bul.filter((b) => !b.dead);

      if (s.alive > 0) {
        const sp = (36 + s.level * 5) * (1 + 2.6 * (1 - s.alive / s.total));
        s.gx += s.dir * sp * dt;
        s.acc += sp * dt;
        while (s.acc >= 14) {
          s.acc -= 14;
          s.step++;
          snd([62, 55, 49, 46][s.step % 4], 0.09, "square", 0.05);
        }
        let minC = 9;
        let maxC = -1;
        let maxR = -1;
        for (const a of s.al) {
          if (a.a) {
            if (a.c < minC) minC = a.c;
            if (a.c > maxC) maxC = a.c;
            if (a.r > maxR) maxR = a.r;
          }
        }
        const left = s.gx + minC * SX;
        const right = s.gx + maxC * SX + AW;
        if (right > W - 12) {
          s.gx -= right - (W - 12);
          s.dir = -1;
          s.gy += 14;
        } else if (left < 12) {
          s.gx += 12 - left;
          s.dir = 1;
          s.gy += 14;
        }
        const bottom = s.gy + maxR * SY + AH;
        if (bottom > H - 160) {
          for (const a of s.al) if (a.a) clearRect(s.gx + a.c * SX, s.gy + a.r * SY, AW, AH);
        }
        if (bottom >= PY - 14) {
          s.lives = 0;
          syncHud();
          endGame("EARTH INVADED");
          return;
        }
        s.shootT -= dt;
        if (s.shootT <= 0 && s.ebul.length < 3 + (s.level > 3 ? 1 : 0) + (s.level > 6 ? 1 : 0)) {
          const cols: number[] = [];
          for (let c = 0; c < 9; c++) if (s.al.some((a) => a.a && a.c === c)) cols.push(c);
          let c = cols[Math.floor(Math.random() * cols.length)];
          if (Math.random() < 0.4 && s.pAlive) {
            let bd = 1e9;
            for (const cc of cols) {
              const d = Math.abs(s.gx + cc * SX + AW / 2 - s.px);
              if (d < bd) {
                bd = d;
                c = cc;
              }
            }
          }
          let low: { r: number; c: number } | null = null;
          for (const a of s.al) if (a.a && a.c === c && (!low || a.r > low.r)) low = a;
          if (low) {
            s.ebul.push({ x: s.gx + c * SX + AW / 2, y: s.gy + low.r * SY + AH });
            snd(220, 0.12, "triangle", 0.03, 110);
          }
          s.shootT = rnd(0.4, 1) * Math.max(0.45, 1.15 - s.level * 0.07 - (1 - s.alive / s.total) * 0.4);
        }
      } else {
        s.clearT += dt;
        if (s.clearT > 1.4) {
          s.clearT = 0;
          s.level++;
          newFleet();
        }
      }

      for (const b of s.ebul) {
        const y0 = b.y;
        b.y += (190 + s.level * 12) * dt;
        if (hitBunker(b.x, y0 + 8, b.y + 8)) {
          b.dead = true;
          continue;
        }
        if (b.y > H - 30) {
          b.dead = true;
          continue;
        }
        if (s.pAlive && s.inv <= 0 && hit(b.x - 1.5, b.y, 3, 9, s.px - 18, PY - 9, 36, 18)) {
          b.dead = true;
          playerHit();
        }
      }
      s.ebul = s.ebul.filter((b) => !b.dead);

      s.ufoT -= dt;
      if (!s.ufo && s.ufoT <= 0 && s.alive > 8) {
        const l = Math.random() < 0.5;
        s.ufo = { x: l ? -24 : W + 24, vx: l ? 95 : -95, v: [50, 100, 150, 300][Math.floor(Math.random() * 4)] };
        s.ufoT = rnd(18, 28);
      }
      if (s.ufo) {
        s.ufo.x += s.ufo.vx * dt;
        if (s.ufo.x < -40 || s.ufo.x > W + 40) s.ufo = null;
        s.hum -= dt;
        if (s.ufo && s.hum <= 0) {
          s.hum = 0.12;
          s.humAlt = !s.humAlt;
          snd(s.humAlt ? 700 : 900, 0.1, "sine", 0.025);
        }
      }
    };

    const drawUfo = (x: number, y: number, col: string) => {
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x, y + 3, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x, y - 2, 8, 6, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#02030a";
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(x + i * 8, y + 3, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    };

    const draw = (now: number) => {
      const s = gRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#02030a";
      ctx.fillRect(0, 0, W, H);
      for (const st of s.stars) {
        ctx.fillStyle = `rgba(190,210,255,${st[3]})`;
        ctx.fillRect(st[0], st[1], st[2], st[2]);
      }

      const fr = s.state === "play" ? s.step % 2 : Math.floor(now / 500) % 2;
      for (const a of s.al) if (a.a) blit(AS[a.t][fr], s.gx + a.c * SX, s.gy + a.r * SY);
      if (s.ufo) drawUfo(s.ufo.x, 46, "#ff6bd6");

      ctx.fillStyle = "#5aff8a";
      for (const b of s.bunkers) {
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 12; c++) {
            if (b.g[r][c]) ctx.fillRect(b.x + c * BX, b.y + r * BX, BX - 0.3, BX - 0.3);
          }
        }
      }

      ctx.fillStyle = "#2f9e55";
      ctx.fillRect(0, H - 30, W, 2);

      if (s.pAlive && (s.inv <= 0 || Math.floor(now / 90) % 2)) blit(PS, s.px - PS.w / 2, PY - PS.h / 2);

      ctx.shadowColor = "#fff";
      ctx.shadowBlur = 6;
      ctx.fillStyle = "#fff";
      for (const b of s.bul) ctx.fillRect(b.x - 1, b.y - 8, 2, 10);

      ctx.shadowColor = "#ff6bd6";
      ctx.fillStyle = "#ff9ae6";
      for (const b of s.ebul) {
        const o = Math.floor(now / 80) % 2 ? -1.5 : 1.5;
        ctx.fillRect(b.x - 1.5 + o, b.y, 3, 4);
        ctx.fillRect(b.x - 1.5 - o, b.y + 4, 3, 5);
      }
      ctx.shadowBlur = 0;

      for (const p of s.parts) {
        ctx.globalAlpha = Math.max(0, p.l / p.m);
        ctx.fillStyle = p.col;
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      }
      ctx.globalAlpha = 1;

      for (const p of s.pops) {
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText(p.t, p.x, p.y);
      }

      if (s.banner > 0 && s.state === "play") {
        ctx.fillStyle = `rgba(125,255,154,${Math.min(1, s.banner)})`;
        ctx.font = "900 20px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`WAVE ${s.level}`, W / 2, H / 2 - 40);
      }
    };

    let animId = 0;
    let last = performance.now();
    const loop = (ts: number) => {
      const dt = Math.min(0.033, (ts - last) / 1000 || 0);
      last = ts;
      update(dt);
      draw(ts);
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);

    const KM: Record<string, string> = {
      ArrowLeft: "left",
      KeyA: "left",
      ArrowRight: "right",
      KeyD: "right",
      Space: "fire",
      ArrowUp: "fire",
      KeyW: "fire",
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (showModalRef.current) return;
      if (e.code === "KeyP" || e.code === "Escape") {
        togglePause();
        return;
      }
      const k = KM[e.code];
      if (k) {
        e.preventDefault();
        if (gRef.current.state === "ready" || gRef.current.state === "over") {
          startGame();
          return;
        }
        gRef.current.K[k] = true;
      } else if (e.code === "Enter" && (gRef.current.state === "ready" || gRef.current.state === "over")) {
        startGame();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = KM[e.code];
      if (k) gRef.current.K[k] = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [boom, snd, startGame, togglePause]);

  const setPadKey = (key: string, pressed: boolean) => {
    if (showSubmitModal) return;
    if (pressed && (gRef.current.state === "ready" || gRef.current.state === "over")) {
      startGame();
      return;
    }
    gRef.current.K[key] = pressed;
  };

  return (
    <>
      <div className="relative w-full max-w-md mx-auto flex flex-col items-center select-none bg-[#10143a] rounded-3xl p-4 sm:p-5 border-4 border-indigo-950 shadow-2xl text-white">
        {/* Top HUD */}
        <div className="w-full grid grid-cols-4 gap-2 mb-3 text-center">
          <div className="bg-[#04050e] border border-indigo-900/60 rounded-xl py-2 px-1">
            <div className="text-[10px] font-bold text-indigo-300/70 uppercase">Score</div>
            <div className="text-sm sm:text-base font-black text-white">{score}</div>
          </div>
          <div className="bg-[#04050e] border border-indigo-900/60 rounded-xl py-2 px-1">
            <div className="text-[10px] font-bold text-indigo-300/70 uppercase">Best</div>
            <div className="text-sm sm:text-base font-black text-amber-400">{highScore}</div>
          </div>
          <div className="bg-[#04050e] border border-indigo-900/60 rounded-xl py-2 px-1">
            <div className="text-[10px] font-bold text-indigo-300/70 uppercase">Wave</div>
            <div className="text-sm sm:text-base font-black text-cyan-400">{wave}</div>
          </div>
          <div className="bg-[#04050e] border border-indigo-900/60 rounded-xl py-2 px-1">
            <div className="text-[10px] font-bold text-indigo-300/70 uppercase">Lives</div>
            <div className="text-sm sm:text-base font-black text-[#7dff9a]">
              {"▲".repeat(Math.max(0, lives)) || "—"}
            </div>
          </div>
        </div>

        {/* Canvas Board */}
        <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-[#02030a] border-2 border-indigo-900/80 shadow-inner">
          <canvas
            ref={canvasRef}
            onPointerDown={() => {
              if (!showSubmitModal && gRef.current.state === "ready") startGame();
            }}
            className="w-full h-full block touch-none cursor-pointer"
          />

          {/* Ready Overlay */}
          {gameState === "ready" && (
            <div className="absolute inset-0 bg-[#02030a]/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-20">
              <h2 className="text-3xl sm:text-4xl font-black mb-2 text-[#7dff9a] tracking-wider">GALAXY DEFENDER</h2>
              <p className="text-xs sm:text-sm text-indigo-200 max-w-xs mb-6 leading-relaxed">
                Defend Earth from descending alien fleets. Take cover behind shields and snipe mystery UFOs!
              </p>
              <button
                type="button"
                onClick={startGame}
                className="px-7 py-3 bg-[#7dff9a] hover:bg-[#5ce87d] text-[#021208] font-black rounded-2xl text-base shadow-lg active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-[#021208]" /> Launch Defense
              </button>
            </div>
          )}

          {/* Paused Overlay */}
          {paused && gameState === "play" && (
            <div className="absolute inset-0 bg-[#02030a]/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-20">
              <h3 className="text-2xl font-black text-white mb-4">PAUSED</h3>
              <button
                type="button"
                onClick={togglePause}
                className="px-6 py-2.5 bg-[#7dff9a] text-[#021208] font-black rounded-xl text-sm cursor-pointer"
              >
                Resume
              </button>
            </div>
          )}

          {/* Game Over Overlay */}
          {gameState === "over" && (
            <div className="absolute inset-0 bg-[#02030a]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20">
              <h3 className="text-3xl font-black text-rose-500 mb-1">{overMsg}</h3>
              <p className="text-xs sm:text-sm text-indigo-200 mb-6">
                Final Score: <span className="text-amber-400 font-black">{score}</span> · Wave {wave}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startGame}
                  className="px-5 py-2.5 bg-[#7dff9a] hover:bg-[#5ce87d] text-[#021208] font-black rounded-xl text-sm shadow-lg active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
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
            disabled={gameState !== "play"}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#04050e] hover:bg-indigo-950 border border-indigo-900/60 text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#04050e] hover:bg-indigo-950 border border-indigo-900/60 text-xs font-bold cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-[#7dff9a]" />}
            Sound: {muted ? "Off" : "On"}
          </button>
        </div>

        {/* Touch Controls */}
        <div className="w-full flex items-center justify-between gap-3 mt-3">
          <div className="flex gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPadKey("left", true);
              }}
              onPointerUp={() => setPadKey("left", false)}
              onPointerCancel={() => setPadKey("left", false)}
              onPointerLeave={() => setPadKey("left", false)}
              className="w-16 h-14 rounded-xl bg-[#04050e] active:bg-indigo-900 border border-indigo-900/60 text-lg font-bold flex items-center justify-center cursor-pointer"
              aria-label="Move Left"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPadKey("right", true);
              }}
              onPointerUp={() => setPadKey("right", false)}
              onPointerCancel={() => setPadKey("right", false)}
              onPointerLeave={() => setPadKey("right", false)}
              className="w-16 h-14 rounded-xl bg-[#04050e] active:bg-indigo-900 border border-indigo-900/60 text-lg font-bold flex items-center justify-center cursor-pointer"
              aria-label="Move Right"
            >
              ▶
            </button>
          </div>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setPadKey("fire", true);
            }}
            onPointerUp={() => setPadKey("fire", false)}
            onPointerCancel={() => setPadKey("fire", false)}
            onPointerLeave={() => setPadKey("fire", false)}
            className="w-32 h-14 rounded-xl bg-[#7dff9a] active:bg-[#5ce87d] text-[#021208] font-black text-sm tracking-wider shadow-md cursor-pointer"
          >
            FIRE
          </button>
        </div>

        <p className="mt-2.5 text-[11px] text-indigo-300/70 text-center">
          Arrows or A/D to move · Space/W/Up to fire · P to pause.
        </p>
      </div>

      <SubmitScoreModal
        isOpen={showSubmitModal}
        score={score}
        gameId="galaxydefender"
        onClose={() => setShowSubmitModal(false)}
      />
    </>
  );
}
