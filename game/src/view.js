// ASCII canvas view: pass on the left, quest/heat/gear/clue panel on the right.
import { COLS, ROWS, regionOf } from './gen.js';
import { KIT } from './data.js';
import { viewRadius } from './sim.js';

const INK = {
  '#': '#6b5546', '.': '#a89a8c', '~': '#6fd3e7', 'e': '#ff7a3c', ',': '#8d8578',
  's': '#f2ead8', 'L': '#ff3b1f', '=': '#c9a86a', '%': '#bfe8ff', 'T': '#3f7a4a',
  '<': '#ffd75e', '*': '#ffb03a', '@': '#ffffff',
  i: '#ff9a5e', d: '#f2ead8', a: '#c9b8ff', M: '#ff4d6d', x: '#ff2e2e',
};
export function paint(ctx, g) {
  const w = g.world;
  ctx.fillStyle = '#120c0a'; ctx.fillRect(0, 0, 1280, 800);
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffb03a'; ctx.font = 'bold 30px ui-monospace, monospace';
  ctx.fillText('SALT AND CINDER', 18, 14);
  const region = regionOf(g.px, g.py);
  ctx.fillStyle = '#d8c6ae'; ctx.font = '16px ui-monospace, monospace';
  ctx.fillText(`seed ${w.seed}   region ${region + 1}/9: ${w.regionName(region)}   turn ${g.turns}`, 360, 22);
  const radius = viewRadius(g);
  ctx.font = 'bold 17px ui-monospace, monospace';
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const key = x + ',' + y;
    const near = Math.max(Math.abs(x - g.px), Math.abs(y - g.py)) <= radius;
    if (near) g.explored.add(key);
    if (!g.explored.has(key)) continue;
    let glyph = w.grid[y][x];
    let color = INK[glyph] || '#e8dcc8';
    for (const item of w.loot) if (!item.gone && item.x === x && item.y === y) { glyph = KIT[item.id].mark; color = '#8dff9a'; }
    for (const f of w.foes) {
      if (!f.alive) continue;
      if (f.lunge && ((f.x + f.lunge[0] === x && f.y + f.lunge[1] === y) || (f.x + 2 * f.lunge[0] === x && f.y + 2 * f.lunge[1] === y))) { glyph = 'x'; color = INK.x; }
      if (f.x === x && f.y === y && near) { glyph = f.stun > 0 ? 'z' : f.kind; color = INK[f.kind]; }
    }
    if (x === g.px && y === g.py) { glyph = '@'; color = '#ffffff'; }
    ctx.globalAlpha = near ? 1 : 0.3;
    ctx.fillStyle = color;
    ctx.fillText(glyph, 18 + x * 19, 64 + y * 19);
  }
  ctx.globalAlpha = 1;
  ctx.font = '11px ui-monospace, monospace'; ctx.fillStyle = '#8d8578';
  for (let r = 0; r < 9; r++)
    ctx.fillText(String(r + 1), 22 + (r % 3) * 285, 66 + Math.floor(r / 3) * 171);
  const px = 905;
  ctx.fillStyle = '#1d130e'; ctx.fillRect(px - 14, 56, 372, 660);
  ctx.strokeStyle = '#5e4033'; ctx.strokeRect(px - 14, 56, 372, 660);
  let y = 70;
  const put = (text, color = '#f0e2cc', size = 14, bold = false) => {
    ctx.fillStyle = color; ctx.font = `${bold ? 'bold ' : ''}${size}px ui-monospace, monospace`;
    for (const part of wrap(text, 42)) { ctx.fillText(part, px, y); y += size + 5; }
  };
  put(`QUEST: ${w.quest.name}`, '#ffb03a', 16, true);
  put(w.quest.brief);
  put(g.stage === 'escape' ? 'PHASE: ESCAPE WEST — eruption changed the pass!' : 'PHASE: climb east to region 9', '#ff9a5e', 14, true);
  y += 4;
  put(`HP ${g.hp}/${g.maxHp}   HEAT ${g.heat}/10   stance ${g.stance}`, g.heat >= 8 || g.hp <= 6 ? '#ff8a7a' : '#8dff9a', 15, true);
  put(`salt ${g.salt}   brine ${g.brine}`, '#d8c6ae', 13);
  put('GEAR (each answers a danger):', '#d8c6ae', 14, true);
  if (!g.kit.size) put('  none yet — loot regions 2-6', '#8d8578', 13);
  for (const id of g.kit) put(`  ${KIT[id].mark} ${KIT[id].label}`, '#8dff9a', 13);
  y += 4;
  put('TRUE CLUE:', '#d8c6ae', 14, true);
  put(w.clue, '#c9b8ff', 13);
  y += 4;
  put('LOG:', '#d8c6ae', 14, true);
  for (const msg of g.notes.slice(-5)) put(msg, '#f0e2cc', 12.5);
  y += 6;
  put('LEGEND: @ you · x lunge line · d hound · i imp', '#8d8578', 12);
  put('a ash priest · M Maw · e ember · ~ brine · L lava', '#8d8578', 12);
  put('= crust bridge · % glass wall · * shrine · < gate', '#8d8578', 12);
  ctx.fillStyle = '#d8c6ae'; ctx.font = '14px ui-monospace, monospace';
  ctx.fillText('Move WASD/arrows · bump = attack · G guard stance · X throw salt · Q brine · . wait · R new seed', 18, 592);
  ctx.fillText('x = hound lunge line: step off it, guard, or salt the hound. Death ends the run.', 18, 616);
  ctx.fillStyle = '#8d8578'; ctx.font = '13px ui-monospace, monospace';
  ctx.fillText('Art credit: all glyphs are hand-drawn ASCII in code; no external asset pack used.', 18, 640);
  if (g.stage === 'dead' || g.stage === 'escaped') {
    ctx.fillStyle = 'rgba(10,5,3,0.85)'; ctx.fillRect(120, 250, 700, 190);
    ctx.strokeStyle = g.stage === 'escaped' ? '#8dff9a' : '#ff4d6d'; ctx.strokeRect(120, 250, 700, 190);
    ctx.fillStyle = g.stage === 'escaped' ? '#8dff9a' : '#ff4d6d'; ctx.font = 'bold 34px ui-monospace, monospace';
    ctx.fillText(g.stage === 'escaped' ? 'RUN COMPLETE' : 'YOU DIED — RUN OVER', 150, 275);
    ctx.fillStyle = '#f0e2cc'; ctx.font = '16px ui-monospace, monospace';
    let oy = 330;
    for (const part of wrap(g.ending, 62)) { ctx.fillText(part, 150, oy); oy += 24; }
    ctx.fillText('Press R for a new seed.', 150, oy + 8);
  }
}
function wrap(text, n) {
  const out = []; let cur = '';
  for (const word of String(text).split(' ')) {
    if ((cur + ' ' + word).trim().length > n) { out.push(cur.trim()); cur = word; }
    else cur += ' ' + word;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
