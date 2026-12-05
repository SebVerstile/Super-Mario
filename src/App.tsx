import { useCallback, useEffect, useRef, useState } from 'react';
import { MarioHud, type HudSnapshot } from './components/MarioHud';
import { MarioModal, type MarioEndSummary } from './components/MarioModal';
import { MarioTitle } from './components/MarioTitle';
import { LEVEL_DEFINITIONS, TILE_SIZE } from './game/levels';
import {
  createWorldState,
  stepWorld,
  type InputState,
  type WorldState,
} from './game/physics';
import { computeViewportScale, renderWorld } from './game/renderer';
import { marioAudio } from './utils/marioAudio';

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

const BEST_SCORE_KEY = 'super_plumber_best_score_v1';
const STAR_COINS_KEY = 'super_plumber_star_coins_v1';

function loadBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    if (raw) {
      const n = Number(raw);
      return Number.isFinite(n) ? n : 0;
    }
  } catch {
    // ignore storage failures
  }
  return 0;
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
  const [muted, setMuted] = useState(false);
  const [bestScore, setBestScore] = useState<number>(loadBestScore);
  const [savedStarCoins, setSavedStarCoins] = useState<Record<string, [boolean, boolean, boolean]>>(
    loadSavedStarCoins,
  );
  const [endSummary, setEndSummary] = useState<MarioEndSummary | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    score: 0,
    coins: 0,
    lives: 3,
    worldCode: LEVEL_DEFINITIONS[0].code,
    timeLeft: LEVEL_DEFINITIONS[0].timeLimit,
    form: 'small',
    starActive: false,
    starCoins: [false, false, false],
  }));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<WorldState>(createWorldState(0));
  const phaseRef = useRef<GamePhase>(phase);
  const levelIdxRef = useRef<number>(selectedLevel);
  const bestScoreRef = useRef<number>(bestScore);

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
  bestScoreRef.current = bestScore;

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const syncHudFromWorld = useCallback((w: WorldState) => {
    const roundedScore = Math.round(w.score);
    const roundedTime = Math.ceil(w.timeLeft);
    const starActive = w.player.starTimer > 0;
    const sc = w.starCoinsCollected;
    setHud((prev) => {
      if (
        prev.score === roundedScore &&
        prev.coins === w.coinCount &&
        prev.lives === w.lives &&
        prev.worldCode === w.level.code &&
        prev.timeLeft === roundedTime &&
        prev.form === w.player.form &&
        prev.starActive === starActive &&
        prev.starCoins[0] === sc[0] &&
        prev.starCoins[1] === sc[1] &&
        prev.starCoins[2] === sc[2]
      ) {
        return prev;
      }
      return {
        score: roundedScore,
        coins: w.coinCount,
        lives: w.lives,
        worldCode: w.level.code,
        timeLeft: roundedTime,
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

  const saveProgress = useCallback((world: WorldState) => {
    if (world.score > bestScoreRef.current) {
      bestScoreRef.current = world.score;
      setBestScore(world.score);
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(world.score));
      } catch {
        // ignore
      }
    }

    if (world.stageClear) {
      setSavedStarCoins((prev) => {
        const existing = prev[world.level.code] ?? [false, false, false];
        const merged: [boolean, boolean, boolean] = [
          existing[0] || world.starCoinsCollected[0],
          existing[1] || world.starCoinsCollected[1],
          existing[2] || world.starCoinsCollected[2],
        ];
        const updated = { ...prev, [world.level.code]: merged };
        try {
          localStorage.setItem(STAR_COINS_KEY, JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
    }
  }, []);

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
      const nextWorld = createWorldState(levelIdx, carry);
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
    launchLevel(selectedLevel);
  }, [launchLevel, selectedLevel]);

  const restartCurrentLevel = useCallback(() => {
    marioAudio.play('coin');
    launchLevel(levelIdxRef.current);
  }, [launchLevel]);

  const advanceToNextLevel = useCallback(() => {
    const nextIdx = levelIdxRef.current + 1;
    const prev = worldRef.current;
    if (nextIdx < LEVEL_DEFINITIONS.length) {
      launchLevel(nextIdx, {
        score: prev.score,
        coinCount: prev.coinCount,
        lives: prev.lives,
        form: prev.player.form,
      });
    } else {
      launchLevel(0);
    }
  }, [launchLevel]);

  const returnToTitle = useCallback(() => {
    clearInputs();
    worldRef.current = createWorldState(selectedLevel);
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
  }, [clearInputs, restartCurrentLevel, startFromTitle, toggleMute, togglePause]);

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
        world.cameraX = ((world.worldClock * 36) % Math.max(1, maxCam * 0.6));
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
          saveProgress(world);
          syncHudFromWorld(world);
          const hasNext = levelIdxRef.current + 1 < LEVEL_DEFINITIONS.length;
          setEndSummary({
            outcome: world.gameOver
              ? 'game_over'
              : hasNext
                ? 'stage_clear'
                : 'campaign_win',
            worldCode: world.level.code,
            worldName: world.level.name,
            score: world.score,
            coins: world.coinCount,
            starCoins: [...world.starCoinsCollected] as [boolean, boolean, boolean],
            bestScore: Math.max(bestScoreRef.current, world.score),
            hasNextLevel: hasNext,
          });
          document.body.dataset.state = 'gameover';
          phaseRef.current = 'gameover';
          setPhase('gameover');
        } else if (now - lastHudSync > 90) {
          lastHudSync = now;
          syncHudFromWorld(world);
        }
      }

      renderWorld(ctx, world, canvasCssWidth, canvasCssHeight);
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
          onSelectLevel={(idx) => {
            setSelectedLevel(idx);
            worldRef.current = createWorldState(idx);
          }}
          bestScore={bestScore}
          savedStarCoins={savedStarCoins}
          onStart={startFromTitle}
        />
      )}

      {phase !== 'title' && (
        <MarioHud
          hud={hud}
          muted={muted}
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
