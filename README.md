# ember-tide-duel

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ikun52521-max/ember-tide-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/ikun52521-max/ember-tide-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember & Tide — Lantern Duel: a complete two-player fighting game on one keyboard, fought on a lantern-lit rooftop at dusk. Ember (fire) and Tide (water) trade punches and kicks across best-of-3 rounds with health bars, a 60-second timer, blocking, hitstun, hitstop and a K.O. finish.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in desktop Chrome. Player 1 (Ember): A/D move, W jump, S block, F punch, G kick. Player 2 (Tide): arrow keys move/jump/block, comma punch, period kick. First to win 2 rounds takes the duel. `?demo=1` plays both fighters by itself; `?shot=title|intro|fight|ko` freezes a scene for screenshots.

## How it is built

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `game/index.html` + `game/src/` — the game itself, plain static files with no build step and no network requests: `config.js` (tuning), `fighter.js` (state machine and frame data), `stage.js` (the rooftop backdrop), `render.js` (fighters, HUD and effects), `audio.js` (synthesized sound), `shots.js` (screenshot scenes), `main.js` (match loop and input).
- `screenshots/` — four real renders of the game running in Chrome: title, round intro, mid-fight and K.O.

---

<sub>Entered on [make.fun](https://make.fun/?ref=hyfder3x&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
