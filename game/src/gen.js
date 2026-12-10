// Seeded generation of the salt-and-cinder pass: 3x3 regions, corridors, hazards, loot, foes.
import { REGIONS, QUEST_LIST, CLUES, FOES } from './data.js';

export const COLS = 45, ROWS = 27;
export const regionOf = (x, y) => Math.floor(y / 9) * 3 + Math.floor(x / 15);

function rngFrom(seed) {
  let a = seed >>> 0;
  return () => { // mulberry32
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generate(seed) {
  const rnd = rngFrom(seed);
  const ri = (n) => Math.floor(rnd() * n);
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill('#'));
  const hubs = [];
  for (let r = 0; r < 9; r++) {
    const ox = (r % 3) * 15, oy = Math.floor(r / 3) * 9;
    const hub = { x: ox + 7, y: oy + 4 };
    hubs.push(hub);
    // Blob-carve each region with a noisy ellipse.
    for (let y = oy + 1; y < oy + 8; y++)
      for (let x = ox + 1; x < ox + 14; x++) {
        const e = ((x - hub.x) / 6.2) ** 2 + ((y - hub.y) / 3.3) ** 2;
        if (e < 1 || (e < 1.5 && rnd() < 0.4)) grid[y][x] = '.';
      }
  }
  const dig = (p, q) => {
    let x = p.x, y = p.y;
    while (y !== q.y) { grid[y][x] = '.'; y += Math.sign(q.y - y); }
    while (x !== q.x) { grid[y][x] = '.'; x += Math.sign(q.x - x); }
    grid[y][x] = '.';
  };
  for (let r = 0; r < 9; r++) {
    if (r % 3 < 2) dig(hubs[r], hubs[r + 1]);
    if (r < 6) dig(hubs[r], hubs[r + 3]);
  }
  const spotIn = (r) => {
    const ox = (r % 3) * 15, oy = Math.floor(r / 3) * 9;
    for (let t = 0; t < 300; t++) {
      const x = ox + 2 + ri(11), y = oy + 1 + ri(7);
      if (grid[y][x] === '.') return { x, y };
    }
    return hubs[r];
  };
  const sprinkle = (r, glyph, count) => {
    for (let i = 0; i < count; i++) { const p = spotIn(r); grid[p.y][p.x] = glyph; }
  };
  sprinkle(1, '~', 18);   // brine pools cool you
  sprinkle(2, 'e', 20);   // ember ground burns
  sprinkle(2, 'T', 8);
  sprinkle(3, ',', 14);   // ash drifts slow sight
  sprinkle(4, 'e', 8);
  sprinkle(6, ',', 20);   // smoke hollow
  sprinkle(0, 's', 8);    // salt crust (safe, pretty)
  // Lava Cut: a lava river across region 8, one crust bridge.
  const lavaX = 15 + 7; // region 8 spans x 15..29
  for (let y = 18; y < ROWS; y++) if (grid[y][lavaX] !== '#') grid[y][lavaX] = 'L';
  grid[hubs[7].y][lavaX] = '=';
  grid[hubs[4].y + 4][hubs[4].x + 2] = '%'; // glass shortcut wall, pick opens it

  const quest = QUEST_LIST[seed % 3];
  const start = { x: 2, y: hubs[0].y };
  grid[start.y][start.x] = '.';
  grid[start.y][1] = '<';
  const shrine = { ...hubs[8] };
  grid[shrine.y][shrine.x] = '*';
  // Loot must never drop into a sealed pocket: gloves and mirror gate their
  // quests, so a stranded pair makes the run unwinnable. Flood-fill from the
  // salt gate over walkable ground (the crust bridge counts as walkable) and
  // only accept loot spots inside that connected component.
  const connected = new Set();
  const stack = [start];
  connected.add(start.x + ',' + start.y);
  while (stack.length) {
    const { x, y } = stack.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (connected.has(nx + ',' + ny) || '#T%L'.includes(grid[ny][nx])) continue;
      connected.add(nx + ',' + ny);
      stack.push({ x: nx, y: ny });
    }
  }
  const lootSpotIn = (r) => {
    for (let t = 0; t < 80; t++) {
      const p = spotIn(r);
      if (grid[p.y][p.x] === '.' && connected.has(p.x + ',' + p.y)) return p;
    }
    const ox = (r % 3) * 15, oy = Math.floor(r / 3) * 9;
    for (let y = oy; y < oy + 9; y++)
      for (let x = ox; x < ox + 15; x++)
        if (grid[y][x] === '.' && connected.has(x + ',' + y)) return { x, y };
    return hubs[r];
  };
  const loot = [
    ['gloves', 2], ['flask', 1], ['pouch', 3], ['mirror', 5], ['pick', 4],
    ['ration', 1], ['ration', 6], ['ration', 7],
  ].map(([id, r]) => ({ id, ...lootSpotIn(r), gone: false }));
  const foeKinds = [[], ['d'], ['i'], ['d'], ['a'], ['i', 'd'], ['a'], ['i'], ['a']];
  const foes = [];
  for (let r = 1; r < 9; r++)
    for (let i = 0; i < (r > 4 ? 2 : 1); i++) {
      const kind = foeKinds[r][ri(foeKinds[r].length)];
      foes.push({ kind, ...spotIn(r), hp: FOES[kind].hp, stun: 0, lunge: null, alive: true });
    }
  if (quest.kind === 'beast')
    foes.push({ kind: 'M', x: shrine.x - 2, y: shrine.y, hp: FOES.M.hp, stun: 0, lunge: null, alive: true });
  return { seed, grid, hubs, quest, clue: CLUES[quest.kind], start, shrine, loot, foes, lavaX,
           regionName: (r) => REGIONS[r] };
}
