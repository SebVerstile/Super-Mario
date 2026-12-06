import { LEVEL_ROWS, TILE_SIZE, type TileKind, type WorldTheme } from './levels';
import {
  sampleGhostAtTime,
  SMALL_HEIGHT,
  SUPER_HEIGHT,
  type EnemyState,
  type PlayerState,
  type PowerupItem,
  type WorldState,
} from './physics';

interface ThemePalette {
  skyTop: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  soil: string;
  soilAccent: string;
  topCap: string;
  brick: string;
  brickMortar: string;
}

const PALETTES: Record<WorldTheme, ThemePalette> = {
  meadow: {
    skyTop: '#2563EB',
    skyBottom: '#93C5FD',
    hillFar: '#34D399',
    hillNear: '#16A34A',
    soil: '#B45309',
    soilAccent: '#92400E',
    topCap: '#22C55E',
    brick: '#C2410C',
    brickMortar: '#7C2D12',
  },
  cavern: {
    skyTop: '#0F172A',
    skyBottom: '#1E293B',
    hillFar: '#1E293B',
    hillNear: '#334155',
    soil: '#334155',
    soilAccent: '#1E293B',
    topCap: '#0EA5E9',
    brick: '#475569',
    brickMortar: '#1E293B',
  },
  sky: {
    skyTop: '#0284C7',
    skyBottom: '#E0F2FE',
    hillFar: '#BAE6FD',
    hillNear: '#F1F5F9',
    soil: '#64748B',
    soilAccent: '#475569',
    topCap: '#F59E0B',
    brick: '#D97706',
    brickMortar: '#78350F',
  },
  sunset: {
    skyTop: '#4C1D95',
    skyBottom: '#FB923C',
    hillFar: '#7C3AED',
    hillNear: '#4338CA',
    soil: '#7C2D12',
    soilAccent: '#431407',
    topCap: '#F59E0B',
    brick: '#EA580C',
    brickMortar: '#431407',
  },
  fortress: {
    skyTop: '#18181B',
    skyBottom: '#7F1D1D',
    hillFar: '#3F3F46',
    hillNear: '#27272A',
    soil: '#27272A',
    soilAccent: '#18181B',
    topCap: '#EF4444',
    brick: '#52525B',
    brickMortar: '#18181B',
  },
};

export function computeViewportScale(canvasWidth: number, canvasHeight: number): {
  scale: number;
  offsetY: number;
  logicalWidth: number;
} {
  const worldHeight = LEVEL_ROWS * TILE_SIZE;
  const scale = Math.min(canvasHeight / worldHeight, canvasWidth / 448);
  const clampedScale = Math.max(0.5, scale);
  const offsetY = Math.max(0, (canvasHeight - worldHeight * clampedScale) * 0.62);
  const logicalWidth = canvasWidth / clampedScale;
  return { scale: clampedScale, offsetY, logicalWidth };
}

type StaticSpriteKey =
  | 'ground_plain'
  | 'ground_grass'
  | 'brick'
  | 'question'
  | 'pow'
  | 'used'
  | 'stone'
  | 'bridge'
  | 'pipe_tl'
  | 'pipe_tr'
  | 'pipe_bl'
  | 'pipe_br'
  | 'boost'
  | 'spring';

const spriteCache = new Map<string, HTMLCanvasElement>();

