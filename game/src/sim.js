// Simulation. Ordinary encounters are tactical: salt hounds paint a lunge line (x) a turn
// ahead, ash priests curse down a sight-line, imps leave ember trails. Your answers: step
// off the line, guard stance (G, halves damage), throw salt (X), or trade blows. Heat is
// the second clock: hot ground cooks you unless brine, salt or gear says otherwise.
import { COLS, ROWS, regionOf } from './gen.js';
import { FOES, KIT } from './data.js';

export function startRun(world) {
  return {
    world, px: world.start.x, py: world.start.y, hp: 22, maxHp: 22, heat: 0,
    stance: 'stride', kit: new Set(), salt: 4, brine: 3, turns: 0,
    stage: 'climb', // climb -> escape -> escaped | dead
    notes: ['Salt on your boots, cinder ahead. Read the tablet, gear up, climb east.'],
    explored: new Set(), ending: '',
  };
}
const at = (g, x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? '#' : g.world.grid[y][x]);
const foeThere = (g, x, y) => g.world.foes.find((f) => f.alive && f.x === x && f.y === y);
function note(g, text) { g.notes.push(text); if (g.notes.length > 6) g.notes.shift(); }
function damage(g, amount, cause) {
  if (g.stance === 'guard') amount = Math.ceil(amount / 2);
  g.hp -= amount;
  note(g, `${cause} (-${amount} HP)`);
  if (g.hp <= 0) {
    g.stage = 'dead';
    g.ending = `Died in region ${regionOf(g.px, g.py) + 1} (${g.world.regionName(regionOf(g.px, g.py))}) on turn ${g.turns}, heat ${g.heat}/10. The cinder keeps you.`;
  }
}
export function viewRadius(g) {
  const r = regionOf(g.px, g.py);
  if (r === 6) return g.stage === 'escape' ? 3 : 4; // smoke hollow, worse after eruption
  if (r === 3) return 6;
  return 8;
}
function walkable(g, x, y) {
  const t = at(g, x, y);
  return !'#T%L'.includes(t);
}
function questDone(g, how) {
  g.stage = 'escape';
  note(g, how);
  // Eruption rewrites the return: lava spreads, brine boils off, foes quicken in anger.
  const w = g.world;
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      if (w.grid[y][x] === '~') w.grid[y][x] = 's';
      if (w.grid[y][x] === '.' && regionOf(x, y) === 7 && (x + y) % 5 === 0) w.grid[y][x] = 'e';
    }
  for (let y = 18; y < ROWS; y++) if (w.grid[y][w.lavaX - 1] === '.') w.grid[y][w.lavaX - 1] = 'L';
  for (const f of w.foes) if (f.alive) f.furious = true;
  note(g, 'ERUPTION! Lava spreads (L), brine boiled to salt, foes are furious. Escape west!');
}
function onEnter(g) {
  const w = g.world, t = at(g, g.px, g.py);
  for (const item of w.loot) {
    if (item.gone || item.x !== g.px || item.y !== g.py) continue;
    item.gone = true;
    if (item.id === 'ration') { g.hp = Math.min(g.maxHp, g.hp + 6); note(g, 'Salt Ration eaten: +6 HP.'); }
    else { g.kit.add(item.id); note(g, `Took ${KIT[item.id].label} — ${KIT[item.id].use}.`); }
  }
  if (t === 'e') {
    if (g.kit.has('gloves')) g.heat = Math.min(10, g.heat + 1);
    else { g.heat = Math.min(10, g.heat + 3); damage(g, 1, 'Ember ground burns your boots'); }
  }
  if (t === '~') { g.heat = Math.max(0, g.heat - 4); note(g, 'Brine cools you (heat ' + g.heat + '/10).'); }
  if (t === '*' && g.stage === 'climb') {
    if (w.quest.kind === 'relic') {
      if (g.kit.has('gloves')) questDone(g, 'Asbestos Gloves lift the Ember Heart. It beats like a drum.');
      else damage(g, 3, 'The Ember Heart sears bare hands — the tablet warned you');
    } else if (w.quest.kind === 'curse') {
      if (g.kit.has('mirror')) questDone(g, 'The curse breaks on the Mirror Shield and ashes rain upward.');
      else note(g, 'The curse stone drinks your gaze. You need the Mirror Shield (region 6).');
    } else note(g, 'The Maw circles its shrine. Drive it out first.');
  }
  if (t === '<') {
    if (g.stage === 'escape') {
      g.stage = 'escaped';
      g.ending = `Escaped in ${g.turns} turns with ${g.hp} HP and heat ${g.heat}/10. Salt gate shuts; the mountain cools behind you.`;
    } else note(g, 'The Salt Gate. The quest is not done — east, not home.');
  }
}
function hitFoe(g, foe, amount, how) {
  foe.hp -= amount;
  if (foe.hp <= 0) {
    foe.alive = false;
    note(g, `The ${FOES[foe.kind].label} collapses (${how}).`);
    if (foe.kind === 'M' && g.stage === 'climb') questDone(g, 'The Caldera Maw dives screaming into the lava — driven out!');
  } else note(g, `Hit the ${FOES[foe.kind].label} (${how}, ${foe.hp} HP left).`);
}
function foesAct(g) {
  for (const f of g.world.foes) {
    if (!f.alive || g.stage === 'dead') continue;
    if (f.stun > 0) { f.stun -= 1; continue; }
    const dx = g.px - f.x, dy = g.py - f.y;
    const dist = Math.abs(dx) + Math.abs(dy);
    if (dist > 10) { f.lunge = null; continue; }
    // Resolve a telegraphed lunge first.
    if (f.lunge) {
      const [lx, ly] = f.lunge;
      f.lunge = null;
      if ((g.px === f.x + lx && g.py === f.y + ly) || (g.px === f.x + 2 * lx && g.py === f.y + 2 * ly))
        damage(g, FOES[f.kind].dmg + (f.furious ? 1 : 0), `The ${FOES[f.kind].label} lunges into you`);
      else { f.x += 2 * lx; f.y += 2 * ly; note(g, `The ${FOES[f.kind].label} lunges past — you stepped off the line.`); }
      continue;
    }
    if (f.kind === 'd' && dist === 2 && (dx === 0 || dy === 0)) {
      f.lunge = [Math.sign(dx), Math.sign(dy)];
      note(g, 'Salt hound crouches — lunge line (x) painted. Move, guard (G) or salt it (X)!');
      continue;
    }
    if (f.kind === 'a' && dist <= 5 && (dx === 0 || dy === 0)) {
      if (g.kit.has('mirror')) hitFoe(g, f, 2, 'its curse reflected by your mirror');
      else damage(g, 2, 'Ash priest curse down the sight-line');
      continue;
    }
    if (dist === 1) { damage(g, FOES[f.kind].dmg + (f.furious ? 1 : 0), `The ${FOES[f.kind].label} mauls you`); continue; }
    const steps = Math.abs(dx) >= Math.abs(dy)
      ? [[Math.sign(dx), 0], [0, Math.sign(dy)]] : [[0, Math.sign(dy)], [Math.sign(dx), 0]];
    for (const [mx, my] of steps) {
      const nx = f.x + mx, ny = f.y + my;
      if ((mx || my) && walkable(g, nx, ny) && !foeThere(g, nx, ny) && !(nx === g.px && ny === g.py)) {
        if (f.kind === 'i' && at(g, f.x, f.y) === '.') g.world.grid[f.y][f.x] = 'e'; // ember trail
        f.x = nx; f.y = ny;
        break;
      }
    }
    if (f.kind === 'M' && at(g, f.x, f.y) === 'L') f.hp = Math.min(FOES.M.hp, f.hp + 1);
  }
}
export function takeTurn(g, action) {
  if (g.stage === 'dead' || g.stage === 'escaped') return g;
  g.turns += 1;
  if (action.do === 'stance') {
    g.stance = g.stance === 'guard' ? 'stride' : 'guard';
    note(g, g.stance === 'guard' ? 'Guard stance: damage halved, heat sheds slower.' : 'Stride stance: light feet.');
  } else if (action.do === 'salt') {
    if (!g.kit.has('pouch') || g.salt <= 0) note(g, 'No salt to throw (find the Salt Pouch).');
    else {
      g.salt -= 1;
      const target = g.world.foes.filter((f) => f.alive && Math.abs(f.x - g.px) + Math.abs(f.y - g.py) <= 5)
        .sort((a, b) => Math.abs(a.x - g.px) - Math.abs(b.x - g.px))[0];
      if (target && (target.kind === 'i' || target.kind === 'a')) { target.stun = 2; target.lunge = null; note(g, `Salt in its eyes: the ${FOES[target.kind].label} is stunned 2 turns.`); }
      else if (target) hitFoe(g, target, 1, 'thrown salt');
      else note(g, 'Salt hisses on empty stone.');
    }
  } else if (action.do === 'brine') {
    if (!g.kit.has('flask') || g.brine <= 0) note(g, 'No brine (find the Brine Flask in region 2).');
    else {
      g.brine -= 1; g.heat = 0;
      let doused = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        if (at(g, g.px + dx, g.py + dy) === 'L') { g.world.grid[g.py + dy][g.px + dx] = '='; doused = true; }
      note(g, doused ? 'Brine douses lava into walkable crust (=). Heat 0.' : 'You drink brine. Heat 0.');
    }
  } else if (action.do === 'move') {
    const nx = g.px + action.dx, ny = g.py + action.dy;
    const foe = foeThere(g, nx, ny);
    if (foe) hitFoe(g, foe, g.stance === 'guard' ? 2 : 3, 'bump attack');
    else if (at(g, nx, ny) === '%' && g.kit.has('pick')) { g.world.grid[ny][nx] = '.'; note(g, 'Obsidian Pick shatters the glass wall.'); }
    else if (walkable(g, nx, ny)) { g.px = nx; g.py = ny; onEnter(g); }
    else note(g, at(g, nx, ny) === 'L' ? 'Lava. Douse it with brine (Q) or use the crust bridge (=).' : 'Blocked.');
  } else note(g, 'You wait, watching the heat shimmer.');
  // Heat clock: hot regions cook, cool ground sheds.
  const r = regionOf(g.px, g.py);
  if ([2, 4, 7, 8].includes(r)) g.heat = Math.min(10, g.heat + 1);
  else if (g.stance !== 'guard') g.heat = Math.max(0, g.heat - 1);
  if (g.heat >= 10 && g.stage !== 'dead') damage(g, 2, 'Heatstroke — find brine (~) or drink (Q)');
  if (g.stage !== 'dead' && g.stage !== 'escaped') foesAct(g);
  return g;
}
