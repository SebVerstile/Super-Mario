import {
  LEVEL_ROWS,
  TILE_SIZE,
  parseLevel,
  type EnemyKind,
  type ParTimes,
  type ParsedLevel,
  type TileKind,
} from './levels';
import type { MarioSfx } from '../utils/marioAudio';

export type PlayerForm = 'small' | 'super' | 'fire' | 'propeller' | 'ice' | 'penguin';

export interface InputState {
  left: boolean;
  right: boolean;
  down: boolean;
  sprint: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  fireJustPressed: boolean;
  spinJustPressed: boolean;
  downJustPressed: boolean;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpStreak: number;
  tripleJumpWindow: number;
  wallSlideDir: -1 | 0 | 1;
  spinTimer: number;
  airSpinUsed: boolean;
  propellerTimer: number;
  propellerUsed: boolean;
  groundPounding: boolean;
  groundPoundStallTimer: number;
  crouching: boolean;
  bellySliding: boolean;
  carryingEnemyId: number | null;
  form: PlayerForm;
  invulnTimer: number;
  starTimer: number;
  fireCooldown: number;
  animDist: number;
  squashX: number;
  squashY: number;
  boostTimer: number;
  springCooldown: number;
  reachedFlag: boolean;
  flagSlideTimer: number;
}

export interface EnemyState {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  alive: boolean;
  squishedTimer: number;
  frozenTimer: number;
  slidingIce: boolean;
  shellState: 'walk' | 'shell_idle' | 'shell_slide';
  anchorY: number;
  phaseTimer: number;
  onGround: boolean;
}

export interface CollectibleCoin {
  id: number;
  x: number;
  y: number;
  collected: boolean;
}

export interface StarCoinEntity {
  index: 0 | 1 | 2;
  x: number;
  y: number;
  collected: boolean;
}

export interface PowerupItem {
  id: number;
  kind: 'mushroom' | 'flower' | 'propeller' | 'ice' | 'penguin' | 'star';
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  emergingTimer: number;
  alive: boolean;
}

export interface Projectile {
  id: number;
  kind: 'fireball' | 'iceball';
  x: number;
  y: number;
  vx: number;
  vy: number;
  bounces: number;
  alive: boolean;
}

export interface MovingPlatformRuntime {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  width: number;
  height: number;
  rangeX: number;
  rangeY: number;
  speed: number;
  phase: number;
}

export interface BlockBounce {
  col: number;
  row: number;
  timer: number;
}

export interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  timer: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export type SpeedrunMedal = 'gold' | 'silver' | 'bronze' | 'none';

export interface GhostSample {
  t: number;
  x: number;
  y: number;
  facing: 1 | -1;
  form: PlayerForm;
  crouching: boolean;
  bellySliding: boolean;
  spinning: boolean;
}

export interface WorldState {
  level: ParsedLevel;
  player: PlayerState;
  enemies: EnemyState[];
  coins: CollectibleCoin[];
  starCoins: StarCoinEntity[];
  starCoinsCollected: [boolean, boolean, boolean];
  powerups: PowerupItem[];
  projectiles: Projectile[];
  movingPlatforms: MovingPlatformRuntime[];
  bounces: BlockBounce[];
  popups: FloatingPopup[];
  particles: Particle[];
  particleCursor: number;
  nextEntityId: number;
  score: number;
  coinCount: number;
  lives: number;
  timeLeft: number;
  runTime: number;
  checkpointTime: number | null;
  pbTimeSeconds: number | null;
  pbGhost: GhostSample[] | null;
  ghostRecording: GhostSample[];
  ghostSampleTimer: number;
  worldClock: number;
  hitstopTimer: number;
  shakeTrauma: number;
  cameraX: number;
  checkpointReached: boolean;
  stageClear: boolean;
  gameOver: boolean;
}

export const GRAVITY = 1750;
export const JUMP_VELOCITY = -635;
export const DOUBLE_JUMP_VELOCITY = -685;
export const TRIPLE_JUMP_VELOCITY = -765;
export const WALK_SPEED = 215;
export const SPRINT_SPEED = 315;
export const BOOST_SPEED = 465;
export const PLAYER_WIDTH = 22;
export const SMALL_HEIGHT = 28;
export const SUPER_HEIGHT = 44;

const PARTICLE_POOL_SIZE = 160;
const GHOST_SAMPLE_INTERVAL = 0.05;
const MAX_GHOST_SAMPLES = 3600;

export function formatSpeedrunTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const centis = Math.floor((safe * 100) % 100);
  if (mins > 0) {
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
  }
  return `${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}s`;
}

export function computeMedal(timeSeconds: number, parTimes: ParTimes): SpeedrunMedal {
  if (timeSeconds <= parTimes.gold) return 'gold';
  if (timeSeconds <= parTimes.silver) return 'silver';
  if (timeSeconds <= parTimes.bronze) return 'bronze';
  return 'none';
}

export function sampleGhostAtTime(ghost: GhostSample[] | null, t: number): GhostSample | null {
  if (!ghost || ghost.length === 0) return null;
  if (t <= ghost[0].t) return ghost[0];
  const last = ghost[ghost.length - 1];
  if (t >= last.t) return last;

  let lo = 0;
  let hi = ghost.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (ghost[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = ghost[lo];
  const b = ghost[hi];
  const span = Math.max(0.0001, b.t - a.t);
  const alpha = (t - a.t) / span;
  return {
    t,
    x: a.x + (b.x - a.x) * alpha,
    y: a.y + (b.y - a.y) * alpha,
    facing: alpha < 0.5 ? a.facing : b.facing,
    form: alpha < 0.5 ? a.form : b.form,
    crouching: alpha < 0.5 ? a.crouching : b.crouching,
    bellySliding: alpha < 0.5 ? a.bellySliding : b.bellySliding,
    spinning: alpha < 0.5 ? a.spinning : b.spinning,
  };
}

export function isSolidTile(tile: TileKind): boolean {
  return (
    tile === 'ground' ||
    tile === 'brick' ||
    tile === 'question_coin' ||
    tile === 'question_power' ||
    tile === 'question_propeller' ||
    tile === 'question_ice' ||
    tile === 'question_penguin' ||
    tile === 'question_star' ||
    tile === 'pow' ||
    tile === 'used' ||
    tile === 'stone' ||
    tile === 'pipe_tl' ||
    tile === 'pipe_tr' ||
    tile === 'pipe_bl' ||
    tile === 'pipe_br' ||
    tile === 'bridge'
  );
}

function createParticlePool(): Particle[] {
  return Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    color: '#FACC15',
    life: 0,
    maxLife: 0.4,
    gravity: 600,
  }));
}

export function spawnParticles(
  world: WorldState,
  x: number,
  y: number,
  count: number,
  color: string,
  speed = 160,
  gravity = 650,
  size = 5,
): void {
  for (let i = 0; i < count; i++) {
    const p = world.particles[world.particleCursor];
    world.particleCursor = (world.particleCursor + 1) % PARTICLE_POOL_SIZE;
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const mag = speed * (0.45 + Math.random() * 0.7);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(angle) * mag;
    p.vy = Math.sin(angle) * mag - speed * 0.35;
    p.size = size;
    p.color = color;
    p.maxLife = 0.28 + Math.random() * 0.24;
    p.life = p.maxLife;
    p.gravity = gravity;
  }
}