function getTileSprite(theme: WorldTheme, key: StaticSpriteKey): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cacheKey = `${theme}:${key}`;
  const existing = spriteCache.get(cacheKey);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = TILE_SIZE;
  canvas.height = TILE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const pal = PALETTES[theme];

  switch (key) {
    case 'ground_plain':
    case 'ground_grass': {
      ctx.fillStyle = pal.soil;
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = pal.soilAccent;
      ctx.fillRect(4, 10, 6, 5);
      ctx.fillRect(18, 20, 7, 5);
      if (key === 'ground_grass') {
        ctx.fillStyle = pal.topCap;
        ctx.fillRect(0, 0, TILE_SIZE, 6);
      }
      break;
    }
    case 'brick': {
      ctx.fillStyle = pal.brick;
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = pal.brickMortar;
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(TILE_SIZE, 16);
      ctx.moveTo(16, 0);
      ctx.lineTo(16, 16);
      ctx.moveTo(8, 16);
      ctx.lineTo(8, TILE_SIZE);
      ctx.moveTo(24, 16);
      ctx.lineTo(24, TILE_SIZE);
      ctx.stroke();
      break;
    }
    case 'question': {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(4, 4, 3, 3);
      ctx.fillRect(25, 4, 3, 3);
      ctx.fillRect(4, 25, 3, 3);
      ctx.fillRect(25, 25, 3, 3);
      ctx.fillRect(11, 7, 10, 3);
      ctx.fillRect(18, 10, 3, 5);
      ctx.fillRect(14, 14, 6, 3);
      ctx.fillRect(14, 17, 3, 3);
      ctx.fillRect(14, 22, 3, 3);
      break;
    }
    case 'pow': {
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = '#0C4A6E';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(3, 3, TILE_SIZE - 6, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('POW', TILE_SIZE / 2, TILE_SIZE / 2 + 2);
      break;
    }
    case 'used': {
      ctx.fillStyle = '#78716C';
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
      break;
    }
    case 'stone': {
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(4, 4, TILE_SIZE - 8, 4);
      break;
    }
    case 'bridge': {
      ctx.fillStyle = '#B45309';
      ctx.fillRect(0, 0, TILE_SIZE, 14);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(0, 0, TILE_SIZE, 4);
      ctx.fillStyle = '#451A03';
      ctx.fillRect(4, 6, 4, 4);
      ctx.fillRect(24, 6, 4, 4);
      break;
    }
    case 'pipe_tl':
    case 'pipe_tr': {
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(key === 'pipe_tl' ? 5 : 2, 2, 7, TILE_SIZE - 4);
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);
      break;
    }
    case 'pipe_bl':
    case 'pipe_br': {
      const inset = key === 'pipe_bl' ? 3 : 0;
      const w = TILE_SIZE - 3;
      ctx.fillStyle = '#15803D';
      ctx.fillRect(inset, 0, w, TILE_SIZE);
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(inset + 4, 0, 6, TILE_SIZE);
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = 2;
      ctx.strokeRect(inset, 0, w, TILE_SIZE);
      break;
    }
    case 'boost': {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, TILE_SIZE - 10, TILE_SIZE, 10);
      ctx.fillStyle = '#06B6D4';
      ctx.fillRect(1, TILE_SIZE - 9, TILE_SIZE - 2, 3);
      ctx.fillStyle = '#FACC15';
      // Dual speed chevrons
      for (const ox of [5, 16]) {
        ctx.beginPath();
        ctx.moveTo(ox, TILE_SIZE - 16);
        ctx.lineTo(ox + 6, TILE_SIZE - 11);
        ctx.lineTo(ox, TILE_SIZE - 6);
        ctx.lineTo(ox + 4, TILE_SIZE - 6);
        ctx.lineTo(ox + 10, TILE_SIZE - 11);
        ctx.lineTo(ox + 4, TILE_SIZE - 16);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'spring': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(4, TILE_SIZE - 5, TILE_SIZE - 8, 5);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(9, TILE_SIZE - 13, 4, 8);
      ctx.fillRect(TILE_SIZE - 13, TILE_SIZE - 13, 4, 8);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(2, TILE_SIZE - 19, TILE_SIZE - 4, 7);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(4, TILE_SIZE - 19, TILE_SIZE - 8, 2.5);
      break;
    }
  }

  spriteCache.set(cacheKey, canvas);
  return canvas;
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(x, y, 16 * scale, 0, Math.PI * 2);
  ctx.arc(x + 18 * scale, y - 6 * scale, 20 * scale, 0, Math.PI * 2);
  ctx.arc(x + 38 * scale, y, 15 * scale, 0, Math.PI * 2);
  ctx.rect(x, y, 38 * scale, 15 * scale);
  ctx.fill();
}

let cachedGradTheme: WorldTheme | null = null;
let cachedGradHeight = 0;
let cachedSkyGrad: CanvasGradient | null = null;

