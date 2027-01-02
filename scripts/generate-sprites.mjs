// Draws the first version of the game's pixel-art sprite sheet from text grids and writes
// src/render/assets/sprites.png plus its PixiJS atlas, sprites.json.
//
// After the first run the PNG is the source of truth: edit it in any pixel-art editor.
// This script refuses to overwrite it unless run with --force (npm run sprites -- --force).
// Plain Node, no dependencies, so it runs the same on Windows, macOS and Linux.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { armourSprites } from './armour-sprites.mjs';
import { scenerySprites } from './scenery-sprites.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'src', 'render', 'assets');
const pngPath = join(outDir, 'sprites.png');
const jsonPath = join(outDir, 'sprites.json');

if (existsSync(pngPath) && !process.argv.includes('--force')) {
  console.log(`${pngPath} already exists, so it was left unchanged (it may hold your edits).`);
  console.log('To replace it with freshly generated art, run: npm run sprites -- --force');
  process.exit(0);
}

// ---------------------------------------------------------------------------------------------
// Palette: one character per colour. '.' is transparent.

const PALETTE = {
  '.': null,
  K: '#0b0d12', // near-black: eyes, outlines
  W: '#ffffff',
  // player (cyan)
  C: '#5ad1ff',
  c: '#1f7fae',
  L: '#c9f3ff',
  // tier 1 red
  R: '#ff5a6a',
  r: '#a3263a',
  Q: '#ffb3bb',
  // tier 2 yellow
  Y: '#ffc93c',
  y: '#a87a12',
  U: '#fff0b0',
  // tier 3 green
  G: '#2fbf71',
  g: '#176b3d',
  H: '#a6f0c6',
  // tier 4 white
  E: '#f2f4f8',
  e: '#8a94a8',
  // boss violet
  V: '#8f4dff',
  v: '#4b1fa3',
  P: '#c9a6ff',
  // pickups
  S: '#7cff9b', // shield green
  s: '#2f9e55',
  O: '#ff9f43', // rapid fire orange
  o: '#b3621a',
  M: '#c38bff', // speed lavender
  m: '#6e3fb3',
  l: '#c8e05a', // grenade lime
  d: '#5f7a1e',
  // shooter purple, with a glowing pink eye like its shots
  T: '#b34dff',
  t: '#5e1f9e',
  I: '#e6bfff',
  J: '#ffd6f5',
  j: '#ff3fd2',
  // bullets and shots
  B: '#ffe66d',
  b: '#b39a2a',
  N: '#ff6bd6', // piercing pink
  n: '#a33688',
  F: '#ff8c1a', // boss shot orange
  f: '#8a3d00',
  // arena
  A: '#141824', // floor
  a: '#181d2b', // floor speckle
  D: '#1c2232', // old grid line colour
  Z: '#3a4560', // border
  z: '#262d40',
  X: '#4d5a7a',
  // walls: stone bricks in the border's blue-greys, a step brighter so they stand out from it
  h: '#7a89b0', // lit top-left edge
  q: '#56648a', // stone
  x: '#3d4766', // shaded bottom-right edge
  k: '#1e2333', // mortar
  // laser red, with a white-hot beam core
  i: '#ff3b3b',
  p: '#8c1020',
  w: '#ffe0e0',
  // built walls: the same bricks as the walls, in the players' cyan, so you can tell yours apart
  1: '#7fd3e6', // lit top-left edge
  2: '#3f8ea6', // stone
  3: '#2a6278', // shaded bottom-right edge
  4: '#12303d', // mortar
  // turret steel
  5: '#b4c0d8',
  6: '#66749a',
  7: '#2e3650',
  // cracked walls: the bricks in dry sand
  8: '#c2ab7d', // lit top-left edge
  9: '#8f7b56', // stone
  0: '#63543a', // shaded bottom-right edge
  // ground: deep snow, sliding ice, and plates of breaking ice with the water under them
  '(': '#566479', // snow
  ')': '#6f7f96', // lit side of a lump
  '[': '#445165', // its shade
  ']': '#25486a', // ice
  '{': '#2f5a80', // a streak of light in it
  '}': '#7fb4d6', // its bright core
  '<': '#3a6a80', // plate
  '>': '#a9dcec', // its lit edge
  '=': '#1d3d4e', // its shaded edge
  '+': '#4b8199', // frost on it
  '-': '#05090e', // open water
  '~': '#12283a', // a glint in it
};

/** What a room's theme paints its edges with, instead of the colours above. */
const THEMES = {
  laser: { A: '#1c1117', a: '#23161d', D: '#2b1a22', Z: '#66343f', z: '#431f29', X: '#84475a', h: '#c07f8c', q: '#8f4f5b', x: '#673843', k: '#33181f' },
  blast: { A: '#1b150f', a: '#221a12', D: '#2c2116', Z: '#694824', z: '#442e18', X: '#8a6030', h: '#b8703a', q: '#865026', x: '#5f371a', k: '#301c0d' },
  grass: { A: '#0f1b14', a: '#132218', D: '#182b1f', Z: '#2f6143', z: '#1d402b', X: '#43815b', h: '#78b48a', q: '#4a8360', x: '#345f45', k: '#14291c' },
  frost: { A: '#16212d', a: '#1c2938', D: '#223142', Z: '#55748c', z: '#34495c', X: '#7496b0', h: '#cfe8f6', q: '#8fb2cb', x: '#64859e', k: '#22323f' },
  fort: { A: '#1d1a11', a: '#252116', D: '#2f2a1b', Z: '#6e623c', z: '#473f26', X: '#8d7f50', h: '#d9c68e', q: '#a59260', x: '#776842', k: '#322b1a' },
  // Basalt, with lava glowing between the stones.
  lava: { A: '#1c1214', a: '#25171a', D: '#301c1e', Z: '#6e3326', z: '#47221d', X: '#94452c', h: '#8b7a7c', q: '#5d4f53', x: '#40353a', k: '#a83a12' },
};
/** A tile in a theme's colours, each of which gets a character of its own that nobody types. */
const themed = (grid, theme) => {
  const first = 0xe000 + 16 * Object.keys(THEMES).indexOf(theme);
  const chars = Object.fromEntries(Object.entries(THEMES[theme]).map(([ch, hex], i) => {
    const own = String.fromCharCode(first + i);
    PALETTE[own] = hex;
    return [ch, own];
  }));
  return grid.map((row) => [...row].map((ch) => chars[ch] ?? ch).join(''));
};

/** The character of any colour, for art that is worked out instead of typed. */
const inks = new Map();
const ink = (hex) => {
  if (!inks.has(hex)) {
    inks.set(hex, String.fromCharCode(0xe800 + inks.size));
    PALETTE[inks.get(hex)] = hex;
  }
  return inks.get(hex);
};

// ---------------------------------------------------------------------------------------------
// Grid helpers. A grid is an array of equal-length strings of palette characters.

const blank = (w, h) => Array.from({ length: h }, () => '.'.repeat(w).split(''));
const toStrings = (cells) => cells.map((row) => row.join(''));
const set = (cells, x, y, ch) => {
  if (y >= 0 && y < cells.length && x >= 0 && x < cells[0].length) cells[y][x] = ch;
};

/** A filled disc of `body` with a 1-pixel `rim`, a small `shine` at top left. */
function disc(size, body, rim, shine) {
  const cells = blank(size, size);
  const c = (size - 1) / 2;
  const r = size / 2;
  const inside = (x, y) => (x - c) ** 2 + (y - c) ** 2 <= (r - 0.25) ** 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!inside(x, y)) continue;
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      cells[y][x] = edge ? rim : body;
    }
  }
  if (shine) {
    const s = Math.max(1, Math.round(size / 7));
    for (let i = 0; i < s; i++) set(cells, Math.round(size * 0.28) + i, Math.round(size * 0.22), shine);
    set(cells, Math.round(size * 0.24), Math.round(size * 0.22) + 1, shine);
  }
  return cells;
}

/** An enemy: a blob with eyes; higher tiers get angry brows (tier 3+) and a fanged mouth (tier 4). */
function enemy(size, tier, body, rim, shine) {
  const cells = disc(size, body, rim, shine);
  const eyeY = Math.round(size * 0.42);
  const left = Math.round(size * 0.3);
  const right = size - 1 - left;
  const eye = size >= 16 ? 2 : 1;
  for (let dx = 0; dx < eye; dx++) {
    for (let dy = 0; dy < 2; dy++) {
      set(cells, left + dx - (eye - 1), eyeY + dy, 'K');
      set(cells, right - dx + (eye - 1), eyeY + dy, 'K');
    }
  }
  if (tier >= 3) {
    // brows slanting down toward the middle
    set(cells, left - eye, eyeY - 2, 'K');
    set(cells, left - eye + 1, eyeY - 1, 'K');
    set(cells, right + eye, eyeY - 2, 'K');
    set(cells, right + eye - 1, eyeY - 1, 'K');
  }
  const mouthY = Math.round(size * 0.7);
  const mouthHalf = Math.max(1, Math.round(size * 0.15));
  const mid = (size - 1) / 2;
  for (let x = Math.ceil(mid - mouthHalf); x <= Math.floor(mid + mouthHalf); x++) set(cells, x, mouthY, 'K');
  if (tier === 4) {
    set(cells, Math.ceil(mid - mouthHalf), mouthY + 1, 'W');
    set(cells, Math.floor(mid + mouthHalf), mouthY + 1, 'W');
  }
  return toStrings(cells);
}