export function addPopup(world: WorldState, x: number, y: number, text: string): void {
  world.popups.push({ x, y, text, timer: 0.75 });
}

export function createWorldState(
  levelIndex: number,
  carry?: {
    score?: number;
    coinCount?: number;
    lives?: number;
    form?: PlayerForm;
    pbTimeSeconds?: number | null;
    pbGhost?: GhostSample[] | null;
  },
): WorldState {
  const level = parseLevel(levelIndex);
  const form = carry?.form ?? 'small';
  const height = form === 'small' ? SMALL_HEIGHT : SUPER_HEIGHT;
  const spawnX = level.spawnCol * TILE_SIZE + (TILE_SIZE - PLAYER_WIDTH) / 2;
  const spawnY = (level.spawnRow + 1) * TILE_SIZE - height;

  let nextId = 1;
  const enemies: EnemyState[] = level.enemies.map((e) => {
    const isSnapper = e.kind === 'snapper';
    const w = isSnapper ? 24 : 26;
    const h = isSnapper ? 30 : e.kind === 'trooper' ? 32 : 26;
    const baseX = isSnapper
      ? e.col * TILE_SIZE + TILE_SIZE - w / 2
      : e.col * TILE_SIZE + (TILE_SIZE - w) / 2;
    const baseY = (e.row + 1) * TILE_SIZE - h;
    return {
      id: nextId++,
      kind: e.kind,
      x: baseX,
      y: isSnapper ? baseY + 34 : baseY,
      vx: isSnapper ? 0 : e.kind === 'spiky' ? -85 : -68,
      vy: 0,
      width: w,
      height: h,
      alive: true,
      squishedTimer: 0,
      frozenTimer: 0,
      slidingIce: false,
      shellState: 'walk',
      anchorY: baseY,
      phaseTimer: Math.random() * 1.4,
      onGround: false,
    };
  });

  const coins: CollectibleCoin[] = level.coins.map((c) => ({
    id: nextId++,
    x: c.col * TILE_SIZE + TILE_SIZE / 2,
    y: c.row * TILE_SIZE + TILE_SIZE / 2,
    collected: false,
  }));

  const starCoins: StarCoinEntity[] = level.starCoins.map((sc) => ({
    index: sc.index,
    x: sc.col * TILE_SIZE + TILE_SIZE / 2,
    y: sc.row * TILE_SIZE + TILE_SIZE / 2,
    collected: false,
  }));

  const movingPlatforms: MovingPlatformRuntime[] = level.movingPlatforms.map((mp, idx) => ({
    baseX: mp.x,
    baseY: mp.y,
    x: mp.x,
    y: mp.y,
    prevX: mp.x,
    prevY: mp.y,
    width: mp.width,
    height: 14,
    rangeX: mp.rangeX,
    rangeY: mp.rangeY,
    speed: mp.speed,
    phase: idx * 0.9,
  }));

  return {
    level,
    player: {
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      width: PLAYER_WIDTH,
      height,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpStreak: 0,
      tripleJumpWindow: 0,
      wallSlideDir: 0,
      spinTimer: 0,
      airSpinUsed: false,
      propellerTimer: 0,
      propellerUsed: false,
      groundPounding: false,
      groundPoundStallTimer: 0,
      crouching: false,
      bellySliding: false,
      carryingEnemyId: null,
      form,
      invulnTimer: 0,
      starTimer: 0,
      fireCooldown: 0,
      animDist: 0,
      squashX: 1,
      squashY: 1,
      boostTimer: 0,
      springCooldown: 0,
      reachedFlag: false,
      flagSlideTimer: 0,
    },
    enemies,
    coins,
    starCoins,
    starCoinsCollected: [false, false, false],
    powerups: [],
    projectiles: [],
    movingPlatforms,
    bounces: [],
    popups: [],
    particles: createParticlePool(),
    particleCursor: 0,
    nextEntityId: nextId,
    score: carry?.score ?? 0,
    coinCount: carry?.coinCount ?? 0,
    lives: carry?.lives ?? 3,
    timeLeft: level.timeLimit,
    runTime: 0,
    checkpointTime: null,
    pbTimeSeconds: carry?.pbTimeSeconds ?? null,
    pbGhost: carry?.pbGhost ?? null,
    ghostRecording: [
      {
        t: 0,
        x: spawnX,
        y: spawnY,
        facing: 1,
        form,
        crouching: false,
        bellySliding: false,
        spinning: false,
      },
    ],
    ghostSampleTimer: 0,
    worldClock: 0,
    hitstopTimer: 0,
    shakeTrauma: 0,
    cameraX: 0,
    checkpointReached: false,
    stageClear: false,
    gameOver: false,
  };
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function getTileAt(level: ParsedLevel, col: number, row: number): TileKind {
  if (col < 0 || col >= level.cols) return 'stone';
  if (row < 0) return 'empty';
  if (row >= level.rows) return 'empty';
  return level.tiles[row][col];
}

function resolveAxisX(
  entity: { x: number; y: number; vx: number; width: number; height: number },
  level: ParsedLevel,
): -1 | 0 | 1 {
  let hitDir: -1 | 0 | 1 = 0;
  const topRow = Math.floor((entity.y + 2) / TILE_SIZE);
  const bottomRow = Math.floor((entity.y + entity.height - 2) / TILE_SIZE);

  if (entity.vx > 0) {
    const rightCol = Math.floor((entity.x + entity.width) / TILE_SIZE);
    for (let r = topRow; r <= bottomRow; r++) {
      if (isSolidTile(getTileAt(level, rightCol, r))) {
        entity.x = rightCol * TILE_SIZE - entity.width - 0.01;
        entity.vx = 0;
        hitDir = 1;
        break;
      }
    }
  } else if (entity.vx < 0) {
    const leftCol = Math.floor(entity.x / TILE_SIZE);
    for (let r = topRow; r <= bottomRow; r++) {
      if (isSolidTile(getTileAt(level, leftCol, r))) {
        entity.x = (leftCol + 1) * TILE_SIZE + 0.01;
        entity.vx = 0;
        hitDir = -1;
        break;
      }
    }
  }
  if (entity.x < 0) {
    entity.x = 0;
    entity.vx = 0;
    hitDir = -1;
  }
  const maxX = level.cols * TILE_SIZE - entity.width;
  if (entity.x > maxX) {
    entity.x = maxX;
    entity.vx = 0;
    hitDir = 1;
  }
  return hitDir;
}

function isTouchingWallSide(
  player: PlayerState,
  level: ParsedLevel,
  dir: -1 | 1,
): boolean {
  const probeX = dir === 1 ? player.x + player.width + 1.5 : player.x - 1.5;
  const col = Math.floor(probeX / TILE_SIZE);
  const topRow = Math.floor((player.y + 4) / TILE_SIZE);
  const bottomRow = Math.floor((player.y + player.height - 4) / TILE_SIZE);
  for (let r = topRow; r <= bottomRow; r++) {
    if (isSolidTile(getTileAt(level, col, r))) return true;
  }
  return false;
}

function awardCoin(world: WorldState, onSfx?: (sfx: MarioSfx) => void): void {
  world.coinCount += 1;
  world.score += 100;
  if (world.coinCount % 50 === 0) {
    world.lives += 1;
    onSfx?.('oneUp');
  } else {
    onSfx?.('coin');
  }
}

export function triggerPowBlock(
  world: WorldState,
  col: number,
  row: number,
  viewportWidth: number,
  onSfx?: (sfx: MarioSfx) => void,
): void {
  world.level.tiles[row][col] = 'empty';
  world.hitstopTimer = 0.06;
  world.shakeTrauma = 0.95;
  const cx = col * TILE_SIZE + TILE_SIZE / 2;
  const cy = row * TILE_SIZE + TILE_SIZE / 2;
  spawnParticles(world, cx, cy, 18, '#38BDF8', 240, 500, 6);
  addPopup(world, cx, cy - 12, 'POW!');
  onSfx?.('pow');

  for (const enemy of world.enemies) {
    if (!enemy.alive || enemy.squishedTimer > 0) continue;
    if (enemy.x >= world.cameraX - 40 && enemy.x <= world.cameraX + viewportWidth + 40) {
      enemy.alive = false;
      world.score += 200;
      addPopup(world, enemy.x + enemy.width / 2, enemy.y, '+200');
      spawnParticles(world, enemy.x + enemy.width / 2, enemy.y + 12, 8, '#38BDF8', 160);
    }
  }
}

function spawnBlockPowerup(
  world: WorldState,
  col: number,
  row: number,
  kind: PowerupItem['kind'],
  onSfx?: (sfx: MarioSfx) => void,
): void {
  world.level.tiles[row][col] = 'used';
  world.bounces.push({ col, row, timer: 0.16 });
  const stationary = kind === 'flower' || kind === 'ice';
  world.powerups.push({
    id: world.nextEntityId++,
    kind,
    x: col * TILE_SIZE + 4,
    y: row * TILE_SIZE - 4,
    vx: stationary ? 0 : kind === 'star' ? 115 : 92,
    vy: kind === 'star' ? -220 : 0,
    width: 24,
    height: 24,
    emergingTimer: 0.25,
    alive: true,
  });
  onSfx?.('bump');
}

function hitBlock(
  world: WorldState,
  col: number,
  row: number,
  fromAbove: boolean,
  viewportWidth: number,
  onSfx?: (sfx: MarioSfx) => void,
): void {
  const tile = getTileAt(world.level, col, row);
  const blockX = col * TILE_SIZE + TILE_SIZE / 2;
  const blockY = row * TILE_SIZE;

  if (tile === 'pow') {
    triggerPowBlock(world, col, row, viewportWidth, onSfx);
    return;
  }

  if (tile === 'question_coin') {
    world.level.tiles[row][col] = 'used';
    world.bounces.push({ col, row, timer: 0.16 });
    awardCoin(world, onSfx);
    addPopup(world, blockX, blockY - 8, '+100');
    spawnParticles(world, blockX, blockY - 6, 8, '#FACC15', 140, 400, 4);
  } else if (tile === 'question_power') {
    const kind = world.player.form === 'small' ? 'mushroom' : 'flower';
    spawnBlockPowerup(world, col, row, kind, onSfx);
  } else if (tile === 'question_propeller') {
    spawnBlockPowerup(world, col, row, 'propeller', onSfx);
  } else if (tile === 'question_ice') {
    spawnBlockPowerup(world, col, row, 'ice', onSfx);
  } else if (tile === 'question_penguin') {
    spawnBlockPowerup(world, col, row, 'penguin', onSfx);
  } else if (tile === 'question_star') {
    spawnBlockPowerup(world, col, row, 'star', onSfx);
  } else if (tile === 'brick') {
    if (world.player.form === 'small' && !fromAbove) {
      world.bounces.push({ col, row, timer: 0.14 });
      onSfx?.('bump');
    } else if (world.player.form !== 'small') {
      world.level.tiles[row][col] = 'empty';
      world.score += 50;
      world.hitstopTimer = 0.035;
      world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.28);
      spawnParticles(world, blockX, blockY + 16, 12, '#B45309', 220, 820, 6);
      onSfx?.('brickBreak');
    }
  } else if (tile === 'used' || tile === 'stone') {
    onSfx?.('bump');
  }

  if (!fromAbove) {
    for (const enemy of world.enemies) {
      if (!enemy.alive || enemy.squishedTimer > 0 || enemy.kind === 'snapper') continue;
      if (
        rectsOverlap(
          enemy.x,
          enemy.y,
          enemy.width,
          enemy.height,
          col * TILE_SIZE,
          row * TILE_SIZE - 12,
          TILE_SIZE,
          14,
        )
      ) {
        enemy.alive = false;
        world.score += 100;
        addPopup(world, enemy.x + enemy.width / 2, enemy.y, '+100');
        spawnParticles(world, enemy.x + enemy.width / 2, enemy.y + 10, 8, '#F87171', 160);
      }
    }
  }
}

