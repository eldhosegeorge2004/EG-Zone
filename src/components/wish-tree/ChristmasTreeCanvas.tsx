'use client';

import React, { useRef, useState } from 'react';
import { Lock, RotateCcw, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import OrnamentBauble from '@/components/wish-tree/OrnamentBauble';
import type { PublicTreeOrnament } from '@/types/wish';

interface ChristmasTreeCanvasProps {
  wishes: PublicTreeOrnament[];
  selectedWishId?: string | null;
  myWishIds?: string[];
  onSelectWish: (wish: PublicTreeOrnament) => void;
}

const FAIRY_LIGHTS = [
  { x: 46, y: 22, delay: '0s', color: '#fde68a' },
  { x: 54, y: 25, delay: '0.6s', color: '#fef08a' },
  { x: 41, y: 34, delay: '1.1s', color: '#fed7aa' },
  { x: 51, y: 32, delay: '0.3s', color: '#fde68a' },
  { x: 59, y: 37, delay: '1.5s', color: '#fef08a' },
  { x: 35, y: 47, delay: '0.8s', color: '#fed7aa' },
  { x: 45, y: 49, delay: '1.7s', color: '#fde68a' },
  { x: 56, y: 48, delay: '0.4s', color: '#fef08a' },
  { x: 65, y: 51, delay: '1.2s', color: '#fde68a' },
  { x: 30, y: 62, delay: '0.5s', color: '#fef08a' },
  { x: 41, y: 64, delay: '1.4s', color: '#fed7aa' },
  { x: 52, y: 63, delay: '0.9s', color: '#fde68a' },
  { x: 63, y: 65, delay: '0.2s', color: '#fef08a' },
  { x: 71, y: 68, delay: '1.6s', color: '#fed7aa' },
  { x: 25, y: 76, delay: '1.0s', color: '#fde68a' },
  { x: 37, y: 78, delay: '0.3s', color: '#fef08a' },
  { x: 49, y: 77, delay: '1.3s', color: '#fde68a' },
  { x: 61, y: 79, delay: '0.7s', color: '#fed7aa' },
  { x: 74, y: 77, delay: '1.8s', color: '#fde68a' },
];

const SNOWFLAKES = [
  { left: '6%', size: 3, duration: '11s', delay: '0s', opacity: 0.45 },
  { left: '14%', size: 4, duration: '14s', delay: '2s', opacity: 0.35 },
  { left: '22%', size: 2.5, duration: '9s', delay: '1s', opacity: 0.5 },
  { left: '31%', size: 3.5, duration: '13s', delay: '4s', opacity: 0.4 },
  { left: '42%', size: 2.5, duration: '10s', delay: '2.5s', opacity: 0.35 },
  { left: '53%', size: 4, duration: '15s', delay: '0.5s', opacity: 0.45 },
  { left: '64%', size: 3, duration: '12s', delay: '3s', opacity: 0.4 },
  { left: '75%', size: 3.5, duration: '11s', delay: '1.5s', opacity: 0.5 },
  { left: '84%', size: 2.5, duration: '13.5s', delay: '3.5s', opacity: 0.35 },
  { left: '93%', size: 4, duration: '12.5s', delay: '0.8s', opacity: 0.45 },
];

const SKY_STARS = [
  { x: '8%', y: '12%', size: 2, delay: '0.2s' },
  { x: '16%', y: '22%', size: 1.5, delay: '1.1s' },
  { x: '24%', y: '9%', size: 2.5, delay: '0.7s' },
  { x: '34%', y: '16%', size: 1.5, delay: '1.8s' },
  { x: '68%', y: '11%', size: 2, delay: '0.4s' },
  { x: '77%', y: '19%', size: 2.5, delay: '1.3s' },
  { x: '86%', y: '8%', size: 1.5, delay: '0.9s' },
  { x: '92%', y: '24%', size: 2, delay: '1.6s' },
  { x: '11%', y: '44%', size: 1.5, delay: '0.5s' },
  { x: '89%', y: '48%', size: 2, delay: '1.4s' },
];

export default function ChristmasTreeCanvas({
  wishes,
  selectedWishId,
  myWishIds = [],
  onSelectWish,
}: ChristmasTreeCanvasProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [warmGlow, setWarmGlow] = useState(true);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: Math.max(-220, Math.min(220, dragRef.current.origX + dx)),
      y: Math.max(-180, Math.min(180, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="relative w-full h-[560px] sm:h-[660px] rounded-3xl overflow-hidden border border-amber-200/20 bg-gradient-to-b from-[#060c1d] via-[#0c1a3a] to-[#081229] shadow-[0_25px_70px_rgba(2,6,23,0.75)] select-none">
      {/* Custom keyframe animations */}
      <style jsx>{`
        @keyframes snowfall {
          0% {
            transform: translateY(-10px) translateX(0px);
          }
          50% {
            transform: translateY(320px) translateX(12px);
          }
          100% {
            transform: translateY(680px) translateX(-8px);
          }
        }
        @keyframes twinkle {
          0%, 100% {
            opacity: 0.35;
            transform: scale(0.85);
          }
          50% {
            opacity: 1;
            transform: scale(1.25);
          }
        }
        @keyframes sway {
          0%, 100% {
            transform: translate(-50%, -10%) rotate(-2.5deg);
          }
          50% {
            transform: translate(-50%, -10%) rotate(2.5deg);
          }
        }
      `}</style>

      {/* Subtle moonlight & stars */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-500"
        style={{
          opacity: warmGlow ? 1 : 0.45,
          background:
            'radial-gradient(circle at 50% 18%, rgba(245, 201, 106, 0.2) 0%, rgba(16, 35, 75, 0.18) 42%, transparent 74%)',
        }}
      />

      {/* Twinkling Night Sky Stars */}
      <div className="absolute inset-0 pointer-events-none">
        {SKY_STARS.map((star, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-amber-100"
            style={{
              left: star.x,
              top: star.y,
              width: `${star.size}px`,
              height: `${star.size}px`,
              opacity: 0.65,
              boxShadow: '0 0 6px rgba(254, 243, 199, 0.7)',
              animation: `twinkle 3.6s ease-in-out ${star.delay} infinite`,
            }}
          />
        ))}
      </div>

      {/* Falling Snow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {SNOWFLAKES.map((flake, idx) => (
          <span
            key={idx}
            className="absolute top-0 rounded-full bg-white"
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animation: `snowfall ${flake.duration} linear ${flake.delay} infinite`,
            }}
          />
        ))}
      </div>

      {/* Zoom, Glow & Pan Controls */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-[#081126]/85 backdrop-blur-md border border-amber-200/20 rounded-full px-2.5 py-1.5 shadow-lg">
        <button
          type="button"
          onClick={() => setWarmGlow((g) => !g)}
          className={`p-1.5 rounded-full transition-colors ${
            warmGlow
              ? 'text-amber-300 bg-amber-400/15'
              : 'text-slate-400 hover:text-amber-200 hover:bg-white/10'
          }`}
          aria-label="Toggle warm fairy glow"
          title={warmGlow ? 'Dim tree lights' : 'Brighten tree lights'}
        >
          <Sparkles className="w-3.5 h-3.5" />
        </button>
        <div className="h-3.5 w-px bg-white/15" />
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.85, Math.round((z - 0.15) * 100) / 100))}
          className="p-1.5 rounded-full text-amber-100/80 hover:text-amber-200 hover:bg-white/10 transition-colors"
          aria-label="Zoom out"
          title="Zoom out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-[11px] font-mono text-amber-200/80 min-w-[38px] text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.85, Math.round((z + 0.15) * 100) / 100))}
          className="p-1.5 rounded-full text-amber-100/80 hover:text-amber-200 hover:bg-white/10 transition-colors"
          aria-label="Zoom in"
          title="Zoom in"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={resetView}
          className="p-1.5 rounded-full text-amber-100/80 hover:text-amber-200 hover:bg-white/10 transition-colors"
          aria-label="Reset tree view"
          title="Reset view"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Helper hint */}
      <div className="absolute bottom-3 left-4 z-20 pointer-events-none hidden sm:flex items-center gap-2 text-[11px] text-slate-300/70 bg-[#081126]/60 backdrop-blur-sm px-3 py-1 rounded-full border border-white/10">
        <span>Drag to pan • Click any bauble to inspect its wish</span>
      </div>

      {/* Interactive Pan/Zoom Stage */}
      <div
        className="relative w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div
          className="relative w-[340px] sm:w-[480px] h-[500px] sm:h-[600px] transition-transform duration-150 ease-out"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          {/* Vintage Botanical Christmas Tree SVG */}
          <svg
            viewBox="0 0 400 500"
            className="w-full h-full drop-shadow-[0_18px_35px_rgba(0,0,0,0.65)]"
            aria-label="Decorated Christmas Wish Tree"
          >
            <defs>
              <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="pineDark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1b4d38" />
                <stop offset="100%" stopColor="#0a281c" />
              </linearGradient>
              <linearGradient id="pineMid" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#256347" />
                <stop offset="100%" stopColor="#0e3424" />
              </linearGradient>
              <linearGradient id="trunkGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#3b2314" />
                <stop offset="50%" stopColor="#5c3821" />
                <stop offset="100%" stopColor="#2e1b0f" />
              </linearGradient>
              <linearGradient id="goldRibbon" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#b47b2b" />
                <stop offset="50%" stopColor="#fde68a" />
                <stop offset="100%" stopColor="#a16207" />
              </linearGradient>
            </defs>

            {/* Snowy ground shadow */}
            <ellipse cx="200" cy="462" rx="125" ry="18" fill="rgba(186, 230, 253, 0.12)" />

            {/* Tree Trunk & Velvet Skirt */}
            <ellipse cx="200" cy="456" rx="92" ry="15" fill="#7f1d1d" opacity="0.82" />
            <ellipse cx="200" cy="456" rx="92" ry="15" fill="none" stroke="#fde68a" strokeWidth="1.2" opacity="0.45" />
            <rect x="180" y="408" width="40" height="48" rx="6" fill="url(#trunkGrad)" />

            {/* Wrapped Holiday Gifts under the tree */}
            <g opacity="0.95">
              <rect x="122" y="434" width="32" height="24" rx="3" fill="#9f1239" stroke="#fda4af" strokeWidth="0.6" />
              <rect x="135" y="434" width="6" height="24" fill="#fde047" />
              <rect x="122" y="443" width="32" height="5" fill="#fde047" />

              <rect x="242" y="438" width="28" height="21" rx="3" fill="#065f46" stroke="#6ee7b7" strokeWidth="0.6" />
              <rect x="253" y="438" width="5" height="21" fill="#fbbf24" />
              <rect x="242" y="446" width="28" height="4" fill="#fbbf24" />

              <rect x="274" y="444" width="20" height="16" rx="2.5" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="0.6" />
              <rect x="282" y="444" width="4" height="16" fill="#fde047" />
            </g>

            {/* Tier 4 (Bottom lush boughs) */}
            <path
              d="M200 225 C140 295, 86 355, 58 418 Q130 434 200 422 Q270 434 342 418 C314 355, 260 295, 200 225 Z"
              fill="url(#pineDark)"
            />
            {/* Tier 3 */}
            <path
              d="M200 165 C150 225, 105 280, 82 336 Q142 350 200 340 Q258 350 318 336 C295 280, 250 225, 200 165 Z"
              fill="url(#pineMid)"
            />
            {/* Tier 2 */}
            <path
              d="M200 108 C162 158, 128 205, 108 256 Q155 270 200 260 Q245 270 292 256 C272 205, 238 158, 200 108 Z"
              fill="url(#pineDark)"
            />
            {/* Tier 1 (Top crown) */}
            <path
              d="M200 54 C175 96, 150 135, 134 176 Q168 188 200 180 Q232 188 266 176 C250 135, 225 96, 200 54 Z"
              fill="url(#pineMid)"
            />

            {/* Burgundy & Gold Garland Ribbons */}
            <path
              d="M156 150 Q200 176 246 148"
              fill="none"
              stroke="#881337"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M156 150 Q200 176 246 148"
              fill="none"
              stroke="url(#goldRibbon)"
              strokeWidth="1.6"
              strokeDasharray="4 4"
              strokeLinecap="round"
            />

            <path
              d="M126 226 Q200 264 276 222"
              fill="none"
              stroke="#881337"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M126 226 Q200 264 276 222"
              fill="none"
              stroke="url(#goldRibbon)"
              strokeWidth="1.8"
              strokeDasharray="5 5"
              strokeLinecap="round"
            />

            <path
              d="M98 308 Q200 356 304 304"
              fill="none"
              stroke="#881337"
              strokeWidth="6.5"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M98 308 Q200 356 304 304"
              fill="none"
              stroke="url(#goldRibbon)"
              strokeWidth="2"
              strokeDasharray="5 5"
              strokeLinecap="round"
            />

            <path
              d="M74 392 Q200 442 326 388"
              fill="none"
              stroke="#881337"
              strokeWidth="7"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M74 392 Q200 442 326 388"
              fill="none"
              stroke="url(#goldRibbon)"
              strokeWidth="2"
              strokeDasharray="6 5"
              strokeLinecap="round"
            />

            {/* Gold Star Topper */}
            <circle cx="200" cy="40" r="34" fill="url(#starGlow)" />
            <polygon
              points="200,14 207,31 225,32 211,43 215,61 200,51 185,61 189,43 175,32 193,31"
              fill="#fde047"
              stroke="#fef9c3"
              strokeWidth="1.2"
            />
          </svg>

          {/* Twinkling Fairy Lights */}
          {FAIRY_LIGHTS.map((light, idx) => (
            <span
              key={idx}
              className="absolute w-2 h-2 rounded-full pointer-events-none transition-opacity duration-500"
              style={{
                left: `${light.x}%`,
                top: `${light.y}%`,
                opacity: warmGlow ? 1 : 0.25,
                backgroundColor: light.color,
                boxShadow: warmGlow ? `0 0 12px ${light.color}, 0 0 22px ${light.color}` : 'none',
                animation: `twinkle 2.6s ease-in-out ${light.delay} infinite`,
              }}
            />
          ))}

          {/* Hanging Wish Ornaments */}
          {wishes.map((wish, idx) => {
            const isSelected = selectedWishId === wish.id;
            const isHovered = hoveredId === wish.id;
            const isMine = myWishIds.includes(wish.id);
            return (
              <div
                key={wish.id}
                className="absolute z-10"
                style={{
                  left: `${wish.posX}%`,
                  top: `${wish.posY}%`,
                  transformOrigin: 'top center',
                  animation: `sway ${3.4 + (idx % 4) * 0.45}s ease-in-out ${(idx % 5) * 0.35}s infinite`,
                }}
              >
                <button
                  type="button"
                  onClick={() => onSelectWish(wish)}
                  onMouseEnter={() => setHoveredId(wish.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(wish.id)}
                  onBlur={() => setHoveredId(null)}
                  className={`group relative focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-full transition-transform duration-200 hover:scale-125 ${
                    isMine ? 'ring-2 ring-amber-300/70 ring-offset-2 ring-offset-transparent' : ''
                  }`}
                  aria-label={`Wish from ${wish.senderName}${wish.recipientName ? ` to ${wish.recipientName}` : ''}`}
                >
                  <OrnamentBauble
                    color={wish.color}
                    style={wish.style}
                    size="md"
                    isLocked={wish.isLocked}
                    isSelected={isSelected}
                  />
                </button>

                {/* Hover / Focus Floating Label */}
                {(isHovered || isSelected) && (
                  <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-44 rounded-xl bg-[#091226]/95 backdrop-blur-md border border-amber-200/30 px-3 py-2 text-left shadow-xl z-30">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-amber-200 truncate">
                        {wish.senderName}
                      </span>
                      {wish.isLocked ? (
                        <Lock className="w-3 h-3 text-amber-300/90 shrink-0" />
                      ) : (
                        <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                      )}
                    </div>
                    {wish.recipientName && (
                      <p className="text-[11px] text-slate-300 truncate">
                        To: {wish.recipientName}
                      </p>
                    )}
                    <p className="text-[10px] text-amber-100/70 mt-0.5">
                      {isMine
                        ? 'Your ornament — click to share'
                        : wish.isLocked
                        ? 'Sealed until Dec 25'
                        : 'Private — shared link only'}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
