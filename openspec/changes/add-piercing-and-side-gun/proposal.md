# Proposal

## Why

The shop only offers two upgrades, and both just make existing numbers bigger. Once players can afford them, coins have nothing left to buy. Two new upgrades change *how* the gun works: Piercing makes some shots hit twice as hard, and the Side Gun covers a second direction. That gives players new goals and a choice about how to build their character.

## What Changes

- **Piercing** is a new shop upgrade with 3 levels, bought with key **3**.
  - Level 1 makes every 5th main-gun shot a piercing bullet, level 2 every 3rd, and level 3 every shot.
  - Prices: 300, 600 and 900 coins.
  - A piercing bullet carries **2 damage** and spends it as it hits:
    - against a yellow or stronger enemy, it knocks off 2 tiers at once and is used up;
    - against a red enemy, it pops it and flies on with 1 damage left, so it can hit one more enemy.
  - Piercing bullets look different from normal ones (larger, and a different colour).
- **Side Gun** is a new one-time shop unlock, bought with key **4** for 500 coins.
  - It fires a second stream of bullets at a fixed angle from the mouse aim, once for every 5 main-gun shots (shots 5, 10, 15 and so on). It follows the main gun's fire rate, including Attack Speed and Rapid Fire.
  - Once it's owned, **Q** and **E** in the shop turn its angle by 15° anticlockwise or clockwise. The angle can be anything from 15° to 345° from the aim. It starts at 180° (straight behind) and skips 0°, which would just overlap the main gun.
  - A faint second aim line during a run shows where the Side Gun points.
  - Side Gun bullets are always normal bullets, never piercing.
- **Shop screen:** two new rows show each new upgrade's level or ownership, its effect, its price (or MAX / OWNED), and the Side Gun's angle with a "Q/E: turn" hint.
- **Scoring:** the score goes up by 25 for each enemy tier a bullet removes. A normal bullet hit removes one tier, so nothing changes for normal play. A piercing bullet that takes 2 tiers off a green enemy scores 50.
- **Saving:** progress also stores the Piercing level, whether the Side Gun is owned, and its angle.
  - Saves from before this change, which don't have these fields, load with the coins and existing levels kept and the new upgrades off. They are not wiped.
  - Resetting progress also clears the new upgrades and puts the angle back to 180°.

### Out of scope

- New arena pickups. Both features are permanent shop upgrades only.
- Side Gun levels, more than one extra stream, or piercing Side Gun bullets.
- Choosing the angle during a run, with the mouse, or in steps other than 15°.
- Bullets passing through more than 2 enemies, or damage above 2.
- Any change to Movement Speed, Attack Speed, enemy tiers or wave rules.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shop`:
  - adds the "Piercing upgrade", "Side Gun upgrade" and "Turning the Side Gun" requirements;
  - "Upgrade prices" now covers only Movement Speed and Attack Speed;
  - "Shop opens after every death", "Buying an upgrade" and "Resetting progress" now include the new items.
- `player-shooting`:
  - adds the "Piercing bullets" and "Side Gun fires" requirements;
  - "Bullets destroy enemies" now handles bullets that deal 2 damage.
- `game-session`: "Scoring" pays 25 per enemy tier removed by a bullet.
- `player-progress`: "Progress is saved in the browser" stores the new fields, and "Starting without saved progress" keeps older saves.

## Impact

- `src/game/types.ts`:
  - `Progress` gains `pierceLevel`, `sideGun` and `sideAngle`;
  - `Bullet` gains `damage`;
  - `GameState` gains a per-run shot counter;
  - `InputState` gains `buy3`, `buy4`, `turnLeft` and `turnRight`.
- `src/game/shooting.ts`: piercing, the Side Gun stream, and damage spent across hits.
- `src/game/shop.ts` and `src/game/step.ts`: the new purchases and angle turning.
- `src/game/progress.ts`: reading saves that lack the new fields.
- `src/input/keyboard.ts`: keys 3, 4, Q and E.
- `src/render/render.ts`: the two new shop rows, piercing bullet looks, and the Side Gun aim line.
- The localStorage key stays `arena-dodge.progress.v1`, because the format is extended without breaking old saves.