/** The shooter: a purple blob with one big eye that glows the pink of its shots, and a dark muzzle. */
function shooter() {
  const size = 14;
  const cells = disc(size, 'T', 't', 'I');
  // The eye: dark socket, glowing pink ring, hot centre.
  for (let y = 4; y <= 8; y++) for (let x = 4; x <= 9; x++) set(cells, x, y, 'K');
  for (let y = 5; y <= 7; y++) for (let x = 5; x <= 8; x++) set(cells, x, y, 'j');
  set(cells, 6, 6, 'J');
  set(cells, 7, 6, 'J');
  // The muzzle under the eye.
  for (let x = 6; x <= 7; x++) set(cells, x, 10, 'K');
  return toStrings(cells);
}

/** A runner: a wolf's head seen from above, with ears, a snout and slanted eyes, in its tier's colour. */
function runner(size, body, rim, shine) {
  const cells = blank(size, size);
  const mid = (size - 1) / 2;
  // Half its width at a height from 0 to 1: broad at the cheeks, narrow at the snout.
  const half = (t) => (t < 0.2 ? 0 : t < 0.5 ? 0.5 : 0.5 - 0.72 * (t - 0.5)) * size;
  const inside = (x, y) => {
    const t = (y + 0.5) / size;
    const ear = t < 0.45 && Math.abs(Math.abs(x - mid) - 0.33 * size) <= 0.04 * size + 0.3 * t * size * 0.8;
    return y >= 0 && y < size && (ear || Math.abs(x - mid) <= half(t) - 0.2);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!inside(x, y)) continue;
      cells[y][x] = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1) ? rim : body;
    }
  }
  const eyeY = Math.round(size * 0.45);
  const left = Math.round(size * 0.24);
  for (let i = 0; i < 2; i++) for (const x of [left + i, size - 1 - left - i]) set(cells, x, eyeY + i, 'K');
  for (const x of [left + 2, size - 3 - left]) set(cells, x, eyeY - 1, shine);
  for (const x of [Math.floor(mid), Math.ceil(mid)]) set(cells, x, size - 2, 'K');
  return toStrings(cells);
}

/** The sentry: a diamond of dark steel around a red lens. It never moves, so it has no face. */
function sentry() {
  const cells = blank(14, 14);
  for (let y = 0; y < 14; y++) {
    for (let x = 0; x < 14; x++) {
      const d = Math.abs(x - 6.5) + Math.abs(y - 6.5);
      const r = Math.hypot(x - 6.5, y - 6.5);
      if (d <= 7) cells[y][x] = d > 6 ? '5' : r > 3.6 ? '6' : r > 2.9 ? 'K' : r > 1.2 ? 'i' : 'w';
    }
  }
  return toStrings(cells);
}

/** The bomber: a round orange bomb with a burning fuse and angry eyes. */
function bomber() {
  const cells = blank(14, 14);
  disc(12, 'F', 'f', 'U').forEach((row, y) => row.forEach((ch, x) => ch !== '.' && set(cells, x + 1, y + 2, ch)));
  for (const [x, y, ch] of [[7, 2, 'K'], [8, 1, 'K'], [9, 0, 'B'], [10, 0, 'W'], [10, 1, 'B']]) set(cells, x, y, ch);
  for (const [x, y] of [[3, 6], [4, 7], [4, 8], [5, 8], [10, 6], [9, 7], [9, 8], [8, 8], [5, 11], [6, 10], [7, 10], [8, 11]]) set(cells, x, y, 'K');
  return toStrings(cells);
}

/** A snowball: lumps of snow with an angry face, its rim in its tier's colour. */
function snowball(size, rim) {
  const cells = disc(size, 'E', rim, 'W');
  const at = (x) => Math.round((x * size) / 12);
  for (const [x, y] of [[8, 3], [9, 4], [3, 9], [4, 9], [9, 8], [8, 9]]) set(cells, at(x), at(y), 'L');
  for (const [x, y] of [[9, 3], [3, 8], [8, 8]]) set(cells, at(x), at(y), '5');
  for (const [x, y] of [[3, 4], [4, 5], [8, 4], [7, 5], [4, 6], [7, 6]]) set(cells, at(x), at(y), 'K');
  for (let x = at(5); x <= at(6); x++) set(cells, x, at(8), 'K');
  return toStrings(cells);
}

/** A small one that comes out of it: a splinter of ice with spikes to all sides. */
const smallSnowball = [
  '.....CC.....',
  '.C...CC...C.',
  '..CcLLLLcC..',
  '..cLWWLLLc..',
  '..LKWLLKLL..',
  'CCLLKLKLLLCC',
  'CCLLKLKLLLCC',
  '..LLLLLLLL..',
  '..cLLKKLLc..',
  '..CcLLLLcC..',
  '.C...CC...C.',
  '.....CC.....',
];

/** An ice guard: a helmet of blue ice with a dark slit. Its shield is drawn by the game, since it turns. */
function guard() {
  const cells = disc(14, '{', 'c', 'L');
  for (let y = 1; y <= 4; y++) for (const x of [6, 7]) set(cells, x, y, 'L');
  for (let x = 3; x <= 10; x++) for (const y of [6, 7]) set(cells, x, y, 'K');
  for (const x of [4, 9]) set(cells, x, 6, 'C');
  for (const x of [4, 9]) set(cells, x, 7, 'L');
  for (const [x, y] of [[4, 10], [6, 10], [7, 10], [9, 10], [5, 11], [8, 11]]) set(cells, x, y, 'c');
  return toStrings(cells);
}

/** A frost mage: a pointed violet hood with bright eyes, and a staff with a crystal. */
const mage = [
  '......mm......',
  '.....mMMm...L.',
  '.....mMMm..LWL',
  '....mMMPMm..L.',
  '....mMMMPm..5.',
  '...mMKKKKMm.5.',
  '...mKLKKLKm.5.',
  '..mMKLKKLKMm5.',
  '..mMKKKKKKMm5.',
  '.mMMMKKKKMMM5m',
  '.mMPMMMMMMMM5m',
  'mMMPMMMMMMMM5m',
  'mMMMMmMMmMMM5m',
  '.mmmm.mm.mmm5.',
];

/** The boss: a big violet blob with horns, glowing eyes and a toothy grin. */
function boss() {
  const size = 40;
  const cells = disc(size, 'V', 'v', 'P');
  // horns
  for (let i = 0; i < 6; i++) {
    for (let w = 0; w <= Math.floor(i / 2); w++) {
      set(cells, 8 + w - Math.floor(i / 4), 6 - i + 3, 'v');
      set(cells, 31 - w + Math.floor(i / 4), 6 - i + 3, 'v');
    }
  }
  // eyes: 5x4 black with a white glint, under heavy brows
  for (const ex of [11, 24]) {
    for (let y = 15; y < 19; y++) for (let x = ex; x < ex + 5; x++) set(cells, x, y, 'K');
    set(cells, ex + 1, 16, 'W');
  }
  for (let i = 0; i < 6; i++) {
    set(cells, 10 + i, 12 + Math.floor(i / 2), 'v');
    set(cells, 29 - i, 12 + Math.floor(i / 2), 'v');
  }
  // grin with teeth
  for (let x = 12; x <= 27; x++) {
    set(cells, x, 26, 'K');
    set(cells, x, 29, 'K');
  }
  for (let y = 26; y <= 29; y++) {
    set(cells, 11, y, 'K');
    set(cells, 28, y, 'K');
  }
  for (let x = 12; x <= 27; x++) for (let y = 27; y <= 28; y++) set(cells, x, y, (x - 12) % 3 === 2 ? 'K' : 'W');
  return toStrings(cells);
}

/** The laser boss: a red blob with one huge eye that glows like its lasers, and three spikes. */
function laserBoss() {
  const cells = disc(40, 'i', 'p', 'w');
  for (const cx of [9, 20, 30]) for (let i = 0; i < 5; i++) for (let w = -Math.floor(i / 2); w <= Math.floor(i / 2); w++) set(cells, cx + w, (cx === 20 ? 0 : 3) + i, 'p');
  for (let y = 9; y <= 29; y++) {
    for (let x = 9; x <= 30; x++) {
      const d = (x - 19.5) ** 2 + (y - 19) ** 2;
      if (d <= 100) set(cells, x, y, d > 72 ? 'p' : d > 36 ? 'K' : d > 10 ? 'i' : 'w');
    }
  }
  // cross hairs over the eye
  for (let i = 3; i <= 7; i++) for (const [x, y] of [[19 - i, 19], [20 + i, 19], [19, 19 - i], [20, 19 + i]]) set(cells, x, y, 'w');
  for (let x = 14; x <= 25; x++) set(cells, x, 33, x % 3 ? 'K' : 'W');
  return toStrings(cells);
}

/** The wave boss: an orange blob made of rings, with small eyes and a mouth wide open. */
function waveBoss() {
  const cells = disc(40, 'O', 'o', 'U');
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const d = Math.hypot(x - 19.5, y - 19.5);
      if ((d > 15 && d < 16.3) || (d > 11 && d < 12.2)) set(cells, x, y, 'o');
    }
  }
  for (const ex of [11, 25]) {
    for (let y = 12; y < 16; y++) for (let x = ex; x < ex + 4; x++) set(cells, x, y, 'K');
    set(cells, ex + 1, 13, 'W');
  }
  for (let y = 20; y <= 32; y++) for (let x = 12; x <= 27; x++) if ((x - 19.5) ** 2 + (y - 26) ** 2 <= 38) set(cells, x, y, (x - 19.5) ** 2 + (y - 26) ** 2 <= 9 ? 'B' : 'K');
  return toStrings(cells);
}

