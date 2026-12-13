# Kilnfall Banner — turn-based tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Albertard/makefun-tactics-game-13des/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Albertard/makefun-tactics-game-13des/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics campaign that runs from static files
in a desktop browser with no network request. Entry for the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

## Play

Open `game/index.html` in Chrome, or run `node serve.ts` and visit
`http://localhost:8080`.

Pick one of three missions — The Cold Kiln, Glasswater Ford, and The Kiln
Warden — then lead five banner-bearers (Kiln Knight, Ash Archer, Cinder Mage,
Bell Cleric, Soot Rogue) against ash husks, slag brutes, vent hexers and the
Kiln Warden himself.

## How it plays

- **Grid + move/range:** blue tiles are the active unit's terrain-costed move
  range; red tiles are its attack range. Hills extend ranged attacks.
- **Turn order:** every unit activates by SPEED, shown as a queue across the
  top — rogue first, brute last. Combos are planned around that order.
- **Terrain that matters:** cinderwood and ruins give cover, glasswater blocks
  the ford, ember vents burn whoever ends a turn on them.
- **Damage preview:** hovering an enemy shows hit %, damage, flanking bonus,
  cover penalty and whether the blow is lethal — and misses explain why.
- **Abilities:** Shield Wall, Ember Volley, Ember Nova (area blast), Kindle
  Mend (heal) and Shadowstep (teleport + strike), each on a cooldown.
- **Enemy AI:** foes pick the tile and target with the best expected damage,
  hunt the cleric, slow heroes with hex bolts and roar fire at close range.
- **A map that ends:** defeat the whole enemy force to win the mission;
  three missions make a campaign with a final boss.

Controls: mouse clicks for tiles and buttons; arrows/WASD move the cursor,
Enter confirms, Tab cycles heroes, `1` attack, `2` ability, Space wait,
Esc back, `M` mute. Sounds are synthesized with WebAudio; all art is drawn
in code. No libraries, no network, no build step.

## Layout

- `game/` — the playable static game (`index.html` + `src/` modules:
  `data.js` classes/maps, `engine.js` rules/AI, `render.js` drawing,
  `main.js` input/turn flow, `audio.js` synth sounds)
- `screenshots/` — four real renders of the game
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  and writes `dossier.json` with `vendor/makefun-game.ts`
- `serve.ts` — tiny local static server; `shots.json` — screenshot scenes
