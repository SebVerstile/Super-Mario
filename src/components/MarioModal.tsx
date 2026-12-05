import React from 'react';

export interface MarioEndSummary {
  outcome: 'stage_clear' | 'campaign_win' | 'game_over';
  worldCode: string;
  worldName: string;
  score: number;
  coins: number;
  starCoins: [boolean, boolean, boolean];
  bestScore: number;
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
      ? 'Game Paused'
      : summary?.outcome === 'campaign_win'
        ? 'Kingdom Saved!'
        : summary?.outcome === 'stage_clear'
          ? `World ${summary.worldCode} Clear!`
          : 'Game Over';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mario-modal-heading"
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4"
    >
      <div className="w-full max-w-[420px] bg-[#1e293b] border-4 border-[#f8fafc] shadow-[6px_6px_0_#0f172a] p-6 space-y-5 text-white">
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
            <p className="text-sm text-slate-300">Take a breather or restart the stage.</p>
          ) : summary ? (
            <p className="text-sm text-slate-300">
              {summary.worldCode} · {summary.worldName}
            </p>
          ) : null}
        </div>

        {mode === 'gameover' && summary && (
          <div className="bg-[#0f172a] border-2 border-slate-600 p-3.5 grid grid-cols-4 gap-2 text-center">
            <div>
              <div className="text-[11px] font-semibold uppercase text-slate-400">Score</div>
              <div className="font-mono text-base font-bold text-white tabular-nums">
                {summary.score}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase text-slate-400">Coins</div>
              <div className="font-mono text-base font-bold text-amber-300 tabular-nums">
                {summary.coins}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase text-slate-400">Stars</div>
              <div className="font-mono text-base font-bold text-yellow-300 tabular-nums">
                {summary.starCoins.filter(Boolean).length}/3
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase text-slate-400">Best</div>
              <div className="font-mono text-base font-bold text-emerald-300 tabular-nums">
                {summary.bestScore}
              </div>
            </div>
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
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="px-5 py-2.5 bg-[#22c55e] hover:bg-[#16a34a] text-[#052e16] border-2 border-[#bbf7d0] font-display text-base font-bold cursor-pointer whitespace-nowrap"
            >
              Play Again
            </button>
          )}

          {mode === 'paused' && (
            <button
              type="button"
              onClick={onRestart}
              className="px-4 py-2.5 bg-[#334155] hover:bg-[#475569] text-white border-2 border-slate-400 font-display text-base font-bold cursor-pointer whitespace-nowrap"
            >
              Restart
            </button>
          )}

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