/** The charging beast: a green bull with bone horns that point ahead, and steaming nostrils. */
function chargeBoss() {
  const cells = disc(40, 'G', 'g', 'H');
  // Horns: out from the forehead, then up.
  [
    '.EE..........',
    '.EE..........',
    'EEe..........',
    'EEe..........',
    'EEE..........',
    'EEEE.........',
    'eEEEEE.......',
    '.eEEEEEEEE...',
    '..eEEEEEEEEE.',
    '...eeEEEEEEEE',
    '.....eeeeeeee',
  ].forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') for (const px of [x, 39 - x]) set(cells, px, y + 2, ch); }));
  // Brows and red eyes.
  for (let i = 0; i < 7; i++) for (const px of [9 + i, 30 - i]) for (let k = 0; k < 2; k++) set(cells, px, 14 + Math.floor(i / 2) + k, 'g');
  for (const ex of [11, 25]) {
    for (let y = 18; y < 21; y++) for (let x = ex; x < ex + 4; x++) set(cells, x, y, 'K');
    for (const x of [ex + 1, ex + 2]) set(cells, x, 19, 'i');
  }
  // The muzzle with its nostrils and a gold ring.
  for (let y = 24; y <= 35; y++) for (let x = 10; x <= 29; x++) if (((x - 19.5) / 9.5) ** 2 + ((y - 29.5) / 6) ** 2 <= 1) set(cells, x, y, 'H');
  for (const nx of [14, 23]) for (let y = 27; y < 30; y++) for (let x = nx; x < nx + 3; x++) set(cells, x, y, 'K');
  for (const [x, y] of [[17, 31], [17, 32], [18, 33], [19, 34], [20, 34], [21, 33], [22, 32], [22, 31]]) set(cells, x, y, 'Y');
  return toStrings(cells);
}

/** The main boss: red, orange and green like the three it stands above, with a crown and one eye of each. */
function mainBoss() {
  const cells = disc(40, 'V', 'v', null);
  const parts = [['i', 'p'], ['O', 'o'], ['G', 'g']];
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      if (cells[y][x] !== 'V') continue;
      const third = x < 13 ? 0 : x < 27 ? 1 : 2;
      const seam = x === 12 || x === 13 || x === 26 || x === 27;
      cells[y][x] = seam ? 'v' : parts[third][(x + y) % 7 === 0 ? 1 : 0];
    }
  }
  // The crown.
  for (let x = 8; x <= 31; x++) {
    const tooth = Math.abs(((x - 8) % 8) - 3.5);
    for (let y = Math.round(2 + tooth * 1.5); y <= 10; y++) set(cells, x, y, y === 10 ? 'y' : 'Y');
  }
  for (const [x, ch] of [[11, 'i'], [12, 'i'], [19, 'E'], [20, 'E'], [27, 'S'], [28, 'S']]) for (const y of [7, 8]) set(cells, x, y, ch);
  // Three eyes.
  for (const [ex, ch] of [[6, 'w'], [17, 'U'], [28, 'H']]) {
    for (let y = 15; y < 21; y++) for (let x = ex; x < ex + 6; x++) set(cells, x, y, 'K');
    for (let y = 17; y < 20; y++) for (let x = ex + 2; x < ex + 4; x++) set(cells, x, y, ch);
  }
  // A mouth full of teeth.
  for (let y = 26; y <= 32; y++) for (let x = 9; x <= 30; x++) if (((x - 19.5) / 11) ** 2 + ((y - 26) / 7) ** 2 <= 1) set(cells, x, y, y < 29 && (x - 9) % 4 < 3 - (y - 26) ? 'W' : 'K');
  return toStrings(cells);
}

/** The Frost King: a face of dark ice with cold eyes, a crown of icicles and a beard of them. His shield and shards are drawn by the game, since they turn. */
function frostKing() {
  const cells = disc(40, '{', 'c', null);
  // Facets of lighter and darker ice.
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      if (cells[y][x] !== '{') continue;
      if ((x + 2 * y) % 17 === 0) cells[y][x] = '}';
      else if ((2 * x - y + 80) % 23 < 2) cells[y][x] = ']';
    }
  }
  // The crown: a silver band with violet stones, and icicles pointing up from it.
  for (const [x, top] of [[7, 5], [13, 2], [19, 0], [25, 2], [31, 5]]) {
    for (let y = top; y <= 11; y++) {
      const half = Math.min(2, Math.floor((y - top) / 2));
      for (let i = -half; i <= half + 1; i++) set(cells, x + i, y, i <= 0 ? 'W' : 'C');
    }
  }
  for (let x = 5; x <= 34; x++) for (let y = 10; y <= 13; y++) set(cells, x, y, y === 10 ? 'W' : y === 13 ? '6' : '5');
  for (const x of [10, 19, 28]) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) set(cells, x + dx, 11 + dy, 'M');
  // Cold eyes under slanting brows.
  for (const [ex, side] of [[9, 1], [24, -1]]) {
    for (let y = 18; y < 23; y++) for (let x = ex; x < ex + 7; x++) set(cells, x, y, 'K');
    for (let i = 0; i < 7; i++) {
      const slant = Math.floor((side > 0 ? i : 6 - i) / 2);
      for (let y = 16; y <= 16 + slant; y++) set(cells, ex + i, y, y === 16 + slant ? 'W' : 'c');
    }
    for (let y = 20; y < 22; y++) for (let x = ex + 2; x < ex + 5; x++) set(cells, x, y, x === ex + 3 ? 'W' : 'C');
  }
  // A mouth, and the beard of icicles around it.
  for (const [i, long] of [5, 8, 6, 10, 8, 11, 8, 10, 6, 8, 5].entries()) {
    const x = 9 + i * 2;
    for (let y = 26; y < 27 + long; y++) for (const dx of [0, 1]) if (cells[y]?.[x + dx] && cells[y][x + dx] !== '.') set(cells, x + dx, y, dx === 0 ? 'L' : y > 24 + long ? 'c' : 'C');
  }
  for (let x = 15; x <= 24; x++) for (let y = 26; y <= 28; y++) set(cells, x, y, y === 26 || x === 15 || x === 24 ? 'W' : 'K');
  return toStrings(cells);
}

// ---------------------------------------------------------------------------------------------
// Hand-drawn sprites.

const player = [
  '....cccccc....',
  '..ccCCCCCCcc..',
  '.cCCLLCCCCCCc.',
  '.cCLLCCCCCCCc.',
  'cCCCCCCCCCCCCc',
  'cCCKKKKKKKKCCc',
  'cCCKLLKKLLKCCc',
  'cCCKKKKKKKKCCc',
  'cCCCCCCCCCCCCc',
  'cCCCCCCCCCCCCc',
  '.cCCCCCCCCCCc.',
  '.cCCCCCCCCCCc.',
  '..ccCCCCCCcc..',
  '....cccccc....',
];

const pickupShield = [
  '..ssssss..',
  '.sSSSSSSs.',
  '.sSWSSSSs.',
  '.sSWSSSSs.',
  '.sSSSSSSs.',
  '.sSSSSSSs.',
  '..sSSSSs..',
  '..sSSSSs..',
  '...sSSs...',
  '....ss....',
];

const pickupRapidFire = [
  '.....oo...',
  '....oOo...',
  '...oOo....',
  '..oOOo....',
  '.oOOOOOOo.',
  '.oooOOOo..',
  '....oOo...',
  '...oOo....',
  '...oo.....',
  '..oo......',
];

const pickupSpeed = [
  '..........',
  'mm...mm...',
  'mMm..mMm..',
  '.mMm..mMm.',
  '..mMm..mMm',
  '..mMm..mMm',
  '.mMm..mMm.',
  'mMm..mMm..',
  'mm...mm...',
  '..........',
];

// A round grenade with its lever and pin ring on top.
const pickupGrenade = [
  '.....KK...',
  '....K..K..',
  '...dddK...',
  '..dlllld..',
  '.dlWlllld.',
  '.dlllllld.',
  '.dlllllld.',
  '.dlllllld.',
  '..dlllld..',
  '...dddd...',
];

// A laser emitter in the bottom-left corner firing a white-hot beam up to the right.
const pickupLaser = [
  '........iw',
  '.......iwi',
  '......iwi.',
  '.....iwi..',
  '....iwi...',
  '.ppiwi....',
  'pippi.....',
  'pipp......',
  'ppp.......',
  '..........',
];

// A grenade in flight: small, so it reads as thrown, not as a pickup.
const grenade = ['..K..', '.ddd.', 'dlWld', 'dllld', '.ddd.'];

const bullet = ['.BB.', 'BWWB', 'BWWB', '.BB.'];

const bulletPiercing = ['.nnnn.', 'nNNNNn', 'nNWWNn', 'nNWWNn', 'nNNNNn', '.nnnn.'];

const bossShot = ['.fff.', 'fFFFf', 'fFWFf', 'fFFFf', '.fff.'];

