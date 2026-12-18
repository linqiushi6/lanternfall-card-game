# Lanternfall

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/linqiushi6/lanternfall-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/linqiushi6/lanternfall-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A duelling card game in the browser. You are the Tide Caller; across the
table sits the Lantern Keeper, who has kept the harbour lights for a hundred
years and now challenges you for the last light of the bay. Built for
[make.fun's "Make the best card game" bounty](https://make.fun/bounty/best-card-game-20261218-0000).

## How to play

- **Each round you gain 3 lanterns of energy.** Spend them on cards from your
  hand — every card shows its cost in the gold medallion, its kind, and
  exactly what it does. Cards you cannot afford are dimmed.
- **The Keeper's hand lies face-up** at the top of the table, values and
  costs readable, so every turn is a planning puzzle: brace for her Cinder
  Lance, or race her down before she mends?
- **Twelve original cards** — Ember Strike, Spark Fox, Cinder Lance,
  Wildfire, Tide Guard, Lantern Ward, Stone Tortoise, Moonwell, Storm Kite,
  Second Wind, Paper Crane and Harbour Bell — mixing damage, shield,
  healing, card draw, energy and **Burn**, which sears its victim at the
  start of their turn and then fades.
- **Combos:** your third and later cards each round deal +3 damage and earn
  bonus score, so cheap draw and energy cards set up big finishes.
- **The Keeper thinks:** she takes lethal when she sees it, mends when hurt,
  braces when your hand shows a heavy hitter, and otherwise plays for value.
- **Three difficulties** (Casual / Standard / Brave) set her life total, and
  Brave adds +1 to her damage. Life totals, shield, burn and energy are
  always on the table, alongside a duel ledger (round, damage, cards, best
  combo, score) and a running table-talk log.
- **Keys:** 1–7 play a card, Space/Enter ends the turn, R starts a new duel,
  M mutes. Sound effects are synthesised with WebAudio — no audio files.

First duellist to fall to 0 life loses the light; the win and loss screens
recap your score, rounds, damage and cards played.

## How to run

No build step, no network. Serve `game/` with any static server and open
`index.html` in desktop Chrome, for example:

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — the whole game: the 12-card pool and deck recipe, turn
  engine (energy, shield, burn, draw, reshuffle), the Keeper's AI, combo and
  scoring rules, table rendering with both hands face-up, synthesised sound,
  and `?shot=` staging states for screenshots plus an `?autotest=1`
  self-play check.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` (Node 22, stdlib only).
- `serve.ts` — a tiny static server for local play.
- `screenshots/` — four renders of the game states: title screen, a mid-duel
  table with both hands and life totals, the victory screen, and the defeat
  screen.
- `vendor/makefun-game.ts` — dossier builder used by `main.ts`.

## Tuning

After the first self-play pass, three things were tuned: the Keeper
originally mended at full health, so Moonwell now only scores highly below
45% life; Burn never faded and snowballed, so it now ticks down by one each
round; and the combo bonus was invisible, so the banner and log now call it
out when the third card lands.

## License

MIT — see `LICENSE`.
