/* eslint-disable */
"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import SubmitScoreModal from "@/components/SubmitScoreModal";
import { Pause, Play, Volume2, VolumeX, Trophy, RotateCcw } from "lucide-react";

const W = 640;
const H = 640;
const TAU = Math.PI * 2;
const PC: Record<string, string> = { S: "#7df9ff", T: "#ffb347", R: "#7dff9a", N: "#ff6bd6" };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Rock {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  size: number;
  a: number;
  va: number;
  pts: [number, number][];
}

interface Saucer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  small: boolean;
  dirT: number;
  shoot: number;
}

interface Boss {
  x: number;
  y: number;
  r: number;
  hp: number;
  max: number;
  t: number;
  shoot: number;
  flash: number;
  n: number;
}

export default function VectorStrikeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [combo, setCombo] = useState(1);
  const [lives, setLives] = useState(3);
  const [gameState, setGameState] = useState<"ready" | "play" | "over">("ready");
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
    ship: { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, inv: 0, cool: 0, alive: false },
    rocks: [] as Rock[],
    bullets: [] as { x: number; y: number; vx: number; vy: number; l: number }[],
    eb: [] as { x: number; y: number; vx: number; vy: number; l: number }[],
    saucers: [] as Saucer[],
    parts: [] as { x: number; y: number; vx: number; vy: number; a: number; va: number; l: number; m: number; len: number; col: string }[],
    stars: Array.from({ length: 70 }, () => [Math.random() * W, Math.random() * H, Math.random() * 1.2 + 0.3, Math.random() * 0.5 + 0.15]),
    pups: [] as { x: number; y: number; vx: number; vy: number; t: string; l: number; r: number }[],
    rings: [] as { x: number; y: number; r: number; l: number }[],
    boss: null as Boss | null,
    score: 0,
    hi: 0,
    lives: 3,
    level: 1,
    saucerT: 14,
    respawnT: 0,
    clearT: 0,
    banner: 0,
    bannerTxt: "WAVE 1",
    shake: 0,
    nextLife: 10000,
    hum: 0,
    humAlt: false,
    thrusting: false,
    overT: 0,
    chain: 0,
    comboT: 0,
    lastM: 1,
    pw: { shield: 0, spread: 0, rapid: 0 } as Record<string, number>,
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

  const boom = useCallback(
    (sz: number) => {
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
        f.frequency.value = 250 + sz * 450;
        g.gain.value = 0.12 + sz * 0.05;
        s.buffer = b;
        s.connect(f);
        f.connect(g);
        g.connect(a.destination);
        s.start();
      } catch {}
    },
    [ac]
  );

  const mult = () => Math.min(5, 1 + Math.floor(gRef.current.chain / 3));

  const syncHud = () => {
    const s = gRef.current;
    setScore(s.score);
    setHighScore(Math.max(s.hi, s.score));
    setWave(s.level);
    setCombo(mult());
    setLives(s.lives);
    setGameState(s.state);
  };

  const spark = (x: number, y: number, n: number, col: string, sp = 120) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const spd = rnd(20, sp);
      gRef.current.parts.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        a: Math.random() * TAU,
        va: rnd(-6, 6),
        l: rnd(0.4, 1.1),
        m: 1.1,
        len: rnd(3, 9),
        col,
      });
    }
  };

  const mkRock = (x: number, y: number, size: number, pv?: Rock) => {
    const r = [0, 13, 25, 46][size];
    const n = 10 + Math.floor(Math.random() * 3);
    const pts: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const d = r * rnd(0.74, 1.16);
      pts.push([Math.cos(a) * d, Math.sin(a) * d]);
    }
    const sp = rnd(0.6, 1.2) * (20 + gRef.current.level * 3) * (1.4 + (3 - size) * 0.95);
    const a = Math.random() * TAU;
    gRef.current.rocks.push({
      x,
      y,
      vx: Math.cos(a) * sp + (pv ? pv.vx * 0.3 : 0),
      vy: Math.sin(a) * sp + (pv ? pv.vy * 0.3 : 0),
      r,
      size,
      a: Math.random() * TAU,
      va: rnd(-1, 1),
      pts,
    });
  };

  const spawnBoss = () => {
    const hp = 22 + gRef.current.level * 2;
    gRef.current.boss = { x: W / 2, y: -60, r: 34, hp, max: hp, t: 0, shoot: 2, flash: 0, n: 0 };
  };

  const spawnLevel = () => {
    const s = gRef.current;
    const n = s.level % 5 === 0 ? 3 : Math.min(3 + s.level, 10);
    for (let i = 0; i < n; i++) {
      let x = 0;
      let y = 0;
      do {
        if (Math.random() < 0.5) {
          x = Math.random() < 0.5 ? 0 : W;
          y = rnd(0, H);
        } else {
          y = Math.random() < 0.5 ? 0 : H;
          x = rnd(0, W);
        }
      } while (s.ship.alive && Math.hypot(x - s.ship.x, y - s.ship.y) < 170);
      mkRock(x, y, 3);
    }
    s.banner = 2;
    s.bannerTxt = s.level % 5 === 0 ? "BOSS INCOMING" : `WAVE ${s.level}`;
    if (s.level % 5 === 0) spawnBoss();
    syncHud();
  };

  const newShip = () => {
    gRef.current.ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, inv: 3, cool: 0, alive: true };
  };

  const startGame = useCallback(() => {
    const s = gRef.current;
    s.score = 0;
    s.lives = 3;
    s.level = 1;
    s.rocks = [];
    s.bullets = [];
    s.eb = [];
    s.saucers = [];
    s.parts = [];
    s.pups = [];
    s.rings = [];
    s.boss = null;
    s.chain = 0;
    s.pw = { shield: 0, spread: 0, rapid: 0 };
    s.saucerT = 14;
    s.nextLife = 10000;
    s.clearT = 0;
    s.respawnT = 0;
    s.state = "play";
    setPaused(false);
    pausedRef.current = false;
    setShowSubmitModal(false);
    showModalRef.current = false;
    newShip();
    spawnLevel();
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

  const killShip = useCallback(() => {
    const s = gRef.current;
    s.ship.alive = false;
    s.pw.shield = s.pw.spread = s.pw.rapid = 0;
    spark(s.ship.x, s.ship.y, 26, "#7df9ff", 170);
    boom(3);
    snd(300, 0.8, "sawtooth", 0.05, 40);
    s.shake = 8;
    s.lives--;
    syncHud();
    s.respawnT = 2;
    s.overT = 0;
  }, [boom, snd]);

  const warp = useCallback(() => {
    const s = gRef.current;
    if (s.state !== "play" || pausedRef.current || !s.ship.alive || showModalRef.current) return;
    spark(s.ship.x, s.ship.y, 10, "#b9a8ff", 90);
    s.ship.x = rnd(40, W - 40);
    s.ship.y = rnd(40, H - 40);
    s.ship.vx = s.ship.vy = 0;
    s.ship.inv = 0.6;
    snd(900, 0.25, "sine", 0.05, 200);
    if (Math.random() < 0.1) killShip();
  }, [killShip, snd]);

  useEffect(() => {
    try {
      const savedHi = Number(localStorage.getItem("vs-hi") || 0);
      gRef.current.hi = savedHi;
      setHighScore(savedHi);
    } catch {}

    spawnLevel();

    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;

    const wrap = (o: { x: number; y: number }) => {
      o.x = (o.x + W) % W;
      o.y = (o.y + H) % H;
    };

    const addScore = (p: number) => {
      const s = gRef.current;
      s.chain++;
      s.comboT = 2.4;
      s.score += p * mult();
      if (s.score >= s.nextLife) {
        s.nextLife += 10000;
        s.lives++;
        snd(660, 0.4, "triangle", 0.06, 1320);
      }
      syncHud();
    };

    const dropPup = (x: number, y: number) => {
      const t = "SSSTTRRN"[Math.floor(Math.random() * 8)];
      gRef.current.pups.push({ x, y, vx: rnd(-25, 25), vy: rnd(-25, 25), t, l: 11, r: 11 });
    };

    const breakRock = (i: number) => {
      const s = gRef.current;
      const k = s.rocks[i];
      s.rocks.splice(i, 1);
      addScore([0, 100, 50, 20][k.size]);
      if (Math.random() < (k.size > 1 ? 0.12 : 0.07)) dropPup(k.x, k.y);
      spark(k.x, k.y, 6 + k.size * 4, "#e8f0ff", 110);
      boom(k.size - 1);
      if (k.size > 1) {
        mkRock(k.x, k.y, k.size - 1, k);
        mkRock(k.x, k.y, k.size - 1, k);
      }
    };

    const killBoss = () => {
      const s = gRef.current;
      if (!s.boss) return;
      addScore(5000);
      spark(s.boss.x, s.boss.y, 70, "#ff9a3c", 280);
      s.rings.push({ x: s.boss.x, y: s.boss.y, r: 10, l: 0.6 });
      boom(3);
      s.shake = 12;
      s.eb = [];
      dropPup(s.boss.x - 24, s.boss.y);
      dropPup(s.boss.x + 24, s.boss.y);
      s.boss = null;
    };

    const nova = () => {
      const s = gRef.current;
      s.rings.push({ x: s.ship.x, y: s.ship.y, r: 10, l: 0.55 });
      s.eb = [];
      boom(3);
      snd(120, 0.6, "sawtooth", 0.06, 900);
      s.shake = 6;
      for (let i = s.rocks.length - 1; i >= 0; i--) {
        if (Math.hypot(s.rocks[i].x - s.ship.x, s.rocks[i].y - s.ship.y) < 230) breakRock(i);
      }
      for (let i = s.saucers.length - 1; i >= 0; i--) {
        const sc = s.saucers[i];
        if (Math.hypot(sc.x - s.ship.x, sc.y - s.ship.y) < 260) {
          addScore(sc.small ? 1000 : 200);
          spark(sc.x, sc.y, 18, "#ff6bd6", 150);
          s.saucers.splice(i, 1);
        }
      }
      if (s.boss) {
        s.boss.hp -= 6;
        s.boss.flash = 0.15;
        if (s.boss.hp <= 0) killBoss();
      }
    };

    const grab = (t: string) => {
      snd(660, 0.25, "triangle", 0.06, 1320);
      if (t === "S") gRef.current.pw.shield = 8;
      else if (t === "T") gRef.current.pw.spread = 10;
      else if (t === "R") gRef.current.pw.rapid = 10;
      else nova();
    };

    const shoot = () => {
      const s = gRef.current;
      for (const o of s.pw.spread > 0 ? [-0.2, 0, 0.2] : [0]) {
        const a = s.ship.a + o;
        s.bullets.push({
          x: s.ship.x + Math.cos(a) * 16,
          y: s.ship.y + Math.sin(a) * 16,
          vx: s.ship.vx + Math.cos(a) * 540,
          vy: s.ship.vy + Math.sin(a) * 540,
          l: 1.05,
        });
      }
      s.ship.cool = s.pw.rapid > 0 ? 0.075 : 0.17;
      snd(880, 0.09, "square", 0.035, 180);
    };

    const spawnSaucer = () => {
      const s = gRef.current;
      const small = s.score > 3000 && Math.random() < Math.min(0.85, 0.3 + s.score / 25000);
      const fromL = Math.random() < 0.5;
      s.saucers.push({
        x: fromL ? -30 : W + 30,
        y: rnd(60, H - 60),
        vx: (fromL ? 1 : -1) * (small ? 115 : 80),
        vy: 0,
        r: small ? 12 : 21,
        small,
        dirT: 0,
        shoot: 1.2,
      });
    };

    const saucerFire = (sc: Saucer) => {
      const s = gRef.current;
      let a = Math.random() * TAU;
      if (sc.small && s.ship.alive) {
        a = Math.atan2(s.ship.y - sc.y, s.ship.x - sc.x) + rnd(-1, 1) * Math.max(0.04, 0.38 - s.score / 50000);
      } else if (!sc.small && s.ship.alive && Math.random() < 0.3) {
        a = Math.atan2(s.ship.y - sc.y, s.ship.x - sc.x) + rnd(-0.6, 0.6);
      }
      s.eb.push({ x: sc.x, y: sc.y, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, l: 1.8 });
      snd(sc.small ? 1000 : 600, 0.12, "square", 0.03, 300);
    };

    const bossFire = () => {
      const s = gRef.current;
      if (!s.boss) return;
      s.boss.n++;
      if (s.boss.n % 3 === 0) {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + s.boss.t;
          s.eb.push({ x: s.boss.x, y: s.boss.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, l: 3.2 });
        }
      } else {
        const a = Math.atan2(s.ship.y - s.boss.y, s.ship.x - s.boss.x);
        for (const o of [-0.22, 0, 0.22]) {
          s.eb.push({ x: s.boss.x, y: s.boss.y, vx: Math.cos(a + o) * 230, vy: Math.sin(a + o) * 230, l: 2.6 });
        }
      }
      snd(220, 0.2, "sawtooth", 0.04, 90);
    };

    const update = (dt: number) => {
      const s = gRef.current;
      for (const p of s.parts) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.a += p.va * dt;
        p.l -= dt;
      }
      s.parts = s.parts.filter((p) => p.l > 0);
      s.shake = Math.max(0, s.shake - dt * 24);
      s.banner = Math.max(0, s.banner - dt);
      if (pausedRef.current) return;

      for (const k of s.rocks) {
        k.x += k.vx * dt;
        k.y += k.vy * dt;
        k.a += k.va * dt;
        wrap(k);
      }

      if (s.state !== "play") return;
      s.thrusting = false;

      if (s.ship.alive) {
        s.ship.a += ((s.K.right ? 1 : 0) - (s.K.left ? 1 : 0)) * 4.4 * dt;
        if (s.K.thrust) {
          s.thrusting = true;
          s.ship.vx += Math.cos(s.ship.a) * 270 * dt;
          s.ship.vy += Math.sin(s.ship.a) * 270 * dt;
          if (Math.random() < 0.5) spark(s.ship.x - Math.cos(s.ship.a) * 12, s.ship.y - Math.sin(s.ship.a) * 12, 1, "#ffb347", 40);
        }
        const sp = Math.hypot(s.ship.vx, s.ship.vy);
        if (sp > 360) {
          s.ship.vx *= 360 / sp;
          s.ship.vy *= 360 / sp;
        }
        const dr = Math.pow(0.9985, dt * 60);
        s.ship.vx *= dr;
        s.ship.vy *= dr;
        s.ship.x += s.ship.vx * dt;
        s.ship.y += s.ship.vy * dt;
        wrap(s.ship);
        s.ship.cool -= dt;
        s.ship.inv -= dt;
        for (const k in s.pw) s.pw[k] = Math.max(0, s.pw[k] - dt);
        if (s.K.fire && s.ship.cool <= 0 && s.bullets.length < (s.pw.spread > 0 || s.pw.rapid > 0 ? 12 : 5)) shoot();
      } else {
        s.respawnT -= dt;
        if (s.lives <= 0) {
          s.overT += dt;
          if (s.overT > 2) {
            s.state = "over";
            s.hi = Math.max(s.hi, s.score);
            try {
              localStorage.setItem("vs-hi", String(s.hi));
            } catch {}
            syncHud();
            if (s.score > 0) {
              setShowSubmitModal(true);
              showModalRef.current = true;
            }
          }
        } else if (
          s.respawnT <= 0 &&
          !s.rocks.some((k) => Math.hypot(k.x - W / 2, k.y - H / 2) < k.r + 110) &&
          !s.saucers.some((sc) => Math.hypot(sc.x - W / 2, sc.y - H / 2) < 150)
        ) {
          newShip();
        }
      }

      for (const b of s.bullets) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.l -= dt;
        wrap(b);
      }
      s.bullets = s.bullets.filter((b) => b.l > 0);

      for (const b of s.eb) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.l -= dt;
        wrap(b);
      }
      s.eb = s.eb.filter((b) => b.l > 0);

      if (!s.saucers.length && s.rocks.length && !s.boss) {
        s.saucerT -= dt;
        if (s.saucerT <= 0) {
          spawnSaucer();
          s.saucerT = rnd(13, 22);
        }
      }

      for (const sc of s.saucers) {
        sc.x += sc.vx * dt;
        sc.y += sc.vy * dt;
        sc.y = (sc.y + H) % H;
        sc.dirT -= dt;
        sc.shoot -= dt;
        if (sc.dirT <= 0) {
          sc.vy = [-70, 0, 70][Math.floor(Math.random() * 3)];
          sc.dirT = rnd(0.7, 1.5);
        }
        if (sc.shoot <= 0) {
          saucerFire(sc);
          sc.shoot = sc.small ? rnd(0.9, 1.5) : rnd(1.4, 2.2);
        }
      }
      s.saucers = s.saucers.filter((sc) => sc.x > -50 && sc.x < W + 50);

      if (s.boss) {
        s.boss.t += dt;
        s.boss.x = W / 2 + Math.sin(s.boss.t * 0.7) * (W / 2 - 80);
        s.boss.y += (110 + Math.sin(s.boss.t * 1.3) * 30 - s.boss.y) * Math.min(1, dt * 2);
        s.boss.flash -= dt;
        s.boss.shoot -= dt;
        if (s.boss.shoot <= 0) {
          bossFire();
          s.boss.shoot = Math.max(0.7, 1.6 - s.level * 0.04);
        }
      }

      for (const p of s.pups) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.l -= dt;
        wrap(p);
        if (s.ship.alive && Math.hypot(p.x - s.ship.x, p.y - s.ship.y) < p.r + 14) {
          p.l = 0;
          grab(p.t);
        }
      }
      s.pups = s.pups.filter((p) => p.l > 0);

      for (const r of s.rings) {
        r.r += dt * 520;
        r.l -= dt;
      }
      s.rings = s.rings.filter((r) => r.l > 0);

      s.comboT -= dt;
      if (s.comboT <= 0) s.chain = 0;
      if (mult() !== s.lastM) {
        s.lastM = mult();
        syncHud();
      }

      s.hum -= dt;
      if (s.saucers.length && s.hum <= 0) {
        s.hum = 0.26;
        s.humAlt = !s.humAlt;
        snd(s.humAlt ? 420 : 520, 0.15, "sine", 0.025);
      }

      for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
        const b = s.bullets[bi];
        let hit = false;
        for (let i = s.rocks.length - 1; i >= 0; i--) {
          if (Math.hypot(b.x - s.rocks[i].x, b.y - s.rocks[i].y) < s.rocks[i].r + 2) {
            breakRock(i);
            hit = true;
            break;
          }
        }
        if (!hit) {
          for (let i = s.saucers.length - 1; i >= 0; i--) {
            const sc = s.saucers[i];
            if (Math.hypot(b.x - sc.x, b.y - sc.y) < sc.r + 3) {
              addScore(sc.small ? 1000 : 200);
              spark(sc.x, sc.y, 18, "#ff6bd6", 150);
              boom(2);
              dropPup(sc.x, sc.y);
              s.saucers.splice(i, 1);
              hit = true;
              break;
            }
          }
        }
        if (!hit && s.boss && Math.hypot(b.x - s.boss.x, b.y - s.boss.y) < s.boss.r + 3) {
          s.boss.hp--;
          s.boss.flash = 0.08;
          hit = true;
          spark(b.x, b.y, 3, "#ff9a3c", 80);
          snd(160, 0.05, "square", 0.03);
          if (s.boss.hp <= 0) killBoss();
        }
        if (hit) s.bullets.splice(bi, 1);
      }

      if (s.ship.alive && s.ship.inv <= 0 && s.pw.shield <= 0) {
        const dead =
          s.rocks.some((k) => Math.hypot(k.x - s.ship.x, k.y - s.ship.y) < k.r + 9) ||
          s.saucers.some((sc) => Math.hypot(sc.x - s.ship.x, sc.y - s.ship.y) < sc.r + 9) ||
          s.eb.some((b) => Math.hypot(b.x - s.ship.x, b.y - s.ship.y) < 10) ||
          (s.boss && Math.hypot(s.boss.x - s.ship.x, s.boss.y - s.ship.y) < s.boss.r + 9);
        if (dead) killShip();
      }

      if (!s.rocks.length && !s.saucers.length && !s.boss) {
        s.clearT += dt;
        if (s.clearT > 2) {
          s.clearT = 0;
          s.level++;
          spawnLevel();
        }
      }
    };

    const wd = (x: number, y: number, r: number, fn: (X: number, Y: number) => void) => {
      for (const dx of [-W, 0, W]) {
        for (const dy of [-H, 0, H]) {
          const X = x + dx;
          const Y = y + dy;
          if (X < -r || X > W + r || Y < -r || Y > H + r) continue;
          fn(X, Y);
        }
      }
    };

    const st = (col: string, w = 1.8) => {
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
      ctx.lineWidth = w;
      ctx.lineJoin = "round";
    };

    const draw = (now: number) => {
      const s = gRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(2,3,10,0.42)";
      ctx.fillRect(0, 0, W, H);
      if (s.shake > 0) ctx.translate(rnd(-s.shake, s.shake) / 2, rnd(-s.shake, s.shake) / 2);

      for (const star of s.stars) {
        ctx.fillStyle = `rgba(190,210,255,${star[3]})`;
        ctx.fillRect(star[0], star[1], star[2], star[2]);
      }

      for (const k of s.rocks) {
        st("#e8f0ff", 1.8);
        wd(k.x, k.y, k.r + 4, (X, Y) => {
          ctx.save();
          ctx.translate(X, Y);
          ctx.rotate(k.a);
          ctx.beginPath();
          k.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        });
      }

      const enemies: (Saucer | Boss)[] = s.boss ? [...s.saucers, s.boss] : s.saucers;
      for (const en of enemies) {
        const r = en.r;
        const isBoss = en === s.boss;
        st(isBoss ? ((en as Boss).flash > 0 ? "#ffffff" : "#ff9a3c") : "#ff6bd6", isBoss ? 2.6 : 1.8);
        ctx.save();
        ctx.translate(en.x, en.y);
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(-r * 0.55, r * 0.38);
        ctx.lineTo(r * 0.55, r * 0.38);
        ctx.lineTo(r, 0);
        ctx.lineTo(r * 0.55, -r * 0.3);
        ctx.lineTo(-r * 0.55, -r * 0.3);
        ctx.closePath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.moveTo(-r * 0.55, -r * 0.3);
        ctx.lineTo(-r * 0.28, -r * 0.75);
        ctx.lineTo(r * 0.28, -r * 0.75);
        ctx.lineTo(r * 0.55, -r * 0.3);
        ctx.stroke();
        ctx.restore();
      }

      if (s.ship.alive && s.state !== "ready" && (s.ship.inv <= 0 || Math.floor(now / 90) % 2)) {
        st("#7df9ff", 2);
        wd(s.ship.x, s.ship.y, 20, (X, Y) => {
          ctx.save();
          ctx.translate(X, Y);
          ctx.rotate(s.ship.a);
          ctx.beginPath();
          ctx.moveTo(16, 0);
          ctx.lineTo(-12, -10);
          ctx.lineTo(-7, 0);
          ctx.lineTo(-12, 10);
          ctx.closePath();
          ctx.stroke();
          if (s.thrusting && Math.floor(now / 50) % 2) {
            st("#ffb347", 2);
            ctx.beginPath();
            ctx.moveTo(-8, -5);
            ctx.lineTo(-20, 0);
            ctx.lineTo(-8, 5);
            ctx.stroke();
          }
          ctx.restore();
        });
      }

      for (const p of s.pups) {
        if (p.l < 3 && Math.floor(now / 120) % 2) continue;
        st(PC[p.t], 2);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 11, 0, TAU);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "center";
        ctx.fillText(p.t, p.x, p.y + 4.5);
      }

      for (const r of s.rings) {
        ctx.globalAlpha = Math.max(0, r.l * 1.8);
        st("#ff6bd6", 3);
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (s.ship.alive && s.pw.shield > 0 && (s.pw.shield > 2 || Math.floor(now / 100) % 2)) {
        st("#7df9ff", 1.6);
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(s.ship.x, s.ship.y, 21, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      st("#ffffff");
      for (const b of s.bullets) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2.2, 0, TAU);
        ctx.fill();
      }

      st("#ff6bd6");
      for (const b of s.eb) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2.6, 0, TAU);
        ctx.fill();
      }

      for (const p of s.parts) {
        ctx.globalAlpha = Math.max(0, p.l / p.m);
        st(p.col, 1.6);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + Math.cos(p.a) * p.len, p.y + Math.sin(p.a) * p.len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "left";
      let ly = 24;
      for (const [k, n, c] of [
        ["shield", "SHIELD", "#7df9ff"],
        ["spread", "SPREAD", "#ffb347"],
        ["rapid", "RAPID", "#7dff9a"],
      ] as [string, string, string][]) {
        if (s.pw[k] > 0) {
          ctx.fillStyle = c;
          ctx.fillText(`${n} ${s.pw[k].toFixed(1)}`, 12, ly);
          ly += 16;
        }
      }

      if (s.boss) {
        ctx.strokeStyle = "#ff9a3c";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(W / 2 - 110, 10, 220, 8);
        ctx.fillStyle = "#ff9a3c";
        ctx.fillRect(W / 2 - 110, 10, 220 * Math.max(0, s.boss.hp / s.boss.max), 8);
        ctx.textAlign = "center";
        ctx.fillText("DREADNOUGHT", W / 2, 34);
      }

      if (s.banner > 0 && s.state === "play") {
        ctx.fillStyle = `rgba(125,249,255,${Math.min(1, s.banner)})`;
        ctx.font = "900 20px monospace";
        ctx.textAlign = "center";
        ctx.fillText(s.bannerTxt, W / 2, H / 2 - 90);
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
      ArrowUp: "thrust",
      KeyW: "thrust",
      Space: "fire",
      KeyK: "fire",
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
      } else if (e.code === "KeyH" || e.code === "ShiftLeft") {
        warp();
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
  }, [boom, killShip, snd, startGame, togglePause, warp]);

  const setPadKey = (key: string, pressed: boolean) => {
    if (showSubmitModal) return;
    if (pressed && (gRef.current.state === "ready" || gRef.current.state === "over")) {
      startGame();
      return;
    }
    if (key === "warp" && pressed) {
      warp();
      return;
    }
    gRef.current.K[key] = pressed;
  };

  return (
    <>
      <div className="relative w-full max-w-lg mx-auto flex flex-col items-center select-none bg-[#0f1330] rounded-3xl p-4 sm:p-5 border-4 border-indigo-950 shadow-2xl text-white">
        {/* Top HUD */}
        <div className="w-full grid grid-cols-5 gap-1.5 mb-3 text-center">
          <div className="bg-[#04050c] border border-indigo-900/60 rounded-xl py-1.5 px-1">
            <div className="text-[9px] font-bold text-indigo-300/70 uppercase">Score</div>
            <div className="text-xs sm:text-sm font-black text-white">{score}</div>
          </div>
          <div className="bg-[#04050c] border border-indigo-900/60 rounded-xl py-1.5 px-1">
            <div className="text-[9px] font-bold text-indigo-300/70 uppercase">Best</div>
            <div className="text-xs sm:text-sm font-black text-amber-400">{highScore}</div>
          </div>
          <div className="bg-[#04050c] border border-indigo-900/60 rounded-xl py-1.5 px-1">
            <div className="text-[9px] font-bold text-indigo-300/70 uppercase">Wave</div>
            <div className="text-xs sm:text-sm font-black text-cyan-400">{wave}</div>
          </div>
          <div className="bg-[#04050c] border border-indigo-900/60 rounded-xl py-1.5 px-1">
            <div className="text-[9px] font-bold text-indigo-300/70 uppercase">Combo</div>
            <div className="text-xs sm:text-sm font-black text-fuchsia-400">x{combo}</div>
          </div>
          <div className="bg-[#04050c] border border-indigo-900/60 rounded-xl py-1.5 px-1">
            <div className="text-[9px] font-bold text-indigo-300/70 uppercase">Ships</div>
            <div className="text-xs sm:text-sm font-black text-[#7df9ff]">
              {"▲".repeat(Math.max(0, lives)) || "—"}
            </div>
          </div>
        </div>

        {/* Canvas Board */}
        <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-[#02030a] border-2 border-indigo-900/80 shadow-inner">
          <canvas
            ref={canvasRef}
            onPointerDown={() => {
              if (!showSubmitModal && gRef.current.state === "ready") startGame();
            }}
            className="w-full h-full block touch-none cursor-pointer"
          />

          {/* Ready Overlay */}
          {gameState === "ready" && (
            <div className="absolute inset-0 bg-[#02030a]/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-20">
              <h2 className="text-3xl sm:text-4xl font-black mb-2 text-[#7df9ff] tracking-widest">VECTOR STRIKE</h2>
              <p className="text-xs sm:text-sm text-indigo-200 max-w-xs mb-6 leading-relaxed">
                Zero-gravity arcade shooter! Blast asteroids, grab S/T/R/N power-ups, chain kills, and defeat the Wave 5
                Dreadnought boss.
              </p>
              <button
                type="button"
                onClick={startGame}
                className="px-7 py-3 bg-[#7df9ff] hover:bg-[#5ce5f0] text-[#02111a] font-black rounded-2xl text-base shadow-lg active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-[#02111a]" /> Launch Ship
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
                className="px-6 py-2.5 bg-[#7df9ff] text-[#02111a] font-black rounded-xl text-sm cursor-pointer"
              >
                Resume
              </button>
            </div>
          )}

          {/* Game Over Overlay */}
          {gameState === "over" && (
            <div className="absolute inset-0 bg-[#02030a]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20">
              <h3 className="text-3xl font-black text-rose-500 mb-1">GAME OVER</h3>
              <p className="text-xs sm:text-sm text-indigo-200 mb-6">
                Final Score: <span className="text-amber-400 font-black">{score}</span> · Wave {wave}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startGame}
                  className="px-5 py-2.5 bg-[#7df9ff] hover:bg-[#5ce5f0] text-[#02111a] font-black rounded-xl text-sm shadow-lg active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Fly Again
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
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#04050c] hover:bg-indigo-950 border border-indigo-900/60 text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#04050c] hover:bg-indigo-950 border border-indigo-900/60 text-xs font-bold cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-[#7df9ff]" />}
            Sound: {muted ? "Off" : "On"}
          </button>
        </div>

        {/* Touch Pad */}
        <div className="w-full flex items-center justify-between gap-2 mt-3">
          <div className="flex gap-1.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPadKey("left", true);
              }}
              onPointerUp={() => setPadKey("left", false)}
              onPointerCancel={() => setPadKey("left", false)}
              onPointerLeave={() => setPadKey("left", false)}
              className="px-3 h-13 rounded-xl bg-[#04050c] active:bg-indigo-900 border border-indigo-900/60 text-xs font-bold cursor-pointer"
            >
              ◀ TURN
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
              className="px-3 h-13 rounded-xl bg-[#04050c] active:bg-indigo-900 border border-indigo-900/60 text-xs font-bold cursor-pointer"
            >
              TURN ▶
            </button>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPadKey("warp", true);
              }}
              className="px-3 h-13 rounded-xl bg-[#04050c] active:bg-indigo-900 border border-indigo-900/60 text-xs font-bold cursor-pointer"
            >
              WARP
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPadKey("thrust", true);
              }}
              onPointerUp={() => setPadKey("thrust", false)}
              onPointerCancel={() => setPadKey("thrust", false)}
              onPointerLeave={() => setPadKey("thrust", false)}
              className="px-4 h-13 rounded-xl bg-[#7df9ff] active:bg-[#5ce5f0] text-[#02111a] font-black text-xs cursor-pointer"
            >
              BOOST
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setPadKey("fire", true);
              }}
              onPointerUp={() => setPadKey("fire", false)}
              onPointerCancel={() => setPadKey("fire", false)}
              onPointerLeave={() => setPadKey("fire", false)}
              className="px-4 h-13 rounded-xl bg-[#7df9ff] active:bg-[#5ce5f0] text-[#02111a] font-black text-xs cursor-pointer"
            >
              FIRE
            </button>
          </div>
        </div>

        <p className="mt-2.5 text-[11px] text-indigo-300/70 text-center">
          Arrows or WASD: turn & boost · Space: fire · H: warp · P: pause.
        </p>
      </div>

      <SubmitScoreModal
        isOpen={showSubmitModal}
        score={score}
        gameId="vectorstrike"
        onClose={() => setShowSubmitModal(false)}
      />
    </>
  );
}