// The old grid lines live on: a slightly lighter line along the tile's top and left edges.
const floor = [
  'DDDDDDDDDDDDDDDD',
  'DAAAAAAAAAAAAAAA',
  'DAAAAAAAAAaAAAAA',
  'DAAAAAAAAAAAAAAA',
  'DAAAaAAAAAAAAAAA',
  'DAAAAAAAAAAAAAAA',
  'DAAAAAAAAAAAAaAA',
  'DAAAAAAAAAAAAAAA',
  'DAAAAAAaAAAAAAAA',
  'DAAAAAAAAAAAAAAA',
  'DAAAAAAAAAAAAAAA',
  'DAaAAAAAAAAAAAAA',
  'DAAAAAAAAAAaAAAA',
  'DAAAAAAAAAAAAAAA',
  'DAAAAAAAAAAAAAAA',
  'DAAAAAaAAAAAAAAA',
];

const border = ['XZZZXZZZ', 'ZzzzZzzz', 'ZzzzZzzz', 'zzzzzzzz', 'ZZXZZZXZ', 'zzZzzzZz', 'zzZzzzZz', 'zzzzzzzz'];

// One 10 × 10 wall tile (20 units: one wall thickness): two courses of bricks with offset joints, so
// it repeats seamlessly in both directions.
const wall = [
  'hhhhkhhhhk',
  'hqqxkhqqxk',
  'hqqxkhqqxk',
  'xxxxkxxxxk',
  'kkkkkkkkkk',
  'hhkhhhhkhh',
  'qxkhqqxkhq',
  'qxkhqqxkhq',
  'xxkxxxxkxx',
  'kkkkkkkkkk',
];

/** A repeatable number from 0 to 1 for a pixel. */
const speckle = (x, y, seed) => {
  let n = Math.imul((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return ((n ^ (n >>> 16)) >>> 0) / 2 ** 32;
};

// Ground tiles. Deep snow: soft lumps, lit from the top left.
function groundSnow() {
  const size = 32;
  const cells = Array.from({ length: size }, () => Array(size).fill('('));
  const put = (x, y, ch) => set(cells, (x + size) % size, (y + size) % size, ch);
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const x = gx * 8 + Math.floor(speckle(gx, gy, 1) * 5);
      const y = gy * 8 + Math.floor(speckle(gx, gy, 2) * 5);
      const w = 3 + Math.floor(speckle(gx, gy, 3) * 3);
      for (let i = 0; i < w; i++) put(x + i, y, ')');
      put(x - 1, y + 1, ')');
      for (let i = 0; i < w; i++) put(x + i + 1, y + 2, '[');
      put(x + w + 1, y + 1, '[');
    }
  }
  return toStrings(cells);
}

// Sliding ice: smooth, with long slanting streaks of light.
function groundIce() {
  const size = 32;
  const cells = Array.from({ length: size }, () => Array(size).fill(']'));
  const streak = (at, from, to, ch) => {
    for (let i = from; i < to; i++) set(cells, (at + i) % size, (size - 1 - i + size) % size, ch);
  };
  for (const [at, from, to] of [[2, 3, 25], [3, 1, 27], [4, 4, 22], [17, 10, 30], [18, 8, 28]]) streak(at, from, to, '{');
  streak(3, 8, 19, '}');
  streak(18, 16, 22, '}');
  return toStrings(cells);
}

// A plate of breaking ice: a slab with lit and shaded edges, so that each can be told from the next.
function groundPlate() {
  const size = 40;
  const cells = Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => (speckle(x >> 1, y >> 1, 7) > 0.93 ? '+' : '<')));
  for (let i = 0; i < size; i++) {
    for (const [x, y] of [[i, 0], [0, i]]) set(cells, x, y, '>');
    for (const [x, y] of [[i, size - 1], [size - 1, i]]) set(cells, x, y, '=');
  }
  for (let i = 1; i < size - 1; i++) {
    for (const [x, y] of [[i, 1], [1, i]]) set(cells, x, y, '+');
    for (const [x, y] of [[i, size - 2], [size - 2, i]]) set(cells, x, y, '=');
  }
  return toStrings(cells);
}

// Lava: a dark red crust with bright cracks between its plates. Water: blue, with ripples lying across it.
// Their colours have characters of their own that nobody types.
const [CRUST, CRUST_LIT, GLOW, HOT, POOL, POOL_DEEP, RIPPLE, GLINT] = ['#6b1a0c', '#8c260e', '#cf4d10', '#ff9d2e', '#1f6a94', '#1a5a80', '#4fa3c9', '#b5e6f5'].map((hex, i) => {
  const ch = String.fromCharCode(0xe100 + i);
  PALETTE[ch] = hex;
  return ch;
});
/** Plates of crust around scattered middles: a pixel as far from its second nearest as from its nearest is a crack. */
const crustAt = (x, y, size, across, seed) => {
  const near = [];
  const cell = size / across;
  for (let gy = -1; gy <= across; gy++) {
    for (let gx = -1; gx <= across; gx++) {
      const [cx, cy] = [(gx + across) % across, (gy + across) % across];
      near.push(Math.hypot(gx * cell + speckle(cx, cy, seed) * cell - x, gy * cell + speckle(cx, cy, seed + 1) * cell - y));
    }
  }
  near.sort((a, b) => a - b);
  const gap = near[1] - near[0];
  return gap < 0.5 ? HOT : gap < 1.7 ? GLOW : speckle(x >> 1, y >> 1, seed + 2) > 0.8 ? CRUST_LIT : CRUST;
};
const groundLava = () => toStrings(Array.from({ length: 32 }, (_, y) => Array.from({ length: 32 }, (_, x) => crustAt(x, y, 32, 4, 21))));
function groundWater() {
  const size = 32;
  const cells = Array.from({ length: size }, (_, y) => Array.from({ length: size }, () => (y % 8 < 4 ? POOL : POOL_DEEP)));
  for (let i = 0; i < 9; i++) {
    const [x, y, w] = [Math.floor(speckle(i, 0, 31) * size), (i * 7 + 2) % size, 5 + Math.floor(speckle(i, 1, 31) * 6)];
    for (let k = 0; k < w; k++) set(cells, (x + k) % size, (y + (k === 0 || k === w - 1 ? 1 : 0)) % size, RIPPLE);
    if (i % 3 === 0) for (let k = 2; k < 5; k++) set(cells, (x + k) % size, y, GLINT);
  }
  return toStrings(cells);
}

/** A volcano from above: a slope of dark stone with streams running down it, around a crater full of lava. */
function volcano() {
  const size = 64;
  const c = (size - 1) / 2;
  return toStrings(Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => {
    const r = Math.hypot(x - c, y - c);
    const a = Math.atan2(y - c, x - c);
    const edge = 31 - 2.5 * speckle(Math.floor(((a + Math.PI) / (2 * Math.PI)) * 28), 0, 41);
    if (r > edge) return '.';
    if (r < 23) return crustAt(x, y, size, 7, 43);
    if (r < 25) return GLOW;
    const stream = Math.cos(5 * a + 0.5 * Math.sin(r)) > 0.965;
    if (stream) return GLOW;
    if (r > edge - 1.2) return 'K';
    // Lit from the top left.
    return speckle(x >> 1, y >> 1, 45) > 0.85 ? '7' : Math.cos(a + (3 * Math.PI) / 4) > 0.35 ? 'e' : '6';
  })));
}

// The volcano's enemies. All have fire in them, and stand out on floor, lava and water.
/** A fire hound: a runner's head, glowing dark red, with a burning rim. */
const hound = () => runner(14, 'p', 'F', 'B').map((row, y) => (y < 10 ? row.replaceAll('K', 'W') : row));
/** A fire spitter: a round oven with its mouth wide open. */
function spitter() {
  const cells = disc(14, 'i', 'K', 'Q');
  for (const x of [4, 9]) for (const y of [3, 4]) set(cells, x, y, 'K');
  for (let y = 6; y <= 11; y++) for (let x = 3; x <= 10; x++) {
    const r = Math.hypot((x - 6.5) / 4, (y - 8.5) / 3);
    if (r <= 1) set(cells, x, y, r > 0.75 ? 'K' : r > 0.45 ? 'F' : 'B');
  }
  return toStrings(cells);
}
/** A magma golem: blocks of stone held together by lava. */
const golem = [
  '...KKKKKKKK...',
  '..K5e5ee566K..',
  '.K5eeeeeee66K.',
  'KKeBBeeeBBe6KK',
  'K5eBWeeeWBe66K',
  'K5eeeeFeeee66K',
  'KFFFeeFFeeFFFK',
  'K5eFFFBFFFF66K',
  'K5eeeFFFeee66K',
  'KeeeFFeeFee66K',
  'KK6FF6666FF6KK',
  '.KFF666666FFK.',
  '..K66666666K..',
  '...KKKKKKKK...',
];

