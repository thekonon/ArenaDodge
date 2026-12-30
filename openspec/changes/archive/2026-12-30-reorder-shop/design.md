## Context

The shop is drawn on the canvas in arena units (960 × 640).

- **Rows:** `ROW_Y` in `src/render/shopLayout.ts` holds the centre line of rows 1 to 8, from y 244 to 494, with a wider gap after Cannons for the "C: cannon layout" hint (`CANNON_HINT_Y`).
- **Below the rows:** the prompt (`PROMPT_Y` 534), the reset hint or ready names (`RESET_Y` 566) and the map line (`MAP_LINE_Y` 604).
- **Taps:** `shopTapAction` maps a tap on row *i* to the input flag `buy{i+1}`.
- **Keys:** `stepMemberShop` in `src/game/step.ts` maps each flag to a purchase. Today the mapping is 1 speed, 2 fire, 3 pierce, 4 cannon, 5 cannonSpeed, 6 turret, 7 wall (which returns early, because placement takes over the screen), and 8 life.
- **Drawing:** `src/render/ui.ts` draws three level rows from a table, then Cannons by hand, then Cannon Speed and Extra Life, then the two consumable rows from `consumableRows()`. Those rows carry their own key labels, '6' and '7'.

## Goals / Non-Goals

**Goals:**
- Two labelled groups, "Upgrades" and "Placeable".
- Extra Life goes first.
- Keys 1 to 8 follow the screen.
- Taps keep landing on what is drawn.

**Non-Goals:**
- Changing prices, effects, item rules, the network messages, or the input flag names.
- Changing the run's keys (1 grenade, 2 laser, 3 turret placement).
- Changing the map popup's keys 1 to 5.

## Decisions

- **Keep the flags `buy1`–`buy8` and remap only in `stepMemberShop`.** The flags stand for "key N". Renaming them to item names would touch the network messages, the server's one-tick flags, the keyboard and the tests for no gain. The new mapping:
  - buy1 → life
  - buy2 → speed
  - buy3 → fire
  - buy4 → pierce
  - buy5 → cannon
  - buy6 → cannonSpeed
  - buy7 → turret
  - buy8 → wall (keeps the early return)
- **One row order table in `shopLayout.ts`.** It exports `ROW_Y` (still 8 entries, in key order) and two new label positions, `UPGRADES_LABEL_Y` and `PLACEABLE_LABEL_Y`. In `consumableRows` the Turret key becomes '7' and the Wall key '8'. `ui.ts` draws the level rows from one table in the new order (Extra Life, Movement Speed, Attack Speed, Piercing), then Cannons, then Cannon Speed, then the consumables at `ROW_Y[6]` and `ROW_Y[7]`. Each group label is drawn as small dim capitals at x 110, with a thin line to `ROW_RIGHT`.
- **The vertical layout, with a row pitch of 32 (tap half-height 16).** These numbers are a starting point, to be tuned from desktop and phone screenshots:

  | Element | y |
  | --- | --- |
  | score | 170 |
  | wallet | 202 |
  | "UPGRADES" label | 234 |
  | rows 1–5 | 256, 288, 320, 352, 384 |
  | cannon hint | 404 |
  | row 6 | 426 |
  | "PLACEABLE" label | 458 |
  | rows 7–8 | 482, 514 |
  | prompt | 552 |
  | reset / ready names | 582 |
  | map line | 612 |

  The `PROMPT_BOX`, `RESET_BOX`, `MAP_LINE_BOX` and `CANNON_HINT_BOX` boxes stay defined from those constants. A label tap does nothing: it falls between rows, outside every row's tap band.
- **The popups don't move.** The cannon layout, the map popup and the map cards are centred panels over the rows, so they keep their positions.

## Risks / Trade-offs

- **Muscle memory:** returning players who press the old keys buy the wrong item, for example 1 now buys Extra Life. It is only coins, and the screen shows every key. This was accepted in the proposal.
- **Tighter vertical space:** the map line moves to 612 of 640, and on a phone the canvas is scaled. The fix is to check screenshots on desktop and in the phone landscape view, and adjust the numbers if the text crowds.
- **Many tests press buy keys by number:** each must be remapped by what it means to buy, not by search-and-replace. One test in the new order covers the whole mapping.