function drawBackground(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  canvasWidth: number,
  canvasHeight: number,
  scale: number,
  offsetY: number,
): void {
  const pal = PALETTES[world.level.theme];
  if (!cachedSkyGrad || cachedGradTheme !== world.level.theme || cachedGradHeight !== canvasHeight) {
    const grad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(1, pal.skyBottom);
    cachedSkyGrad = grad;
    cachedGradTheme = world.level.theme;
    cachedGradHeight = canvasHeight;
  }
  ctx.fillStyle = cachedSkyGrad;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  const worldBottomPx = offsetY + LEVEL_ROWS * TILE_SIZE * scale;
  if (worldBottomPx < canvasHeight) {
    ctx.fillStyle = pal.soilAccent;
    ctx.fillRect(0, worldBottomPx, canvasWidth, canvasHeight - worldBottomPx);
  }

  ctx.save();
  ctx.translate(0, offsetY);
  ctx.scale(scale, scale);

  const logicalW = canvasWidth / scale;
  const worldH = LEVEL_ROWS * TILE_SIZE;

  if (world.level.theme === 'cavern') {
    ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
    for (let i = 0; i < 10; i++) {
      const px = ((i * 220 - world.cameraX * 0.28) % (logicalW + 240)) - 40;
      const drawX = px < -40 ? px + logicalW + 240 : px;
      ctx.fillRect(drawX, 40, 26, worldH - 40);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.fillRect(drawX + 6, 68 + (i % 3) * 30, 8, 22);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
    }
  } else if (world.level.theme === 'fortress') {
    // Ember glow pillars and floating sparks
    for (let i = 0; i < 10; i++) {
      const px = ((i * 240 - world.cameraX * 0.28) % (logicalW + 260)) - 40;
      const drawX = px < -40 ? px + logicalW + 260 : px;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
      ctx.fillRect(drawX, 0, 28, worldH);
      ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
      const sparkY = worldH - 40 - ((world.worldClock * 42 + i * 73) % 280);
      ctx.fillRect(drawX + 10, sparkY, 4, 4);
    }
  } else {
    for (let i = 0; i < 8; i++) {
      const cx = ((i * 290 - world.cameraX * 0.25) % (logicalW + 320)) - 80;
      const drawX = cx < -80 ? cx + logicalW + 320 : cx;
      const cy = 54 + (i % 3) * 42;
      drawCloud(ctx, drawX, cy, i % 2 === 0 ? 1.0 : 0.78);
    }
  }

  ctx.fillStyle = pal.hillFar;
  for (let i = -1; i < Math.ceil(logicalW / 240) + 2; i++) {
    const hx = i * 240 - ((world.cameraX * 0.35) % 240);
    ctx.beginPath();
    ctx.arc(hx + 120, worldH - 64, 110, Math.PI, 0);
    ctx.fill();
  }

  ctx.fillStyle = pal.hillNear;
  for (let i = -1; i < Math.ceil(logicalW / 180) + 2; i++) {
    const hx = i * 180 - ((world.cameraX * 0.52) % 180);
    ctx.beginPath();
    ctx.arc(hx + 90, worldH - 64, 72, Math.PI, 0);
    ctx.fill();
  }

  ctx.restore();
}