/** The Volcano King: a mountain of basalt with lava in its cracks, a crater burning on his head, and eyes of fire. */
function volcanoKing() {
  const cells = disc(40, 'e', 'K', null);
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      if (cells[y][x] !== 'e') continue;
      const ground = crustAt(x, y, 40, 4, 51);
      cells[y][x] = ground === HOT ? HOT : ground === GLOW ? GLOW : x + y < 34 ? '6' : '7';
    }
  }
  // The crater, with flames standing out of it.
  for (let x = 8; x <= 31; x++) {
    const flame = Math.round(3.5 + 3 * Math.sin(x * 1.3) + Math.abs(x - 19.5) / 5);
    for (let y = Math.max(0, flame - 2); y <= 10; y++) set(cells, x, y, y < flame ? 'F' : y < 8 ? 'B' : 'K');
  }
  for (let x = 6; x <= 33; x++) for (const y of [10, 11, 12]) set(cells, x, y, y === 10 ? '5' : y === 11 ? '6' : 'K');
  // Eyes under heavy brows.
  for (const [ex, side] of [[8, 1], [24, -1]]) {
    for (let y = 16; y < 23; y++) for (let x = ex; x < ex + 8; x++) set(cells, x, y, 'K');
    for (let i = 0; i < 8; i++) {
      const slant = Math.floor((side > 0 ? i : 7 - i) / 2);
      for (let y = 15; y <= 16 + slant; y++) set(cells, ex + i, y, y === 16 + slant ? '5' : '6');
    }
    for (let y = 20; y < 22; y++) for (let x = ex + 2; x < ex + 6; x++) set(cells, x, y, x === ex + 3 || x === ex + 4 ? 'W' : 'B');
  }
  // A mouth full of lava with teeth of stone.
  for (let y = 27; y <= 34; y++) for (let x = 9; x <= 30; x++) {
    const r = ((x - 19.5) / 11) ** 2 + ((y - 27) / 8) ** 2;
    if (r <= 1) set(cells, x, y, r > 0.8 || y === 27 ? 'K' : (x - 9) % 5 < 3 - (y - 28) ? '5' : y > 30 ? 'B' : 'F');
  }
  return toStrings(cells);
}

// The hole it leaves: open water with a jagged edge of ice.
function groundHole() {
  const size = 40;
  const cells = Array.from({ length: size }, () => Array(size).fill('-'));
  for (let i = 0; i < size; i++) {
    const deep = (side) => 1 + Math.floor(speckle(i >> 1, side, 11) * 3);
    for (let side = 0; side < 4; side++) {
      const d = deep(side);
      for (let k = 0; k <= d; k++) {
        const ch = k === d ? '>' : '<';
        const [x, y] = [[i, k], [k, i], [i, size - 1 - k], [size - 1 - k, i]][side];
        set(cells, x, y, ch);
      }
    }
  }
  for (const [x, y, w] of [[10, 13, 7], [22, 20, 9], [13, 28, 6]]) for (let i = 0; i < w; i++) set(cells, x + i, y, '~');
  return toStrings(cells);
}

/** A built wall's tile: the wall tile's bricks in the built-wall colours. */
const BUILT = { h: '1', q: '2', x: '3', k: '4' };
const wallBuilt = wall.map((row) => [...row].map((ch) => BUILT[ch] ?? ch).join(''));
/** The Frost King's walls: clear ice with slanting lights, lit at the top left. */
const wallIce = Array.from({ length: 10 }, (_, y) =>
  Array.from({ length: 10 }, (_, x) => (x === 0 || y === 0 ? 'W' : x === 9 || y === 9 ? 'c' : (x + y) % 10 === 4 ? 'W' : (x + y) % 10 === 5 || (x + y) % 10 === 8 ? 'L' : 'C')).join(''),
);

/** A turret: a steel disc with a dark ring and a glowing cyan eye (it's on your side). */
function turret() {
  const size = 16;
  const cells = disc(size, '6', '7', '5');
  for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) if ((x - 7.5) ** 2 + (y - 7.5) ** 2 <= 14) set(cells, x, y, '7');
  for (let y = 5; y <= 10; y++) for (let x = 5; x <= 10; x++) if ((x - 7.5) ** 2 + (y - 7.5) ** 2 <= 7) set(cells, x, y, 'C');
  for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) set(cells, x, y, 'L');
  // four bolts round the rim
  for (const [x, y] of [[7, 1], [1, 7], [14, 8], [8, 14]]) set(cells, x, y, '5');
  return toStrings(cells);
}

