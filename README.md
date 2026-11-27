[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/lively-lynx-26/turkey-run-game-01-v1/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/lively-lynx-26/turkey-run-game-01-v1/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Pepper's Great Escape — A Thanksgiving Breakout

A complete turkey escape game built for
[make.fun's turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01).
Farmer Otis wants Pepper for Thanksgiving dinner. Pepper disagrees.

Run the farmyard, hide in the hay in the barn, dodge the lit oven in the
kitchen — and reach the FREEDOM gate. Otis patrols, gets suspicious, gives
chase with his carving knife, searches the hay when he loses the trail, and
corners Pepper when she is pinned. Three stages, farmyard to kitchen, each
harder than the last.

## Controls

- **← / →** run — **SPACE** jump (**×2** = double jump)
- **SHIFT** dash — **↓** hide in a haystack (hold still, stay hidden)
- **P** pause — **R** restart — **M** mute

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# game/ is on http://localhost:8080
```

No build step, no network request: every file the game loads is under `game/`,
and every sound is synthesized with the Web Audio API.

## Screenshots

The four shots under `screenshots/` are real renders of the game's own code,
staged by its autopilot (`?shot=title|farm|kitchen|escaped&seed=7`):

1. `1-title.jpg` — the title screen
2. `2-farmyard.jpg` — stage 1, Otis in full chase
3. `3-kitchen.jpg` — stage 3, the lit oven
4. `4-escaped.jpg` — the ESCAPED end screen of a real full run

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
