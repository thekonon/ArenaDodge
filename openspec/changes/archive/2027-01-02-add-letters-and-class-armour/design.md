# Design

## Context

- 30 of the 37 rooms have signs; 18 vaults, six weapon cells and portals are explained by them. Letters exist (`kind: letter`), but only one per world: the first player to touch one has it, and reading takes three steps in the bag.
- Materials are counted for the group in `state.stock`, and each player's `crafted` says what they have used. Crafted items have numbers beyond the world's list (`carried.ts`, `NUMBERED`, new ones only at the end).
- What lies there for everyone (weapons, leather gear, Dash) is `staysThere`; a second one is refused by kind (`isSingle`).
- Levels of weapons: 1 to 6 per upgrade. With everything, a player reaches about 20 to 25 before the main boss.

## Decisions

### Letters stay letters
No new object class: the existing letters get `staysThere`, and count as taken by their number instead of their kind. So they belong to the player like a weapon: kept on death and when leaving, never dropped. Alternatives: a board one has to stand at (can't be looked up later, in front of the plates), or group letters as now (only one reads, or they are passed around).

One letter per room, with the room's title as name, not one per former sign: fewer things to pick up, and the bag stays usable. Letters have no placeholders for controls, as their text is shown exactly as written; item descriptions name the keys already. The names at the plates of Block Yard (TOWER, WELL, …) go too; the watchman's note says where each of them lies.

### R reads the newest
The newest letter is the last one in the player's `items`. What has been opened is known only to this browser, so nothing is sent. R opens the bag with that letter on its page; in a solo adventure the game stands still meanwhile, as with the bag.

### Gems and simple materials are materials
`hide`, `iron` and `gem` join `steel`, `crystal` and `feather` in `state.stock`. That gives "everyone can use each one once" without anything new: what a player has left is the stock minus what they used. Used gems are a new field `gems` of the member: how many are in which weapon or piece of armour.

A gem is an ordinary item in the room file with `appears` = `boss-defeated`, so the designer decides where it lies.

### Armour: 12 pieces, one table
One table gives the lives, attack rate, weapon levels and speed of each piece in each tier; gear rules, descriptions and tests read it. The tier is 1 plus its gems. Tier 1 beats leather, tier 3 beats the craftsman's general gear in its own field, but not in special ones (the shield of the Guardian helmet, protection from snow, lava and heat), so those stay worth making.

| | Head | Shoulders | Body | Boots |
|---|---|---|---|---|
| Hunter | Hood: attacks +15/25/35% | Cloak: +2/3/4 levels | Coat: 1/2/3 lives, attacks +5/10/15% | +15/25/35% speed |
| Mage | Hat: +2/3/4 levels | Mantle: attacks +10/20/30% | Robe: 1/2/3 lives | Shoes: +15/25/35% speed |
| Warrior | Helm: 1/2/3 lives | Pauldrons: +2/3/4 levels | Mail: 2/3/4 lives | Greaves: +15/20/25% speed |

Needs: head 1 hide 1 iron, shoulders 2 iron, body 2 hide 1 iron, boots 2 hide.

### Gems are used in the bag
Not at a crafter: after a boss players want to use it at once, and the button stands next to what it improves. It can't be undone, so the button says exactly what happens. A weapon takes at most 3 gems (6 levels, as much as Master rounds), a piece of armour 2. Six gems are never enough for everything, so there is a choice.

### Crafters
A `craftsman` object with a `role`. The window, its keys and opening stay the same; which recipes it shows depends on the one the player stands at. In the yard they stand left and right of the craftsman, 180 units apart, where signs were.

### Saving
The member has a new field and the stock new entries: `SAVE_VERSION` becomes 4. The rooms change too, so older saves couldn't be used anyway.

### Bullets are packed in updates
Found while implementing: with every letter and the new armour, the largest group update (four players in the Volcano King's second half) was 34 KB, over the 32 KB that the tests allow. Most of it were the names of the fields of up to 135 bullets. An adventure's bullets are now sent as lists of numbers (`packedBullets.ts`), without any loss, as its waiting enemies are packed already.

## Risks

- **Players miss letters and are lost.** That is the wish, but the tutorial says so clearly: a sign at the start tells that letters explain everything else. Messages at locked doors stay.
- **Too strong.** At most 6 levels from gems in one weapon and 4 from armour, on top of about 20. Bot runs against the main boss show whether the fight still takes 60 to 300 seconds on Easy.
- **A letter on a fight room's floor.** It lies next to the way in, where players are safe for a moment after arriving.
