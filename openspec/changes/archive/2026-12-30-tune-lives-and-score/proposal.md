## Why

Late in a run kills come fast, so a life every 100 kills becomes too generous as the waves grow. Runs also earn coins faster than the shop's prices were tuned for, now that turrets, walls and extra lives help players last longer.

## What Changes

- **Kills per life by wave:** a life needs 100 kills in waves 1–19, 200 kills in waves 20–30, and 400 kills from wave 31 on. The count of kills since the last life from kills carries over when the number goes up, and the HUD's "next ♥: N kills" counts down to the current number. The 5-wave refill is unchanged.
- **Score 40% lower from every source,** which also means 40% fewer coins and a 40% smaller addition to an account's total:

  | Source | Now | New |
  |---|---|---|
  | each second survived | 10 | 6 |
  | each wave passed | 100 | 60 |
  | each hit (enemy tier or boss health) | 25 | 15 |
  | boss kill bonus | 50 × wave | 30 × wave |

- Rank thresholds, shop prices and everything else stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `player-lives`: "A life for every 100 kills" is renamed "A life for kills" and gains the wave bands.
- `game-session`: "Scoring" uses the new points.
- `enemy-waves`: "Timed waves", where the "Wave bonus still paid" scenario now pays 60.
- `boss-fights`: "Shooting the boss" scores 15 per health point, and "Boss kill bonus" is 30 × the wave.

## Impact

- **Code:**
  - `src/game/constants.ts`: the score constants and the kill bands;
  - `src/game/lives.ts`: the current kills needed;
  - `src/game/hud.ts`: the "next ♥" number.
- **Tests:** tests that assert concrete scores, coins or kill counts. Many use the constants and adapt by themselves; those with written-out numbers are updated.
- Saved progress and the save format are unchanged.
