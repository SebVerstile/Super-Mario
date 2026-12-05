import React from 'react';
import { LEVEL_DEFINITIONS } from '../game/levels';

interface MarioTitleProps {
  selectedLevel: number;
  onSelectLevel: (idx: number) => void;
  bestScore: number;
  savedStarCoins: Record<string, [boolean, boolean, boolean]>;
  onStart: () => void;
}

export const MarioTitle: React.FC<MarioTitleProps> = ({
  selectedLevel,
  onSelectLevel,
  bestScore,
  savedStarCoins,
  onStart,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between p-6 pointer-events-none">
      <div className="h-4" aria-hidden="true" />

      <section
        aria-labelledby="mario-title-heading"
        className="pointer-events-auto w-full max-w-[540px] bg-[#1e293b]/92 border-4 border-[#f8fafc] shadow-[6px_6px_0_#0f172a] p-6 sm:p-8 flex flex-col items-center text-center gap-5"
      >
        {/* Bespoke Inline SVG Title Emblem */}
        <svg viewBox="0 0 340 92" className="w-72 sm:w-80 h-auto" aria-hidden="true">
          <rect x="6" y="10" width="328" height="72" fill="#B45309" stroke="#0F172A" strokeWidth="4" />
          <rect x="10" y="14" width="320" height="64" fill="#DC2626" stroke="#FEF3C7" strokeWidth="2" />
          <circle cx="19" cy="23" r="3" fill="#FACC15" />
          <circle cx="321" cy="23" r="3" fill="#FACC15" />
          <circle cx="19" cy="69" r="3" fill="#FACC15" />
          <circle cx="321" cy="69" r="3" fill="#FACC15" />
          {/* Propeller Cap icon */}
          <rect x="24" y="42" width="28" height="9" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <rect x="26" y="33" width="20" height="10" fill="#F97316" stroke="#0F172A" strokeWidth="2" />
          <rect x="28" y="28" width="16" height="3" fill="#F8FAFC" />
          {/* Star Coin icon */}
          <circle cx="302" cy="46" r="12" fill="#FACC15" stroke="#0F172A" strokeWidth="2.5" />
          <path
            d="M302 38L304.2 43L309.5 43.6L305.5 47.2L306.6 52.5L302 49.8L297.4 52.5L298.5 47.2L294.5 43.6L299.8 43Z"
            fill="#FEF9C3"
          />
          <text
            x="172"
            y="45"
            textAnchor="middle"
            fill="#FEF08A"
            stroke="#0F172A"
            strokeWidth="3"
            paintOrder="stroke fill"
            fontFamily="'Pixelify Sans', sans-serif"
            fontSize="24"
            fontWeight="700"
          >
            NEW SUPER PLUMBER
          </text>
          <text
            x="172"
            y="66"
            textAnchor="middle"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.5"
            paintOrder="stroke fill"
            fontFamily="'Pixelify Sans', sans-serif"
            fontSize="15"
            fontWeight="700"
          >
            WII EDITION
          </text>
        </svg>

        <h1 id="mario-title-heading" className="sr-only">
          New Super Plumber Wii Edition
        </h1>

        {/* World Selector */}
        <div className="w-full space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Select World {bestScore > 0 ? `· Best ${bestScore}` : ''}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {LEVEL_DEFINITIONS.map((lvl, idx) => {
              const active = selectedLevel === idx;
              const stars = savedStarCoins[lvl.code] ?? [false, false, false];
              const starCount = stars.filter(Boolean).length;
              return (
                <button
                  key={lvl.code}
                  type="button"
                  onClick={() => onSelectLevel(idx)}
                  className={`px-2 py-2 border-2 text-center cursor-pointer transition-transform duration-100 ${
                    active
                      ? 'bg-[#facc15] text-[#0f172a] border-[#fef08a] font-bold -translate-y-0.5'
                      : 'bg-[#0f172a] text-slate-100 border-slate-600 hover:border-slate-300 font-medium'
                  }`}
                >
                  <div className="font-mono text-sm font-bold leading-tight">{lvl.code}</div>
                  <div className="text-[11px] truncate opacity-90">{lvl.name}</div>
                  <div className="text-[11px] font-mono mt-0.5 tabular-nums opacity-85">
                    ★ {starCount}/3
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Play CTA */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="w-full sm:w-auto px-10 py-3 bg-[#22c55e] hover:bg-[#16a34a] active:translate-y-0.5 text-[#052e16] border-2 border-[#bbf7d0] font-display text-xl font-bold tracking-wide cursor-pointer shadow-[4px_4px_0_#0f172a] whitespace-nowrap"
        >
          Play Game
        </button>
      </section>

      {/* Flat borderless control hints in bottom safe margin */}
      <p className="text-xs sm:text-sm font-semibold text-white arcade-text-shadow text-center tracking-wide">
        A/D Move · Space/W Jump · Q/E Spin · S/Down Crouch &amp; Ground Pound · Shift/X Sprint &amp; Shoot · P Pause
      </p>
    </div>
  );
};