// An adventure's items: 12 × 12, so they stand out from Survival's pickups.
const itemSpeed = [
  '............',
  '...mmmm.....',
  'W..mMMm.....',
  '...mMMm.....',
  'WW.mMMm.....',
  '...mMMmm....',
  'WW.mMMMMmm..',
  '...mMMMMMMm.',
  'W..mMMMMMMMm',
  '...mmmmmmmmm',
  '...KKK..KKK.',
  '............',
];
const itemAttackSpeed = [
  '......oo....',
  '.....oOo....',
  '....oOo..BB.',
  '...oOOo..BB.',
  '..oOOOOo....',
  '..ooOOOOo.BB',
  '....oOOo..BB',
  '....oOo.....',
  '...oOo...BB.',
  '...oo....BB.',
  '..oo........',
  '............',
];
const itemKey = [
  '..yyyy......',
  '.yUUYYy.....',
  'yUy..yYy....',
  'yU....Yy....',
  'yY....Yy....',
  'yYy..yYy....',
  '.yYYYYYYy...',
  '..yyyyyYYy..',
  '.......yYYy.',
  '......yYyYYy',
  '.......y.yYy',
  '..........y.',
];
const itemDynamite = [
  '........BF..',
  '.......KFB..',
  '......K.....',
  '.....K......',
  '.pppppppppp.',
  '.piwpiwpiwp.',
  '.piipiipiip.',
  '.KKKKKKKKKK.',
  '.piipiipiip.',
  '.piipiipiip.',
  '.piipiipiip.',
  '.pppppppppp.',
];
const itemLetter = [
  '............',
  '.eeeeeee....',
  '.eWWWWWee...',
  '.eWWWWWeee..',
  '.eWKKKWWWWe.',
  '.eWWWWWWWWe.',
  '.eWKKKKKKWe.',
  '.eWWWWWWWWe.',
  '.eWKKKKKKWe.',
  '.eWWWWWWWWe.',
  '.eeeeeeeeee.',
  '............',
];
const itemHeart = [
  '............',
  '..rrr..rrr..',
  '.rRRRrrRRRr.',
  'rRQQRRRRRRRr',
  'rRQRRRRRRRRr',
  'rRRRRRRRRRRr',
  '.rRRRRRRRRr.',
  '..rRRRRRRr..',
  '...rRRRRr...',
  '....rRRr....',
  '.....rr.....',
  '............',
];
const itemDamage = [
  '.....pp.....',
  '....piip....',
  '...piiiip...',
  '..piiWWiip..',
  '.piiWppWiip.',
  'piiip..piiip',
  'ppp.pppp.ppp',
  '...piiiip...',
  '..piiWWiip..',
  '.piiWppWiip.',
  'piiip..piiip',
  'ppp......ppp',
];
const itemLife = [
  '............',
  '..sss..sss..',
  '.sSSSssSSSs.',
  'sSSSSWWSSSSs',
  'sSSSSWWSSSSs',
  'sSSWWWWWWSSs',
  '.sSWWWWWWSs.',
  '..sSSWWSSs..',
  '...sSWWSs...',
  '....sSSs....',
  '.....ss.....',
  '............',
];
/** A short gun. All weapons point to the right: in a player's hand they are turned to where they aim. */
const itemPistol = [
  '............',
  '............',
  '.K........K.',
  '.KeeeeeeeeEK',
  '.KeEEEEEEEEK',
  '.KhhhhhhhKK.',
  '..KoohKKK...',
  '..KooK......',
  '.KooK.......',
  '.KooK.......',
  '..KK........',
  '............',
];
const itemShotgun = [
  '............',
  '............',
  '............',
  '..........KK',
  '.K.KKKKKKEEK',
  'KooKeeeeeeeK',
  'KoooOOOOKeeK',
  'KooooKOOKKKK',
  '.KoK.KKK....',
  '..K.........',
  '............',
  '............',
];
const itemSniperRifle = [
  '............',
  '............',
  '...KKKK.....',
  '...KCLK.....',
  '.K.KKKK.....',
  'KssKeeeeeEEE',
  'KsSSSsKKKKKK',
  'KssKKsK.....',
  '.KK..KK.....',
  '............',
  '............',
  '............',
];
/** A wooden wand with a star. */
const itemWand = [
  '............',
  '............',
  '.........U..',
  '........UWU.',
  '.......UWWWU',
  'KoOoOoOoUWU.',
  'KoooooooKU..',
  '.KKKKKKK....',
  '............',
  '............',
  '............',
  '............',
];
const itemStormStaff = [
  '............',
  '............',
  '.......KCK..',
  '......KCLCK.',
  'KKKKKKKCLLCK',
  'KcCccCcLLWLK',
  'KKKKKKKCLLCK',
  '......KCLCK.',
  '.......KCK..',
  '............',
  '............',
  '............',
];
const itemFireStaff = [
  '............',
  '.......F....',
  '......FOF...',
  '.....FFYOF..',
  'KKKKKKOYUYF.',
  'KfoffofYUWUF',
  'KKKKKKOYUYF.',
  '.....FFYOF..',
  '......FOF...',
  '.......F....',
  '............',
  '............',
];
const itemKnife = [
  '............',
  '............',
  '............',
  '............',
  '....KKKKKK..',
  'KKKKEEEEEEK.',
  'KooKEeeeeeEK',
  'KKKKKKKKKKK.',
  '............',
  '............',
  '............',
  '............',
];
const itemSword = [
  '............',
  '............',
  '...K........',
  '..KYKKKKKK..',
  'KKKYEEEEEEK.',
  'KooYWWWWWWEK',
  'KKKYeeeeeeK.',
  '..KYKKKKKK..',
  '...K........',
  '............',
  '............',
  '............',
];
const itemSpear = [
  '............',
  '............',
  '............',
  '........K...',
  '.......KeKK.',
  'KKKKKKKEEEEK',
  'KoooooOWWWWW',
  'KKKKKKKEEEEK',
  '.......KeKK.',
  '........K...',
  '............',
  '............',
];
/** A fat gun with a tank of goo, loaded with a ball. */
const itemGoogleBlaster = [
  '............',
  '..KKKK......',
  '.KSSSSK.....',
  '.KSHHSKKKK..',
  'KKKKKKKeeKSS',
  'KeeeeeeeKSHS',
  'KeGSGSGSKSSS',
  'KeeeeeeeKSSS',
  'KhhhhhKeeKSS',
  '.KeK..KKKK..',
  '.KeK........',
  '..K.........',
];
const itemLeatherCap = [
  '............',
  '............',
  '....KKKK....',
  '..KKooooKK..',
  '.KoooOOoooK.',
  '.KooOOOOooK.',
  'KoooOOOOoooK',
  'Kooooooooooo',
  'KffffffffffK',
  '.KKKKKKKKKK.',
  '............',
  '............',
];
const itemShoulderPads = [
  '............',
  '............',
  '.KKKK..KKKK.',
  'KoOOoKKoOOoK',
  'KOOOoKKoOOOK',
  'KoOoooooooOK',
  'KoooffffoooK',
  'KffK....KffK',
  '.KK......KK.',
  '............',
  '............',
  '............',
];
const itemLeatherVest = [
  '............',
  '..KKK..KKK..',
  '.KoooKKoooK.',
  '.KoOooooOoK.',
  '.KKOooooOKK.',
  '..KoofFooK..',
  '..KoofFooK..',
  '..KfffFffK..',
  '..KoofFooK..',
  '..KooooooK..',
  '..KKKKKKKK..',
  '............',
];
const itemLeatherBoots = [
  '............',
  '............',
  '.KKKK.KKKK..',
  '.KOoK.KOoK..',
  '.KOoK.KOoK..',
  '.KOoK.KOoK..',
  '.KoooKKoooK.',
  '.KooooKooooK',
  '.KffffKffffK',
  '.KKKKKKKKKKK',
  '............',
  '............',
];
/** Three fat brass rounds with red tips. */
const itemHeavyRounds = [
  '............',
  '.pp..pp..pp.',
  '.ii..ii..ii.',
  '.ii..ii..ii.',
  '.pp..pp..pp.',
  '.UY..UY..UY.',
  '.UY..UY..UY.',
  '.YY..YY..YY.',
  '.YY..YY..YY.',
  '.YY..YY..YY.',
  '.yy..yy..yy.',
  '............',
];
const itemPiercing = [
  '..........nn',
  '........nnNn',
  '......nnNNNn',
  '....nnNNWNn.',
  '...nNNNWNNn.',
  '...nNNWNNn..',
  '..nnnWNNNn..',
  '.nNNnnNnn...',
  'nNWn.nnn....',
  'nNn.........',
  '.n..........',
  '............',
];
const itemShield = [
  '.ssssssssss.',
  'sSSSSssSSSSs',
  'sSWWSssSSSSs',
  'sSWSSssSSSSs',
  'sSWSSssSSSSs',
  'sssssssssss' + 's',
  'sSSSSssSSSSs',
  '.sSSSssSSSs.',
  '.sSSSssSSSs.',
  '..sSSssSSs..',
  '...sSssSs...',
  '....ssss....',
];
/** A laser bot to carry: a round drone with one large eye and a rotor. */
const itemLaserBot = [
  '.CCCC..CCCC.',
  '.....KK.....',
  '...cccccc...',
  '..cCCCCCCc..',
  '.cCCKKKKCCc.',
  '.cCKLLLLKCc.',
  '.cCKLWWLKCc.',
  '.cCKLLLLKCc.',
  '.cCCKKKKCCc.',
  '..cCCCCCCc..',
  '...cccccc...',
  '....K..K....',
];
/** The same one flying around its owner. */
const laserBot = ['CCC..CCC', '..cccc..', '.cCCCCc.', 'cCKLLKCc', 'cCKLWKCc', '.cCCCCc.', '..cccc..', '..K..K..'];
/** The blast wave: rings around a bright middle. */
const itemBlastWave = [
  '....CCCC....',
  '..CC....CC..',
  '.C........C.',
  '.C..cLLc..C.',
  'C..cL..Lc..C',
  'C..L.WW.L..C',
  'C..L.WW.L..C',
  'C..cL..Lc..C',
  '.C..cLLc..C.',
  '.C........C.',
  '..CC....CC..',
  '....CCCC....',
];
/** The ring cannon: barrels to all sides. */
const itemRingCannon = [
  '.....EE.....',
  '.ee..EE..ee.',
  '.eEe.ee.eEe.',
  '..eEyyyyEe..',
  '...yYYYYy...',
  'EEeyYUUYyeEE',
  'EEeyYUUYyeEE',
  '...yYYYYy...',
  '..eEyyyyEe..',
  '.eEe.ee.eEe.',
  '.ee..EE..ee.',
  '.....EE.....',
];
/** Dash: arrows that fly to the right. */
const itemDash = [
  '............',
  '..L....L....',
  '..CL...CL...',
  '...CL...CL..',
  '....CL...CL.',
  'cc.ccCL.ccCL',
  'cc.ccCL.ccCL',
  '....CL...CL.',
  '...CL...CL..',
  '..CL...CL...',
  '..C....C....',
  '............',
];
/** Ricochet: a shot that turns back at a wall. */
const itemRicochet = [
  '.........hqq',
  'b........hqx',
  'Bb.......kkk',
  '.Bb......hqq',
  '..BBb....hqx',
  '....BBb..kkk',
  '......BB.hqq',
  '....BBb..hqx',
  '..BBb....kkk',
  'BBb......hqq',
  'WBB......hqx',
  'BB.......kkk',
];
/** Frost rounds: a flake of ice. */
const itemFrostRounds = [
  '.....LL.....',
  '.C..CLLC..C.',
  '.LL..LL..LL.',
  '..LL.LL.LL..',
  '.C.LLWWLL.C.',
  'LLLLWWWWLLLL',
  'LLLLWWWWLLLL',
  '.C.LLWWLL.C.',
  '..LL.LL.LL..',
  '.LL..LL..LL.',
  '.C..CLLC..C.',
  '.....LL.....',
];
/** A turret to carry: smaller than a placed one, with its legs folded out. */
function itemTurret() {
  const cells = disc(12, '6', '7', '5');
  for (let y = 4; y <= 7; y++) for (let x = 4; x <= 7; x++) set(cells, x, y, 'C');
  for (const [x, y] of [[0, 0], [11, 0], [0, 11], [11, 11], [1, 1], [10, 1], [1, 10], [10, 10]]) set(cells, x, y, '7');
  return toStrings(cells);
}

/** A cracked wall's tile: the wall's bricks in sand colours, with a dark crack running through. */
const CRACKED = { h: '8', q: '9', x: '0', k: 'k' };
const crack = [[2, 0], [3, 1], [3, 2], [4, 3], [5, 3], [5, 4], [4, 5], [4, 6], [5, 7], [6, 8], [6, 9], [7, 2], [6, 3], [8, 1], [2, 6], [1, 7]];
const wallCracked = wall.map((row, y) => [...row].map((ch, x) => (crack.some(([cx, cy]) => cx === x && cy === y) ? 'K' : (CRACKED[ch] ?? ch))).join(''));
/** A door's tile: warm wooden planks. */
const door = Array.from({ length: 10 }, (_, y) => (y === 9 ? 'ffffffffff' : 'Ooofoooofo'));
/** The lock in the middle of a door: a gold plate with a keyhole. */
const lock = ['.yyyyyy.', '.yUYYYy.', '.yYKKYy.', '.yYKKYy.', '.yYKKYy.', '.yYKKYy.', '.yYYYYy.', '.yyyyyy.'];
/** The same place on a door that opens when its room is cleared: a skull. */
const skull = ['.KKKKKK.', 'KEEEEEEK', 'KEKEEKEK', 'KEKEEKEK', 'KEEKKEEK', '.KEEEEK.', '.KEKKEK.', '..KKKK..'];

/** A gold coin. */
const coin = ['..yyyy..', '.yUYYYy.', 'yUYYYYYy', 'yYYyyYYy', 'yYYyyYYy', 'yYYYYYYy', '.yYYYYy.', '..yyyy..'];

/** A market stall from the front: a striped roof, goods on a counter. */
function shop() {
  const cells = Array.from({ length: 28 }, () => Array(28).fill('.'));
  const fill = (x0, y0, x1, y1, ch) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells[y][x] = ch;
  };
  // Posts and the dark inside.
  fill(3, 11, 24, 17, 'K');
  fill(2, 10, 3, 26, 'o');
  fill(24, 10, 25, 26, 'o');
  // The roof: red and white stripes with a scalloped edge.
  for (let x = 1; x <= 26; x++) {
    const stripe = Math.floor((x - 1) / 4) % 2 ? 'E' : 'R';
    const shade = stripe === 'E' ? 'e' : 'r';
    const inset = x < 3 || x > 24 ? 2 : 0;
    fill(x, 2 + inset, x, 9, stripe);
    cells[10][x] = shade;
    if ((x - 1) % 4 === 1 || (x - 1) % 4 === 2) cells[11][x] = shade;
  }
  // Goods: a heart, a violet and an orange box, a coin.
  fill(6, 15, 8, 17, 'R');
  fill(11, 14, 13, 17, 'M');
  fill(16, 15, 18, 17, 'O');
  fill(20, 15, 22, 17, 'Y');
  // The counter.
  fill(1, 18, 26, 19, 'O');
  fill(2, 20, 25, 26, 'o');
  for (const x of [7, 13, 19]) fill(x, 20, x, 26, 'f');
  fill(1, 27, 26, 27, 'f');
  return cells.map((row) => row.join(''));
}

