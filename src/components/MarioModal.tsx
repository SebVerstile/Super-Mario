import React from 'react';
import { formatSpeedrunTime, type SpeedrunMedal } from '../game/physics';

export interface MarioEndSummary {
  outcome: 'stage_clear' | 'campaign_win' | 'game_over';
  worldCode: string;
  worldName: string;
  runTimeSeconds: number;
  pbTimeSeconds: number | null;
  isNewPb: boolean;
  medal: SpeedrunMedal;
  goldTargetSeconds: number;
  fullRunSeconds: number | null;
  isNewFullRunPb: boolean;
  starCoins: [boolean, boolean, boolean];
  hasNextLevel: boolean;
}

interface MarioModalProps {
  mode: 'paused' | 'gameover';
  summary: MarioEndSummary | null;
  onResume: () => void;
  onNextLevel: () => void;
  onRestart: () => void;
  onReturnToTitle: () => void;
}

const MEDAL_DISPLAY: Record<SpeedrunMedal, { text: string; color: string }> = {
  gold: { text: 'GOLD', color: 'text-amber-300' },
  silver: { text: 'SILVER', color: 'text-slate-200' },
  bronze: { text: 'BRONZE', color: 'text-orange-300' },
  none: { text: 'CLEAR', color: 'text-emerald-300' },
};

export const MarioModal: React.FC<MarioModalProps> = ({
  mode,
  summary,
  onResume,
  onNextLevel,
  onRestart,
  onReturnToTitle,
}) => {
  const isVictory =
    mode === 'gameover' &&
    (summary?.outcome === 'stage_clear' || summary?.outcome === 'campaign_win');

  const heading =
    mode === 'paused'
      ? 'Run Paused'
      : summary?.outcome === 'campaign_win'
        ? 'All Worlds Clear!'
        : summary?.outcome === 'stage_clear'
          ? `World ${summary.worldCode} Split`
          : 'Run Ended';

  const medalInfo = summary ? MEDAL_DISPLAY[summary.medal] : MEDAL_DISPLAY.none;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mario-modal-heading"
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="w-full max-w-[440px] bg-[#1e293b] border-4 border-[#f8fafc] shadow-[6px_6px_0_#0f172a] p-6 space-y-5 text-white">
        <div className="space-y-1 text-center">
          <h2
            id="mario-modal-heading"
            className={`font-display text-3xl font-bold tracking-wide ${
              mode === 'paused'
                ? 'text-white'
                : isVictory
                  ? 'text-amber-300'
                  : 'text-rose-400'
            }`}
          >
            {heading}
          </h2>
          {mode === 'paused' ? (
            <p className="text-sm text-slate-300">Press R anytime for an instant stage reset.</p>
          ) : summary ? (
            <p className="text-sm text-slate-300 flex items-center justify-center gap-2">
              <span>
                {summary.worldCode} · {summary.worldName}
              </span>
              {(summary.isNewPb || summary.isNewFullRunPb) && isVictory && (
                <span className="font-mono text-xs font-bold text-cyan-300 uppercase">
                  NEW PB!
                </span>
              )}
            </p>
          ) : null}
        </div>

        {mode === 'gameover' && summary && (
          <div className="bg-[#0f172a] border-2 border-slate-600 p-3.5 space-y-3">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Split</div>
                <div className="font-mono text-base font-bold text-white tabular-nums">
                  {formatSpeedrunTime(summary.runTimeSeconds)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Medal</div>
                <div className={`font-mono text-base font-bold ${isVictory ? medalInfo.color : 'text-rose-400'}`}>
                  {isVictory ? medalInfo.text : 'DNF'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">PB</div>
                <div className="font-mono text-base font-bold text-cyan-300 tabular-nums">
                  {summary.pbTimeSeconds !== null
                    ? formatSpeedrunTime(summary.pbTimeSeconds)
                    : '--.--'}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase text-slate-400">Gold</div>
                <div className="font-mono text-base font-bold text-amber-300 tabular-nums">
                  {formatSpeedrunTime(summary.goldTargetSeconds)}
                </div>
              </div>
            </div>

            {summary.fullRunSeconds !== null && (
              <div className="border-t border-slate-700 pt-2 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300 uppercase">Full Run Cumulative</span>
                <span className="text-amber-300 font-bold tabular-nums">
                  {formatSpeedrunTime(summary.fullRunSeconds)}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          {mode === 'paused' ? (
            <button
              type="button"
              onClick={onResume}
              className="px-5 py-2.5 bg-[#22c55e] hover:bg-[#16a34a] text-[#052e16] border-2 border-[#bbf7d0] font-display text-base font-bold cursor-pointer whitespace-nowrap"
            >
              Resume
            </button>
          ) : summary?.outcome === 'stage_clear' && summary.hasNextLevel ? (
            <button
              type="button"
              data-start="true"
              onClick={onNextLevel}
              className="px-5 py-2.5 bg-[#22c55e] hover:bg-[#16a34a] text-[#052e16] border-2 border-[#bbf7d0] font-display text-base font-bold cursor-pointer whitespace-nowrap"
            >
              Next World
            </button>
          ) : null}

          <button
            type="button"
            data-start={mode === 'gameover' && !(summary?.outcome === 'stage_clear' && summary?.hasNextLevel) ? 'true' : undefined}
            onClick={onRestart}
            className={`px-4 py-2.5 font-display text-base font-bold cursor-pointer whitespace-nowrap border-2 ${
              mode === 'gameover' && !(summary?.outcome === 'stage_clear' && summary?.hasNextLevel)
                ? 'bg-[#22c55e] hover:bg-[#16a34a] text-[#052e16] border-[#bbf7d0]'
                : 'bg-[#334155] hover:bg-[#475569] text-white border-slate-400'
            }`}
          >
            {mode === 'paused' ? 'Restart (R)' : 'Retry Stage (R)'}
          </button>

          <button
            type="button"
            onClick={onReturnToTitle}
            className="px-4 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] text-slate-200 border-2 border-slate-500 font-display text-base font-bold cursor-pointer whitespace-nowrap"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};
