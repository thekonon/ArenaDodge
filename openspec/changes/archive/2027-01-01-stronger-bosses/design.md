# Design

## Context

- `difficulty.ts` has one table that the rest of the game asks (`rulesOf`). The constants of the attacks are in each boss's file.
- A boss has one `attack` at a time. Lasers and charges are drawn and do harm from that alone; rings live on in `state.waves`.
- Only the server begins attacks (`starts`). A browser running ahead carries on those it knows. `server/updates.ts` sends an update at once when a boss begins to attack, which it tells from whether the boss had an attack before.
- `restoreBoss` makes a fight start over. `called` is kept, because a room's called enemies come once in an adventure.
- The world has about 105 enemies there from the start, and a limit of 150 alive.

## Goals / Non-Goals

**Goals:** bosses on Medium and Hard that are clearly harder, and can still be beaten alone without losing a life. Easy doesn't change by a single tick.

**Non-Goals:** see "Out of scope" in the proposal.

## Decisions

**1. All numbers in the table.** `DifficultyRules` gets `boss: { speed, lasers, laserEvery, rings, waveEvery, charges, chargeSpeed, chargePause, mainPause, mainHealth, doubleAttacks, crowd, mainCrowd, powerUps }`. Easy has today's values, with `crowd: null` and `powerUps: null` for "as today". The constants in the bosses' files that depend on the difficulty go.

**2. Warnings and rings keep their speed.** A test makes sure that from every place of the wave and main boss's arenas a wall can be reached before a ring. Faster rings would break that. Two rings start at the same place, because the boss stands still until the second is out, so one wall covers from both.

**3. A series of charges** is one attack with `left`, the number of charges still to come. At the end of a run with `left > 0` the server marks the next one at once. A browser running ahead waits there until it is told.

**4. The second attack of the main boss** is a new field `Boss.lasers`, next to `attack`. It is only ever set when the boss stands still for all of its 1.5 seconds: while charging up a double wave (1 + 0.75 seconds) and while stunned (2 seconds). So strips never have to move, and both attacks come from one place, so cover works for both. `laserStrips`, `lasersOn`, harm to players and turrets, and drawing look at both fields. Leaving and defeat clear both.
*Instead of:* any two attacks at once. A charge with lasers that start elsewhere can leave no safe place.

**5. A ring at the end of a charge** comes only after the last of a series. Three rings from three places, a second and a half apart, would leave no cover.

**6. `server/updates.ts`** compares what each boss does (attack, charges left, second lasers) instead of only whether it does something, so that each marking is sent at once.

**7. The crowd** uses `bringEnemies` with a list of kinds; `ComingFoe.kind` gets `runner`, `sentry` and `bomber`. 20: 10 chasers, 4 runners, 3 shooters, 2 bombers, 1 sentry. 30: 15, 7, 4, 2, 2. 40: 20, 9, 6, 3, 2. A new flag `crowded` is reset by `restoreBoss`. The limit for it is 200, since up to 105 enemies may be waiting in other rooms, above all on Hard where fights can be skipped.

**8. Power-ups:** `each = maxHp / powerUps`, at most `powerUps`, and the rest when the boss is among the defeated of a tick.

**9. Health of the main boss:** the factor is in `fullHealth`, which now also applies when the adventure begins, so that the bar is right from the first moment.

**10. Ways in arenas:** the bot found that in a far corner nobody comes: paths end after 1500 units, but after 4000 in fight rooms. One room's view gets a flag `walkFar`, set for arenas on Medium and Hard, that gives them 4000 too. All groups on a server share the remembered paths of a room, so the limit becomes part of their key; otherwise a group on Easy could get those of one on Hard.

## Risks / Trade-offs

- **The fight against the main boss gets long, above all on Hard.** Only 3 power-ups per boss, and at first 40,000 health → 14 minutes as the median of 10 tries of the bot. So the user chose 30,000, as on Medium.
- **Too hard alone** → the bot has to win each fight on Medium and Hard at least once with normal lives plus what it finds and buys, and a test shows for each new attack that a player who reacts after half a second loses no life to it.
- **Healing beats a weak player** → 5 health a second is unchanged. With fewer power-ups it weighs more; the measured fights show it.
- **More in each update for groups** → 200 enemies at most. The size is measured, as it was for 150 (28 KB).
- **More on the screen to read** → strips and rings already look different from each other. Looked at in the browser on all arenas, also on a phone.