// Puzzles. A floor plate: a round slab in a dark groove; lit, its whole face glows.
function floorPlate(lit) {
  const size = 30;
  const cells = blank(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x - 14.5, y - 14.5);
      if (r > 14.9) continue;
      const up = x + y < 29;
      if (r > 13.4) cells[y][x] = lit ? 'L' : up ? '7' : '6';
      else if (r > 11.6) cells[y][x] = 'K';
      else if (r > 10.2) cells[y][x] = lit ? 'W' : up ? '5' : '7';
      else if (lit) cells[y][x] = r < 4.5 ? 'W' : r < 7.5 ? 'L' : 'C';
      else cells[y][x] = r < 4.5 && r > 2.8 ? '7' : '6';
    }
  }
  return toStrings(cells);
}
// A target: dark rings on a stand, and white-hot in the middle once it is hit.
function target(lit) {
  const size = 16;
  const cells = blank(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x - 7.5, y - 7.5);
      if (r > 7.9) continue;
      if (lit) cells[y][x] = r > 6.6 ? 'K' : r > 4.6 ? 'U' : 'W';
      else cells[y][x] = r > 6.6 ? 'K' : r > 4.8 ? 'E' : r > 2.9 ? 'p' : r > 1.2 ? 'E' : 'K';
    }
  }
  return toStrings(cells);
}
// A block to push: dressed stone with iron edges and a boss in the middle.
function block() {
  const size = 20;
  const cells = Array.from({ length: size }, () => Array(size).fill('6'));
  for (let i = 0; i < size; i++) {
    for (const [x, y] of [[i, 0], [0, i]]) set(cells, x, y, 'W');
    for (const [x, y] of [[i, size - 1], [size - 1, i]]) set(cells, x, y, 'K');
  }
  for (let i = 1; i < size - 1; i++) {
    for (const [x, y] of [[i, 1], [1, i]]) set(cells, x, y, '5');
    for (const [x, y] of [[i, size - 2], [size - 2, i]]) set(cells, x, y, '7');
  }
  // Arrows to all sides: it can be pushed.
  for (const [x, y] of [[9, 4], [10, 4], [8, 5], [9, 5], [10, 5], [11, 5]]) {
    set(cells, x, y, 'E');
    set(cells, x, 19 - y, 'E');
    set(cells, y, x, 'E');
    set(cells, 19 - y, x, 'E');
  }
  for (let y = 8; y <= 11; y++) for (let x = 8; x <= 11; x++) set(cells, x, y, '7');
  return toStrings(cells);
}
// The spot where one belongs: a dashed square with a cross.
function spot() {
  const size = 20;
  const cells = blank(size, size);
  for (let i = 0; i < size; i++) {
    if (i % 5 === 2) continue;
    for (const [x, y] of [[i, 0], [0, i], [i, size - 1], [size - 1, i]]) set(cells, x, y, 'E');
  }
  for (let i = 5; i < 15; i++) {
    for (const [x, y] of [[i, i], [i, 19 - i], [i + 1, i], [i + 1, 19 - i]]) set(cells, x, y, 'e');
  }
  return toStrings(cells);
}
// A lever in its slot, leaning left, or right once it is flipped.
const lever = [
  '..RR............',
  '.RQRR...........',
  '.RRRR...........',
  '..RRe...........',
  '....ee..........',
  '.....ee.........',
  '......ee........',
  '.......ee.......',
  '..77777777777...',
  '.7666666666667..',
  '.76KKKKKKKKK67..',
  '.7666666666667..',
  '.7777777777777..',
  '..KKKKKKKKKKK...',
  '................',
  '................',
];
const leverOn = lever.map((row) => [...row.slice(0, 15)].reverse().join('').replace(/[RQ]/g, (ch) => (ch === 'R' ? 'S' : 'W')) + '.');
// A gate of iron bars, and the rail it leaves in the floor when it is open.
const gateTile = ['5555555555', '7777777777', '..56..56..', '..56..56..', '..56..56..', '..56..56..', '..56..56..', '..56..56..', '5555555555', '7777777777'];
const gateRail = ['..........', '..........', '..........', '7777777777', '..K....K..', '..K....K..', '7777777777', '..........', '..........', '..........'];
/** On a door that a puzzle opens: a piece of a jigsaw. */
const jigsaw = ['..KKKK..', '..KSSK..', 'KKKSSKKK', 'KSSSSSSK', 'KSSSSSKK', 'KSSSSSSK', 'KSSSSSSK', 'KKKKKKKK'];
/** The fourth shot of someone with a Power core. */
const bulletStrong = ['.oOOo.', 'oOUUOo', 'OUWWUO', 'OUWWUO', 'oOUUOo', '.oOOo.'];

// Materials and what a craftsman makes of them.
const itemSteel = [
  '............',
  '............',
  '....55555555',
  '...5WWWWW56.',
  '..5WWWWW566.',
  '.5555555666.',
  '.5666666667.',
  '.5666666667.',
  '.5666666677.',
  '.777777777..',
  '............',
  '............',
];
const itemCrystal = [
  '.....MM.....',
  '....MWWm....',
  '....MWMm....',
  '...MWWMmm...',
  '...MWMMmm...',
  '.M.MWMMmm...',
  'MWmMWMMmm.M.',
  'MWmMWMMmmMWm',
  'MMmMMMMmmMMm',
  '.MmmMMmmmMm.',
  '..mmmmmmmm..',
  '............',
];
const itemFeather = [
  '.........EEE',
  '.......EEWWE',
  '.....EEWWeWE',
  '....EWWWeWE.',
  '...EWWWeWWE.',
  '..EWWWeWWE..',
  '..EWWeWWE...',
  '..EWeWWE....',
  '..EeWEE.....',
  '..eEE.......',
  '.e..........',
  'e...........',
];
const itemMasterRounds = [
  '............',
  '.WW..WW..WW.',
  '.CL..CL..CL.',
  '.CC..CC..CC.',
  '.cC..cC..cC.',
  '.UY..UY..UY.',
  '.UY..UY..UY.',
  'KKKKKKKKKKKK',
  '.YY..YY..YY.',
  '.YY..YY..YY.',
  '.yy..yy..yy.',
  '............',
];
const itemPowerCore = [
  '....5555....',
  '..55oooo55..',
  '.5oOOOOOOo5.',
  '.5OOUUUUOO5.',
  '5oOUWWWWUOo5',
  '5oOUWWWWUOo5',
  '5oOUWWWWUOo5',
  '5oOUWWWWUOo5',
  '.5OOUUUUOO5.',
  '.5oOOOOOOo5.',
  '..55oooo55..',
  '....5555....',
];
const itemWingedBoots = [
  '......oooo..',
  'EEE...oOOo..',
  'WWWEE.oOOo..',
  '.EWWWEoOOo..',
  'EEEWWWOOOo..',
  '.WWWWWOOOo..',
  '..EEEWOOOoo.',
  '.....oOOOOOo',
  '.....oOOOOOO',
  '.....ooooooo',
  '.....KK..KKK',
  '............',
];
const itemSnowshoes = [
  '...oo....oo.',
  '..oEEo..oEEo',
  '.oEeEo.oEeEo',
  '.oeEeo.oeEeo',
  '.oEeEo.oEeEo',
  '.oKKKo.oKKKo',
  '.oKKKo.oKKKo',
  '.oEeEo.oEeEo',
  '..oEo...oEo.',
  '..oEo...oEo.',
  '...o.....o..',
  '...o.....o..',
];
const itemPlateArmour = [
  '.55......55.',
  '5WW5....5WW5',
  '5W6555555665',
  '566WW66W6665',
  '.56W6666665.',
  '..5W666665..',
  '..5W666665..',
  '..57777775..',
  '..5W666665..',
  '..5W666665..',
  '...566665...',
  '....5555....',
];
const itemGuardianCore = [
  '.5555555555.',
  '5cCCCCCCCCc5',
  '5CCLLLLLLCC5',
  '5CLWWWWWWLC5',
  '5CLWKWWKWLC5',
  '5CLWWWWWWLC5',
  '5CCLWWWWLCC5',
  '.5CCLWWLCC5.',
  '.5cCCLLCCc5.',
  '..5cCCCCc5..',
  '...55cc55...',
  '.....55.....',
];

const itemHeatCloak = [
  '....KKKK....',
  '...KcCCcK...',
  '..KcCLLCcK..',
  '..KcCCCCcK..',
  '.KcCCLCCCcK.',
  '.KCCLCCCCCK.',
  '.KCCLCCCLCK.',
  'KcCCLCCCLCcK',
  'KCCLCCCCCLCK',
  'KFFBFFBFFBFK',
  'KBFFBFFBFFBK',
  '.KKKKKKKKKK.',
];
const itemObsidianBoots = [
  '............',
  '.KKKK.KKKK..',
  '.KmMK.KmMK..',
  '.KmMK.KmMK..',
  '.KmmK.KmmK..',
  '.KmMK.KmMK..',
  '.KmmKKKmmKKK',
  '.KmmmMKmmmMK',
  '.KmmmmKmmmmK',
  '.KKKKKKKKKKK',
  '.FBFFBFFBFFB',
  '............',
];

