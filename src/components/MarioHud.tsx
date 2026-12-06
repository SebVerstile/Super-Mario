import React from 'react';
import { formatSpeedrunTime, type PlayerForm } from '../game/physics';

export interface HudSnapshot {
  runTime: number;
  fullRunTime: number | null;
  pbTime: number | null;
  goldTime: number;
  speedPx: number;
  boosting: boolean;
  coins: number;
  lives: number;
  worldCode: string;
  form: PlayerForm;
  starActive: boolean;
  starCoins: [boolean, boolean, boolean];
}

interface MarioHudProps {
  hud: HudSnapshot;
  muted: boolean;
  showGhost: boolean;
  onToggleGhost: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onTouchControl: (key: 'left' | 'right' | 'down' | 'jump' | 'fire' | 'spin', pressed: boolean) => void;
}

const FORM_LABEL: Record<PlayerForm, string> = {
  small: '',
  super: 'SUPER',
  fire: 'FIRE',
  propeller: 'PROPELLER',
  ice: 'ICE',
  penguin: 'PENGUIN',
};

export const MarioHud: React.FC<MarioHudProps> = ({
  hud,
  muted,
  showGhost,
  onToggleGhost,
  onToggleMute,
  onTogglePause,
  onRestart,
  onTouchControl,
}) => {
  const powerLabel = hud.starActive ? 'STAR' : FORM_LABEL[hud.form];
  const delta = hud.pbTime !== null ? hud.runTime - hud.pbTime : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Speedrun Readouts */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-5 arcade-text-shadow">
          <div>
            <div className="text-[11px] font-bold tracking-wider uppercase text-slate-200 flex items-center gap-1.5">
              <span>Split</span>
              {delta !== null && (
                <span
                  className={`font-mono text-[11px] font-bold tabular-nums ${
                    delta <= 0 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {delta <= 0 ? `-${Math.abs(delta).toFixed(2)}s` : `+${delta.toFixed(2)}s`}
                </span>
              )}
            </div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums leading-none">
              {formatSpeedrunTime(hud.runTime)}
            </div>
          </div>

          {hud.fullRunTime !== null && (
            <div>
              <div className="text-[11px] font-bold tracking-wider uppercase text-amber-200">
                Full Run
              </div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-amber-300 tabular-nums leading-none">
                {formatSpeedrunTime(hud.fullRunTime)}
              </div>
            </div>
          )}

          <div>
            <div className="text-[11px] font-bold tracking-wider uppercase text-slate-200">
              Speed
            </div>
            <div
              className={`font-mono text-xl sm:text-2xl font-bold tabular-nums leading-none ${
                hud.boosting
                  ? 'text-cyan-300'
                  : hud.speedPx >= 295
                    ? 'text-amber-300'
                    : 'text-white'
              }`}
            >
              {String(hud.speedPx).padStart(3, '0')}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold tracking-wider uppercase text-slate-200">
              World
            </div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums leading-none">
              {hud.worldCode}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold tracking-wider uppercase text-slate-200">
              Star Coins
            </div>
            <div
              className="flex items-center gap-1 pt-0.5"
              aria-label={`Star Coins: ${hud.starCoins.filter(Boolean).length} of 3`}
            >
              {hud.starCoins.map((collected, idx) => (
                <svg key={idx} viewBox="0 0 20 20" className="w-5 h-5" aria-hidden="true">
                  <circle
                    cx="10"
                    cy="10"
                    r="8.5"
                    fill={collected ? '#FACC15' : 'rgba(15, 23, 42, 0.65)'}
                    stroke={collected ? '#92400E' : '#94A3B8'}
                    strokeWidth="1.5"
                  />
                  <path
                    d="M10 4.5L11.6 8.1L15.5 8.5L12.5 11.1L13.4 15L10 12.9L6.6 15L7.5 11.1L4.5 8.5L8.4 8.1Z"
                    fill={collected ? '#FEF9C3' : 'rgba(148, 163, 184, 0.35)'}
                  />
                </svg>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold tracking-wider uppercase text-slate-200">
              Lives
            </div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-rose-300 tabular-nums leading-none">
              ×{hud.lives}
            </div>
          </div>

          {powerLabel && (
            <div>
              <div className="text-[11px] font-bold tracking-wider uppercase text-slate-200">
                Suit
              </div>
              <div className="font-display text-lg sm:text-xl font-bold text-emerald-300 leading-none">
                {powerLabel}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Target Time & Square Utility Buttons */}
        <div className="flex items-start gap-2.5 sm:gap-4">
          <div className="text-right arcade-text-shadow hidden sm:block">
            <div className="text-[11px] font-bold tracking-wider uppercase text-slate-200">
              {hud.pbTime !== null ? 'Personal Best' : 'Gold Target'}
            </div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-amber-300 tabular-nums leading-none">
              {formatSpeedrunTime(hud.pbTime ?? hud.goldTime)}
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              aria-label={showGhost ? 'Hide PB Ghost' : 'Show PB Ghost'}
              title="Toggle PB Ghost (G)"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleGhost();
              }}
              className={`w-9 h-9 border-2 flex items-center justify-center cursor-pointer font-mono text-xs font-bold ${
                showGhost
                  ? 'bg-sky-700/90 hover:bg-sky-600 border-sky-200 text-white'
                  : 'bg-[#0f172a]/85 hover:bg-[#1e293b] border-slate-400 text-slate-400'
              }`}
            >
              PB
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              title="Mute (M)"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-9 h-9 bg-[#0f172a]/85 hover:bg-[#1e293b] border-2 border-slate-300 flex items-center justify-center cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
                <path d="M4 9H8L13 5V19L8 15H4V9Z" fill="#F8FAFC" />
                {muted ? (
                  <path d="M16 9L21 15M21 9L16 15" stroke="#EF4444" strokeWidth="2.2" />
                ) : (
                  <path d="M16.5 8.5C18 10 18 14 16.5 15.5" stroke="#F8FAFC" strokeWidth="2" />
                )}
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game"
              title="Pause (P)"
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              className="w-9 h-9 bg-[#0f172a]/85 hover:bg-[#1e293b] border-2 border-slate-300 flex items-center justify-center cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" fill="#F8FAFC" />
                <rect x="14" y="5" width="4" height="14" fill="#F8FAFC" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Restart level"
              title="Instant Restart (R)"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-9 h-9 bg-[#0f172a]/85 hover:bg-[#1e293b] border-2 border-slate-300 flex items-center justify-center cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
                <path d="M19 12A7 7 0 1 1 16.8 6.9" stroke="#F8FAFC" strokeWidth="2.2" />
                <path d="M19 4V9H14" stroke="#F8FAFC" strokeWidth="2.2" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile / Narrow Touch Controls */}
      <div className="flex md:hidden items-end justify-between gap-3 pb-1">
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Move left"
            onPointerDown={() => onTouchControl('left', true)}
            onPointerUp={() => onTouchControl('left', false)}
            onPointerLeave={() => onTouchControl('left', false)}
            onPointerCancel={() => onTouchControl('left', false)}
            className="w-11 h-11 bg-[#0f172a]/80 border-2 border-slate-300 text-white font-mono text-base font-bold active:bg-slate-700"
          >
            ◀
          </button>
          <button
            type="button"
            aria-label="Crouch or Ground Pound"
            onPointerDown={() => onTouchControl('down', true)}
            onPointerUp={() => onTouchControl('down', false)}
            onPointerLeave={() => onTouchControl('down', false)}
            onPointerCancel={() => onTouchControl('down', false)}
            className="w-11 h-11 bg-[#0f172a]/80 border-2 border-slate-300 text-white font-mono text-base font-bold active:bg-slate-700"
          >
            ▼
          </button>
          <button
            type="button"
            aria-label="Move right"
            onPointerDown={() => onTouchControl('right', true)}
            onPointerUp={() => onTouchControl('right', false)}
            onPointerLeave={() => onTouchControl('right', false)}
            onPointerCancel={() => onTouchControl('right', false)}
            className="w-11 h-11 bg-[#0f172a]/80 border-2 border-slate-300 text-white font-mono text-base font-bold active:bg-slate-700"
          >
            ▶
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Spin Jump or Propeller"
            onPointerDown={() => onTouchControl('spin', true)}
            onPointerUp={() => onTouchControl('spin', false)}
            onPointerLeave={() => onTouchControl('spin', false)}
            onPointerCancel={() => onTouchControl('spin', false)}
            className="w-11 h-11 bg-sky-600/90 border-2 border-sky-200 text-white font-display text-xs font-bold active:bg-sky-700"
          >
            SPIN
          </button>
          <button
            type="button"
            aria-label="Sprint, Carry, or Shoot"
            onPointerDown={() => onTouchControl('fire', true)}
            onPointerUp={() => onTouchControl('fire', false)}
            onPointerLeave={() => onTouchControl('fire', false)}
            onPointerCancel={() => onTouchControl('fire', false)}
            className="w-11 h-11 bg-amber-600/90 border-2 border-amber-200 text-white font-display text-xs font-bold active:bg-amber-700"
          >
            ACT
          </button>
          <button
            type="button"
            aria-label="Jump"
            onPointerDown={() => onTouchControl('jump', true)}
            onPointerUp={() => onTouchControl('jump', false)}
            onPointerLeave={() => onTouchControl('jump', false)}
            onPointerCancel={() => onTouchControl('jump', false)}
            className="w-12 h-11 bg-emerald-600/90 border-2 border-emerald-200 text-white font-display text-xs font-bold active:bg-emerald-700"
          >
            JUMP
          </button>
        </div>
      </div>
    </div>
  );
};