function drawGhostPlayer(ctx: CanvasRenderingContext2D, world: WorldState): void {
  const ghost = sampleGhostAtTime(world.pbGhost, world.runTime);
  if (!ghost) return;

  const h = ghost.crouching || ghost.form === 'small' ? SMALL_HEIGHT : SUPER_HEIGHT;
  const cx = ghost.x + 11;
  const bottomY = ghost.y + h;

  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.translate(cx, bottomY);
  ctx.scale(ghost.facing, 1);

  if (ghost.bellySliding) {
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-14, -14, 28, 12);
    ctx.fillRect(8, -16, 10, 10);
  } else {
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(-9, -h + 10, 18, h - 10);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(-7, -h, 14, 12);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-8, -h - 3, 16, 5);
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.78;
  ctx.font = 'bold 10px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#38BDF8';
  ctx.fillText('PB', cx, ghost.y - 6);
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: PlayerState, clock: number): void {
  if (p.invulnTimer > 0 && Math.floor(clock * 16) % 2 === 0) {
    return;
  }

  // Speedrunner dash aura / streak when boosting or sprinting at max pace
  if (p.boostTimer > 0 || Math.abs(p.vx) >= 310) {
    ctx.save();
    ctx.fillStyle = p.boostTimer > 0 ? 'rgba(56, 189, 248, 0.55)' : 'rgba(255, 255, 255, 0.35)';
    const dir = p.vx >= 0 ? -1 : 1;
    const baseX = p.x + (dir === -1 ? -6 : p.width + 6);
    ctx.fillRect(baseX + dir * 10, p.y + 6, 10, 3);
    ctx.fillRect(baseX + dir * 18, p.y + 16, 14, 3);
    ctx.fillRect(baseX + dir * 8, p.y + p.height - 8, 9, 3);
    ctx.restore();
  }

  const cx = p.x + p.width / 2;
  const bottomY = p.y + p.height;
  const spinScale = p.spinTimer > 0 ? Math.cos(p.spinTimer * 36) : 1;

  ctx.save();
  ctx.translate(cx, bottomY);
  if (p.bellySliding) {
    ctx.scale(p.facing, 1);
    // Horizontal belly-slide penguin pose
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(-14, -14, 28, 12);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-10, -6, 20, 6);
    ctx.fillStyle = '#FDBA74';
    ctx.fillRect(8, -16, 10, 10);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(16, -12, 5, 4);
    ctx.restore();
    return;
  }

  ctx.scale(p.facing * p.squashX * (Math.abs(spinScale) < 0.25 ? 0.25 * Math.sign(spinScale || 1) : spinScale), p.squashY);

  const isTall = p.form !== 'small' && !p.crouching;
  const rainbow = p.starTimer > 0;
  const starHue = Math.floor(clock * 480) % 360;

  let capColor = '#DC2626';
  let overallColor = '#1D4ED8';
  let shirtColor = '#EF4444';

  if (rainbow) {
    capColor = `hsl(${starHue}, 90%, 55%)`;
    overallColor = `hsl(${(starHue + 140) % 360}, 90%, 45%)`;
  } else if (p.form === 'fire') {
    capColor = '#F8FAFC';
    overallColor = '#DC2626';
    shirtColor = '#DC2626';
  } else if (p.form === 'propeller') {
    capColor = '#F97316';
    overallColor = '#EA580C';
    shirtColor = '#FDBA74';
  } else if (p.form === 'ice') {
    capColor = '#38BDF8';
    overallColor = '#0284C7';
    shirtColor = '#BAE6FD';
  } else if (p.form === 'penguin') {
    capColor = '#1D4ED8';
    overallColor = '#1E40AF';
    shirtColor = '#F8FAFC';
  }

  const w = p.width;
  const stride = p.onGround && Math.abs(p.vx) > 15 ? Math.sin(p.animDist * 0.22) * 4 : 0;

  // Ground pound downward streak
  if (p.groundPounding) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(-w * 0.35, -p.height - 16, w * 0.7, 14);
  }

  ctx.fillStyle = p.form === 'penguin' ? '#F59E0B' : '#451A03';
  ctx.fillRect(-w * 0.42 + stride, -6, 9, 6);
  ctx.fillRect(w * 0.04 - stride, -6, 9, 6);

  ctx.fillStyle = overallColor;
  const torsoH = isTall ? 18 : 11;
  ctx.fillRect(-w * 0.42, -6 - torsoH, w * 0.84, torsoH);

  // Penguin white belly
  if (p.form === 'penguin') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-w * 0.28, -6 - torsoH + 2, w * 0.56, torsoH - 4);
  }

  ctx.fillStyle = shirtColor;
  ctx.fillRect(-w * 0.48, -6 - torsoH, 4, torsoH - 2);
  ctx.fillRect(w * 0.3, -6 - torsoH, 4, torsoH - 2);

  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-5, -6 - torsoH + 3, 3, 3);
  ctx.fillRect(2, -6 - torsoH + 3, 3, 3);

  const headSize = isTall ? 16 : 13;
  const headY = -6 - torsoH - headSize + 2;
  ctx.fillStyle = '#FDBA74';
  ctx.fillRect(-headSize * 0.45, headY, headSize * 0.9, headSize);

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(2, headY + 4, 2.5, 3.5);
  ctx.fillStyle = '#451A03';
  ctx.fillRect(0, headY + headSize - 4, 7, 2.5);

  // Helmet / Cap
  ctx.fillStyle = capColor;
  ctx.fillRect(-headSize * 0.5, headY - 4, headSize, 6);
  ctx.fillRect(0, headY, headSize * 0.68, 3);

  // Spinning Propeller Rotor on Propeller Suit
  if (p.form === 'propeller') {
    const bladeW = 4 + Math.abs(Math.sin(clock * (p.propellerTimer > 0 ? 48 : 14))) * 16;
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-1.5, headY - 9, 3, 5);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-bladeW / 2, headY - 11, bladeW, 3);
  }

  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyState, clock: number): void {
  if (!e.alive) return;

  ctx.save();
  if (e.squishedTimer > 0) {
    ctx.fillStyle = '#78350F';
    ctx.fillRect(e.x, e.y + e.height - 9, e.width, 9);
    ctx.restore();
    return;
  }

  const walkFrame = Math.sin(clock * 12 + e.id) > 0 ? 1 : -1;

  if (e.kind === 'shroom') {
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.arc(e.x + e.width / 2, e.y + 11, e.width * 0.5, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(e.x + 1, e.y + 10, e.width - 2, 5);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(e.x + 5, e.y + 15, e.width - 10, 8);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(e.x + 7, e.y + 10, 3, 4);
    ctx.fillRect(e.x + e.width - 10, e.y + 10, 3, 4);
    ctx.fillStyle = '#451A03';
    ctx.fillRect(e.x + 3 + walkFrame * 2, e.y + e.height - 4, 7, 4);
    ctx.fillRect(e.x + e.width - 10 - walkFrame * 2, e.y + e.height - 4, 7, 4);
  } else if (e.kind === 'trooper') {
    if (e.shellState === 'walk') {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(e.vx < 0 ? e.x + 1 : e.x + e.width - 11, e.y + 2, 10, 12);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(e.vx < 0 ? e.x + 3 : e.x + e.width - 6, e.y + 5, 2.5, 3);
      ctx.fillStyle = '#16A34A';
      ctx.beginPath();
      ctx.arc(e.x + e.width / 2, e.y + 21, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(e.x + 4, e.y + 21, e.width - 8, 6);
      ctx.fillStyle = '#CA8A04';
      ctx.fillRect(e.x + 4 + walkFrame * 2, e.y + e.height - 5, 7, 5);
      ctx.fillRect(e.x + e.width - 11 - walkFrame * 2, e.y + e.height - 5, 7, 5);
    } else {
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.arc(e.x + e.width / 2, e.y + e.height - 4, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(e.x + 2, e.y + e.height - 6, e.width - 4, 6);
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(e.x + 2, e.y + e.height - 6, e.width - 4, 6);
    }
  } else if (e.kind === 'spiky') {
    ctx.fillStyle = '#7E22CE';
    ctx.beginPath();
    ctx.arc(e.x + e.width / 2, e.y + e.height - 5, e.width * 0.48, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    for (let i = 0; i < 3; i++) {
      const sx = e.x + 5 + i * 7;
      ctx.beginPath();
      ctx.moveTo(sx, e.y + 10);
      ctx.lineTo(sx + 3.5, e.y);
      ctx.lineTo(sx + 7, e.y + 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(e.x + 4, e.y + e.height - 6, e.width - 8, 4);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(e.x + 5 + walkFrame * 2, e.y + e.height - 3, 6, 3);
    ctx.fillRect(e.x + e.width - 11 - walkFrame * 2, e.y + e.height - 3, 6, 3);
  } else if (e.kind === 'snapper') {
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(e.x + e.width / 2 - 3, e.y + 14, 6, 20);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(e.x + e.width / 2, e.y + 11, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(e.x + 6, e.y + 5, 3, 3);
    ctx.fillRect(e.x + 15, e.y + 7, 3, 3);
    const bite = Math.sin(clock * 10) > 0 ? 3 : 1;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(e.x + 4, e.y + 10 - bite, e.width - 8, bite * 2);
  }

  // Translucent Ice Cube overlay when frozen!
  if (e.frozenTimer > 0) {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.fillRect(e.x - 2, e.y - 2, e.width + 4, e.height + 4);
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2;
    ctx.strokeRect(e.x - 2, e.y - 2, e.width + 4, e.height + 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillRect(e.x + 2, e.y + 2, 6, e.height - 4);
  }

  ctx.restore();
}

function drawPowerup(ctx: CanvasRenderingContext2D, item: PowerupItem, clock: number): void {
  if (!item.alive) return;
  const { x, y, width: w, height: h, kind } = item;

  if (kind === 'mushroom' || kind === 'propeller') {
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(x + 5, y + 12, w - 10, h - 12);
    ctx.fillStyle = kind === 'propeller' ? '#F97316' : '#DC2626';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 12, w / 2, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x + 8, y + 7, 3, 0, Math.PI * 2);
    ctx.arc(x + 16, y + 7, 3, 0, Math.PI * 2);
    ctx.fill();
    if (kind === 'propeller') {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(x + 4, y - 3, w - 8, 3);
    }
  } else if (kind === 'flower' || kind === 'ice') {
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(x + 10, y + 13, 4, 11);
    ctx.fillStyle = kind === 'ice' ? '#38BDF8' : '#EA580C';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 9, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = kind === 'ice' ? '#E0F2FE' : '#FDE047';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 9, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'penguin') {
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(x + 3, y + 2, w - 6, h - 4);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(x + 7, y + 10, w - 14, h - 12);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(x + 9, y + 7, 6, 3);
  } else {
    const pulse = 1 + Math.sin(clock * 14) * 0.1;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const a2 = a1 + Math.PI / 5;
      ctx.lineTo(Math.cos(a1) * 11, Math.sin(a1) * 11);
      ctx.lineTo(Math.cos(a2) * 5, Math.sin(a2) * 5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function tileToSpriteKey(tile: TileKind, aboveEmpty: boolean): StaticSpriteKey | null {
  switch (tile) {
    case 'ground':
      return aboveEmpty ? 'ground_grass' : 'ground_plain';
    case 'brick':
      return 'brick';
    case 'question_coin':
    case 'question_power':
    case 'question_propeller':
    case 'question_ice':
    case 'question_penguin':
    case 'question_star':
      return 'question';
    case 'pow':
      return 'pow';
    case 'used':
      return 'used';
    case 'stone':
      return 'stone';
    case 'bridge':
      return 'bridge';
    case 'pipe_tl':
      return 'pipe_tl';
    case 'pipe_tr':
      return 'pipe_tr';
    case 'pipe_bl':
      return 'pipe_bl';
    case 'pipe_br':
      return 'pipe_br';
    case 'boost':
      return 'boost';
    case 'spring':
      return 'spring';
    default:
      return null;
  }
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  canvasWidth: number,
  canvasHeight: number,
  showGhost = true,
): void {
  const { scale, offsetY, logicalWidth } = computeViewportScale(canvasWidth, canvasHeight);

  drawBackground(ctx, world, canvasWidth, canvasHeight, scale, offsetY);

  ctx.save();
  ctx.translate(0, offsetY);
  ctx.scale(scale, scale);

  const shakeMag = world.shakeTrauma * world.shakeTrauma * 9;
  const shakeX = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
  const shakeY = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
  ctx.translate(-world.cameraX + shakeX, shakeY);

  const startCol = Math.max(0, Math.floor(world.cameraX / TILE_SIZE) - 1);
  const endCol = Math.min(world.level.cols - 1, Math.ceil((world.cameraX + logicalWidth) / TILE_SIZE) + 1);

  for (const enemy of world.enemies) {
    if (enemy.kind === 'snapper') {
      drawEnemy(ctx, enemy, world.worldClock);
    }
  }

  for (let r = 0; r < world.level.rows; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const tile = world.level.tiles[r][c];
      if (tile === 'empty') continue;

      const bounce = world.bounces.find((b) => b.col === c && b.row === r);
      const bounceY = bounce ? -Math.sin((bounce.timer / 0.16) * Math.PI) * 7 : 0;
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE + bounceY;

      const above = r > 0 ? world.level.tiles[r - 1][c] : 'empty';
      const showTopCap =
        above === 'empty' || above === 'boost' || above === 'spring' || above === 'flagpole';
      const spriteKey = tileToSpriteKey(tile, showTopCap);
      if (spriteKey) {
        const sprite = getTileSprite(world.level.theme, spriteKey);
        if (sprite) {
          ctx.drawImage(sprite, x, y);
        }
      } else if (tile === 'flagpole') {
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(x + 14, y, 4, TILE_SIZE);
      } else if (tile === 'flagtop') {
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(x + 14, y + 10, 4, TILE_SIZE - 10);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(x + 16, y + 8, 7, 0, Math.PI * 2);
        ctx.fill();
        const flagY = world.player.reachedFlag
          ? Math.min((LEVEL_ROWS - 4) * TILE_SIZE, y + 14 + world.player.flagSlideTimer * 360)
          : y + 14;
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.moveTo(x + 14, flagY);
        ctx.lineTo(x - 12, flagY + 10);
        ctx.lineTo(x + 14, flagY + 20);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Checkpoint flag
  const cpX = world.level.checkpointCol * TILE_SIZE + 14;
  const cpBaseY = (LEVEL_ROWS - 3) * TILE_SIZE;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(cpX, cpBaseY - 46, 3, 46);
  ctx.fillStyle = world.checkpointReached ? '#22C55E' : '#EF4444';
  ctx.beginPath();
  ctx.moveTo(cpX + 3, cpBaseY - 44);
  ctx.lineTo(cpX + 26, cpBaseY - 36);
  ctx.lineTo(cpX + 3, cpBaseY - 28);
  ctx.closePath();
  ctx.fill();

  // Castle
  const castleX = world.level.castleCol * TILE_SIZE;
  const castleY = (LEVEL_ROWS - 3) * TILE_SIZE - 84;
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(castleX, castleY + 24, 96, 60);
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(castleX + 18, castleY, 60, 30);
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(castleX + i * 26, castleY + 14, 14, 12);
  }
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(castleX + 48, castleY + 66, 16, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(castleX + 32, castleY + 66, 32, 18);

  // Moving platforms
  for (const mp of world.movingPlatforms) {
    ctx.fillStyle = '#D97706';
    ctx.fillRect(mp.x, mp.y, mp.width, mp.height);
    ctx.fillStyle = '#FCD34D';
    ctx.fillRect(mp.x, mp.y, mp.width, 4);
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mp.x, mp.y, mp.width, mp.height);
  }

  // Regular Coins
  const coinPulse = 0.65 + Math.abs(Math.sin(world.worldClock * 5)) * 0.35;
  for (const coin of world.coins) {
    if (coin.collected) continue;
    const bob = Math.sin(world.worldClock * 4 + coin.id) * 2.5;
    ctx.save();
    ctx.translate(coin.x, coin.y + bob);
    ctx.scale(coinPulse, 1);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#A16207';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(-1.5, -6, 3, 12);
    ctx.restore();
  }

  // Giant Star Coins
  const starPulse = 0.72 + Math.abs(Math.sin(world.worldClock * 3.5)) * 0.28;
  for (const sc of world.starCoins) {
    if (sc.collected) continue;
    const bob = Math.sin(world.worldClock * 3 + sc.index) * 3;
    ctx.save();
    ctx.translate(sc.x, sc.y + bob);
    ctx.scale(starPulse, 1);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const a2 = a1 + Math.PI / 5;
      ctx.lineTo(Math.cos(a1) * 8, Math.sin(a1) * 8);
      ctx.lineTo(Math.cos(a2) * 3.5, Math.sin(a2) * 3.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const item of world.powerups) {
    drawPowerup(ctx, item, world.worldClock);
  }

  for (const enemy of world.enemies) {
    if (enemy.kind !== 'snapper') {
      drawEnemy(ctx, enemy, world.worldClock);
    }
  }

  for (const pr of world.projectiles) {
    if (!pr.alive) continue;
    ctx.fillStyle = pr.kind === 'fireball' ? '#F97316' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(pr.x + 5, pr.y + 5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pr.kind === 'fireball' ? '#FEF08A' : '#E0F2FE';
    ctx.beginPath();
    ctx.arc(pr.x + 5, pr.y + 5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (showGhost) {
    drawGhostPlayer(ctx, world);
  }
  drawPlayer(ctx, world.player, world.worldClock);

  for (const pt of world.particles) {
    if (!pt.active) continue;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  if (world.popups.length > 0) {
    ctx.font = 'bold 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (const pop of world.popups) {
      ctx.fillStyle = '#0F172A';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(pop.text, pop.x, pop.y);
    }
  }

  ctx.restore();
}