export function setPlayerForm(player: PlayerState, nextForm: PlayerForm): void {
  const bottom = player.y + player.height;
  player.form = nextForm;
  const targetH = nextForm === 'small' ? SMALL_HEIGHT : player.crouching ? SMALL_HEIGHT : SUPER_HEIGHT;
  player.height = targetH;
  player.y = bottom - player.height;
}

function respawnOrGameOver(world: WorldState, onSfx?: (sfx: MarioSfx) => void): void {
  world.lives -= 1;
  if (world.lives <= 0) {
    world.lives = 0;
    world.gameOver = true;
    onSfx?.('gameOver');
    return;
  }

  const spawnCol = world.checkpointReached ? world.level.checkpointCol : world.level.spawnCol;
  const spawnRow = world.level.spawnRow;
  const p = world.player;
  p.crouching = false;
  p.bellySliding = false;
  p.groundPounding = false;
  p.carryingEnemyId = null;
  setPlayerForm(p, 'small');
  p.x = spawnCol * TILE_SIZE + (TILE_SIZE - p.width) / 2;
  p.y = (spawnRow + 1) * TILE_SIZE - p.height;
  p.vx = 0;
  p.vy = 0;
  p.invulnTimer = 2.0;
  p.starTimer = 0;
  p.onGround = false;
  world.cameraX = Math.max(0, p.x - 160);
  onSfx?.('hurt');
}

