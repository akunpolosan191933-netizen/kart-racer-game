[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/akunpolosan191933-netizen/kart-racer-game/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/akunpolosan191933-netizen/kart-racer-game/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

# Lantern GP

A top-down 2D kart racer for the make.fun "Best Kart Racer Game" competition. Race through the Festival of Lights Grand Prix with 8 distinct karts, drift boosting, item pickups, and a dirt shortcut cutting a hairpin turn.

## Features

- **Complete racing loop**: 3 laps, 8 karts (player + 7 AI), starting grid, finish line, results screen
- **Drift mechanics**: Hold Shift to drift, release for a boost charge
- **Comeback items**: Boost, Shield, Slick, Homing Spark — better items when behind
- **Track design**: Clear edges/kerbs, racing line AI with rubber-banding, one dirt shortcut
- **HUD**: Lap counter, position, speedometer, minimap, item display
- **Procedural audio**: WebAudio engine hum, boost, hit, item sounds on user gesture
- **Deterministic**: Seeded RNG, `?shot=start|play|end&seed=1` for reproducible screenshots

## Controls

| Key | Action |
|-----|--------|
| ↑ / W | Accelerate |
| ↓ / S | Brake/Reverse |
| ← / A | Steer Left |
| → / D | Steer Right |
| Shift | Drift |
| Space | Use Item |
| Mouse Click | Start / Restart |
| Escape | Pause |

## Run Locally

```bash
cd game
npx serve .
# Open http://localhost:3000 in Chrome
```

Or open `game/index.html` directly in a browser (some browsers block ES modules on `file://` — use a local server).

## Screenshot Modes

- `?shot=start&seed=1` — Starting grid with track, item boxes, lap HUD
- `?shot=play&seed=1` — Mid-race with drift boost, items, minimap
- `?shot=end&seed=1` — Finish line crossing with results

## Competition

Entry for [make.fun best-kart-racer-game-20261222-1600](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

## License

MIT
