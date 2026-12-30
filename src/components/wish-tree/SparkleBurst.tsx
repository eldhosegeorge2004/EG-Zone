'use client';

import React from 'react';

const PARTICLES = [
  { x: -72, y: -64, size: 6, delay: '0s', color: '#fde047' },
  { x: 68, y: -58, size: 5, delay: '0.08s', color: '#fef08a' },
  { x: -94, y: -8, size: 4, delay: '0.12s', color: '#f59e0b' },
  { x: 96, y: -12, size: 6, delay: '0.05s', color: '#fde047' },
  { x: -58, y: 54, size: 5, delay: '0.15s', color: '#fbbf24' },
  { x: 64, y: 52, size: 4, delay: '0.1s', color: '#fef9c3' },
  { x: 0, y: -86, size: 7, delay: '0.03s', color: '#fde047' },
  { x: -30, y: -78, size: 4, delay: '0.18s', color: '#fda4af' },
  { x: 34, y: -76, size: 5, delay: '0.09s', color: '#7dd3fc' },
];

export default function SparkleBurst({ active }: { active: boolean }) {
  if (!active) return null;

  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible z-20">
      <style jsx>{`
        @keyframes burstOut {
          0% {
            opacity: 1;
            transform: translate(0, 0) scale(0.4);
          }
          70% {
            opacity: 0.95;
          }
          100% {
            opacity: 0;
            transform: translate(var(--tx), var(--ty)) scale(1.15);
          }
        }
      `}</style>
      {PARTICLES.map((p, i) => (
        <span
          key={i}
          className="absolute rounded-full"
          style={
            {
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              boxShadow: `0 0 10px ${p.color}`,
              '--tx': `${p.x}px`,
              '--ty': `${p.y}px`,
              animation: `burstOut 0.95s cubic-bezier(0.16, 1, 0.3, 1) ${p.delay} forwards`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
