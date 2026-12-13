// Kilnfall Banner — all drawing: board, terrain, unit silhouettes, HUD panels.
import { COLS, ROWS, CLASSES, MISSIONS, HERO_ORDER_HINT } from './data.js';
import { activeUnit, unitById, moveRange, attackRange, terrainAt, previewAttack, unitAt, key } from './engine.js';

export const TILE = 72, BX = 24, BY = 96, PW = 1280, PH = 720;
const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0; h = (h ^ (h >> 13)) * 1274126177 >>> 0; return ((h ^ (h >> 16)) >>> 0) / 4294967295; };
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, s, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color; ctx.font = weight + ' ' + size + 'px Georgia, serif'; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, w, size, color, lh = 17) {
  ctx.font = '400 ' + size + 'px Georgia, serif'; ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let line = '', yy = y;
  for (const word of s.split(' ')) {
    if (ctx.measureText(line + word).width > w && line) { ctx.fillText(line, x, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lh;
}
export function tileCenter(x, y) { return [BX + x * TILE + TILE / 2, BY + y * TILE + TILE / 2]; }

function drawTerrain(ctx, state, x, y) {
  const px = BX + x * TILE, py = BY + y * TILE, ch = state.grid[y][x];
  const base = { '.': ['#4a5d3a', '#425434'], f: ['#33502f', '#2b4529'], h: ['#7a6a4a', '#6d5e40'], r: ['#5d5a52', '#524f47'], w: ['#2e6f8e', '#28637f'], e: ['#5a3428', '#4f2d22'], '#': ['#3d3a38', '#33302e'] }[ch];
  ctx.fillStyle = base[(x + y) % 2]; ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1; ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  for (let i = 0; i < 5; i++) {
    const gx = px + 8 + hash(x, y, i) * 56, gy = py + 8 + hash(y, x, i + 9) * 56;
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(gx, gy, 3, 2);
  }
  const cx = px + 36, cy = py + 36;
  if (ch === 'f') {
    for (const [ox, oy, s] of [[-18, 8, 1], [14, 4, 1.2], [0, -14, 0.9]]) {
      ctx.fillStyle = '#4a3220'; ctx.fillRect(cx + ox - 3, cy + oy + 8, 6, 14);
      ctx.fillStyle = '#1f4426';
      ctx.beginPath(); ctx.moveTo(cx + ox, cy + oy - 26 * s); ctx.lineTo(cx + ox - 17 * s, cy + oy + 12); ctx.lineTo(cx + ox + 17 * s, cy + oy + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2d5c35';
      ctx.beginPath(); ctx.moveTo(cx + ox, cy + oy - 18 * s); ctx.lineTo(cx + ox - 12 * s, cy + oy + 6); ctx.lineTo(cx + ox + 12 * s, cy + oy + 6); ctx.closePath(); ctx.fill();
    }
  } else if (ch === 'h') {
    ctx.fillStyle = '#8f7c55'; ctx.beginPath(); ctx.moveTo(px + 8, py + 58); ctx.lineTo(cx, py + 14); ctx.lineTo(px + 64, py + 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a89268'; ctx.beginPath(); ctx.moveTo(cx - 13, py + 30); ctx.lineTo(cx, py + 14); ctx.lineTo(cx + 13, py + 30); ctx.lineTo(cx, py + 38); ctx.closePath(); ctx.fill();
    text(ctx, '▲', cx, py + 52, 13, '#ffe1a0', 'center');
  } else if (ch === 'r') {
    ctx.fillStyle = '#8d887c';
    ctx.fillRect(px + 10, py + 34, 16, 28); ctx.fillRect(px + 42, py + 22, 14, 40); ctx.fillRect(px + 24, py + 48, 26, 14);
    ctx.fillStyle = '#6f6a5f'; ctx.fillRect(px + 10, py + 34, 16, 6); ctx.fillRect(px + 42, py + 22, 14, 6);
  } else if (ch === 'w') {
    ctx.strokeStyle = 'rgba(190,235,255,0.65)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 18 + i * 18 + Math.sin(state.time * 2 + x + i) * 2;
      ctx.beginPath(); ctx.moveTo(px + 8, wy); ctx.quadraticCurveTo(px + 24, wy - 6, px + 40, wy); ctx.quadraticCurveTo(px + 54, wy + 5, px + 65, wy); ctx.stroke();
    }
  } else if (ch === 'e') {
    const glow = 0.65 + Math.sin(state.time * 5 + x * 2 + y) * 0.3;
    ctx.fillStyle = 'rgba(255,110,40,' + glow + ')';
    ctx.beginPath(); ctx.ellipse(cx, cy + 8, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(cx, cy + 8, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b2320'; ctx.beginPath(); ctx.moveTo(px + 8, py + 62); ctx.lineTo(px + 26, py + 34); ctx.lineTo(px + 38, py + 62); ctx.closePath(); ctx.fill();
  } else if (ch === '#') {
    ctx.fillStyle = '#55504c'; ctx.fillRect(px + 4, py + 10, 64, 52);
    ctx.fillStyle = '#6a655f';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) ctx.fillRect(px + 8 + c * 21 + (r % 2) * 8, py + 14 + r * 17, 18, 13);
    ctx.fillStyle = '#ff8a3d'; ctx.fillRect(px + 30, py + 2, 12, 10);
  }
}
function drawUnitShape(ctx, u, cx, cy, s) {
  const c = CLASSES[u.cls];
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 22, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c.dark; ctx.beginPath(); ctx.moveTo(-13, 22); ctx.lineTo(-9, -4); ctx.lineTo(9, -4); ctx.lineTo(13, 22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = c.color; ctx.beginPath(); ctx.moveTo(-9, 20); ctx.lineTo(-6, -6); ctx.lineTo(6, -6); ctx.lineTo(9, 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(0, -13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (u.cls === 'knight') {
    ctx.fillStyle = '#c8ccd4'; ctx.beginPath(); ctx.arc(0, -14, 9, Math.PI, 0); ctx.fill(); ctx.fillRect(-9, -15, 18, 5);
    ctx.fillStyle = '#b03a2e'; ctx.fillRect(-2, -27, 5, 12);
    ctx.fillStyle = '#8a5a16'; rr(ctx, -22, -6, 14, 24, 4); ctx.fill();
    ctx.fillStyle = '#f2b544'; rr(ctx, -19, -3, 8, 18, 3); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, 8); ctx.lineTo(24, -14); ctx.stroke();
  } else if (u.cls === 'archer') {
    ctx.fillStyle = '#2e6b3a'; ctx.beginPath(); ctx.arc(0, -14, 9, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(16, 0, 17, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(22, -15); ctx.lineTo(22, 15); ctx.stroke();
    ctx.fillStyle = '#7fd08a'; ctx.fillRect(-16, -12, 5, 18);
  } else if (u.cls === 'mage') {
    ctx.fillStyle = '#5b2d8f'; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-13, -12); ctx.lineTo(13, -12); ctx.closePath(); ctx.fill();
    ctx.fillRect(-15, -14, 30, 4);
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(15, 20); ctx.lineTo(18, -18); ctx.stroke();
    ctx.fillStyle = '#ff9a3d'; ctx.beginPath(); ctx.arc(18, -22, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(18, -22, 3, 0, Math.PI * 2); ctx.fill();
  } else if (u.cls === 'cleric') {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -26, 10, 4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff6dd'; ctx.fillRect(-3, -2, 6, 18); ctx.fillRect(-8, 3, 16, 5);
    ctx.strokeStyle = '#c9a227'; ctx.beginPath(); ctx.moveTo(15, 20); ctx.lineTo(15, -14); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(15, -18, 5, 0, Math.PI * 2); ctx.fill();
  } else if (u.cls === 'rogue') {
    ctx.fillStyle = '#173f4a'; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(-11, -6); ctx.lineTo(11, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(0, -12, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#dfe9ec'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-12, 10); ctx.lineTo(-22, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, 10); ctx.lineTo(22, -2); ctx.stroke();
  } else if (u.cls === 'brute' || u.cls === 'boss') {
    ctx.fillStyle = c.dark; ctx.beginPath(); ctx.moveTo(-19, 22); ctx.lineTo(-15, -10); ctx.lineTo(15, -10); ctx.lineTo(19, 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.moveTo(-13, 20); ctx.lineTo(-10, -8); ctx.lineTo(10, -8); ctx.lineTo(13, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2a24'; ctx.beginPath(); ctx.arc(0, -16, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(-4, -17, 2, 0, Math.PI * 2); ctx.arc(4, -17, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5c554b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(16, 8); ctx.lineTo(27, -16); ctx.stroke();
    if (u.cls === 'boss') { ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.moveTo(-10, -24); ctx.lineTo(-4, -38); ctx.lineTo(1, -26); ctx.lineTo(7, -40); ctx.lineTo(11, -24); ctx.closePath(); ctx.fill(); }
  } else if (u.cls === 'hexer') {
    ctx.fillStyle = '#8f2447'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(-12, -10); ctx.lineTo(12, -10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a2436'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(15, 20); ctx.lineTo(17, -16); ctx.stroke();
    ctx.fillStyle = '#ff7fa5'; ctx.beginPath(); ctx.arc(17, -20, 6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#6e675c'; ctx.beginPath(); ctx.arc(0, -14, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(-3, -14, 2, 0, Math.PI * 2); ctx.arc(3, -14, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b8b0a4'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-20, 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, 6); ctx.lineTo(20, 16); ctx.stroke();
  }
  ctx.restore();
}
function drawUnits(ctx, state) {
  const active = activeUnit(state);
  const sorted = [...state.units].filter(u => u.hp > 0).sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    const [cx, cy] = tileCenter(u.px, u.py);
    const bob = active && u.id === active.id ? Math.sin(state.time * 4) * 2 : 0;
    ctx.strokeStyle = u.team === 'hero' ? '#ffd166' : '#ff5a4f'; ctx.lineWidth = active && u.id === active.id ? 4 : 2;
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, 24, 9, 0, 0, Math.PI * 2); ctx.stroke();
    if (u.flash > 0) { ctx.fillStyle = 'rgba(255,80,60,' + u.flash * 0.45 + ')'; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill(); }
    drawUnitShape(ctx, u, cx, cy + bob, u.cls === 'boss' ? 1.25 : 1);
    if (u.guard) text(ctx, '🛡', cx + 24, cy - 26, 16, '#ffd166', 'center');
    if (u.slow) text(ctx, '❄', cx - 24, cy - 26, 15, '#bfe3ff', 'center');
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; rr(ctx, cx - 26, cy + 28, 52, 9, 4); ctx.fill();
    ctx.fillStyle = u.hp / u.maxHp > 0.45 ? '#7fd08a' : u.hp / u.maxHp > 0.22 ? '#ffd166' : '#ff5a4f';
    rr(ctx, cx - 24, cy + 30, 48 * u.hp / u.maxHp, 5, 2); ctx.fill();
    text(ctx, u.hp + '', cx, cy + 32, 9, '#ffffff', 'center');
  }
}
function drawOverlays(ctx, state) {
  const u = activeUnit(state);
  if (!u || state.over || u.team !== 'hero') return;
  if (state.phase === 'move') {
    for (const k of moveRange(state, u).keys()) {
      const [x, y] = k.split(',').map(Number);
      if (x === u.x && y === u.y) continue;
      ctx.fillStyle = 'rgba(90,170,255,0.38)'; ctx.fillRect(BX + x * TILE + 3, BY + y * TILE + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = 'rgba(190,225,255,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(BX + x * TILE + 4, BY + y * TILE + 4, TILE - 8, TILE - 8);
    }
  }
  if (state.phase === 'attack' || state.phase === 'ability') {
    const bonus = state.phase === 'ability' && u.cls === 'archer' ? 1 : 0;
    for (const t of attackRange(state, u, bonus)) {
      ctx.fillStyle = 'rgba(255,70,55,0.30)'; ctx.fillRect(BX + t.x * TILE + 3, BY + t.y * TILE + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = 'rgba(255,150,130,0.85)'; ctx.lineWidth = 1.5; ctx.strokeRect(BX + t.x * TILE + 4, BY + t.y * TILE + 4, TILE - 8, TILE - 8);
    }
  }
  const cur = state.cursor;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.strokeRect(BX + cur.x * TILE + 2, BY + cur.y * TILE + 2, TILE - 4, TILE - 4);
  const [cx, cy] = tileCenter(u.x, u.y);
  ctx.fillStyle = '#ffd166'; ctx.beginPath();
  const ay = cy - 48 + Math.sin(state.time * 5) * 3;
  ctx.moveTo(cx - 9, ay); ctx.lineTo(cx + 9, ay); ctx.lineTo(cx, ay + 12); ctx.closePath(); ctx.fill();
}
function drawTopBar(ctx, state) {
  ctx.fillStyle = '#17130f'; ctx.fillRect(0, 0, PW, 88);
  ctx.fillStyle = '#b03a2e'; ctx.fillRect(0, 84, PW, 4);
  text(ctx, '⚑ KILNFALL BANNER', 24, 26, 27, '#ffd166');
  text(ctx, state.mission.name + '   ·   Round ' + state.round, 24, 58, 16, '#e8dcc0');
  text(ctx, 'TURN ORDER →', 430, 22, 13, '#c9b88f');
  let x = 430;
  const order = state.queue.slice(state.turnIndex).concat(state.queue.slice(0, state.turnIndex));
  for (const id of order.slice(0, 11)) {
    const u = unitById(state, id);
    if (!u || u.hp <= 0) continue;
    const isActive = activeUnit(state) && u.id === activeUnit(state).id;
    ctx.fillStyle = isActive ? '#ffd166' : u.team === 'hero' ? '#2e4a5a' : '#5a2e2e';
    rr(ctx, x, 36, 62, 42, 8); ctx.fill();
    if (isActive) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; rr(ctx, x, 36, 62, 42, 8); ctx.stroke(); }
    drawUnitShape(ctx, u, x + 31, 52, 0.52);
    text(ctx, u.name.split(' ')[0], x + 31, 72, 10, isActive ? '#3a2a10' : '#f0e6d0', 'center');
    x += 68;
  }
}
export const BUTTONS = [
  { id: 'attack', label: '⚔ Attack  [1]', x: 856, y: 452, w: 178, h: 42 },
  { id: 'ability', label: '✦ Ability  [2]', x: 1046, y: 452, w: 178, h: 42 },
  { id: 'wait', label: '⏳ Wait  [Space]', x: 856, y: 502, w: 178, h: 42 },
  { id: 'undo', label: '↩ Undo move', x: 1046, y: 502, w: 178, h: 42 },
];
function drawPanel(ctx, state) {
  const u = activeUnit(state);
  ctx.fillStyle = '#211a13'; rr(ctx, 836, 96, 420, 576, 14); ctx.fill();
  ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 2; rr(ctx, 836, 96, 420, 576, 14); ctx.stroke();
  text(ctx, 'OBJECTIVE', 856, 118, 13, '#c9b88f');
  let y = wrap(ctx, state.mission.objective, 856, 140, 380, 15, '#f0e6d0', 19);
  const focus = (state.hover && unitAt(state, state.hover.x, state.hover.y)) || u;
  if (focus) {
    const c = CLASSES[focus.cls];
    ctx.fillStyle = focus.team === 'hero' ? '#2e4a5a' : '#5a2e2e'; rr(ctx, 856, y + 4, 380, 118, 10); ctx.fill();
    drawUnitShape(ctx, focus, 900, y + 58, 1.15);
    text(ctx, focus.name + ' — ' + c.label, 946, y + 26, focus.name.length > 10 ? 17 : 20, '#ffffff');
    text(ctx, 'HP ' + focus.hp + '/' + focus.maxHp + '   MOVE ' + c.move + '   RANGE ' + c.range[0] + '–' + c.range[1], 946, y + 52, 15, '#ffd166');
    text(ctx, 'ATK ' + c.atk + '   DEF ' + c.def + '   SPEED ' + c.speed + '   HIT ' + c.hit + '%', 946, y + 74, 15, '#e8dcc0');
    text(ctx, '✦ ' + c.ability + (focus.cooldown ? '  (ready in ' + focus.cooldown + ')' : '  READY'), 946, y + 98, 14, '#9dffb0');
    y += 132;
  }
  const target = state.hover && unitAt(state, state.hover.x, state.hover.y);
  if (u && target && target.team !== u.team && u.team === 'hero') {
    const p = previewAttack(state, u, target, { bonus: state.rogueBonus || 0 });
    ctx.fillStyle = '#3d1f16'; rr(ctx, 856, y, 380, 74, 10); ctx.fill();
    ctx.strokeStyle = '#ff8a3d'; rr(ctx, 856, y, 380, 74, 10); ctx.stroke();
    text(ctx, 'DAMAGE PREVIEW  →  ' + target.name, 872, y + 18, 15, '#ffd166');
    text(ctx, p.hit + '% to hit · ' + p.dmg + ' damage' + (p.kills ? ' · LETHAL!' : '') + (p.flank ? ' · FLANK +2' : '') + (p.cover ? ' · cover −' + p.cover + '% hit' : ''), 872, y + 44, 16, '#ffffff');
    y += 84;
  } else if (state.hover) {
    const t = terrainAt(state, state.hover.x, state.hover.y);
    ctx.fillStyle = '#2b241b'; rr(ctx, 856, y, 380, 52, 10); ctx.fill();
    text(ctx, t.name + (t.pass ? ' · move cost ' + t.cost : ' · impassable') + (t.cover ? ' · cover −' + t.cover + '% enemy hit' : '') + (t.high ? ' · +1 range, +5% hit' : '') + (t.hazard ? ' · burns 3 HP at turn end' : ''), 872, y + 26, 14, '#e8dcc0');
    y += 62;
  }
  const phaseText = state.over ? (state.over === 'victory' ? 'Victory! Press Enter for the next mission.' : 'Defeat. Press R to retry the mission.')
    : !u ? '' : u.team === 'enemy' ? 'Enemy turn — ' + u.name + ' is moving…'
    : state.phase === 'move' ? u.name + ': click a BLUE tile to move (or stay and attack).'
    : state.phase === 'attack' ? u.name + ': click a RED tile enemy to attack.'
    : u.name + ': choose a target for ' + CLASSES[u.cls].ability + '.';
  text(ctx, phaseText, 856, 428, 15, '#ffd166');
  for (const b of BUTTONS) {
    const enabled = u && u.team === 'hero' && !state.over;
    ctx.fillStyle = enabled ? '#6b4423' : '#3a332b'; rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.fill();
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 1.5; rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 16, enabled ? '#ffffff' : '#8d8578', 'center');
  }
  text(ctx, 'BATTLE LOG', 856, 566, 13, '#c9b88f');
  let logY = 588;
  state.log.slice(0, 3).forEach((line, i) => { logY = wrap(ctx, '• ' + line, 856, logY, 380, 13.5, i === 0 ? '#f0e6d0' : '#a99c82', 16) + 4; });
}
export function drawBattle(ctx, state) {
  ctx.fillStyle = '#120e0a'; ctx.fillRect(0, 0, PW, PH);
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * 10 * state.shake, (Math.random() - 0.5) * 8 * state.shake);
  drawTopBar(ctx, state);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(ctx, state, x, y);
  drawOverlays(ctx, state);
  drawUnits(ctx, state);
  for (const p of state.particles) {
    const [cx, cy] = tileCenter(p.x, p.y);
    ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, 1 - p.t);
    ctx.beginPath(); ctx.arc(cx + p.vx * p.t * 30, cy + p.vy * p.t * 30 + p.t * p.t * 40, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    const [cx, cy] = tileCenter(f.x, f.y);
    text(ctx, f.text, cx, cy - 42 - f.t * 34, 21, f.color, 'center', '900');
  }
  drawPanel(ctx, state);
  text(ctx, 'Mouse: click tiles & buttons · Arrows/WASD cursor · Enter confirm · Tab next · 1 attack · 2 ability · Space wait · M mute', 24, 692, 14, '#a99c82');
  if (state.bannerT > 0 && state.banner) {
    ctx.fillStyle = 'rgba(10,8,6,0.72)'; ctx.fillRect(0, 300, 836, 104);
    text(ctx, state.banner, 418, 352, 54, '#ffd166', 'center', '900');
  }
  if (state.over) {
    ctx.fillStyle = 'rgba(10,8,6,0.55)'; ctx.fillRect(24, 470, 792, 150);
    text(ctx, state.over === 'victory' ? '⚑ The yard is clear — ' + state.kills + ' enemies felled in ' + state.round + ' rounds' : 'The banner falls… but ash can be rekindled.', 420, 522, 24, '#ffffff', 'center');
    text(ctx, state.over === 'victory' ? (state.missionIndex >= 2 ? 'CAMPAIGN COMPLETE — press Enter for the title' : 'Press Enter / click for the next mission') : 'Press R / click to retry this mission', 420, 562, 18, '#ffd166', 'center');
  }
  ctx.restore();
}
export function drawTitle(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, PH);
  g.addColorStop(0, '#1c1410'); g.addColorStop(0.55, '#3d2417'); g.addColorStop(1, '#120e0a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, PW, PH);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = 'rgba(255,' + (140 + hash(i, 3, 1) * 80) + ',60,' + (0.25 + hash(i, 5, 2) * 0.6) + ')';
    ctx.beginPath(); ctx.arc(hash(i, 1, 1) * PW, (hash(i, 2, 2) * PH + state.time * (8 + hash(i, 4, 3) * 22)) % PH, 1.6 + hash(i, 6, 4) * 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#2b1c12'; ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(240, 420); ctx.lineTo(520, 540); ctx.lineTo(820, 400); ctx.lineTo(1080, 530); ctx.lineTo(1280, 450); ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  text(ctx, '⚑', 640, 108, 64, '#ffd166', 'center');
  text(ctx, 'KILNFALL BANNER', 640, 176, 72, '#ffd166', 'center', '900');
  text(ctx, 'A turn-based tactics campaign of ash, cover and combos', 640, 222, 22, '#f0e6d0', 'center');
  text(ctx, HERO_ORDER_HINT, 640, 254, 16, '#c9b88f', 'center');
  MISSIONS.forEach((m, i) => {
    const x = 150 + i * 340, locked = i > state.unlocked;
    ctx.fillStyle = locked ? 'rgba(40,34,28,0.92)' : 'rgba(46,74,90,0.95)';
    rr(ctx, x, 300, 310, 210, 16); ctx.fill();
    ctx.strokeStyle = locked ? '#5c554b' : '#ffd166'; ctx.lineWidth = 2.5; rr(ctx, x, 300, 310, 210, 16); ctx.stroke();
    text(ctx, locked ? '🔒 ' + m.name : m.name, x + 155, 338, 20, locked ? '#8d8578' : '#ffffff', 'center');
    wrap(ctx, m.brief, x + 22, 382, 266, 15, locked ? '#8d8578' : '#e8dcc0', 20);
    text(ctx, locked ? 'Win the previous mission' : '▶  Click / press ' + (i + 1) + ' to play', x + 155, 478, 16, '#ffd166', 'center');
  });
  const heroes = ['knight', 'archer', 'mage', 'cleric', 'rogue'];
  heroes.forEach((cls, i) => {
    const x = 300 + i * 170;
    drawUnitShape(ctx, { cls }, x, 586, 1.1);
    text(ctx, CLASSES[cls].label, x, 634, 15, '#f0e6d0', 'center');
    text(ctx, 'MV ' + CLASSES[cls].move + ' · RNG ' + CLASSES[cls].range[0] + '–' + CLASSES[cls].range[1] + ' · SPD ' + CLASSES[cls].speed, x, 656, 13, '#c9b88f', 'center');
  });
  text(ctx, 'Keyboard + mouse · 3 missions · terrain cover, flanking, abilities, enemy AI · no network, all art drawn in code', 640, 694, 15, '#a99c82', 'center');
}
