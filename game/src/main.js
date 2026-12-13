// Kilnfall Banner — input, turn flow, enemy turns and screenshot scenes.
import { COLS, ROWS, CLASSES } from './data.js';
import { newBattle, activeUnit, unitAt, moveRange, canHit, resolveAttack, endTurn, planEnemy, useAbility, logLine, floater, burst, setSeed, key, dist } from './engine.js';
import { drawBattle, drawTitle, BUTTONS, TILE, BX, BY } from './render.js';
import { beep } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let state = newBattle(0);
state.screen = 'title';
state.unlocked = 0;
let enemyTimer = 0, last = performance.now();

function startMission(i) {
  const unlocked = state.unlocked || 0;
  state = newBattle(i);
  state.screen = 'battle';
  state.unlocked = Math.max(unlocked, i);
  enemyTimer = 0;
  beep('select', state.muted);
}
function finishTurn() {
  state.rogueBonus = 0;
  state.beforeMove = null;
  endTurn(state);
  enemyTimer = 0;
  if (state.over === 'victory') { state.unlocked = Math.max(state.unlocked, Math.min(2, state.missionIndex + 1)); beep('win', state.muted); }
}
function heroActOnTile(x, y) {
  const u = activeUnit(state);
  if (!u || u.team !== 'hero' || state.over) return;
  state.cursor = { x, y };
  const target = unitAt(state, x, y);
  if (state.phase === 'move') {
    if (target && target.id === u.id) { state.phase = 'attack'; beep('select', state.muted); return; }
    if (moveRange(state, u).has(key(x, y)) && !target) {
      state.beforeMove = { x: u.x, y: u.y };
      u.x = x; u.y = y; state.phase = 'attack';
      logLine(state, u.name + ' moves to (' + (x + 1) + ',' + (y + 1) + '). Now attack, use an ability, or wait.');
      beep('move', state.muted);
    }
    return;
  }
  if (state.phase === 'attack') {
    if (target && target.team === 'enemy' && canHit(state, u, target)) {
      const hit = resolveAttack(state, u, target, { bonus: state.rogueBonus || 0 });
      beep(hit ? 'hit' : 'miss', state.muted);
      finishTurn();
    }
    return;
  }
  if (state.phase === 'ability') {
    let ok = false;
    if (u.cls === 'cleric' && target && target.team === 'hero' && dist(u, target) <= 3) ok = useAbility(state, u, { x, y });
    else if (u.cls === 'mage' && dist(u, { x, y }) <= 2) { ok = useAbility(state, u, { x, y }); beep('nova', state.muted); }
    else if (u.cls === 'archer' && target && target.team === 'enemy' && dist(u, target) >= 2 && dist(u, target) <= 4) ok = useAbility(state, u, { x, y });
    else if (u.cls === 'rogue' && !target && dist(u, { x, y }) <= 4 && dist(u, { x, y }) > 0) ok = useAbility(state, u, { x, y });
    if (ok === 'stay') { beep('move', state.muted); return; }
    if (ok) { beep(u.cls === 'cleric' ? 'heal' : 'hit', state.muted); finishTurn(); }
  }
}
function pressButton(id) {
  const u = activeUnit(state);
  if (!u || u.team !== 'hero' || state.over) return;
  if (id === 'attack') { state.phase = 'attack'; beep('select', state.muted); }
  else if (id === 'wait') { logLine(state, u.name + ' waits, banner held high.'); finishTurn(); }
  else if (id === 'undo' && state.beforeMove && state.phase === 'attack') {
    u.x = state.beforeMove.x; u.y = state.beforeMove.y; state.beforeMove = null; state.phase = 'move';
    logLine(state, u.name + ' steps back — move undone.');
  } else if (id === 'ability') {
    if (u.cooldown > 0) { logLine(state, CLASSES[u.cls].ability + ' is not ready for ' + u.cooldown + ' more round(s).'); return; }
    if (u.cls === 'knight') { useAbility(state, u, u); beep('select', state.muted); finishTurn(); }
    else { state.phase = 'ability'; logLine(state, u.name + ' prepares ' + CLASSES[u.cls].ability + ': ' + CLASSES[u.cls].abilityText + '.'); }
  }
}
function enemyTurn() {
  const u = activeUnit(state);
  if (!u || u.team !== 'enemy' || state.over) return;
  const plan = planEnemy(state, u);
  u.x = plan.x; u.y = plan.y;
  if (u.cls === 'boss' && u.cooldown === 0 && state.units.some(h => h.team === 'hero' && h.hp > 0 && dist(h, u) <= 2)) {
    useAbility(state, u, u); beep('nova', state.muted);
  } else if (plan.target && plan.target.hp > 0) {
    const hit = resolveAttack(state, u, plan.target);
    if (hit && u.cls === 'husk') u.hp = Math.min(u.maxHp, u.hp + 3);
    if (hit && u.cls === 'hexer') { plan.target.slow = 1; floater(state, plan.target.x, plan.target.y, 'SLOWED', '#ff7fa5'); }
    beep(hit ? 'hit' : 'miss', state.muted);
  } else {
    logLine(state, u.name + ' advances through the ash.');
  }
  finishTurn();
}
function tileFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 720 / r.height;
  return { mx, my, x: Math.floor((mx - BX) / TILE), y: Math.floor((my - BY) / TILE) };
}
canvas.addEventListener('mousemove', (e) => {
  const t = tileFromEvent(e);
  state.hover = (t.x >= 0 && t.y >= 0 && t.x < COLS && t.y < ROWS) ? { x: t.x, y: t.y } : null;
});
canvas.addEventListener('click', (e) => {
  const t = tileFromEvent(e);
  if (state.screen === 'title') {
    for (let i = 0; i < 3; i++) {
      const x = 150 + i * 340;
      if (t.mx >= x && t.mx <= x + 310 && t.my >= 300 && t.my <= 510 && i <= state.unlocked) startMission(i);
    }
    return;
  }
  if (state.over) {
    if (state.over === 'victory') {
      if (state.missionIndex >= 2) { state.screen = 'title'; state.unlocked = 2; }
      else startMission(state.missionIndex + 1);
    } else startMission(state.missionIndex);
    return;
  }
  for (const b of BUTTONS) if (t.mx >= b.x && t.mx <= b.x + b.w && t.my >= b.y && t.my <= b.y + b.h) { pressButton(b.id); return; }
  if (t.x >= 0 && t.y >= 0 && t.x < COLS && t.y < ROWS) heroActOnTile(t.x, t.y);
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (state.screen === 'title') {
    if (['1', '2', '3'].includes(k) && Number(k) - 1 <= state.unlocked) startMission(Number(k) - 1);
    return;
  }
  if (k === 'm') { state.muted = !state.muted; return; }
  if (state.over) {
    if (k === 'enter' && state.over === 'victory') {
      if (state.missionIndex >= 2) { state.screen = 'title'; state.unlocked = 2; } else startMission(state.missionIndex + 1);
    }
    if (k === 'r') startMission(state.missionIndex);
    return;
  }
  const cur = state.cursor;
  if (k === 'arrowleft' || k === 'a') cur.x = Math.max(0, cur.x - 1);
  else if (k === 'arrowright' || k === 'd') cur.x = Math.min(COLS - 1, cur.x + 1);
  else if (k === 'arrowup' || k === 'w') cur.y = Math.max(0, cur.y - 1);
  else if (k === 'arrowdown' || k === 's') cur.y = Math.min(ROWS - 1, cur.y + 1);
  else if (k === 'enter') heroActOnTile(cur.x, cur.y);
  else if (k === '1') pressButton('attack');
  else if (k === '2') pressButton('ability');
  else if (k === ' ') { e.preventDefault(); pressButton('wait'); }
  else if (k === 'escape') state.phase = 'move';
  else if (k === 'tab') {
    e.preventDefault();
    const heroes = state.units.filter(u => u.team === 'hero' && u.hp > 0);
    const idx = heroes.findIndex(u => u.x === cur.x && u.y === cur.y);
    const next = heroes[(idx + 1) % heroes.length];
    state.cursor = { x: next.x, y: next.y }; state.hover = { x: next.x, y: next.y };
  }
  state.hover = { ...state.cursor };
});
function setupShot(name) {
  setSeed(42);
  if (name === 'title') { state.screen = 'title'; state.unlocked = 2; state.time = 2; return; }
  if (name === 'boss') {
    startMission(2); state.unlocked = 2;
    const put = (n, x, y, hp) => { const u = state.units.find(v => v.name === n); u.x = u.px = x; u.y = u.py = y; if (hp) u.hp = hp; return u; };
    put('Bram', 7, 3, 26); put('Sella', 5, 2, 18); put('Ivo', 5, 5, 20); put('Maren', 6, 6, 24); put('Tix', 8, 4, 19);
    put('Kiln Warden', 9, 3, 44);
    state.round = 4; state.phase = 'move';
    state.turnIndex = state.queue.indexOf(state.units.find(u => u.name === 'Tix').id);
    state.hover = { x: 9, y: 3 }; state.cursor = { x: 9, y: 3 };
    floater(state, 9, 3, '-18', '#ffd166'); floater(state, 7, 3, 'GUARD', '#ffd166');
    burst(state, 9, 3, '#ff9a3d', 22);
    state.log = ['Tix flanks the Kiln Warden — flank bonus +2 damage!', 'Maren kindles a mend on Bram (+12 HP).', 'The Warden roars: furnace fire burns heroes within 2 tiles.'];
    return;
  }
  startMission(0);
  const put = (n, x, y, hp) => { const u = state.units.find(v => v.name === n); u.x = u.px = x; u.y = u.py = y; if (hp) u.hp = hp; return u; };
  put('Bram', 5, 3, 30); put('Sella', 4, 2, 22); put('Ivo', 3, 5, 17); put('Maren', 4, 6, 24); put('Tix', 6, 4, 21);
  put('Husk A', 7, 2, 13); put('Brute', 7, 3, 31); put('Hexer', 9, 1, 18); put('Husk B', 8, 4, 20); put('Husk C', 8, 6, 9);
  state.round = 2;
  if (name === 'attack') {
    state.turnIndex = state.queue.indexOf(state.units.find(u => u.name === 'Ivo').id);
    state.phase = 'attack'; state.hover = { x: 5, y: 5 }; state.cursor = { x: 7, y: 3 };
    state.units.find(u => u.name === 'Ivo').x = 5; state.units.find(u => u.name === 'Ivo').px = 5;
    state.units.find(u => u.name === 'Ivo').y = 5; state.units.find(u => u.name === 'Ivo').py = 5;
    state.hover = { x: 7, y: 3 };
    floater(state, 7, 2, '-9', '#ffd166'); burst(state, 7, 2, '#ffd166', 16);
    state.log = ['Sella hits Husk A for 9 from the kiln hill (+1 range).', 'Bram raises Shield Wall — enemies must face him.', 'Ivo: red tiles are Ember range 1–2. Nova is ready!'];
  } else {
    state.turnIndex = state.queue.indexOf(state.units.find(u => u.name === 'Sella').id);
    state.phase = 'move'; state.hover = { x: 7, y: 2 }; state.cursor = { x: 7, y: 2 };
    floater(state, 6, 4, 'FLANK!', '#6fd3e7');
    state.log = ['Tix slips behind the Brute — flanking adds +2 damage and +10% hit.', 'Sella on the hill: blue tiles are her move range.', 'Cover in cinderwood cuts enemy hit chance by 25%.'];
  }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  document.querySelector('.hint').style.display = 'none';
  document.querySelector('main').style.padding = '0';
  setupShot(shot);
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt);
  state.bannerT = Math.max(0, state.bannerT - dt);
  for (const u of state.units) {
    u.px += (u.x - u.px) * Math.min(1, dt * 9);
    u.py += (u.y - u.py) * Math.min(1, dt * 9);
    u.flash = Math.max(0, u.flash - dt * 2.4);
  }
  state.floaters = state.floaters.filter(f => (f.t += dt) < 1.5);
  state.particles = state.particles.filter(p => (p.t += dt) < 1);
  if (state.screen === 'battle' && !state.over) {
    const u = activeUnit(state);
    if (u && u.team === 'enemy' && !shot) {
      enemyTimer += dt;
      if (enemyTimer > 0.75) enemyTurn();
    }
  }
  if (state.screen === 'title') drawTitle(ctx, state); else drawBattle(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