function hurtPlayer(world: WorldState, onSfx?: (sfx: MarioSfx) => void): void {
  const p = world.player;
  if (p.invulnTimer > 0 || p.starTimer > 0 || p.reachedFlag) return;

  world.hitstopTimer = 0.06;
  world.shakeTrauma = 0.55;
  p.carryingEnemyId = null;
  p.groundPounding = false;
  p.bellySliding = false;
  spawnParticles(world, p.x + p.width / 2, p.y + p.height / 2, 14, '#EF4444', 200);

  if (p.form !== 'small') {
    const downgrade: PlayerForm = p.form === 'super' ? 'small' : 'super';
    p.crouching = false;
    setPlayerForm(p, downgrade);
    p.invulnTimer = 1.6;
    p.vy = -220;
    onSfx?.('hurt');
  } else {
    respawnOrGameOver(world, onSfx);
  }
}

export function stepWorld(
  world: WorldState,
  input: InputState,
  rawDt: number,
  viewportWidth = 800,
  onSfx?: (sfx: MarioSfx) => void,
): void {
  if (world.stageClear || world.gameOver) return;

  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  world.worldClock += dt;
  world.shakeTrauma = Math.max(0, world.shakeTrauma - dt * 1.9);

  for (const pt of world.particles) {
    if (!pt.active) continue;
    pt.life -= dt;
    if (pt.life <= 0) {
      pt.active = false;
      continue;
    }
    pt.vy += pt.gravity * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }

  for (let i = world.popups.length - 1; i >= 0; i--) {
    world.popups[i].y -= 38 * dt;
    world.popups[i].timer -= dt;
    if (world.popups[i].timer <= 0) world.popups.splice(i, 1);
  }

  for (let i = world.bounces.length - 1; i >= 0; i--) {
    world.bounces[i].timer -= dt;
    if (world.bounces[i].timer <= 0) world.bounces.splice(i, 1);
  }

  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return;
  }

  const p = world.player;

  if (p.reachedFlag) {
    p.flagSlideTimer += dt;
    const groundY = (LEVEL_ROWS - 3) * TILE_SIZE - p.height;
    if (p.y < groundY) {
      p.y = Math.min(groundY, p.y + 420 * dt);
    } else if (p.flagSlideTimer > 0.45) {
      world.stageClear = true;
      world.score += Math.round(world.timeLeft) * 10;
      onSfx?.('stageClear');
    }
    return;
  }

  world.runTime += dt;
  world.ghostSampleTimer += dt;
  if (world.ghostSampleTimer >= GHOST_SAMPLE_INTERVAL && world.ghostRecording.length < MAX_GHOST_SAMPLES) {
    world.ghostSampleTimer -= GHOST_SAMPLE_INTERVAL;
    world.ghostRecording.push({
      t: Number(world.runTime.toFixed(3)),
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      facing: p.facing,
      form: p.form,
      crouching: p.crouching,
      bellySliding: p.bellySliding,
      spinning: p.spinTimer > 0,
    });
  }

  world.timeLeft = Math.max(0, world.timeLeft - dt);
  if (world.timeLeft <= 0) {
    respawnOrGameOver(world, onSfx);
    return;
  }

  for (const mp of world.movingPlatforms) {
    mp.prevX = mp.x;
    mp.prevY = mp.y;
    mp.phase += dt * mp.speed;
    mp.x = mp.baseX + Math.sin(mp.phase) * mp.rangeX;
    mp.y = mp.baseY + Math.sin(mp.phase) * mp.rangeY;
  }

  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.starTimer = Math.max(0, p.starTimer - dt);
  p.fireCooldown = Math.max(0, p.fireCooldown - dt);
  p.spinTimer = Math.max(0, p.spinTimer - dt);
  p.propellerTimer = Math.max(0, p.propellerTimer - dt);
  p.boostTimer = Math.max(0, p.boostTimer - dt);
  p.springCooldown = Math.max(0, p.springCooldown - dt);
  if (p.onGround) {
    p.tripleJumpWindow = Math.max(0, p.tripleJumpWindow - dt);
    if (p.tripleJumpWindow === 0) p.jumpStreak = 0;
  }
  p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

  // Release carried shell/ice block if sprint released
  if (p.carryingEnemyId !== null && !input.sprint) {
    const carried = world.enemies.find((e) => e.id === p.carryingEnemyId && e.alive);
    if (carried) {
      if (carried.frozenTimer > 0) {
        carried.slidingIce = true;
      } else {
        carried.shellState = 'shell_slide';
      }
      carried.vx = p.facing * 370;
      carried.x = p.facing === 1 ? p.x + p.width + 3 : p.x - carried.width - 3;
      onSfx?.('kick');
    }
    p.carryingEnemyId = null;
  }

  // Crouch & Penguin Belly Slide on ground
  if (p.onGround && !p.groundPounding) {
    if (input.down && p.form === 'penguin' && Math.abs(p.vx) > 90 && !p.bellySliding) {
      p.bellySliding = true;
      p.vx = p.facing * 345;
      spawnParticles(world, p.x + p.width / 2, p.y + p.height, 6, '#BAE6FD', 110);
      onSfx?.('kick');
    } else if (!input.down) {
      p.bellySliding = false;
    }

    const wantCrouch = input.down && p.form !== 'small';
    if (wantCrouch !== p.crouching) {
      const bottom = p.y + p.height;
      p.crouching = wantCrouch;
      p.height = p.crouching || p.form === 'small' ? SMALL_HEIGHT : SUPER_HEIGHT;
      p.y = bottom - p.height;
    }
  } else if (!p.onGround) {
    p.bellySliding = false;
  }

  // Ground Pound initiation in mid-air
  if (!p.onGround && input.downJustPressed && !p.groundPounding && p.wallSlideDir === 0) {
    p.groundPounding = true;
    p.groundPoundStallTimer = 0.12;
    p.vx = 0;
    p.vy = 0;
    p.propellerTimer = 0;
    p.spinTimer = 0.12;
  }

  // Spin Jump & Propeller Flight
  if (input.spinJustPressed && !p.groundPounding) {
    if (p.form === 'propeller' && !p.onGround && !p.propellerUsed) {
      p.propellerUsed = true;
      p.propellerTimer = 0.58;
      p.vy = -560;
      p.spinTimer = 0.58;
      p.squashX = 0.84;
      p.squashY = 1.18;
      spawnParticles(world, p.x + p.width / 2, p.y + p.height, 8, '#FB923C', 130, 320, 4);
      onSfx?.('propeller');
    } else if (p.onGround) {
      p.vy = JUMP_VELOCITY * 0.96;
      p.onGround = false;
      p.coyoteTimer = 0;
      p.spinTimer = 0.42;
      p.airSpinUsed = true;
      p.squashX = 0.85;
      p.squashY = 1.16;
      onSfx?.('spin');
    } else if (!p.airSpinUsed) {
      p.airSpinUsed = true;
      p.spinTimer = 0.36;
      p.vy = Math.min(p.vy, -155);
      spawnParticles(world, p.x + p.width / 2, p.y + p.height / 2, 6, '#FEF08A', 120, 200, 3);
      onSfx?.('spin');
    }
  }

  // Horizontal Movement
  if (p.groundPounding) {
    p.vx = 0;
    if (p.groundPoundStallTimer > 0) {
      p.groundPoundStallTimer -= dt;
      p.vy = 0;
    } else {
      p.vy = 860;
    }
  } else {
    const baseMax = p.bellySliding
      ? 360
      : input.sprint
        ? SPRINT_SPEED
        : p.crouching
          ? 90
          : WALK_SPEED;
    const maxSpeed = p.boostTimer > 0 ? Math.max(baseMax, BOOST_SPEED) : baseMax;
    const accel = p.onGround ? (p.crouching ? 420 : 1650) : 1140;
    const friction = p.bellySliding ? 240 : p.onGround ? 1420 : 220;

    if (p.bellySliding) {
      if (p.vx > 0) p.vx = Math.max(120, p.vx - friction * dt);
      else if (p.vx < 0) p.vx = Math.min(-120, p.vx + friction * dt);
      if (Math.abs(p.vx) <= 125) p.bellySliding = false;
    } else if (input.left && !input.right && (!p.crouching || !p.onGround)) {
      if (p.vx < -maxSpeed && !p.onGround) {
        p.vx = Math.min(-maxSpeed, p.vx + 220 * dt);
      } else {
        p.vx = Math.max(-maxSpeed, p.vx - accel * dt);
      }
      p.facing = -1;
    } else if (input.right && !input.left && (!p.crouching || !p.onGround)) {
      if (p.vx > maxSpeed && !p.onGround) {
        p.vx = Math.max(maxSpeed, p.vx - 220 * dt);
      } else {
        p.vx = Math.min(maxSpeed, p.vx + accel * dt);
      }
      p.facing = 1;
    } else {
      if (p.vx > 0) p.vx = Math.max(0, p.vx - friction * dt);
      else if (p.vx < 0) p.vx = Math.min(0, p.vx + friction * dt);
    }
  }

  // Coyote time & jump buffer
  if (p.onGround) {
    p.coyoteTimer = 0.1;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    p.jumpBufferTimer = 0.12;
  } else {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  // Wall Slide Check (airborne, falling, pressing toward adjacent solid wall)
  p.wallSlideDir = 0;
  if (!p.onGround && !p.groundPounding && p.vy > 0) {
    if (input.right && isTouchingWallSide(p, world.level, 1)) {
      p.wallSlideDir = 1;
    } else if (input.left && isTouchingWallSide(p, world.level, -1)) {
      p.wallSlideDir = -1;
    }
  }

  // Execute Jump (Ground/Coyote Triple-Jump OR Wall Jump OR Mid-Air Propeller)
  if (p.jumpBufferTimer > 0 && !p.groundPounding) {
    if (p.coyoteTimer > 0) {
      const movingFast = Math.abs(p.vx) > 120;
      const nextStreak = movingFast ? ((p.jumpStreak % 3) + 1) : 1;
      p.jumpStreak = nextStreak;
      p.vy =
        nextStreak === 3
          ? TRIPLE_JUMP_VELOCITY
          : nextStreak === 2
            ? DOUBLE_JUMP_VELOCITY
            : JUMP_VELOCITY;
      if (nextStreak === 3) {
        p.spinTimer = 0.45;
        spawnParticles(world, p.x + p.width / 2, p.y + p.height, 8, '#FACC15', 130, 300, 4);
        onSfx?.('tripleJump');
      } else {
        spawnParticles(world, p.x + p.width / 2, p.y + p.height, 4, '#E2E8F0', 80, 300, 4);
        onSfx?.(p.form === 'small' ? 'jump' : 'bigJump');
      }
      p.onGround = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.squashX = 0.84;
      p.squashY = 1.18;
    } else if (p.wallSlideDir !== 0) {
      const kickDir = (-p.wallSlideDir) as -1 | 1;
      p.vx = kickDir * 290;
      p.vy = -605;
      p.facing = kickDir;
      p.wallSlideDir = 0;
      p.jumpBufferTimer = 0;
      p.airSpinUsed = false;
      p.propellerUsed = false;
      p.squashX = 0.82;
      p.squashY = 1.2;
      spawnParticles(world, p.x + (kickDir === 1 ? 0 : p.width), p.y + p.height / 2, 6, '#E2E8F0', 110);
      onSfx?.('wallJump');
    } else if (p.form === 'propeller' && !p.propellerUsed) {
      p.propellerUsed = true;
      p.propellerTimer = 0.58;
      p.vy = -560;
      p.spinTimer = 0.58;
      p.jumpBufferTimer = 0;
      spawnParticles(world, p.x + p.width / 2, p.y + p.height, 8, '#FB923C', 130, 320, 4);
      onSfx?.('propeller');
    }
  }

  // Variable jump height cut
  if (!input.jumpHeld && p.vy < -180 && p.propellerTimer <= 0 && !p.groundPounding) {
    p.vy *= 0.55;
  }

  // Fireball / Iceball shooting
  if (input.fireJustPressed && (p.form === 'fire' || p.form === 'ice' || p.form === 'penguin') && p.fireCooldown <= 0 && p.carryingEnemyId === null) {
    const activeCount = world.projectiles.filter((pr) => pr.alive).length;
    if (activeCount < 2) {
      p.fireCooldown = 0.25;
      const projKind = p.form === 'fire' ? 'fireball' : 'iceball';
      world.projectiles.push({
        id: world.nextEntityId++,
        kind: projKind,
        x: p.facing === 1 ? p.x + p.width : p.x - 10,
        y: p.y + 14,
        vx: p.facing * 380,
        vy: 50,
        bounces: 0,
        alive: true,
      });
      onSfx?.(projKind);
    }
  }

  // Gravity & terminal velocities (Wall Slide / Propeller Glide / Ground Pound)
  if (!p.groundPounding) {
    p.vy = Math.min(920, p.vy + GRAVITY * dt);
    if (p.wallSlideDir !== 0 && p.vy > 115) {
      p.vy = 115;
      if (Math.random() < 0.35) {
        spawnParticles(world, p.wallSlideDir === 1 ? p.x + p.width : p.x, p.y + p.height - 6, 1, '#F1F5F9', 40, 120, 3);
      }
    } else if (p.form === 'propeller' && p.propellerUsed && p.vy > 125) {
      p.vy = 125;
    }
  }

  const prevY = p.y;
  const wasOnGround = p.onGround;

  // Move X & resolve solid X
  p.x += p.vx * dt;
  const wallHit = resolveAxisX(p, world.level);
  if (wallHit !== 0 && p.bellySliding) {
    p.bellySliding = false;
  }
  p.animDist += Math.abs(p.vx) * dt;

  // Move Y & resolve solid Y
  p.y += p.vy * dt;
  p.onGround = false;

  const leftCol = Math.floor((p.x + 2) / TILE_SIZE);
  const rightCol = Math.floor((p.x + p.width - 2) / TILE_SIZE);

  if (p.vy >= 0) {
    const bottomRow = Math.floor((p.y + p.height) / TILE_SIZE);
    let landed = false;
    for (let c = leftCol; c <= rightCol; c++) {
      const t = getTileAt(world.level, c, bottomRow);
      if (isSolidTile(t)) {
        if (p.groundPounding && (t === 'brick' || t === 'pow' || t.startsWith('question_'))) {
          hitBlock(world, c, bottomRow, true, viewportWidth, onSfx);
          if (t === 'brick' && p.form !== 'small') {
            // Continue smashing down through broken brick
            continue;
          }
        }
        p.y = bottomRow * TILE_SIZE - p.height;
        p.vy = 0;
        p.onGround = true;
        landed = true;
        break;
      }
    }
    if (landed && p.groundPounding) {
      p.groundPounding = false;
      world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.32);
      p.squashX = 1.32;
      p.squashY = 0.68;
      spawnParticles(world, p.x + p.width / 2, p.y + p.height, 10, '#E2E8F0', 140, 340, 4);
      onSfx?.('groundPound');
    }
  } else {
    const topRow = Math.floor(p.y / TILE_SIZE);
    let bumped = false;
    for (let c = leftCol; c <= rightCol; c++) {
      if (isSolidTile(getTileAt(world.level, c, topRow))) {
        p.y = (topRow + 1) * TILE_SIZE + 0.01;
        p.vy = 20;
        if (!bumped) {
          const centerCol = Math.floor((p.x + p.width / 2) / TILE_SIZE);
          const targetCol = isSolidTile(getTileAt(world.level, centerCol, topRow)) ? centerCol : c;
          hitBlock(world, targetCol, topRow, false, viewportWidth, onSfx);
          bumped = true;
        }
        break;
      }
    }
  }

  // Stand on top of Frozen Enemies like platforms!
  for (const enemy of world.enemies) {
    if (!enemy.alive || enemy.frozenTimer <= 0 || enemy.id === p.carryingEnemyId) continue;
    const prevBottom = prevY + p.height;
    const currBottom = p.y + p.height;
    const horizOverlap = p.x + p.width > enemy.x + 2 && p.x < enemy.x + enemy.width - 2;
    if (horizOverlap && p.vy >= 0 && prevBottom <= enemy.y + 8 && currBottom >= enemy.y) {
      p.y = enemy.y - p.height;
      p.vy = 0;
      p.onGround = true;
      p.x += enemy.vx * dt;
      if (p.groundPounding) {
        p.groundPounding = false;
        enemy.alive = false;
        world.score += 200;
        spawnParticles(world, enemy.x + 13, enemy.y + 13, 12, '#7DD3FC', 200);
        onSfx?.('brickBreak');
      }
    }
  }

  // Moving platform landing & carry
  for (const mp of world.movingPlatforms) {
    const prevBottom = prevY + p.height;
    const currBottom = p.y + p.height;
    const horizOverlap = p.x + p.width > mp.x + 2 && p.x < mp.x + mp.width - 2;
    if (horizOverlap && p.vy >= 0 && prevBottom <= mp.prevY + 8 && currBottom >= mp.y) {
      p.y = mp.y - p.height;
      p.vy = 0;
      p.onGround = true;
      p.groundPounding = false;
      p.x += mp.x - mp.prevX;
    }
  }

  if (p.onGround) {
    p.airSpinUsed = false;
    p.propellerUsed = false;
    if (!wasOnGround) {
      p.tripleJumpWindow = 0.22;
      p.squashX = 1.22;
      p.squashY = 0.78;
      spawnParticles(world, p.x + p.width / 2, p.y + p.height, 4, '#CBD5E1', 70, 260, 3);
    }
  }

  // Dash Boost Pads (>) & High-Bounce Spring Pads (^)
  const padLeftCol = Math.floor((p.x + 3) / TILE_SIZE);
  const padRightCol = Math.floor((p.x + p.width - 3) / TILE_SIZE);
  const padTopRow = Math.floor((p.y + 4) / TILE_SIZE);
  const padBottomRow = Math.floor((p.y + p.height - 2) / TILE_SIZE);
  for (let r = padTopRow; r <= padBottomRow; r++) {
    for (let c = padLeftCol; c <= padRightCol; c++) {
      const padTile = getTileAt(world.level, c, r);
      if (padTile === 'boost') {
        const wasBoosting = p.boostTimer > 0.45;
        p.boostTimer = 0.72;
        const dir: 1 | -1 = input.left && !input.right ? -1 : 1;
        p.facing = dir;
        p.vx = dir * Math.max(Math.abs(p.vx), BOOST_SPEED);
        if (!wasBoosting) {
          spawnParticles(world, p.x + p.width / 2, p.y + p.height - 4, 8, '#38BDF8', 160, 260, 4);
          onSfx?.('boost');
        }
      } else if (padTile === 'spring' && p.springCooldown <= 0) {
        p.springCooldown = 0.14;
        p.vy = input.jumpHeld ? -820 : -735;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.groundPounding = false;
        p.airSpinUsed = false;
        p.propellerUsed = false;
        p.squashX = 0.78;
        p.squashY = 1.24;
        spawnParticles(world, c * TILE_SIZE + TILE_SIZE / 2, (r + 1) * TILE_SIZE - 4, 10, '#FACC15', 170, 320, 4);
        onSfx?.('spring');
      }
    }
  }

  // Checkpoint check (also grows Small -> Super and records split time)
  if (!world.checkpointReached && p.x >= world.level.checkpointCol * TILE_SIZE) {
    world.checkpointReached = true;
    world.checkpointTime = world.runTime;
    if (p.form === 'small') setPlayerForm(p, 'super');
    addPopup(world, p.x, p.y - 12, `CP ${formatSpeedrunTime(world.runTime)}`);
    onSfx?.('powerup');
  }

  // Flagpole check (freezes speedrun split time immediately!)
  const flagX = world.level.flagCol * TILE_SIZE + 8;
  if (p.x + p.width >= flagX && p.x <= flagX + 18) {
    p.reachedFlag = true;
    p.groundPounding = false;
    p.vx = 0;
    p.vy = 0;
    p.x = flagX - p.width + 6;
    if (world.ghostRecording.length < MAX_GHOST_SAMPLES) {
      world.ghostRecording.push({
        t: Number(world.runTime.toFixed(3)),
        x: Math.round(p.x * 10) / 10,
        y: Math.round(p.y * 10) / 10,
        facing: p.facing,
        form: p.form,
        crouching: p.crouching,
        bellySliding: p.bellySliding,
        spinning: p.spinTimer > 0,
      });
    }
    const heightBonus = Math.max(100, Math.round((LEVEL_ROWS * TILE_SIZE - p.y) * 2.5));
    world.score += heightBonus;
    addPopup(world, flagX, p.y, formatSpeedrunTime(world.runTime));
    onSfx?.('flagpole');
    return;
  }

  if (p.y > (world.level.rows + 1) * TILE_SIZE) {
    respawnOrGameOver(world, onSfx);
    return;
  }

  // Coins & Star Coins
  for (const coin of world.coins) {
    if (coin.collected) continue;
    if (rectsOverlap(p.x, p.y, p.width, p.height, coin.x - 10, coin.y - 10, 20, 20)) {
      coin.collected = true;
      awardCoin(world, onSfx);
      spawnParticles(world, coin.x, coin.y, 6, '#FDE047', 120, 320, 4);
    }
  }

  for (const sc of world.starCoins) {
    if (sc.collected) continue;
    if (rectsOverlap(p.x, p.y, p.width, p.height, sc.x - 14, sc.y - 14, 28, 28)) {
      sc.collected = true;
      world.starCoinsCollected[sc.index] = true;
      world.score += 1000;
      addPopup(world, sc.x, sc.y - 12, 'STAR COIN!');
      spawnParticles(world, sc.x, sc.y, 14, '#FACC15', 180, 350, 5);
      onSfx?.('starCoin');
    }
  }

  // Powerups update & pickup
  for (const item of world.powerups) {
    if (!item.alive) continue;
    if (item.emergingTimer > 0) {
      item.emergingTimer -= dt;
      item.y -= (TILE_SIZE / 0.25) * dt * 0.75;
      continue;
    }

    if (item.kind !== 'flower' && item.kind !== 'ice') {
      item.vy = Math.min(700, item.vy + GRAVITY * dt);
      item.x += item.vx * dt;
      const savedVx = item.vx;
      if (resolveAxisX(item, world.level) !== 0) {
        item.vx = -savedVx;
      }
      item.y += item.vy * dt;
      const lCol = Math.floor((item.x + 2) / TILE_SIZE);
      const rCol = Math.floor((item.x + item.width - 2) / TILE_SIZE);
      const bRow = Math.floor((item.y + item.height) / TILE_SIZE);
      for (let c = lCol; c <= rCol; c++) {
        if (isSolidTile(getTileAt(world.level, c, bRow))) {
          item.y = bRow * TILE_SIZE - item.height;
          item.vy = item.kind === 'star' ? -430 : 0;
          break;
        }
      }
      if (item.y > (world.level.rows + 1) * TILE_SIZE) item.alive = false;
    }

    if (rectsOverlap(p.x, p.y, p.width, p.height, item.x, item.y, item.width, item.height)) {
      item.alive = false;
      world.score += 1000;
      addPopup(world, item.x + 12, item.y - 6, '+1000');
      if (item.kind === 'mushroom') {
        if (p.form === 'small') setPlayerForm(p, 'super');
      } else if (item.kind === 'flower') {
        setPlayerForm(p, 'fire');
      } else if (item.kind === 'propeller') {
        setPlayerForm(p, 'propeller');
      } else if (item.kind === 'ice') {
        setPlayerForm(p, 'ice');
      } else if (item.kind === 'penguin') {
        setPlayerForm(p, 'penguin');
      } else if (item.kind === 'star') {
        p.starTimer = 8.0;
      }
      onSfx?.('powerup');
      spawnParticles(world, item.x + 12, item.y + 12, 12, '#FACC15', 180, 350, 5);
    }
  }

  // Projectiles (Fireballs & Iceballs)
  for (const pr of world.projectiles) {
    if (!pr.alive) continue;
    pr.vy = Math.min(720, pr.vy + GRAVITY * dt);
    pr.x += pr.vx * dt;
    if (resolveAxisX({ x: pr.x, y: pr.y, vx: pr.vx, width: 10, height: 10 }, world.level) !== 0) {
      pr.alive = false;
      spawnParticles(world, pr.x, pr.y, 6, pr.kind === 'fireball' ? '#FB923C' : '#38BDF8', 130, 300, 4);
      continue;
    }
    pr.y += pr.vy * dt;
    const bRow = Math.floor((pr.y + 10) / TILE_SIZE);
    const cCol = Math.floor((pr.x + 5) / TILE_SIZE);
    if (isSolidTile(getTileAt(world.level, cCol, bRow))) {
      pr.y = bRow * TILE_SIZE - 10;
      pr.vy = -340;
      pr.bounces += 1;
      if (pr.bounces > 5) pr.alive = false;
    }
    if (pr.y > world.level.rows * TILE_SIZE) pr.alive = false;

    for (const enemy of world.enemies) {
      if (!enemy.alive || enemy.squishedTimer > 0) continue;
      if (rectsOverlap(pr.x, pr.y, 10, 10, enemy.x, enemy.y, enemy.width, enemy.height)) {
        pr.alive = false;
        if (pr.kind === 'iceball') {
          if (enemy.kind !== 'snapper') {
            enemy.frozenTimer = 6.0;
            enemy.slidingIce = false;
            enemy.vx = 0;
            spawnParticles(world, enemy.x + 13, enemy.y + 13, 10, '#7DD3FC', 150);
            onSfx?.('freeze');
          }
        } else {
          enemy.alive = false;
          world.score += 200;
          addPopup(world, enemy.x + enemy.width / 2, enemy.y, '+200');
          spawnParticles(world, enemy.x + enemy.width / 2, enemy.y + 12, 10, '#FB923C', 170);
          onSfx?.('kick');
        }
        break;
      }
    }
  }

  // Enemies update & player interaction
  for (const enemy of world.enemies) {
    if (!enemy.alive) continue;
    if (enemy.squishedTimer > 0) {
      enemy.squishedTimer -= dt;
      if (enemy.squishedTimer <= 0) enemy.alive = false;
      continue;
    }

    if (p.carryingEnemyId === enemy.id) {
      enemy.x = p.facing === 1 ? p.x + p.width + 2 : p.x - enemy.width - 2;
      enemy.y = p.y + p.height - enemy.height - 4;
      enemy.vx = 0;
      enemy.vy = 0;
      continue;
    }

    if (enemy.frozenTimer > 0) {
      enemy.frozenTimer -= dt;
      if (enemy.frozenTimer <= 0) {
        if (enemy.slidingIce) {
          enemy.alive = false;
          spawnParticles(world, enemy.x + 13, enemy.y + 13, 10, '#BAE6FD', 160);
        }
      }
    }

    if (enemy.x > world.cameraX + viewportWidth + 240 && enemy.shellState !== 'shell_slide' && !enemy.slidingIce) {
      continue;
    }

    if (enemy.kind === 'snapper' && enemy.frozenTimer <= 0) {
      enemy.phaseTimer += dt;
      const cycle = enemy.phaseTimer % 3.6;
      const playerNear = Math.abs(p.x + p.width / 2 - (enemy.x + enemy.width / 2)) < TILE_SIZE * 1.6;
      let lift = 0;
      if (cycle >= 1.4 && cycle < 1.8) {
        lift = playerNear ? 0 : (cycle - 1.4) / 0.4;
      } else if (cycle >= 1.8 && cycle < 3.0) {
        lift = 1;
      } else if (cycle >= 3.0) {
        lift = 1 - (cycle - 3.0) / 0.6;
      }
      enemy.y = enemy.anchorY + (1 - lift) * 34;
    } else if (enemy.kind !== 'snapper') {
      enemy.vy = Math.min(820, enemy.vy + GRAVITY * dt);
      enemy.x += enemy.vx * dt;
      const prevVx = enemy.vx;
      if (resolveAxisX(enemy, world.level) !== 0) {
        if (enemy.slidingIce) {
          enemy.alive = false;
          spawnParticles(world, enemy.x + 13, enemy.y + 13, 12, '#7DD3FC', 190);
          onSfx?.('brickBreak');
          continue;
        }
        enemy.vx = -prevVx;
      }

      enemy.y += enemy.vy * dt;
      enemy.onGround = false;
      const lCol = Math.floor((enemy.x + 2) / TILE_SIZE);
      const rCol = Math.floor((enemy.x + enemy.width - 2) / TILE_SIZE);
      const bRow = Math.floor((enemy.y + enemy.height) / TILE_SIZE);
      for (let c = lCol; c <= rCol; c++) {
        if (isSolidTile(getTileAt(world.level, c, bRow))) {
          enemy.y = bRow * TILE_SIZE - enemy.height;
          enemy.vy = 0;
          enemy.onGround = true;
          break;
        }
      }

      if (enemy.onGround && enemy.frozenTimer <= 0 && (enemy.kind === 'trooper' || enemy.kind === 'spiky') && enemy.shellState === 'walk') {
        const aheadX = enemy.vx > 0 ? enemy.x + enemy.width + 2 : enemy.x - 2;
        const aheadCol = Math.floor(aheadX / TILE_SIZE);
        const underRow = Math.floor((enemy.y + enemy.height + 4) / TILE_SIZE);
        if (!isSolidTile(getTileAt(world.level, aheadCol, underRow))) {
          enemy.vx = -enemy.vx;
        }
      }

      if (enemy.y > (world.level.rows + 1) * TILE_SIZE) {
        enemy.alive = false;
        continue;
      }

      if (enemy.shellState === 'shell_slide' || enemy.slidingIce) {
        for (const other of world.enemies) {
          if (other.id === enemy.id || !other.alive || other.squishedTimer > 0) continue;
          if (rectsOverlap(enemy.x, enemy.y, enemy.width, enemy.height, other.x, other.y, other.width, other.height)) {
            other.alive = false;
            world.score += 200;
            addPopup(world, other.x + other.width / 2, other.y, '+200');
            spawnParticles(world, other.x + other.width / 2, other.y + 12, 10, '#FBBF24', 180);
            onSfx?.('kick');
          }
        }
      }
    }

    // Player vs Enemy collision
    if (rectsOverlap(p.x + 2, p.y + 2, p.width - 4, p.height - 2, enemy.x + 2, enemy.y + 2, enemy.width - 4, enemy.height - 2)) {
      if (p.starTimer > 0 || p.bellySliding) {
        enemy.alive = false;
        world.score += 200;
        addPopup(world, enemy.x + enemy.width / 2, enemy.y, '+200');
        spawnParticles(world, enemy.x + enemy.width / 2, enemy.y + 12, 12, '#FDE047', 190);
        onSfx?.('kick');
        continue;
      }

      // Frozen Ice Block carry or kick!
      if (enemy.frozenTimer > 0 && !enemy.slidingIce) {
        if (input.sprint && p.carryingEnemyId === null) {
          p.carryingEnemyId = enemy.id;
          onSfx?.('bump');
        } else {
          const dir = p.x + p.width / 2 <= enemy.x + enemy.width / 2 ? 1 : -1;
          enemy.slidingIce = true;
          enemy.vx = dir * 350;
          enemy.x += dir * 6;
          onSfx?.('kick');
        }
        continue;
      }

      // Idle Koopa Shell carry or kick!
      if (enemy.kind === 'trooper' && enemy.shellState === 'shell_idle') {
        if (input.sprint && p.carryingEnemyId === null) {
          p.carryingEnemyId = enemy.id;
          onSfx?.('bump');
        } else {
          const dir = p.x + p.width / 2 <= enemy.x + enemy.width / 2 ? 1 : -1;
          enemy.shellState = 'shell_slide';
          enemy.vx = dir * 365;
          enemy.x += dir * 6;
          world.score += 100;
          onSfx?.('kick');
        }
        continue;
      }

      const prevBottom = prevY + p.height;
      const isFallingOnto = p.vy > 0 && prevBottom <= enemy.y + enemy.height * 0.65;
      const canStompSpiky = p.spinTimer > 0 || p.groundPounding;
      const isStomp =
        isFallingOnto &&
        enemy.kind !== 'snapper' &&
        (enemy.kind !== 'spiky' || canStompSpiky);

      if (isStomp) {
        if (p.groundPounding) {
          enemy.alive = false;
          world.score += 200;
          addPopup(world, enemy.x + enemy.width / 2, enemy.y, '+200');
          spawnParticles(world, enemy.x + enemy.width / 2, enemy.y + 12, 10, '#FACC15', 180);
          onSfx?.('stomp');
          continue;
        }

        if (enemy.kind === 'spiky' && p.spinTimer > 0) {
          // NSMBWii Spin-Jump safely bounces off Spiky enemies!
          p.vy = -440;
          p.squashX = 1.16;
          p.squashY = 0.84;
          onSfx?.('spin');
          continue;
        }

        p.vy = input.jumpHeld ? -540 : -410;
        p.airSpinUsed = false;
        p.propellerUsed = false;
        p.squashX = 1.18;
        p.squashY = 0.82;
        world.hitstopTimer = 0.04;
        world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.22);

        if (enemy.kind === 'shroom') {
          if (p.spinTimer > 0) {
            enemy.alive = false;
            spawnParticles(world, enemy.x + 13, enemy.y + 13, 12, '#D97706', 190);
          } else {
            enemy.squishedTimer = 0.28;
            enemy.vx = 0;
            spawnParticles(world, enemy.x + 13, enemy.y + enemy.height, 8, '#D97706', 140);
          }
          world.score += 100;
          addPopup(world, enemy.x + enemy.width / 2, enemy.y, '+100');
          onSfx?.('stomp');
        } else if (enemy.kind === 'trooper') {
          if (enemy.shellState === 'walk') {
            enemy.shellState = 'shell_idle';
            enemy.height = 22;
            enemy.y += 10;
            enemy.vx = 0;
          } else {
            enemy.shellState = 'shell_idle';
            enemy.vx = 0;
          }
          world.score += 200;
          addPopup(world, enemy.x + enemy.width / 2, enemy.y, '+200');
          spawnParticles(world, enemy.x + enemy.width / 2, enemy.y + 10, 8, '#22C55E', 140);
          onSfx?.('stomp');
        }
      } else {
        hurtPlayer(world, onSfx);
      }
    }
  }

  const targetCamX = Math.max(
    0,
    Math.min(
      world.level.cols * TILE_SIZE - viewportWidth,
      p.x - viewportWidth * 0.36 + p.facing * 45,
    ),
  );
  world.cameraX += (targetCamX - world.cameraX) * Math.min(1, dt * 8);
}
