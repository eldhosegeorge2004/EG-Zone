'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Sparkles } from 'lucide-react';

interface CountdownBadgeProps {
  unlockAt: string;
  isPreviewUnlocked?: boolean;
  compact?: boolean;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  unlocked: boolean;
}

function getTimeRemaining(unlockAt: string): TimeParts {
  const target = Date.parse(unlockAt);
  const diff = Number.isNaN(target) ? 0 : target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, unlocked: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, unlocked: false };
}

export default function CountdownBadge({
  unlockAt,
  isPreviewUnlocked = false,
  compact = false,
}: CountdownBadgeProps) {
  const [timeLeft, setTimeLeft] = useState<TimeParts>(() => getTimeRemaining(unlockAt));

  const localLabel = useMemo(() => {
    try {
      const dt = new Date(unlockAt);
      return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
      }).format(dt);
    } catch {
      return 'Dec 25, 12:00 AM';
    }
  }, [unlockAt]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(getTimeRemaining(unlockAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [unlockAt]);

  if (isPreviewUnlocked || timeLeft.unlocked) {
    return (
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-200 text-xs sm:text-sm font-medium">
        <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
        <span>{isPreviewUnlocked ? 'Preview Mode: Christmas Reveal Active' : 'Christmas Day — Wishes Unlocked!'}</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-amber-200/25 text-amber-100 text-xs font-medium">
        <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        <span>
          {timeLeft.days}d {String(timeLeft.hours).padStart(2, '0')}h{' '}
          {String(timeLeft.minutes).padStart(2, '0')}m {String(timeLeft.seconds).padStart(2, '0')}s
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {[
          { label: 'Days', value: timeLeft.days },
          { label: 'Hours', value: timeLeft.hours },
          { label: 'Mins', value: timeLeft.minutes },
          { label: 'Secs', value: timeLeft.seconds },
        ].map((unit) => (
          <div
            key={unit.label}
            className="flex flex-col items-center justify-center min-w-[58px] sm:min-w-[68px] py-2 px-2.5 rounded-xl bg-[#0b1630]/80 border border-amber-200/20 shadow-inner"
          >
            <span className="text-lg sm:text-2xl font-bold tabular-nums text-amber-200">
              {String(unit.value).padStart(2, '0')}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-slate-300/75">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
      {localLabel && (
        <p className="text-xs text-slate-300/80 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-amber-300/80" />
          Unlocks {localLabel}
        </p>
      )}
    </div>
  );
}
