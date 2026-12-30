'use client';

import React from 'react';
import { Lock, Sparkles } from 'lucide-react';
import type { OrnamentColor, OrnamentStyle } from '@/types/wish';

export const ORNAMENT_PALETTES: Record<
  OrnamentColor,
  {
    label: string;
    glossyBg: string;
    matteBg: string;
    glow: string;
    ring: string;
    swatch: string;
  }
> = {
  crimson: {
    label: 'Crimson',
    glossyBg:
      'radial-gradient(circle at 32% 28%, #ff8fa3 0%, #d92648 34%, #8f0f2b 75%, #4a0415 100%)',
    matteBg:
      'radial-gradient(circle at 35% 30%, #e04f6b 0%, #a81c38 55%, #5c0a1d 100%)',
    glow: 'rgba(225, 48, 86, 0.55)',
    ring: 'ring-rose-300/60',
    swatch: 'bg-rose-600',
  },
  forest: {
    label: 'Forest Green',
    glossyBg:
      'radial-gradient(circle at 32% 28%, #6ee7b7 0%, #15803d 38%, #0b4a26 78%, #042412 100%)',
    matteBg:
      'radial-gradient(circle at 35% 30%, #34a867 0%, #166534 55%, #072e17 100%)',
    glow: 'rgba(34, 197, 94, 0.45)',
    ring: 'ring-emerald-300/60',
    swatch: 'bg-emerald-700',
  },
  gold: {
    label: 'Warm Gold',
    glossyBg:
      'radial-gradient(circle at 32% 28%, #fef08a 0%, #eab308 36%, #a16207 78%, #543104 100%)',
    matteBg:
      'radial-gradient(circle at 35% 30%, #facc15 0%, #ca8a04 55%, #713f12 100%)',
    glow: 'rgba(245, 201, 106, 0.6)',
    ring: 'ring-amber-200/70',
    swatch: 'bg-amber-400',
  },
  icy: {
    label: 'Icy Blue',
    glossyBg:
      'radial-gradient(circle at 32% 28%, #e0f2fe 0%, #38bdf8 36%, #0369a1 78%, #082f49 100%)',
    matteBg:
      'radial-gradient(circle at 35% 30%, #7dd3fc 0%, #0284c7 55%, #0c4a6e 100%)',
    glow: 'rgba(56, 189, 248, 0.5)',
    ring: 'ring-sky-200/60',
    swatch: 'bg-sky-400',
  },
  pearl: {
    label: 'Frosted Pearl',
    glossyBg:
      'radial-gradient(circle at 32% 28%, #ffffff 0%, #e2e8f0 42%, #94a3b8 82%, #475569 100%)',
    matteBg:
      'radial-gradient(circle at 35% 30%, #f8fafc 0%, #cbd5e1 58%, #64748b 100%)',
    glow: 'rgba(226, 232, 240, 0.55)',
    ring: 'ring-slate-100/70',
    swatch: 'bg-slate-200',
  },
};

interface OrnamentBaubleProps {
  color: OrnamentColor;
  style?: OrnamentStyle;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isLocked?: boolean;
  isUnsealing?: boolean;
  isSelected?: boolean;
  showHook?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'w-7 h-7',
  md: 'w-9 h-9 sm:w-10 sm:h-10',
  lg: 'w-16 h-16',
  xl: 'w-28 h-28',
};

export default function OrnamentBauble({
  color,
  style = 'glossy',
  size = 'md',
  isLocked = true,
  isUnsealing = false,
  isSelected = false,
  showHook = true,
  className = '',
}: OrnamentBaubleProps) {
  const palette = ORNAMENT_PALETTES[color] || ORNAMENT_PALETTES.crimson;
  const bg = style === 'glossy' ? palette.glossyBg : palette.matteBg;

  return (
    <div className={`relative inline-flex flex-col items-center select-none ${className}`}>
      {showHook && (
        <div className="flex flex-col items-center -mb-0.5">
          {/* Thin gold hanging string/hook */}
          <div
            className={`w-px ${
              size === 'xl' ? 'h-5' : size === 'lg' ? 'h-3.5' : 'h-2.5'
            } bg-gradient-to-b from-amber-200/40 to-amber-300/90`}
          />
          {/* Gold ornament crown cap */}
          <div
            className={`${
              size === 'xl'
                ? 'w-7 h-3 rounded-t-md'
                : size === 'lg'
                ? 'w-4 h-2 rounded-t-sm'
                : 'w-2.5 h-1.5 rounded-t-sm'
            } bg-gradient-to-r from-amber-600 via-amber-200 to-amber-600 shadow-sm border border-amber-200/40`}
          />
        </div>
      )}

      {/* Spherical Bauble */}
      <div
        className={`relative rounded-full transition-all duration-300 ${SIZE_CLASSES[size]} ${
          isSelected ? `ring-2 ${palette.ring} scale-110` : ''
        } ${isUnsealing ? 'animate-bounce scale-110' : ''}`}
        style={{
          background: bg,
          boxShadow: isSelected
            ? `0 0 22px ${palette.glow}, inset 0 -4px 10px rgba(0,0,0,0.45)`
            : `0 6px 14px rgba(0,0,0,0.45), 0 0 12px ${palette.glow}, inset 0 -3px 8px rgba(0,0,0,0.35)`,
        }}
      >
        {/* Specular highlight for glossy finish */}
        {style === 'glossy' && (
          <>
            <div
              className="absolute top-[14%] left-[18%] w-[28%] h-[22%] rounded-full bg-white/75 blur-[1px] -rotate-25 pointer-events-none"
            />
            <div
              className="absolute top-[24%] left-[14%] w-[10%] h-[10%] rounded-full bg-white/90 pointer-events-none"
            />
          </>
        )}

        {/* Subtle matte velvet rim */}
        {style === 'matte' && (
          <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-black/25 via-transparent to-white/20 pointer-events-none" />
        )}

        {/* Unsealing sparkle burst */}
        {isUnsealing && (
          <div className="absolute -inset-2 rounded-full border-2 border-amber-300/80 animate-ping pointer-events-none" />
        )}

        {/* Lock or Sparkle indicator for large cards */}
        {(size === 'lg' || size === 'xl') && (
          <div
            className={`absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border border-amber-200/50 shadow-md ${
              size === 'xl' ? 'w-9 h-9' : 'w-6 h-6'
            } ${isLocked ? 'bg-[#0b152c] text-amber-300' : 'bg-amber-400 text-[#091224]'}`}
            title={isLocked ? 'Sealed until Christmas Day' : 'Unlocked!'}
          >
            {isLocked ? (
              <Lock className={size === 'xl' ? 'w-4 h-4' : 'w-3 h-3'} />
            ) : (
              <Sparkles className={size === 'xl' ? 'w-4 h-4' : 'w-3 h-3'} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
