# Button & Broom — Aurora Curling Club

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/guxingshan/button-and-broom-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/guxingshan/button-and-broom-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

An original top-down curling game for the browser. You skip the **Aurora Reds**
against the CPU **Solar Yellows** over four ends: eight stones a side per end,
closest stone to the button scores, hammer (last stone) changes hands.

## Play

Serve `game/` with any static file server and open `index.html` — no build step,
no network requests, everything (ice, stones, sounds) is procedural.

- **Mouse** aims the delivery line; the dotted preview shows the curl.
- **Hold mouse / SPACE** to charge the weight (guard → draw → control →
  take-out → peel), **release** to throw.
- **Q / E** set the turn (in-turn / out-turn); the stone breaks late as it slows.
- While your stone slides, **hold SPACE / mouse to sweep**: brushing polishes a
  visible trail into the ice and the stone runs longer and straighter.
- **M** mutes, **R** restarts the match, **Enter** advances overlays.

Draw to the button, guard the house, freeze to shot rock, or take theirs out.
Hog-line, side-line and back-line removals apply; a blank end keeps the hammer;
a tied match goes to an extra end.

## Layout

- `game/index.html` — page shell
- `game/src/config.js` — sheet geometry, teams, weights, physics tuning
- `game/src/physics.js` — friction, curl, sweeping, collisions, shot simulation
- `game/src/rules.js` — throw order, removals, scoring, hammer
- `game/src/ai.js` — the Yellow skip: simulates draws/guards/take-outs and picks
- `game/src/render.js` — arena, pebbled ice, house, stones, brush trail, HUD
- `game/src/audio.js` — synthesised rumble, clack, swish and chime (WebAudio)
- `game/src/shots.js` — deterministic staged scenes behind `?shot=cover|aim|score|title`
- `game/src/main.js` — state, turn flow, input, render loop
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — 1-cover, 2-aim, 3-score, 4-title

MIT licensed. All names, art and sounds are original to this entry.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
