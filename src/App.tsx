import { useCallback, useEffect, useRef, useState } from 'react';
import { MarioHud, type HudSnapshot } from './components/MarioHud';
import { MarioModal, type MarioEndSummary } from './components/MarioModal';
import { MarioTitle, type LevelPbRecord, type SpeedrunMode } from './components/MarioTitle';
import { LEVEL_DEFINITIONS, TILE_SIZE } from './game/levels';
import {
  computeMedal,
  createWorldState,
  stepWorld,
  type GhostSample,
  type InputState,
  type WorldState,
} from './game/physics';
import { computeViewportScale, renderWorld } from './game/renderer';
import { marioAudio } from './utils/marioAudio';

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

interface StoredPbEntry extends LevelPbRecord {
  ghost: GhostSample[];
}

const LEVEL_PB_KEY = 'super_plumber_pb_v1';
const FULL_RUN_PB_KEY = 'super_plumber_full_pb_v1';
const STAR_COINS_KEY = 'super_plumber_star_coins_v1';

function loadLevelPbs(): Record<string, StoredPbEntry> {
  try {
    const raw = localStorage.getItem(LEVEL_PB_KEY);
    if (raw) {
      return JSON.parse(raw) as Record<string, StoredPbEntry>;
    }
  } catch {
    // ignore storage failures
  }
  return {};
}

function loadFullRunPb(): number | null {
  try {
    const raw = localStorage.getItem(FULL_RUN_PB_KEY);
    if (raw) {
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? n : null;
    }
  } catch {
    // ignore
  }
  return null;
}

