# best-fishing-game-20261213-1200

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/cendelobening/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/cendelobening/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

## Duskline Angler

A full day of fishing, dawn to night, in one static page. Charge a cast to
reach the shallows, mid-water or the deep drop; read the bobber (nibbles lie,
the plunge is real); then fight the fish on a tension line — reel to pull it
in, ease off when it surges, or the line snaps.

- **4 spots** — Old Pier, Reed Estuary, Deepwater Lake, Lantern Cove — each
  with its own scenery and species mix (keys 1–4).
- **A living day** — dawn, morning, midday, dusk and night blend into each
  other; the light changes which of the **10 original species** are biting,
  and weather (breeze, drizzle) stirs the bite rate.
- **Catch log & day ledger** — every fish counted, weighed and valued against
  the day's target; catches sell instantly at the stall.
- **Gear shop** — upgrade rod, line and bait through four named tiers each;
  better gear casts farther, survives harder surges and tempts rarer fish
  (Lantern Koi at dusk, the Moonfin only at night).
- Canvas 2D art and WebAudio synth sounds, all drawn/generated in code.
  No libraries, no network requests, no build step.

## Controls

- Hold **SPACE** / mouse: charge cast · release: cast
- **SPACE** / click the instant the bobber plunges: hook
- Hold to reel, release to ease line tension during the fight
- **1–4** or ←/→: change spot · **L**/**B**: log/shop tabs · **M**: mute

## Run it

```sh
node serve.ts          # serves game/ — open the printed localhost URL
```

Hand-in check (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source layout: `game/src/` splits the game by job — `config` (spots, phases,
gear), `species`, `world` (clock, weather, particles), `cast` (power, bite),
`fight` (tension), `log`, `shop`, `audio`, `input`, `render-water`,
`render-fish`, `render-ui`, and `main` (state machine + screenshot setups).
