# Design

## Context

`inventoryLines` in `src/ui/inventory.ts` gives one sorted list of lines (kind, number, use, drop), and `slotLines` the five slots. `createInventory` draws both in three columns: slots, a grid of 4 × 5 items, and details. It redraws only when something changes, because a button replaced under the mouse misses its click. Everything here belongs to this browser: the server knows nothing of it.

## Goals / Non-Goals

**Goals:** find things quickly; each kind on exactly one tab, also kinds added later; the window fits on a phone of 844 × 390.

**Non-Goals:** other ways to use or drop things, keys for tabs, marks for new items.

## Decisions

**1. A function `tabOf(kind)` decides,** and `inventoryLines` stays as it is. Letter → Notes, `MATERIALS` → Materials (upgrade gems are in that list), gear with a slot and weapons → Wearable, all others → Other. So a new kind is never lost: at worst it is on Other. Filtering when drawing keeps the order and the existing tests.

**2. Weapons are on Wearable,** as the weapon is one of the five slots, and taking one in hand is like putting gear on. Weapon upgrades (damage, piercing, heavy rounds, Master rounds, Power core) are on Other: they are used up like potions, and U puts them in without opening the bag.

**3. Slots only on Wearable.** On the other tabs the details take that room, which helps with reading letters. Alternative: slots always visible → less room, and nothing on the other tabs goes into a slot but upgrades.

**4. The level row stays above the tabs,** so points to spend are never hidden.

**5. Notes are rows with titles.** 35 equal pictures on a tab of their own would be no help. A row is the same button as an item, with the title next to the picture, so choosing, reading and dropping work as before. Titles are set as plain text.

**6. The tab is a variable in `createInventory`,** not stored: after a reload Wearable is right again. `read()` shows Notes without changing the remembered tab, and a click on any tab sets it. Which tab is shown is decided in a small pure function, so that it can be tested without a browser.

**7. Tab buttons are made once** and only their text and state change, like the skill point buttons. They are `role="tab"` with `aria-selected`, and give up the focus after a click, so that the game's keys keep working.

**8. Height:** the window is about 34 of 40 em high now, 36 in a group with its note. The tabs take about 3 em. If that doesn't fit in a group, the note goes into the title's row.

## Risks / Trade-offs

- **One more click** for things on another tab → the last tab is remembered, and the most used things have keys (1, 3, 4, 5, U, X, R).
- **Putting on gear while looking for an upgrade** needs a change of tab → U and the Upgrade button still do it from anywhere.