function loadSavedStarCoins(): Record<string, [boolean, boolean, boolean]> {
  try {
    const raw = localStorage.getItem(STAR_COINS_KEY);
    if (raw) {
      return JSON.parse(raw) as Record<string, [boolean, boolean, boolean]>;
    }
  } catch {
    // ignore
  }
  return {};
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });

  const [selectedLevel, setSelectedLevel] = useState(0);
  const [runMode, setRunMode] = useState<SpeedrunMode>('il');
  const [muted, setMuted] = useState(false);
  const [showGhost, setShowGhost] = useState(true);
  const [levelPbs, setLevelPbs] = useState<Record<string, StoredPbEntry>>(loadLevelPbs);
  const [fullRunPb, setFullRunPb] = useState<number | null>(loadFullRunPb);
  const [savedStarCoins, setSavedStarCoins] = useState<Record<string, [boolean, boolean, boolean]>>(
    loadSavedStarCoins,
  );
  const [endSummary, setEndSummary] = useState<MarioEndSummary | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const first = LEVEL_DEFINITIONS[0];
    const pb = loadLevelPbs()[first.code]?.bestTimeSeconds ?? null;
    return {
      runTime: 0,
      fullRunTime: null,
      pbTime: pb,
      goldTime: first.parTimes.gold,
      speedPx: 0,
      boosting: false,
      coins: 0,
      lives: 3,
      worldCode: first.code,
      form: 'small',
      starActive: false,
      starCoins: [false, false, false],
    };
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldState>(
    createWorldState(0, {
      pbTimeSeconds: loadLevelPbs()[LEVEL_DEFINITIONS[0].code]?.bestTimeSeconds ?? null,
      pbGhost: loadLevelPbs()[LEVEL_DEFINITIONS[0].code]?.ghost ?? null,
    }),
  );
  const phaseRef = useRef<GamePhase>(phase);
  const levelIdxRef = useRef<number>(selectedLevel);
  const runModeRef = useRef<SpeedrunMode>(runMode);
  const fullRunAccumRef = useRef<number>(0);
  const showGhostRef = useRef<boolean>(showGhost);
  const levelPbsRef = useRef<Record<string, StoredPbEntry>>(levelPbs);
  const fullRunPbRef = useRef<number | null>(fullRunPb);

  const heldKeysRef = useRef<Set<string>>(new Set());
  const touchStateRef = useRef({
    left: false,
    right: false,
    down: false,
    jump: false,
    fire: false,
    spin: false,
  });
  const jumpQueuedRef = useRef(false);
  const fireQueuedRef = useRef(false);
  const spinQueuedRef = useRef(false);
  const downQueuedRef = useRef(false);

  phaseRef.current = phase;
  runModeRef.current = runMode;
  showGhostRef.current = showGhost;
  levelPbsRef.current = levelPbs;
  fullRunPbRef.current = fullRunPb;

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const syncHudFromWorld = useCallback((w: WorldState) => {
    const quantizedTime = Math.floor(w.runTime * 100) / 100;
    const speedPx = Math.round(Math.abs(w.player.vx));
    const boosting = w.player.boostTimer > 0;
    const starActive = w.player.starTimer > 0;
    const sc = w.starCoinsCollected;
    const fullTime =
      runModeRef.current === 'full'
        ? Math.floor((fullRunAccumRef.current + w.runTime) * 100) / 100
        : null;

    setHud((prev) => {
      if (
        prev.runTime === quantizedTime &&
        prev.fullRunTime === fullTime &&
        prev.pbTime === w.pbTimeSeconds &&
        prev.goldTime === w.level.parTimes.gold &&
        prev.speedPx === speedPx &&
        prev.boosting === boosting &&
        prev.coins === w.coinCount &&
        prev.lives === w.lives &&
        prev.worldCode === w.level.code &&
        prev.form === w.player.form &&
        prev.starActive === starActive &&
        prev.starCoins[0] === sc[0] &&
        prev.starCoins[1] === sc[1] &&
        prev.starCoins[2] === sc[2]
      ) {
        return prev;
      }
      return {
        runTime: quantizedTime,
        fullRunTime: fullTime,
        pbTime: w.pbTimeSeconds,
        goldTime: w.level.parTimes.gold,
        speedPx,
        boosting,
        coins: w.coinCount,
        lives: w.lives,
        worldCode: w.level.code,
        form: w.player.form,
        starActive,
        starCoins: [sc[0], sc[1], sc[2]],
      };
    });
  }, []);

  const clearInputs = useCallback(() => {
    heldKeysRef.current.clear();
    touchStateRef.current = {
      left: false,
      right: false,
      down: false,
      jump: false,
      fire: false,
      spin: false,
    };
    jumpQueuedRef.current = false;
    fireQueuedRef.current = false;
    spinQueuedRef.current = false;
    downQueuedRef.current = false;
  }, []);

  const saveProgress = useCallback(
    (world: WorldState, hasNext: boolean): { isNewPb: boolean; isNewFullRunPb: boolean; pbTimeSeconds: number | null; fullRunSeconds: number | null } => {
      let isNewPb = false;
      let isNewFullRunPb = false;
      const code = world.level.code;
      const existingPb = levelPbsRef.current[code] ?? null;
      let finalPbTime = existingPb?.bestTimeSeconds ?? null;

      if (world.stageClear) {
        const cleanTime = Number(world.runTime.toFixed(2));
        if (!existingPb || cleanTime < existingPb.bestTimeSeconds) {
          isNewPb = true;
          finalPbTime = cleanTime;
          const updatedEntry: StoredPbEntry = {
            bestTimeSeconds: cleanTime,
            ghost: world.ghostRecording,
          };
          const nextMap = { ...levelPbsRef.current, [code]: updatedEntry };
          levelPbsRef.current = nextMap;
          setLevelPbs(nextMap);
          try {
            localStorage.setItem(LEVEL_PB_KEY, JSON.stringify(nextMap));
          } catch {
            // ignore
          }
        }

        setSavedStarCoins((prev) => {
          const existing = prev[code] ?? [false, false, false];
          const merged: [boolean, boolean, boolean] = [
            existing[0] || world.starCoinsCollected[0],
            existing[1] || world.starCoinsCollected[1],
            existing[2] || world.starCoinsCollected[2],
          ];
          const updated = { ...prev, [code]: merged };
          try {
            localStorage.setItem(STAR_COINS_KEY, JSON.stringify(updated));
          } catch {
            // ignore
          }
          return updated;
        });
      }

      let fullRunSeconds: number | null = null;
      if (runModeRef.current === 'full') {
        fullRunSeconds = Number((fullRunAccumRef.current + world.runTime).toFixed(2));
        if (world.stageClear && !hasNext) {
          if (fullRunPbRef.current === null || fullRunSeconds < fullRunPbRef.current) {
            isNewFullRunPb = true;
            fullRunPbRef.current = fullRunSeconds;
            setFullRunPb(fullRunSeconds);
            try {
              localStorage.setItem(FULL_RUN_PB_KEY, String(fullRunSeconds));
            } catch {
              // ignore
            }
          }
        }
      }

      return { isNewPb, isNewFullRunPb, pbTimeSeconds: finalPbTime, fullRunSeconds };
    },
    [],
  );

  const launchLevel = useCallback(
    (
      levelIdx: number,
      carry?: {
        score: number;
        coinCount: number;
        lives: number;
        form: WorldState['player']['form'];
      },
    ) => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      clearInputs();
      levelIdxRef.current = levelIdx;
      setSelectedLevel(levelIdx);
      const lvlCode = LEVEL_DEFINITIONS[levelIdx]?.code ?? LEVEL_DEFINITIONS[0].code;
      const pbEntry = levelPbsRef.current[lvlCode];
      const nextWorld = createWorldState(levelIdx, {
        score: carry?.score,
        coinCount: carry?.coinCount,
        lives: carry?.lives,
        form: carry?.form,
        pbTimeSeconds: pbEntry?.bestTimeSeconds ?? null,
        pbGhost: pbEntry?.ghost ?? null,
      });
      worldRef.current = nextWorld;
      setEndSummary(null);
      syncHudFromWorld(nextWorld);
      document.body.dataset.state = 'playing';
      phaseRef.current = 'playing';
      setPhase('playing');
    },
    [clearInputs, syncHudFromWorld],
  );

  const startFromTitle = useCallback(() => {
    marioAudio.play('coin');
    if (runModeRef.current === 'full') {
      fullRunAccumRef.current = 0;
      launchLevel(0);
    } else {
      fullRunAccumRef.current = 0;
      launchLevel(selectedLevel);
    }
  }, [launchLevel, selectedLevel]);

  const restartCurrentLevel = useCallback(() => {
    marioAudio.play('coin');
    if (runModeRef.current === 'full' && (phaseRef.current === 'gameover' && endSummary?.outcome === 'campaign_win')) {
      fullRunAccumRef.current = 0;
      launchLevel(0);
      return;
    }
    launchLevel(levelIdxRef.current);
  }, [endSummary?.outcome, launchLevel]);

  const advanceToNextLevel = useCallback(() => {
    const nextIdx = levelIdxRef.current + 1;
    const prev = worldRef.current;
    if (runModeRef.current === 'full') {
      fullRunAccumRef.current += prev.runTime;
    }
    if (nextIdx < LEVEL_DEFINITIONS.length) {
      launchLevel(nextIdx, {
        score: prev.score,
        coinCount: prev.coinCount,
        lives: prev.lives,
        form: prev.player.form,
      });
    } else {
      fullRunAccumRef.current = 0;
      launchLevel(0);
    }
  }, [launchLevel]);

  const returnToTitle = useCallback(() => {
    clearInputs();
    fullRunAccumRef.current = 0;
    const pbEntry = levelPbsRef.current[LEVEL_DEFINITIONS[selectedLevel]?.code ?? '1-1'];
    worldRef.current = createWorldState(selectedLevel, {
      pbTimeSeconds: pbEntry?.bestTimeSeconds ?? null,
      pbGhost: pbEntry?.ghost ?? null,
    });
    setEndSummary(null);
    document.body.dataset.state = 'title';
    phaseRef.current = 'title';
    setPhase('title');
  }, [clearInputs, selectedLevel]);

  const togglePause = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'playing') {
        marioAudio.play('pause');
        clearInputs();
        return 'paused';
      }
      if (prev === 'paused') {
        marioAudio.play('pause');
        clearInputs();
        return 'playing';
      }
      return prev;
    });
  }, [clearInputs]);

  const toggleMute = useCallback(() => {
    setMuted(marioAudio.toggleMuted());
  }, []);

  const toggleGhost = useCallback(() => {
    setShowGhost((prev) => !prev);
  }, []);

  const handleTouchControl = useCallback(
    (key: 'left' | 'right' | 'down' | 'jump' | 'fire' | 'spin', pressed: boolean) => {
      const prev = touchStateRef.current[key];
      touchStateRef.current[key] = pressed;
      if (pressed && !prev) {
        if (key === 'jump') jumpQueuedRef.current = true;
        if (key === 'fire') fireQueuedRef.current = true;
        if (key === 'spin') spinQueuedRef.current = true;
        if (key === 'down') downQueuedRef.current = true;
      }
    },
    [],
  );

  // Input & Blur listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const currentPhase = phaseRef.current;

      if (currentPhase === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          if (document.activeElement?.tagName === 'BUTTON') return;
          e.preventDefault();
          startFromTitle();
        }
        return;
      }

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (currentPhase === 'playing' || currentPhase === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        if (currentPhase === 'playing' || currentPhase === 'paused' || currentPhase === 'gameover') {
          e.preventDefault();
          restartCurrentLevel();
        }
        return;
      }

      if (e.key === 'g' || e.key === 'G') {
        if (currentPhase === 'playing' || currentPhase === 'paused') {
          e.preventDefault();
          toggleGhost();
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMute();
        return;
      }

      if (currentPhase !== 'playing') return;

      const code = e.code;
      const isJumpKey = code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
      const isFireKey = code === 'KeyX' || code === 'ShiftLeft' || code === 'ShiftRight';
      const isSpinKey = code === 'KeyQ' || code === 'KeyE' || code === 'KeyZ';
      const isDownKey = code === 'ArrowDown' || code === 'KeyS';

      if (
        isJumpKey ||
        isDownKey ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'KeyA' ||
        code === 'KeyD'
      ) {
        e.preventDefault();
      }

      if (!heldKeysRef.current.has(code)) {
        if (isJumpKey) jumpQueuedRef.current = true;
        if (isFireKey) fireQueuedRef.current = true;
        if (isSpinKey) spinQueuedRef.current = true;
        if (isDownKey) downQueuedRef.current = true;
      }
      heldKeysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [clearInputs, restartCurrentLevel, startFromTitle, toggleGhost, toggleMute, togglePause]);

  // Single-mount Canvas2D + ResizeObserver + 60Hz Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let canvasCssWidth = canvas.clientWidth || window.innerWidth;
    let canvasCssHeight = canvas.clientHeight || window.innerHeight;

    const updateCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasCssWidth = canvas.clientWidth || window.innerWidth;
      canvasCssHeight = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.max(1, Math.floor(canvasCssWidth * dpr));
      canvas.height = Math.max(1, Math.floor(canvasCssHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateCanvasSize();
    const observer = new ResizeObserver(updateCanvasSize);
    observer.observe(canvas);

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudSync = 0;

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const clampedDt = Math.min(Math.max(rawDt, 0), 0.05);

      const world = worldRef.current;
      const currentPhase = phaseRef.current;
      const { logicalWidth } = computeViewportScale(canvasCssWidth, canvasCssHeight);

      if (currentPhase === 'title') {
        world.worldClock += clampedDt;
        const maxCam = Math.max(0, world.level.cols * TILE_SIZE - logicalWidth);
        world.cameraX = ((world.worldClock * 42) % Math.max(1, maxCam * 0.6));
      } else if (currentPhase === 'playing') {
        const keys = heldKeysRef.current;
        const touch = touchStateRef.current;
        const input: InputState = {
          left: keys.has('ArrowLeft') || keys.has('KeyA') || touch.left,
          right: keys.has('ArrowRight') || keys.has('KeyD') || touch.right,
          down: keys.has('ArrowDown') || keys.has('KeyS') || touch.down,
          sprint:
            keys.has('ShiftLeft') ||
            keys.has('ShiftRight') ||
            keys.has('KeyX') ||
            touch.fire,
          jumpHeld:
            keys.has('Space') ||
            keys.has('ArrowUp') ||
            keys.has('KeyW') ||
            touch.jump,
          jumpJustPressed: jumpQueuedRef.current,
          fireJustPressed: fireQueuedRef.current,
          spinJustPressed: spinQueuedRef.current,
          downJustPressed: downQueuedRef.current,
        };
        jumpQueuedRef.current = false;
        fireQueuedRef.current = false;
        spinQueuedRef.current = false;
        downQueuedRef.current = false;

        stepWorld(world, input, clampedDt, logicalWidth, (sfx) => marioAudio.play(sfx));

        if (world.stageClear || world.gameOver) {
          const hasNext =
            runModeRef.current === 'full'
              ? levelIdxRef.current + 1 < LEVEL_DEFINITIONS.length
              : levelIdxRef.current + 1 < LEVEL_DEFINITIONS.length;
          const saved = saveProgress(world, hasNext);
          syncHudFromWorld(world);
          setEndSummary({
            outcome: world.gameOver
              ? 'game_over'
              : hasNext
                ? 'stage_clear'
                : 'campaign_win',
            worldCode: world.level.code,
            worldName: world.level.name,
            runTimeSeconds: world.runTime,
            pbTimeSeconds: saved.pbTimeSeconds,
            isNewPb: saved.isNewPb,
            medal: world.stageClear ? computeMedal(world.runTime, world.level.parTimes) : 'none',
            goldTargetSeconds: world.level.parTimes.gold,
            fullRunSeconds: saved.fullRunSeconds,
            isNewFullRunPb: saved.isNewFullRunPb,
            starCoins: [...world.starCoinsCollected] as [boolean, boolean, boolean],
            hasNextLevel: hasNext,
          });
          document.body.dataset.state = 'gameover';
          phaseRef.current = 'gameover';
          setPhase('gameover');
        } else if (now - lastHudSync > 38) {
          lastHudSync = now;
          syncHudFromWorld(world);
        }
      }

      renderWorld(
        ctx,
        world,
        canvasCssWidth,
        canvasCssHeight,
        currentPhase !== 'title' && showGhostRef.current,
      );
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [saveProgress, syncHudFromWorld]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1e293b]">
      <canvas
        ref={canvasRef}
        data-testid="mario-canvas"
        className="block h-full w-full"
      />

      {phase === 'title' && (
        <MarioTitle
          selectedLevel={selectedLevel}
          runMode={runMode}
          onSelectRunMode={setRunMode}
          onSelectLevel={(idx) => {
            setSelectedLevel(idx);
            const code = LEVEL_DEFINITIONS[idx]?.code ?? '1-1';
            const pb = levelPbs[code];
            worldRef.current = createWorldState(idx, {
              pbTimeSeconds: pb?.bestTimeSeconds ?? null,
              pbGhost: pb?.ghost ?? null,
            });
          }}
          levelPbs={levelPbs}
          fullRunPbSeconds={fullRunPb}
          savedStarCoins={savedStarCoins}
          onStart={startFromTitle}
        />
      )}

      {phase !== 'title' && (
        <MarioHud
          hud={hud}
          muted={muted}
          showGhost={showGhost}
          onToggleGhost={toggleGhost}
          onToggleMute={toggleMute}
          onTogglePause={togglePause}
          onRestart={restartCurrentLevel}
          onTouchControl={handleTouchControl}
        />
      )}

      {(phase === 'paused' || phase === 'gameover') && (
        <MarioModal
          mode={phase}
          summary={endSummary}
          onResume={togglePause}
          onNextLevel={advanceToNextLevel}
          onRestart={restartCurrentLevel}
          onReturnToTitle={returnToTitle}
        />
      )}
    </div>
  );
}
