# Turkey Trot — The Great Thanksgiving Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/robertyygu-lab/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/robertyygu-lab/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming and you are the main course. **Turkey Trot** is a complete, original side-scrolling escape game that plays offline in a desktop browser from its own static files — no network, no build step.

Run the turkey 1000 metres from the farmyard, through the barn and the kitchen, to the safety of the woods. The farmer chases you with a pitchfork and a pocket full of carving knives: sprint on the open stretches, jump the fences and the glowing ovens, duck the high knives, leap the low ones, wade the gravy if you must, and dive into haystacks to make him lose your trail. Corn scores points, pumpkin pie restores a life, and three lives stand between you and the dinner table.

## How to play

- **Space / click** — jump (and start / restart)
- **Down** — duck under high carving knives
- **Right** — sprint (pulls away from the farmer)
- **Left** — slow down
- **P** — pause, **M** — mute

The HUD shows score, metres left to the woods, lives, the stage, a farmer-proximity meter and a progress bar. Get caught (three hits, or the farmer closes the gap) and dinner is served; reach the woods and you are free.

## Run it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Or open `game/index.html` in desktop Chrome. `?seed=N` fixes the hazard pattern; `?shot=start|play|caught|escaped&seed=N` stages a screenshot scene.

## Layout

- `game/` — the game: `index.html` plus `src/` (tuning, seeded RNG, controls, world simulation, canvas art, synth audio, screenshot scenes, boot loop)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four real renders of the game's own code (title, mid-run, caught, escaped)

Built for the make.fun bounty **turkey-run-game-01** ($250, 20 places). MIT licensed.
