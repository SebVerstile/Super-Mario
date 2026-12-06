import React from 'react';
import { LEVEL_DEFINITIONS } from '../game/levels';
import { computeMedal, formatSpeedrunTime, type SpeedrunMedal } from '../game/physics';

export type SpeedrunMode = 'il' | 'full';

export interface LevelPbRecord {
  bestTimeSeconds: number;
}

interface MarioTitleProps {
  selectedLevel: number;
  runMode: SpeedrunMode;
  onSelectRunMode: (mode: SpeedrunMode) => void;
  onSelectLevel: (idx: number) => void;
  levelPbs: Record<string, LevelPbRecord>;
  fullRunPbSeconds: number | null;
  savedStarCoins: Record<string, [boolean, boolean, boolean]>;
  onStart: () => void;
}

const MEDAL_BADGE: Record<SpeedrunMedal, { label: string; cls: string } | null> = {
  gold: { label: 'GOLD', cls: 'text-amber-300' },
  silver: { label: 'SILVER', cls: 'text-slate-200' },
  bronze: { label: 'BRONZE', cls: 'text-orange-300' },
  none: null,
};

export const MarioTitle: React.FC<MarioTitleProps> = ({
  selectedLevel,
  runMode,
  onSelectRunMode,
  onSelectLevel,
  levelPbs,
  fullRunPbSeconds,
  savedStarCoins,
  onStart,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between p-4 sm:p-6 pointer-events-none">
      <div className="h-2" aria-hidden="true" />

      <section
        aria-labelledby="mario-title-heading"
        className="pointer-events-auto w-full max-w-[600px] bg-[#1e293b]/92 border-4 border-[#f8fafc] shadow-[6px_6px_0_#0f172a] p-5 sm:p-7 flex flex-col items-center text-center gap-4"
      >
        {/* Bespoke Inline SVG Title Emblem */}
        <svg viewBox="0 0 360 92" className="w-72 sm:w-84 h-auto" aria-hidden="true">
          <rect x="6" y="10" width="348" height="72" fill="#B45309" stroke="#0F172A" strokeWidth="4" />
          <rect x="10" y="14" width="340" height="64" fill="#DC2626" stroke="#FEF3C7" strokeWidth="2" />
          <circle cx="19" cy="23" r="3" fill="#FACC15" />
          <circle cx="341" cy="23" r="3" fill="#FACC15" />
          <circle cx="19" cy="69" r="3" fill="#FACC15" />
          <circle cx="341" cy="69" r="3" fill="#FACC15" />
          {/* Propeller Cap icon */}
          <rect x="22" y="42" width="28" height="9" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <rect x="24" y="33" width="20" height="10" fill="#F97316" stroke="#0F172A" strokeWidth="2" />
          <rect x="26" y="28" width="16" height="3" fill="#F8FAFC" />
          {/* Stopwatch icon */}
          <circle cx="322" cy="46" r="12" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
          <rect x="319" y="30" width="6" height="4" fill="#FACC15" />
          <path d="M322 46L322 39M322 46L327 48" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" />
          <text
            x="180"
            y="44"
            textAnchor="middle"
            fill="#FEF08A"
            stroke="#0F172A"
            strokeWidth="3"
            paintOrder="stroke fill"
            fontFamily="'Pixelify Sans', sans-serif"
            fontSize="23"
            fontWeight="700"
          >
            NEW SUPER PLUMBER
          </text>
          <text
            x="180"
            y="66"
            textAnchor="middle"
            fill="#38BDF8"
            stroke="#0F172A"
            strokeWidth="2.5"
            paintOrder="stroke fill"
            fontFamily="'Pixelify Sans', sans-serif"
            fontSize="15"
            fontWeight="700"
          >
            SPEEDRUN EDITION
          </text>
        </svg>

        <h1 id="mario-title-heading" className="sr-only">
          New Super Plumber Speedrun Edition
        </h1>

        {/* Run Mode Selector */}
        <div className="w-full grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onSelectRunMode('il')}
            className={`px-3 py-2 border-2 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer ${
              runMode === 'il'
                ? 'bg-[#38bdf8] text-[#082f49] border-[#bae6fd]'
                : 'bg-[#0f172a] text-slate-300 border-slate-600 hover:border-slate-300'
            }`}
          >
            Single Stage (IL)
          </button>
          <button
            type="button"
            onClick={() => onSelectRunMode('full')}
            className={`px-3 py-2 border-2 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer ${
              runMode === 'full'
                ? 'bg-[#38bdf8] text-[#082f49] border-[#bae6fd]'
                : 'bg-[#0f172a] text-slate-300 border-slate-600 hover:border-slate-300'
            }`}
          >
            All Worlds (1-1 → 1-6)
            {fullRunPbSeconds !== null ? ` · PB ${formatSpeedrunTime(fullRunPbSeconds)}` : ''}
          </button>
        </div>

        {/* 6-World Speedrun Grid */}
        <div className="w-full space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            {runMode === 'full' ? 'Starts at 1-1 · 6 Stages Cumulative' : 'Select Stage & Personal Best'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {LEVEL_DEFINITIONS.map((lvl, idx) => {
              const active = runMode === 'full' ? idx === 0 : selectedLevel === idx;
              const pb = levelPbs[lvl.code];
              const medal = pb ? computeMedal(pb.bestTimeSeconds, lvl.parTimes) : 'none';
              const medalBadge = MEDAL_BADGE[medal];
              const stars = savedStarCoins[lvl.code] ?? [false, false, false];
              const starCount = stars.filter(Boolean).length;
              return (
                <button
                  key={lvl.code}
                  type="button"
                  onClick={() => {
                    if (runMode === 'full') onSelectRunMode('il');
                    onSelectLevel(idx);
                  }}
                  className={`px-2.5 py-2 border-2 text-left cursor-pointer transition-transform duration-100 ${
                    active
                      ? 'bg-[#facc15] text-[#0f172a] border-[#fef08a] font-bold -translate-y-0.5'
                      : 'bg-[#0f172a] text-slate-100 border-slate-600 hover:border-slate-300 font-medium'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-sm font-bold leading-tight">{lvl.code}</span>
                    {medalBadge ? (
                      <span
                        className={`font-mono text-[10px] font-bold ${
                          active ? 'text-[#0f172a]' : medalBadge.cls
                        }`}
                      >
                        {medalBadge.label}
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] opacity-75">
                        ★{starCount}/3
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] truncate opacity-95">{lvl.name}</div>
                  <div className="font-mono text-[11px] mt-0.5 tabular-nums opacity-85">
                    {pb ? `PB ${formatSpeedrunTime(pb.bestTimeSeconds)}` : `Gold ${formatSpeedrunTime(lvl.parTimes.gold)}`}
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
          {runMode === 'full' ? 'Start Full Run' : 'Start Speedrun'}
        </button>
      </section>

      {/* Flat borderless control hints in bottom safe margin */}
      <p className="text-xs sm:text-sm font-semibold text-white arcade-text-shadow text-center tracking-wide">
        A/D Move · Space/W Jump · Q/E Spin · S/Down Ground Pound &amp; Slide · Shift/X Sprint · R Quick Reset · G Ghost · P Pause
      </p>
    </div>
  );
};
