# Tasks

## 1. What is on the map

- [x] 1.1 Add `items` to `mapView`. Test every scenario of "Items on the map" but the last one: seen and unseen places, taken, left behind by a dead player, dynamite that returns to its first place, guarded by a living and a defeated boss, power-ups of a boss, the same for two members of a group, and an item in a room that nobody has entered. Coins and enemies give nothing.
- [x] 1.2 Write `itemAt`. Test the nearest of two, several at the same place (also two of a kind), just inside and just outside of the reach for mouse and finger, at the smallest and the largest scale, and with no items.

## 2. The window

- [x] 2.1 Draw the pictures. In a browser, compare all 12 kinds on the map with the ground, on the floors of all four themes, and look at all 19 rooms in the overview: visible, and nothing else is hidden by them.
- [x] 2.2 Show names by pointing and tapping. In a browser, try every scenario of "Names of items on the map" with the mouse and on a phone of 844 × 390, also at all four edges, after zooming with a name open, and that dragging, the wheel and the buttons work as before.
- [x] 2.3 Extend the help line for mouse and touch. Test `prompts.ts`, and see on a desktop and a phone that it fits next to Close, alone and in a group.

## 3. The whole thing

- [x] 3.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 3.2 In a real browser with the normal server, as a group of two: Ana has the map open while Ben takes an item, dies with a key and leaves the group. Her map shows each of it at once, and there are no console errors.
- [x] 3.3 The user play-tests the map, solo and in a group, and says whether the pictures have the right size.
