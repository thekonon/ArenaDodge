# Design

## Context

See proposal.md for the reasons. What shapes the approach:

- Players have no health points, only `Member.lives`. In Survival the maximum is `maxLives(state)` (1 + Extra Life level). In an adventure there is none: `lives++` happens in three places (`rewardLives`, `pickUp`, `give`).
- An adventure's shop is a list, `GOODS`. Every good so far is an item: `buyFrom` adds its number to `items` and counts it in `bought`. Prices are fixed per level.
- In groups `buyFrom` runs in `adventureTick`, so a browser running ahead shows a purchase at once, and each update from the server replaces its copy.
- `pickupNotices.ts` says "1 extra life" whenever your lives go up.
- Survival's shop is drawn on a canvas of 960 × 640. Rows, label and prompt of a group's pause shop already reach from y = 118 to 626; there is no room for one more row below.

## Goals / Non-Goals

**Goals:**
- One place that says what an adventure's extra life does, used by bosses, power-ups and gifts.
- The price and the refusal come from the rules, so window, server and the browser running ahead always agree.

**Non-Goals:**
- One shop for both modes. They have different money, screens and goods; only the idea is the same.

## Decisions

### The full number is stored: `Member.fullLives`
It is set to `ADVENTURE_LIVES` in `placeAtStart`, and raised with `lives` by one new function, `gainExtraLife(m)` in `src/adventure/lives.ts`, which replaces the three `lives++`. `bringBack` sets only `lives`. Survival doesn't use it, its maximum still comes from `maxLives`. As part of the member it reaches the browsers with every update.

A player who was brought back keeps their full number, as they keep buffs and powers: after dying, a shop is the way back to full strength.

*Alternative:* remember the most lives a player ever had at once. Needs no rule for gains, but a life taken with 1 of 2 lives would then not raise it, which contradicts "each boss life raises your full number".

### A good that is no item
`GOODS` gets `{ kind: 'lives', perMissing: 100 }` as its fifth entry. `priceOf` returns 100 × missing lives; `refusal` gets the reason `'none missing'`, checked before the price. `buyFrom` sets `lives = fullLives` for it and touches neither `items` nor `bought`. Name, description and picture of the other goods come from their item, so `shopRows` has its own words for this one, and uses the picture of the life power-up.

Because the price depends on the player, a second press before the server answers finds nothing missing and does nothing.

*Alternative:* a life item for 100 coins, bought as often as wanted. It would need the same full number, and five presses instead of one.

### All or nothing
One purchase restores everything; whoever can't pay for all gets nothing and sees how many coins are missing. That is simple to read: one price, one result. Coins are plentiful: a whole adventure leaves more than 2,000 unspent.

### Survival: `restoreCost` and `buyRestore` next to revive
Both are in `src/game/shop.ts`, with `RESTORE_PRICE = 1_000` in `constants.ts`. `restoreCost(state, m)` is null unless the run is paused, the member is active and lives are missing. 1,000 per life is between Extra Life's levels (400 to 1,200) and Revive (10,000): a pause is possible at any moment, so a low price would make dying nearly impossible.

Key 0 comes after 9 on the keyboard and is free. It is a new input flag, `buy0`, in all the lists that `buy9` is in: `types.ts`, `keyboard.ts` (`Digit0`, `Numpad0`), `net/inputs.ts` and `net/messages.ts`.

### Room for the row: a group's pause shop moves up
In a group's pause shop everything above the prompt moves up by 32 units, one row; the title then starts about 60 units from the top. The group "Lives" follows the Wall row with row 9 at 530 and row 0 at 562; prompt and names stay at 600 and 626. In solo nothing moves: row 0 takes the place at 562 that Revive has now, with the prompt at 600.

One function in `shopLayout.ts` gives the places for a state, and both drawing and tapping use it, so they can't differ. All rows keep their 32 units for fingers.

*Alternative:* rows closer together. Every row would be harder to tap on a phone, also where nothing was added.

### The click after a tap on a touch button
With five goods the shop window reaches up to the Shop button on a phone, so the first good's button lies under the finger that opened it. The browser sends its click there when the finger lifts, which bought attack speed (found while trying it). `tapButton.ts` therefore cancels that click for all touch buttons; they act on the press and never need it.

### Words on the screen
- `heartsOf` shows `♥` and `♡` up to the full number when that is 6 or less, and `♥ 2/7` above, for the reason it already has: more hearts would run into the room's name.
- `pickupNotices` says "All lives restored" when your lives rise while your full number stays the same, and "1 extra life" when both rise.

## Risks / Trade-offs

- [Survival gets easier for rich players, who can refill in every pause] → The price is high, every coin comes from the score, and it is one constant to change after the play-test.
- [The full number grows with every life power-up, so a restore late in the adventure can cost over 1,000 coins] → That matches what it gives. The price shows before buying, and the play-test looks at it.
- [A hit on the server that the browser doesn't know of yet changes the price] → The server decides as for every purchase, and the next update corrects coins and lives.
- [Five goods may not fit, least of all in a group where every row also says why it can't be bought] → The window is wider and its rows are lower, which leaves about a tenth of the screen free in that case. If the rows ever need more, they scroll, while title, coins and Close stay in place.
