// Kilnfall Banner — unit classes, terrain and the three campaign maps.
export const COLS = 11, ROWS = 8;
export const TERRAIN = {
  '.': { name: 'Ashfield', cost: 1, cover: 0, pass: true },
  'f': { name: 'Cinderwood', cost: 2, cover: 25, pass: true },
  'h': { name: 'Kiln Hill', cost: 2, cover: 15, pass: true, high: true },
  'r': { name: 'Broken Ruin', cost: 2, cover: 30, pass: true },
  'w': { name: 'Glasswater', cost: 99, cover: 0, pass: false },
  'e': { name: 'Ember Vent', cost: 1, cover: 0, pass: true, hazard: 3 },
  '#': { name: 'Kiln Wall', cost: 99, cover: 0, pass: false },
};
export const CLASSES = {
  knight: { label: 'Kiln Knight', hp: 40, move: 4, range: [1, 1], atk: 12, def: 4, speed: 6, hit: 92,
    ability: 'Shield Wall', abilityText: 'Guard: +6 DEF and taunt until next turn', color: '#f2b544', dark: '#8a5a16' },
  archer: { label: 'Ash Archer', hp: 26, move: 4, range: [2, 3], atk: 10, def: 1, speed: 9, hit: 88,
    ability: 'Ember Volley', abilityText: 'Range 2-4 shot, +4 damage, ignores cover', color: '#7fd08a', dark: '#2e6b3a' },
  mage: { label: 'Cinder Mage', hp: 24, move: 3, range: [1, 2], atk: 13, def: 0, speed: 7, hit: 85,
    ability: 'Ember Nova', abilityText: 'Blast a tile: 8 damage to it and neighbours', color: '#c792ff', dark: '#5b2d8f' },
  cleric: { label: 'Bell Cleric', hp: 28, move: 4, range: [1, 2], atk: 7, def: 2, speed: 8, hit: 90,
    ability: 'Kindle Mend', abilityText: 'Heal an ally in range 3 for 12 HP', color: '#ffe9a8', dark: '#9a7b24' },
  rogue: { label: 'Soot Rogue', hp: 28, move: 6, range: [1, 1], atk: 11, def: 2, speed: 12, hit: 95,
    ability: 'Shadowstep', abilityText: 'Teleport up to 4 tiles, then strike +5', color: '#6fd3e7', dark: '#1d5b6b' },
  husk: { label: 'Ash Husk', hp: 18, move: 4, range: [1, 1], atk: 7, def: 1, speed: 5, hit: 85,
    ability: 'Gnaw', abilityText: 'Bites and heals 3', color: '#b8b0a4', dark: '#5c554b' },
  brute: { label: 'Slag Brute', hp: 34, move: 3, range: [1, 1], atk: 11, def: 3, speed: 4, hit: 82,
    ability: 'Slag Slam', abilityText: 'Heavy blow, pushes the target back', color: '#e07a4f', dark: '#7c3317' },
  hexer: { label: 'Vent Hexer', hp: 16, move: 4, range: [2, 3], atk: 8, def: 0, speed: 8, hit: 86,
    ability: 'Hex Bolt', abilityText: 'Long shot that slows move by 2', color: '#ff7fa5', dark: '#8f2447' },
  boss: { label: 'The Kiln Warden', hp: 48, move: 3, range: [1, 2], atk: 12, def: 4, speed: 7, hit: 88,
    ability: 'Furnace Roar', abilityText: 'Burns every hero within 2 tiles for 6', color: '#ffcf5c', dark: '#8f1d1d' },
};
const P = (cls, name, x, y) => ({ cls, name, x, y, team: 'hero' });
const E = (cls, name, x, y) => ({ cls, name, x, y, team: 'enemy' });
export const MISSIONS = [
  {
    name: 'Mission 1 — The Cold Kiln', objective: 'Defeat every ash husk. The map ends when the yard is clear.',
    brief: 'Five banner-bearers cross the cinderwood. Learn move, range, cover and the turn order.',
    grid: [
      '....f...f..',
      '.ff....r...',
      '....hh..f..',
      '..w.hh...e.',
      '..w....##..',
      '.f..ee.....',
      '....r..ff..',
      '..f.....f..',
    ],
    units: [
      P('knight', 'Bram', 1, 3), P('archer', 'Sella', 0, 2), P('mage', 'Ivo', 0, 5),
      P('cleric', 'Maren', 1, 5), P('rogue', 'Tix', 2, 4),
      E('husk', 'Husk A', 8, 2), E('husk', 'Husk B', 9, 4), E('hexer', 'Hexer', 10, 1),
      E('husk', 'Husk C', 8, 6), E('brute', 'Brute', 9, 3),
    ],
  },
  {
    name: 'Mission 2 — Glasswater Ford', objective: 'Cross the ford and defeat the vent coven on the far bank.',
    brief: 'Glasswater blocks the middle. Hills extend archer range; ruins give the best cover.',
    grid: [
      '...fww..r..',
      '.r..ww.f...',
      '....ww..h..',
      '.hh.ww..e..',
      '.hh....##..',
      '....ww.....',
      '.f..ww.rf..',
      '....ww..f..',
    ],
    units: [
      P('knight', 'Bram', 1, 3), P('archer', 'Sella', 0, 1), P('mage', 'Ivo', 0, 6),
      P('cleric', 'Maren', 1, 5), P('rogue', 'Tix', 2, 4),
      E('hexer', 'Hexer A', 9, 1), E('husk', 'Husk A', 8, 3), E('brute', 'Brute', 8, 5),
      E('hexer', 'Hexer B', 10, 6), E('husk', 'Husk B', 9, 4), E('husk', 'Husk C', 7, 2),
    ],
  },
  {
    name: 'Mission 3 — The Kiln Warden', objective: 'Defeat the Kiln Warden and its guard. Win the campaign.',
    brief: 'The Warden roars fire at close range. Spread out, heal early, strike together.',
    grid: [
      '.f...##..f.',
      '...r....r..',
      '..f..ee..f.',
      '.h...ee...h',
      '.h..r..r...',
      '..f......f.',
      '...r.ff.r..',
      '.f.........',
    ],
    units: [
      P('knight', 'Bram', 1, 3), P('archer', 'Sella', 0, 2), P('mage', 'Ivo', 0, 5),
      P('cleric', 'Maren', 1, 6), P('rogue', 'Tix', 2, 4),
      E('boss', 'Kiln Warden', 9, 3), E('brute', 'Brute', 8, 5), E('hexer', 'Hexer', 10, 1),
      E('husk', 'Husk A', 8, 2), E('husk', 'Husk B', 7, 6), E('hexer', 'Hexer B', 10, 6),
    ],
  },
];
export const HERO_ORDER_HINT = 'Turn order runs by SPEED — rogue first, brute last. Plan combos around it.';
