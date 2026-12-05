export const TILE_SIZE = 32;
export const LEVEL_ROWS = 15;

export type WorldTheme = 'meadow' | 'cavern' | 'sky';

export type TileKind =
  | 'empty'
  | 'ground'
  | 'brick'
  | 'question_coin'
  | 'question_power'
  | 'question_propeller'
  | 'question_ice'
  | 'question_penguin'
  | 'question_star'
  | 'pow'
  | 'used'
  | 'stone'
  | 'pipe_tl'
  | 'pipe_tr'
  | 'pipe_bl'
  | 'pipe_br'
  | 'bridge'
  | 'flagpole'
  | 'flagtop';

export type EnemyKind = 'shroom' | 'trooper' | 'spiky' | 'snapper';

export interface EnemySpawn {
  kind: EnemyKind;
  col: number;
  row: number;
}

export interface MovingPlatformDef {
  x: number;
  y: number;
  width: number;
  rangeX: number;
  rangeY: number;
  speed: number;
}

export interface StarCoinSpawn {
  index: 0 | 1 | 2;
  col: number;
  row: number;
}

export interface ParsedLevel {
  id: number;
  code: string;
  name: string;
  theme: WorldTheme;
  timeLimit: number;
  cols: number;
  rows: number;
  tiles: TileKind[][];
  coins: Array<{ col: number; row: number }>;
  starCoins: StarCoinSpawn[];
  enemies: EnemySpawn[];
  movingPlatforms: MovingPlatformDef[];
  spawnCol: number;
  spawnRow: number;
  checkpointCol: number;
  flagCol: number;
  castleCol: number;
}

export interface LevelDefinition {
  id: number;
  code: string;
  name: string;
  theme: WorldTheme;
  timeLimit: number;
  grid: string[];
  movingPlatforms?: MovingPlatformDef[];
}

/* Every row in every grid is strictly 120 characters wide.
 * Legend:
 * . = empty
 * # = ground
 * B = brick
 * ? = mystery block (coin)
 * M = mystery block (mushroom / fire flower)
 * L = mystery block (propeller mushroom)
 * I = mystery block (ice flower)
 * U = mystery block (penguin suit)
 * * = mystery block (invincibility star)
 * W = POW block
 * S = hard stone block
 * = = bridge
 * P / p = pipe top left / right
 * | / : = pipe body left / right (or pole when under F)
 * C = floating coin
 * 1 / 2 / 3 = Giant Star Coins 1, 2, 3
 * G = Shroom Walker
 * K = Shell Trooper
 * H = Spiky Beetle
 * V = Pipe Snapper
 * R = Checkpoint banner
 * F = Flagpole top
 * A = Castle anchor
 * @ = Player spawn
 */

function makeRow(segments: string): string {
  if (segments.length !== 120) {
    throw new Error(`Expected 120 columns, got ${segments.length}: ${segments}`);
  }
  return segments;
}

export const LEVEL_DEFINITIONS: LevelDefinition[] = [
  {
    id: 0,
    code: '1-1',
    name: 'Acorn Plains',
    theme: 'meadow',
    timeLimit: 300,
    grid: [
      makeRow('........................................................................................................................'),
      makeRow('..........................................1.............................................................................'),
      makeRow('.......................................................................................3................................'),
      makeRow('...........................................C.C.C........................................................................'),
      makeRow('.....................L....................BBBBBBB........................*............===...............................'),
      makeRow('...............................................................................................................F........'),
      makeRow('................?...?BMB?.....................................B?B..................C.C.C.......................|........'),
      makeRow('..................................................2...............................BBBBBBB......................|........'),
      makeRow('.....................................V..........=====................................................S.........|........'),
      makeRow('............................Pp......Pp...................C.C.........K..........Pp..................SS.........|........'),
      makeRow('...................G........|:..G...|:...W...G...G.......BBB........BBB.........|:......G..G.......SSS.........|........'),
      makeRow('..@.........................|:......|:...............R.....................G....|:................SSSS.........|..A.....'),
      makeRow('############################||######||####..#########||###..##################..||######..#####..######..#####S#########'),
      makeRow('############################||######||####..#########||###..##################..||######..#####..######..###############'),
      makeRow('############################||######||####..#########||###..##################..||######..#####..######..###############'),
    ],
  },
  {
    id: 1,
    code: '1-2',
    name: 'Frosted Cavern',
    theme: 'cavern',
    timeLimit: 300,
    grid: [
      makeRow('BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'),
      makeRow('BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB'),
      makeRow('..............................................................................3.........................................'),
      makeRow('..............C.C.C...................................C.C.C.C................===........................................'),
      makeRow('.............BBBBBBB...............U.................BBBBBBBBB...................*......................................'),
      makeRow('......................1........................................................................................F........'),
      makeRow('.........I..............?B?B?.............K...................................B?B?B............................|........'),
      makeRow('.........................................BBB...........H.......................2...........C.C.................|........'),
      makeRow('................................................................Pp........................BBBB.................|........'),
      makeRow('......................G.........Pp...............R..............|:...W.....G.......H.................S.........|........'),
      makeRow('.................K..............|:......G..G....................|:..................................SS.........|........'),
      makeRow('..@.............BBB......G......|:..............................|:.....K......G.......G............SSS.........|..A.....'),
      makeRow('###############..#####..##########..############..####..########||..#####..#####..######..#####..####S##################'),
      makeRow('###############..#####..##########..############..####..########||..#####..#####..######..#####..#######################'),
      makeRow('###############..#####..##########..############..####..########||..#####..#####..######..#####..#######################'),
    ],
  },
  {
    id: 2,
    code: '1-3',
    name: 'Propeller Peaks',
    theme: 'sky',
    timeLimit: 300,
    movingPlatforms: [
      { x: 24 * TILE_SIZE, y: 10 * TILE_SIZE, width: 3 * TILE_SIZE, rangeX: 3 * TILE_SIZE, rangeY: 0, speed: 1.5 },
      { x: 52 * TILE_SIZE, y: 9 * TILE_SIZE, width: 3 * TILE_SIZE, rangeX: 0, rangeY: 2.2 * TILE_SIZE, speed: 1.8 },
      { x: 76 * TILE_SIZE, y: 9.5 * TILE_SIZE, width: 3 * TILE_SIZE, rangeX: 3 * TILE_SIZE, rangeY: 0, speed: 1.9 },
    ],
    grid: [
      makeRow('..................................................2.....................................................................'),
      makeRow('......................................................................................3.................................'),
      makeRow('........................1...............................................................................................'),
      makeRow('........................C.C.C......................................C.C.C................................................'),
      makeRow('.......................=======.............L......................=======............*..................................'),
      makeRow('...............................................................................................................F........'),
      makeRow('............L....................................?B?B?.............................B?B.........................|........'),
      makeRow('.....................C...........K...................................H.........................................|........'),
      makeRow('....................===.........===...........R........................................C.C...........S.........|........'),
      makeRow('...........?B?...............................===.........K.....W......................=====.........SS.........|........'),
      makeRow('........................................................===.................H......................SSS.........|........'),
      makeRow('..@....G.......H.................................................G................G...............SSSS.........|..A.....'),
      makeRow('###########..######.............########...#######..........########...########..............#########S#################'),
      makeRow('###########..######.............########...#######..........########...########..............###########################'),
      makeRow('###########..######.............########...#######..........########...########..............###########################'),
    ],
  },
];

