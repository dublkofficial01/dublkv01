'use client';

import { useState, useCallback, type CSSProperties } from 'react';

interface FloatingReaction {
  id: number;
  emoji: string;
  driftX: number;
  rot: number;
}

interface StreamScoreAndReactionsProps {
  rating?: number | null;
  mediaId?: string;
}

const REACTION_EMOJIS = [
  { key: 'mindblown', emoji: '🤯', label: 'Mind Blown' },
  { key: 'love', emoji: '😍', label: 'Love It' },
  { key: 'wow', emoji: '😮', label: 'Wow' },
] as const;

export default function StreamScoreAndReactions({
  rating,
}: StreamScoreAndReactionsProps) {
  const [floatingByKey, setFloatingByKey] = useState<Record<string, FloatingReaction[]>>({});
  const [bouncingKey, setBouncingKey] = useState<string | null>(null);
  const [showExactScore, setShowExactScore] = useState(false);

  const numericRating = typeof rating === 'number' && !Number.isNaN(rating) ? rating : 0;
  const percentage = numericRating > 0 ? Math.min(100, Math.round(numericRating * 10)) : 0;

  // SVG circle geometry
  const size = 48;
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  const ringColor =
    percentage >= 70
      ? '#21d07a'
      : percentage >= 40
        ? '#d2d531'
        : percentage > 0
          ? '#db2360'
          : '#666666';

  const trackColor =
    percentage >= 70
      ? '#204529'
      : percentage >= 40
        ? '#423d0f'
        : percentage > 0
          ? '#571435'
          : '#2b2b2b';

  const handleReact = useCallback((key: string, emoji: string) => {
    const id = Date.now() + Math.random();
    const driftX = Math.round((Math.random() - 0.5) * 34);
    const rot = Math.round((Math.random() - 0.5) * 28);

    setBouncingKey(key);
    setTimeout(() => {
      setBouncingKey((prev) => (prev === key ? null : prev));
    }, 220);

    setFloatingByKey((prev) => ({
      ...prev,
      [key]: [...(prev[key] || []).slice(-10), { id, emoji, driftX, rot }],
    }));

    setTimeout(() => {
      setFloatingByKey((prev) => ({
        ...prev,
        [key]: (prev[key] || []).filter((item) => item.id !== id),
      }));
    }, 1200);
  }, []);

  return (
    <div className="flex items-center gap-4 sm:gap-5 flex-wrap">
      {/* User Score Ring Button */}
      <button
        type="button"
        onClick={() => setShowExactScore((prev) => !prev)}
        title={numericRating > 0 ? `IMDb / TMDB Rating: ${numericRating.toFixed(1)} / 10` : 'No rating yet'}
        className="flex items-center gap-2.5 group cursor-pointer focus:outline-none"
      >
        <div className="relative w-12 h-12 rounded-full bg-[#081c22] flex items-center justify-center shadow-lg ring-1 ring-white/10 group-hover:scale-105 transition-transform duration-200">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={trackColor}
              strokeWidth={strokeWidth}
            />
            {percentage > 0 && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
              />
            )}
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-white font-extrabold text-xs tracking-tight">
            {showExactScore && numericRating > 0 ? (
              numericRating.toFixed(1)
            ) : percentage > 0 ? (
              <>
                {percentage}
                <span className="text-[8px] font-bold align-top -mt-1">%</span>
              </>
            ) : (
              'NR'
            )}
          </span>
        </div>

        <div className="text-left leading-tight">
          <span className="block text-xs font-bold text-white group-hover:text-[#21d07a] transition-colors">
            User
          </span>
          <span className="block text-xs font-bold text-white group-hover:text-[#21d07a] transition-colors">
            Score
          </span>
        </div>
      </button>

      {/* 3 Animated FB-Live Style Reaction Emojis */}
      <div className="flex items-center -space-x-1.5">
        {REACTION_EMOJIS.map(({ key, emoji, label }) => {
          const particles = floatingByKey[key] || [];
          const isBouncing = bouncingKey === key;

          return (
            <div key={key} className="relative">
              {/* Floating FB-Live emoji particles */}
              {particles.map((p) => (
                <span
                  key={p.id}
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute left-1/2 -top-2 z-30 text-2xl animate-fb-react drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]"
                  style={
                    {
                      '--drift-x': `${p.driftX}px`,
                      '--rot': `${p.rot}deg`,
                    } as CSSProperties
                  }
                >
                  {p.emoji}
                </span>
              ))}

              <button
                type="button"
                onClick={() => handleReact(key, emoji)}
                aria-label={`React ${label}`}
                title={label}
                className={`relative w-10 h-10 rounded-full bg-dark-950/95 border-2 border-dark-900 flex items-center justify-center text-xl shadow-md hover:z-20 hover:scale-125 active:scale-95 transition-transform duration-150 cursor-pointer select-none ${
                  isBouncing ? 'scale-125' : ''
                }`}
              >
                <span>{emoji}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
