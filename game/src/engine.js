// Kilnfall Banner — battle state, movement, combat previews and enemy AI.
import { COLS, ROWS, TERRAIN, CLASSES, MISSIONS } from './data.js';

let seed = 20261213;
export function setSeed(n) { seed = n >>> 0 || 1; }
export function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inGrid = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

export function newBattle(missionIndex) {
  const m = MISSIONS[missionIndex];
  const units = m.units.map((u, i) => {
    const c = CLASSES[u.cls];
    return { id: i, ...u, hp: c.hp, maxHp: c.hp, cooldown: 0, guard: 0, slow: 0, acted: false, px: u.x, py: u.y, flash: 0 };
  });
  const state = {
    screen: 'battle', missionIndex, mission: m, grid: m.grid, units,
    round: 1, queue: [], turnIndex: 0, phase: 'move', selected: null, cursor: { x: 1, y: 3 },
    log: ['The banner is raised. ' + m.objective], floaters: [], particles: [], shake: 0,
    banner: '', bannerT: 0, over: null, kills: 0, shotsFired: 0, muted: false, hover: null, time: 0,
  };
  buildQueue(state);
  return state;
}
export function buildQueue(state) {
  state.queue = state.units.filter(u => u.hp > 0)
    .sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed || a.id - b.id)
    .map(u => u.id);
  state.turnIndex = 0;
  for (const u of state.units) u.acted = false;
}
export const unitById = (state, id) => state.units.find(u => u.id === id);
export const activeUnit = (state) => unitById(state, state.queue[state.turnIndex]);
export const unitAt = (state, x, y) => state.units.find(u => u.hp > 0 && u.x === x && u.y === y);
export const terrainAt = (state, x, y) => TERRAIN[state.grid[y][x]];