export function parseLevel(levelIndex: number): ParsedLevel {
  const def = LEVEL_DEFINITIONS[levelIndex] ?? LEVEL_DEFINITIONS[0];
  const rows = def.grid.length;
  const cols = def.grid[0].length;

  const tiles: TileKind[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => 'empty' as TileKind),
  );
  const coins: Array<{ col: number; row: number }> = [];
  const starCoins: StarCoinSpawn[] = [];
  const enemies: EnemySpawn[] = [];

  let spawnCol = 2;
  let spawnRow = rows - 4;
  let checkpointCol = Math.floor(cols * 0.5);
  let flagCol = cols - 9;
  let castleCol = cols - 6;

  for (let r = 0; r < rows; r++) {
    const line = def.grid[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c] ?? '.';
      switch (ch) {
        case '#':
          tiles[r][c] = 'ground';
          break;
        case 'B':
          tiles[r][c] = 'brick';
          break;
        case '?':
          tiles[r][c] = 'question_coin';
          break;
        case 'M':
          tiles[r][c] = 'question_power';
          break;
        case 'L':
          tiles[r][c] = 'question_propeller';
          break;
        case 'I':
          tiles[r][c] = 'question_ice';
          break;
        case 'U':
          tiles[r][c] = 'question_penguin';
          break;
        case '*':
          tiles[r][c] = 'question_star';
          break;
        case 'W':
          tiles[r][c] = 'pow';
          break;
        case 'S':
          tiles[r][c] = 'stone';
          break;
        case '=':
          tiles[r][c] = 'bridge';
          break;
        case 'P':
          tiles[r][c] = 'pipe_tl';
          break;
        case 'p':
          tiles[r][c] = 'pipe_tr';
          break;
        case '|':
          if (r > 0 && (tiles[r - 1][c] === 'flagtop' || tiles[r - 1][c] === 'flagpole')) {
            tiles[r][c] = 'flagpole';
          } else {
            tiles[r][c] = 'pipe_bl';
          }
          break;
        case ':':
          tiles[r][c] = 'pipe_br';
          break;
        case 'C':
          coins.push({ col: c, row: r });
          break;
        case '1':
          starCoins.push({ index: 0, col: c, row: r });
          break;
        case '2':
          starCoins.push({ index: 1, col: c, row: r });
          break;
        case '3':
          starCoins.push({ index: 2, col: c, row: r });
          break;
        case 'G':
          enemies.push({ kind: 'shroom', col: c, row: r });
          break;
        case 'K':
          enemies.push({ kind: 'trooper', col: c, row: r });
          break;
        case 'H':
          enemies.push({ kind: 'spiky', col: c, row: r });
          break;
        case 'V':
          enemies.push({ kind: 'snapper', col: c, row: r });
          break;
        case '@':
          spawnCol = c;
          spawnRow = r;
          break;
        case 'R':
          checkpointCol = c;
          break;
        case 'F':
          flagCol = c;
          tiles[r][c] = 'flagtop';
          break;
        case 'A':
          castleCol = c;
          break;
      }
    }
  }

  return {
    id: def.id,
    code: def.code,
    name: def.name,
    theme: def.theme,
    timeLimit: def.timeLimit,
    cols,
    rows,
    tiles,
    coins,
    starCoins,
    enemies,
    movingPlatforms: (def.movingPlatforms ?? []).map((p) => ({ ...p })),
    spawnCol,
    spawnRow,
    checkpointCol,
    flagCol,
    castleCol,
  };
}
