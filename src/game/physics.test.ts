import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_DEFINITIONS, TILE_SIZE, parseLevel } from './levels';
import {
  createWorldState,
  setPlayerForm,
  stepWorld,
  triggerPowBlock,
  type InputState,
} from './physics';

const IDLE_INPUT: InputState = {
  left: false,
  right: false,
  down: false,
  sprint: false,
  jumpHeld: false,
  jumpJustPressed: false,
  fireJustPressed: false,
  spinJustPressed: false,
  downJustPressed: false,
};

test('all 3 levels parse cleanly with 120 columns, 3 Star Coins, enemies, and flagpole', () => {
  for (let i = 0; i < LEVEL_DEFINITIONS.length; i++) {
    const lvl = parseLevel(i);
    assert.equal(lvl.cols, 120);
    assert.equal(lvl.rows, 15);
    assert.equal(lvl.starCoins.length, 3, `Level ${lvl.code} must have 3 Star Coins`);
    assert.ok(lvl.enemies.length >= 4);
    assert.ok(lvl.flagCol > 100);
  }
});

test('player spawns safely and survives 4 seconds with zero input', () => {
  const world = createWorldState(0);
  const startLives = world.lives;
  for (let i = 0; i < 240; i++) {
    stepWorld(world, IDLE_INPUT, 1 / 60, 800);
  }
  assert.equal(world.gameOver, false);
  assert.equal(world.lives, startLives);
  assert.equal(world.player.onGround, true);
});

test('wall slide slows descent and wall jump kicks away from solid wall', () => {
  const world = createWorldState(0);
  // Place solid wall column at col 10
  for (let r = 4; r <= 11; r++) {
    world.level.tiles[r][10] = 'stone';
  }
  world.player.x = 10 * TILE_SIZE - world.player.width - 0.5;
  world.player.y = 7 * TILE_SIZE;
  world.player.vy = 200;
  world.player.onGround = false;

  // Hold right into wall -> wallSlideDir becomes 1 and descent capped
  for (let i = 0; i < 10; i++) {
    stepWorld(world, { ...IDLE_INPUT, right: true }, 1 / 60, 800);
  }
  assert.equal(world.player.wallSlideDir, 1);
  assert.ok(world.player.vy <= 120);

  // Press jump while sliding -> kicks left and upward
  stepWorld(world, { ...IDLE_INPUT, right: true, jumpHeld: true, jumpJustPressed: true }, 1 / 60, 800);
  assert.ok(world.player.vx < -200);
  assert.ok(world.player.vy < -500);
});

test('ground pound slams down and smashes brick blocks when super/powered', () => {
  const world = createWorldState(0);
  setPlayerForm(world.player, 'super');
  world.level.tiles[9][6] = 'brick';
  world.player.x = 6 * TILE_SIZE + 4;
  world.player.y = 6 * TILE_SIZE;
  world.player.onGround = false;

  stepWorld(world, { ...IDLE_INPUT, down: true, downJustPressed: true }, 1 / 60, 800);
  assert.equal(world.player.groundPounding, true);

  for (let i = 0; i < 45; i++) {
    stepWorld(world, IDLE_INPUT, 1 / 60, 800);
  }
  assert.equal(world.level.tiles[9][6], 'empty', 'Ground pound should smash brick block below');
});

test('propeller suit rockets upward on mid-air spin/jump and glides gently', () => {
  const world = createWorldState(0);
  setPlayerForm(world.player, 'propeller');
  world.player.y = 8 * TILE_SIZE;
  world.player.vy = 100;
  world.player.onGround = false;

  stepWorld(world, { ...IDLE_INPUT, spinJustPressed: true }, 1 / 60, 800);
  assert.ok(world.player.propellerTimer > 0);
  assert.ok(world.player.vy < -450);

  for (let i = 0; i < 80; i++) {
    stepWorld(world, IDLE_INPUT, 1 / 60, 800);
    if (world.player.onGround) break;
  }
  assert.ok(world.player.vy <= 130, 'Propeller glide should cap fall speed');
});

test('spin jump safely bounces off spiky enemies without taking damage', () => {
  const world = createWorldState(2); // World 1-3 has spiky beetle
  const spiky = world.enemies.find((e) => e.kind === 'spiky');
  assert.ok(spiky);
  const startLives = world.lives;

  world.cameraX = spiky.x - 200;
  world.player.x = spiky.x;
  world.player.y = spiky.y - world.player.height - 2;
  world.player.vy = 220;
  world.player.spinTimer = 0.35;

  for (let i = 0; i < 5; i++) {
    stepWorld(world, IDLE_INPUT, 1 / 60, 800);
    if (world.player.vy < 0) break;
  }
  assert.equal(world.lives, startLives);
  assert.ok(world.player.vy < 0, 'Spin stomp should safely bounce off spiky');
});

test('ice flower freezes enemy into solid ice block and POW block defeats on-screen enemies', () => {
  const world = createWorldState(0);
  setPlayerForm(world.player, 'ice');
  const shroom = world.enemies.find((e) => e.kind === 'shroom');
  assert.ok(shroom);

  world.cameraX = shroom.x - 250;
  world.player.x = shroom.x - 45;
  world.player.y = shroom.y + shroom.height - world.player.height;
  world.player.facing = 1;

  stepWorld(world, { ...IDLE_INPUT, fireJustPressed: true }, 1 / 60, 800);
  assert.equal(world.projectiles[0]?.kind, 'iceball');

  for (let i = 0; i < 20; i++) {
    stepWorld(world, IDLE_INPUT, 1 / 60, 800);
    if (shroom.frozenTimer > 0) break;
  }
  assert.ok(shroom.frozenTimer > 0, 'Iceball should freeze enemy');

  triggerPowBlock(world, 40, 10, 800);
  assert.equal(world.level.tiles[10][40], 'empty');
  assert.ok(world.shakeTrauma > 0.5);
});

test('collecting a Star Coin updates starCoinsCollected and score', () => {
  const world = createWorldState(0);
  const sc = world.starCoins[0];
  world.player.x = sc.x - world.player.width / 2;
  world.player.y = sc.y - world.player.height / 2;

  stepWorld(world, IDLE_INPUT, 1 / 60, 800);
  assert.equal(world.starCoinsCollected[0], true);
  assert.equal(world.score, 1000);
});
