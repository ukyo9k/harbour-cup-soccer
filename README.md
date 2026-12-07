# Harbour Cup — Ember Foxes vs Azure Herons

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/ukyo9k/harbour-cup-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/ukyo9k/harbour-cup-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

An original 2D top-down soccer game, built for the [make.fun "Make the best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600). No real clubs, no copied art, no network: everything is drawn and synthesized in code.

## The game

You are the **Ember Foxes** (orange) against the **Azure Herons** (blue) in a 2:00 Harbour Cup match, 5-a-side with keepers. The pitch has marked boxes, a centre circle, penalty arcs and two goals with nets; the stands are full of a crowd that bounces and roars when the ball crosses the line.

- **Move** — WASD or arrow keys; hold **Shift** to sprint (drains the stamina bar under your player).
- **Shoot** — Space, or click near the opponent's goal. Hard shots lift off the grass.
- **Pass** — F, or click anywhere on the pitch to pass toward that spot.
- **Pause** — P. **Mute** — M. **Restart after full time** — R or Enter.

The team around you plays too: the nearest Fox is yours (the ring shows who), teammates hold a formation that slides with the ball, opponents press the carrier and tackle, and both keepers guard their line and clear danger. Goals pause the match for a celebration, then the conceding team kicks off. The clock runs out, the whistle blows three times, and the full-time screen shows the result.

Sound is synthesized live with WebAudio — whistle, kick thump, pass tick and a crowd that swells on every goal. No audio files.

## Play it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open `game/index.html` in desktop Chrome (or any static server). The game makes zero network requests.

## Layout

- `game/index.html` — page and canvas
- `game/src/config.js` — pitch, teams, tuning, seeded RNG
- `game/src/physics.js` — movement, ball friction/loft, posts, goal-line detection
- `game/src/ai.js` — formation, pressing, keeper, shooting/passing decisions
- `game/src/match.js` — state machine, clock, scoring, human actions
- `game/src/render.js` — pitch, crowd, players, ball, scoreboard, screens
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized sounds
- `game/src/main.js` — bootstrap and game loop
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (run with `MAKEFUN_OUTPUT_DIR=out node main.ts` locally)
- `screenshots/` — renders of the game itself
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
