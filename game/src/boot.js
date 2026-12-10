// Boot + keyboard + deterministic ?shot= scenes staging real states for screenshots.
import { generate } from './gen.js';
import { startRun, takeTurn } from './sim.js';
import { paint } from './view.js';

const ctx = document.getElementById('game').getContext('2d');
const params = new URLSearchParams(location.search);
let seed = params.has('seed') ? (parseInt(params.get('seed'), 10) >>> 0) || 1
  : (Math.floor(Math.random() * 900000) + 100000) >>> 0;
let game = startRun(generate(seed));

const reveal = (g) => { for (let y = 0; y < 27; y++) for (let x = 0; x < 45; x++) g.explored.add(x + ',' + y); };
const equip = (g, ids) => { for (const id of ids) { g.kit.add(id); for (const it of g.world.loot) if (it.id === id) it.gone = true; } };
function stage(name, g) {
  const w = g.world;
  if (name === 'cover') {
    equip(g, ['gloves', 'flask', 'pouch']);
    g.px = w.hubs[4].x - 2; g.py = w.hubs[4].y; g.turns = 38; g.hp = 18; g.heat = 4;
    const priest = w.foes.find((f) => f.kind === 'a') || w.foes[0];
    priest.x = g.px + 3; priest.y = g.py;
    g.notes = ['Took Salt Pouch — X throws salt, stuns imps and priests.', 'Ash priest down the sight-line: break line or find the mirror.'];
    reveal(g);
  } else if (name === 'encounter') {
    equip(g, ['pouch']);
    g.px = w.hubs[3].x; g.py = w.hubs[3].y; g.turns = 21; g.hp = 20;
    const hound = w.foes.find((f) => f.kind === 'd') || w.foes[0];
    hound.x = g.px - 2; hound.y = g.py; hound.lunge = [1, 0];
    g.notes = ['Salt hound crouches — lunge line (x) painted. Move, guard (G) or salt it (X)!'];
    reveal(g);
  } else if (name === 'return') {
    equip(g, ['gloves', 'flask', 'pouch', 'mirror', 'pick']);
    g.px = w.shrine.x - 3; g.py = w.shrine.y;
    takeTurn(g, { do: 'move', dx: 1, dy: 0 });
    takeTurn(g, { do: 'move', dx: 1, dy: 0 });
    takeTurn(g, { do: 'move', dx: 1, dy: 0 });
    if (g.stage === 'climb') {
      const maw = w.foes.find((f) => f.kind === 'M');
      if (maw) { maw.hp = 3; maw.x = g.px + 1; maw.y = g.py; takeTurn(g, { do: 'move', dx: 1, dy: 0 }); }
    }
    g.hp = Math.max(g.hp, 13); reveal(g);
  } else if (name === 'end') {
    equip(g, ['gloves']);
    g.px = w.hubs[6].x; g.py = w.hubs[6].y; g.turns = 79; g.hp = 0; g.heat = 10; g.stage = 'dead';
    g.ending = 'Died in region 7 (Smoke Hollow) on turn 79, heat 10/10. The cinder keeps you.';
    g.notes = ['Heatstroke — find brine (~) or drink (Q) (-2 HP)', 'Smoke takes the rest.'];
    reveal(g);
  }
  return g;
}
if (params.get('shot')) game = stage(params.get('shot'), game);
paint(ctx, game);
document.getElementById('status').textContent = game.world.quest.name;

const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
addEventListener('keydown', (ev) => {
  const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  if (key === 'r' && (game.stage === 'dead' || game.stage === 'escaped')) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    game = startRun(generate(seed));
  } else if (DIRS[key]) { ev.preventDefault(); takeTurn(game, { do: 'move', dx: DIRS[key][0], dy: DIRS[key][1] }); }
  else if (key === 'g') takeTurn(game, { do: 'stance' });
  else if (key === 'x') takeTurn(game, { do: 'salt' });
  else if (key === 'q') takeTurn(game, { do: 'brine' });
  else if (key === '.' || key === ' ') takeTurn(game, { do: 'wait' });
  else return;
  paint(ctx, game);
});