/** The craftsman behind his anvil, with a forge at his back. */
function craftsman() {
  const cells = Array.from({ length: 28 }, () => Array(28).fill('.'));
  const fill = (x0, y0, x1, y1, ch) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells[y][x] = ch;
  };
  // The forge: a stone hood with fire under it.
  fill(1, 3, 10, 25, '6');
  fill(1, 3, 10, 3, '5');
  fill(3, 1, 8, 2, '7');
  fill(2, 12, 9, 20, 'K');
  for (const [x, h] of [[3, 2], [4, 4], [5, 6], [6, 5], [7, 3], [8, 2]]) fill(x, 21 - h, x, 20, 'F');
  for (const [x, h] of [[4, 2], [5, 4], [6, 3], [7, 1]]) fill(x, 21 - h, x, 20, 'B');
  fill(1, 21, 10, 21, '5');
  // His head with a beard, and a leather apron.
  fill(15, 3, 21, 9, 'Q');
  fill(14, 2, 22, 4, 'f');
  for (const x of [16, 20]) cells[6][x] = 'K';
  fill(15, 8, 21, 11, 'e');
  fill(17, 8, 19, 8, 'K');
  fill(13, 11, 23, 19, 'r');
  fill(15, 12, 21, 19, 'o');
  // His hammer.
  fill(24, 6, 24, 15, 'o');
  fill(22, 4, 26, 7, '5');
  fill(22, 7, 26, 7, '7');
  fill(23, 14, 25, 15, 'Q');
  // The anvil in front.
  fill(12, 18, 26, 20, '5');
  fill(10, 18, 12, 19, '5');
  fill(12, 20, 26, 20, '6');
  fill(16, 21, 22, 23, '6');
  fill(14, 24, 24, 26, '7');
  fill(16, 17, 20, 17, 'F');
  fill(1, 26, 10, 26, '7');
  return cells.map((row) => row.join(''));
}

const SPRITES = {
  player,
  'enemy-1': enemy(12, 1, 'R', 'r', 'Q'),
  'enemy-2': enemy(14, 2, 'Y', 'y', 'U'),
  'enemy-3': enemy(16, 3, 'G', 'g', 'H'),
  'enemy-4': enemy(18, 4, 'E', 'e', 'W'),
  boss: boss(),
  'laser-boss': laserBoss(),
  'wave-boss': waveBoss(),
  shooter: shooter(),
  // One hit a shooter can still take, drawn under it in a row.
  pip: ['WW', 'WW'],
  'pickup-shield': pickupShield,
  'pickup-rapidFire': pickupRapidFire,
  'pickup-speed': pickupSpeed,
  'pickup-grenade': pickupGrenade,
  'pickup-laser': pickupLaser,
  grenade,
  bullet,
  'bullet-piercing': bulletPiercing,
  'boss-shot': bossShot,
  floor,
  border,
  wall,
  'wall-built': wallBuilt,
  turret: turret(),
  'item-speed': itemSpeed,
  'item-attack-speed': itemAttackSpeed,
  'item-key': itemKey,
  'item-dynamite': itemDynamite,
  'item-turret': itemTurret(),
  'item-letter': itemLetter,
  'item-heart': itemHeart,
  'item-piercing': itemPiercing,
  'item-shield': itemShield,
  'item-damage': itemDamage,
  'item-life': itemLife,
  'item-heavy-rounds': itemHeavyRounds,
  'item-laser-bot': itemLaserBot,
  'item-blast-wave': itemBlastWave,
  'item-ring-cannon': itemRingCannon,
  'laser-bot': laserBot,
  coin,
  shop: shop(),
  'wall-cracked': wallCracked,
  door,
  lock,
  skull,
  'runner-1': runner(12, 'R', 'r', 'Q'),
  'runner-2': runner(14, 'Y', 'y', 'U'),
  'runner-3': runner(16, 'G', 'g', 'H'),
  'runner-4': runner(18, 'E', 'e', 'W'),
  sentry: sentry(),
  bomber: bomber(),
  'charge-boss': chargeBoss(),
  'main-boss': mainBoss(),
  ...Object.fromEntries(Object.keys(THEMES).map((t) => [`border-${t}`, themed(border, t)])),
  ...scenerySprites(ink),
  ...armourSprites(ink),
  'ground-snow': groundSnow(),
  'ground-ice': groundIce(),
  'ground-plate': groundPlate(),
  'ground-hole': groundHole(),
  'snowball-1': snowball(12, 'r'),
  'snowball-2': snowball(14, 'y'),
  'snowball-3': snowball(16, 'g'),
  'snowball-4': snowball(18, 'e'),
  'small-snowball': smallSnowball,
  guard: guard(),
  mage,
  'item-dash': itemDash,
  'item-ricochet': itemRicochet,
  'item-frost-rounds': itemFrostRounds,
  'frost-king': frostKing(),
  'wall-ice': wallIce,
  'puzzle-plate': floorPlate(false),
  'puzzle-plate-lit': floorPlate(true),
  target: target(false),
  'target-lit': target(true),
  block: block(),
  spot: spot(),
  lever,
  'lever-on': leverOn,
  gate: gateTile,
  'gate-open': gateRail,
  jigsaw,
  'bullet-strong': bulletStrong,
  craftsman: craftsman(),
  'item-steel': itemSteel,
  'item-crystal': itemCrystal,
  'item-feather': itemFeather,
  'item-master-rounds': itemMasterRounds,
  'item-power-core': itemPowerCore,
  'item-winged-boots': itemWingedBoots,
  'item-snowshoes': itemSnowshoes,
  'item-plate-armour': itemPlateArmour,
  'item-guardian-helmet': itemGuardianCore,
  'ground-lava': groundLava(),
  'ground-water': groundWater(),
  volcano: volcano(),
  hound: hound(),
  spitter: spitter(),
  golem,
  'volcano-king': volcanoKing(),
  'item-heat-cloak': itemHeatCloak,
  'item-obsidian-boots': itemObsidianBoots,
  'item-pistol': itemPistol,
  'item-shotgun': itemShotgun,
  'item-sniper-rifle': itemSniperRifle,
  'item-wand': itemWand,
  'item-storm-staff': itemStormStaff,
  'item-fire-staff': itemFireStaff,
  'item-knife': itemKnife,
  'item-sword': itemSword,
  'item-spear': itemSpear,
  'item-google-blaster': itemGoogleBlaster,
  'item-leather-cap': itemLeatherCap,
  'item-shoulder-pads': itemShoulderPads,
  'item-leather-vest': itemLeatherVest,
  'item-leather-boots': itemLeatherBoots,
};

// ---------------------------------------------------------------------------------------------
// Packing: shelf rows, tallest first, 1 transparent pixel between frames.

const SHEET_WIDTH = 64;
const GAP = 1;
const entries = Object.entries(SPRITES).map(([name, grid]) => {
  const w = grid[0].length;
  if (!grid.every((row) => row.length === w)) throw new Error(`${name}: rows of different lengths`);
  for (const row of grid) for (const ch of row) if (!(ch in PALETTE)) throw new Error(`${name}: unknown colour '${ch}'`);
  return { name, grid, w, h: grid.length };
});
const order = [...entries].sort((a, b) => b.h - a.h || b.w - a.w);
let x = 0;
let y = 0;
let shelf = 0;
for (const e of order) {
  if (x > 0 && x + e.w > SHEET_WIDTH) {
    x = 0;
    y += shelf + GAP;
    shelf = 0;
  }
  e.x = x;
  e.y = y;
  x += e.w + GAP;
  shelf = Math.max(shelf, e.h);
}
const width = SHEET_WIDTH;
const height = y + shelf;

// ---------------------------------------------------------------------------------------------
// Rasterise and encode the PNG (RGBA, 8 bits, no filtering).

const pixels = Buffer.alloc(width * height * 4);
for (const e of entries) {
  e.grid.forEach((row, gy) => {
    [...row].forEach((ch, gx) => {
      const hex = PALETTE[ch];
      if (!hex) return;
      const i = ((e.y + gy) * width + (e.x + gx)) * 4;
      pixels[i] = parseInt(hex.slice(1, 3), 16);
      pixels[i + 1] = parseInt(hex.slice(3, 5), 16);
      pixels[i + 2] = parseInt(hex.slice(5, 7), 16);
      pixels[i + 3] = 255;
    });
  });
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(width, 0);
ihdr.writeUInt32BE(height, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // colour type RGBA
const raw = Buffer.alloc((width * 4 + 1) * height);
for (let row = 0; row < height; row++) {
  raw[row * (width * 4 + 1)] = 0; // filter: none
  pixels.copy(raw, row * (width * 4 + 1) + 1, row * width * 4, (row + 1) * width * 4);
}
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0)),
]);

// ---------------------------------------------------------------------------------------------
// Atlas in the TexturePacker "hash" format that PixiJS's Spritesheet reads. Frames keep the order above.

const frames = {};
for (const e of entries) {
  frames[e.name] = {
    frame: { x: e.x, y: e.y, w: e.w, h: e.h },
    rotated: false,
    trimmed: false,
    spriteSourceSize: { x: 0, y: 0, w: e.w, h: e.h },
    sourceSize: { w: e.w, h: e.h },
  };
}
const atlas = { frames, meta: { image: 'sprites.png', format: 'RGBA8888', size: { w: width, h: height }, scale: '1' } };

mkdirSync(outDir, { recursive: true });
writeFileSync(pngPath, png);
writeFileSync(jsonPath, `${JSON.stringify(atlas, null, 2)}\n`);
console.log(`Wrote ${pngPath} (${width}×${height}, ${entries.length} frames) and ${jsonPath}.`);