export function moveRange(state, unit) {
  const budget = Math.max(1, CLASSES[unit.cls].move - (unit.slow ? 2 : 0));
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inGrid(x, y)) continue;
      const t = terrainAt(state, x, y);
      if (!t.pass) continue;
      const occ = unitAt(state, x, y);
      if (occ && occ.id !== unit.id) continue;
      const cost = cur.cost + t.cost;
      if (cost > budget) continue;
      if (best.has(key(x, y)) && best.get(key(x, y)) <= cost) continue;
      best.set(key(x, y), cost);
      frontier.push({ x, y, cost });
    }
  }
  return best;
}
export function attackRange(state, unit, bonus = 0) {
  const c = CLASSES[unit.cls];
  let [lo, hi] = c.range;
  hi += bonus;
  if (terrainAt(state, unit.x, unit.y).high && hi > 1) hi += 1;
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= lo && d <= hi) tiles.push({ x, y });
  }
  return tiles;
}
export function canHit(state, attacker, target, bonus = 0) {
  return attackRange(state, attacker, bonus).some(t => t.x === target.x && t.y === target.y);
}
export function previewAttack(state, attacker, target, opts = {}) {
  const c = CLASSES[attacker.cls];
  const cover = opts.ignoreCover ? 0 : terrainAt(state, target.x, target.y).cover;
  const flank = state.units.some(u => u.hp > 0 && u.team === attacker.team && u.id !== attacker.id && dist(u, target) === 1);
  let hit = c.hit - cover + (flank ? 10 : 0) + (terrainAt(state, attacker.x, attacker.y).high ? 5 : 0);
  hit = Math.max(35, Math.min(98, hit));
  const dmg = Math.max(1, c.atk + (opts.bonus || 0) - CLASSES[target.cls].def - (target.guard ? 6 : 0) + (flank ? 2 : 0));
  return { hit, dmg, cover, flank, kills: dmg >= target.hp };
}
export function logLine(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 6);
}
export function floater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, t: 0 });
}
export function burst(state, x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, s = 0.6 + rand() * 2.2;
    state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, t: 0, color });
  }
}
export function dealDamage(state, target, dmg, sourceName) {
  target.hp = Math.max(0, target.hp - dmg);
  target.flash = 1;
  floater(state, target.x, target.y, '-' + dmg, target.team === 'hero' ? '#ff8a7a' : '#ffd166');
  burst(state, target.x, target.y, target.team === 'hero' ? '#ff8a7a' : '#ffd166');
  if (target.hp === 0) {
    logLine(state, target.name + ' falls to ' + sourceName + '.');
    floater(state, target.x, target.y, 'FALLEN', '#ffffff');
    if (target.team === 'enemy') state.kills++;
  }
  checkEnd(state);
}
export function resolveAttack(state, attacker, target, opts = {}) {
  const p = previewAttack(state, attacker, target, opts);
  state.shotsFired++;
  if (rand() * 100 < p.hit) {
    logLine(state, attacker.name + ' hits ' + target.name + ' for ' + p.dmg + (p.flank ? ' (flanked!)' : '') + '.');
    dealDamage(state, target, p.dmg, attacker.name);
    return true;
  }
  logLine(state, attacker.name + ' misses ' + target.name + ' — ' + (p.cover ? 'cover in the ' + terrainAt(state, target.x, target.y).name + ' saved them.' : 'the shot goes wide.'));
  floater(state, target.x, target.y, 'MISS', '#bfe3ff');
  return false;
}
export function checkEnd(state) {
  if (state.over) return;
  const heroes = state.units.some(u => u.team === 'hero' && u.hp > 0);
  const enemies = state.units.some(u => u.team === 'enemy' && u.hp > 0);
  if (!enemies) { state.over = 'victory'; state.banner = 'VICTORY'; state.bannerT = 3; }
  if (!heroes) { state.over = 'defeat'; state.banner = 'THE BANNER FALLS'; state.bannerT = 3; }
}
export function endTurn(state) {
  const u = activeUnit(state);
  if (u) {
    u.acted = true;
    const t = terrainAt(state, u.x, u.y);
    if (t.hazard && u.hp > 0) { logLine(state, u.name + ' stands on an ember vent and burns.'); dealDamage(state, u, t.hazard, 'the vent'); }
  }
  state.phase = 'move'; state.selected = null;
  if (state.over) return;
  do { state.turnIndex++; } while (state.turnIndex < state.queue.length && unitById(state, state.queue[state.turnIndex]).hp <= 0);
  if (state.turnIndex >= state.queue.length) {
    state.round++;
    for (const x of state.units) { x.cooldown = Math.max(0, x.cooldown - 1); x.guard = 0; x.slow = Math.max(0, x.slow - 1); }
    buildQueue(state);
    state.banner = 'ROUND ' + state.round; state.bannerT = 1.4;
    logLine(state, 'Round ' + state.round + ' — turn order reshuffles by speed.');
  }
  const next = activeUnit(state);
  if (next) state.cursor = { x: next.x, y: next.y };
}
// Enemy brain: pick the reachable tile + target with the best expected value.
export function planEnemy(state, unit) {
  const tiles = [...moveRange(state, unit).keys()].map(k => k.split(',').map(Number));
  const heroes = state.units.filter(u => u.team === 'hero' && u.hp > 0);
  let best = null;
  for (const [x, y] of tiles) {
    const ghost = { ...unit, x, y };
    for (const h of heroes) {
      if (!canHit(state, ghost, h)) continue;
      const p = previewAttack(state, ghost, h);
      let score = p.dmg * p.hit / 100 + (p.kills ? 30 : 0) + (h.cls === 'cleric' ? 4 : 0) + (h.hp < 10 ? 5 : 0);
      if (unit.cls === 'boss') score += heroes.filter(o => Math.abs(o.x - x) + Math.abs(o.y - y) <= 2).length * 3;
      if (!best || score > best.score) best = { x, y, target: h, score };
    }
  }
  if (best) return best;
  let nearest = heroes[0], nd = 999;
  for (const h of heroes) { const d = dist(unit, h); if (d < nd) { nd = d; nearest = h; } }
  let spot = { x: unit.x, y: unit.y }, sd = dist(unit, nearest);
  for (const [x, y] of tiles) {
    const d = Math.abs(x - nearest.x) + Math.abs(y - nearest.y);
    if (d < sd) { sd = d; spot = { x, y }; }
  }
  return { ...spot, target: null, score: 0 };
}
export function useAbility(state, unit, targetTile) {
  const c = CLASSES[unit.cls];
  if (unit.cooldown > 0) return false;
  unit.cooldown = 3;
  if (unit.cls === 'knight') { unit.guard = 1; logLine(state, unit.name + ' raises Shield Wall — +6 DEF, enemies must face him.'); floater(state, unit.x, unit.y, 'GUARD', '#ffd166'); }
  else if (unit.cls === 'cleric') {
    const ally = unitAt(state, targetTile.x, targetTile.y);
    if (!ally || ally.team !== 'hero') return false;
    ally.hp = Math.min(ally.maxHp, ally.hp + 12);
    floater(state, ally.x, ally.y, '+12', '#9dffb0'); burst(state, ally.x, ally.y, '#9dffb0');
    logLine(state, unit.name + ' kindles a mend on ' + ally.name + ' (+12 HP).');
  } else if (unit.cls === 'mage') {
    logLine(state, unit.name + ' casts Ember Nova!');
    state.shake = 0.35;
    for (const u of [...state.units]) {
      if (u.hp > 0 && u.team === 'enemy' && Math.abs(u.x - targetTile.x) + Math.abs(u.y - targetTile.y) <= 1) {
        dealDamage(state, u, 8, 'Ember Nova');
      }
    }
    burst(state, targetTile.x, targetTile.y, '#ff9a3d', 30);
  } else if (unit.cls === 'archer') {
    const t = unitAt(state, targetTile.x, targetTile.y);
    if (!t) return false;
    resolveAttack(state, unit, t, { bonus: 4, ignoreCover: true });
  } else if (unit.cls === 'rogue') {
    unit.x = targetTile.x; unit.y = targetTile.y;
    floater(state, unit.x, unit.y, 'SHADOWSTEP', '#6fd3e7');
    logLine(state, unit.name + ' shadowsteps across the ash.');
    state.phase = 'attack'; state.rogueBonus = 5;
    return 'stay';
  } else if (unit.cls === 'boss') {
    logLine(state, 'The Kiln Warden roars — furnace fire rolls out!');
    state.shake = 0.4;
    for (const u of [...state.units]) {
      if (u.hp > 0 && u.team === 'hero' && dist(u, unit) <= 2) dealDamage(state, u, 6, 'Furnace Roar');
    }
  }
  return true;
}
