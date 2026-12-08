# senja-strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/xvhein/senja-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/xvhein/senja-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Five-a-side sunset soccer: **Senja Strikers** (orange) take on **Biru Laut FC**
(blue) in a 3-minute derby under the floodlights. Dribble, pass, press and
shoot — sprinting drains stamina, so pick your runs. A rising shot beats the
keeper; the crowd erupts when the ball crosses the line.

## How to play

Serve the game (no build step) and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

| Key | Action |
| --- | ------ |
| WASD / arrows | Move the controlled player (ringed) |
| X | Pass to the best-placed teammate |
| Z or click | Shoot toward the goal (or toward the click) |
| Shift | Sprint (drains stamina) |
| P | Pause |
| M | Mute |
| R | Restart after full time |

**Goal:** outscore Biru Laut before the 90-minute clock runs out. The
controlled player switches automatically to the home player nearest the ball.

## Screenshots

The four screenshots under `screenshots/` are real renders of this game's
own code, staged deterministically with `?shot=start|play|goal|end`
(see `shots.json` and `game/src/shots.js`).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
into the output directory and writes `/output/dossier.json` with the kit's
`buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Canvas 2D only, no libraries, no network requests, all sounds synthesised
with WebAudio.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
