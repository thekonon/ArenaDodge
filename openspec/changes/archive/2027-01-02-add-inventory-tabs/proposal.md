# Proposal

## Why

The inventory shows everything in one grid: gear, weapons, potions, keys, materials and letters. Since gear, crafting and 35 letters were added, there can be far more than the 20 kinds that fit without scrolling, and the letters all have the same picture. It takes long to find one thing.

## What Changes

- The inventory has four tabs, each with the number of things in it:
  - **Wearable:** the five slots, and the gear and weapons that the player carries
  - **Materials:** steel, crystals, feathers, hide, iron and upgrade gems
  - **Notes:** letters, the newest first, as a list with their titles instead of equal pictures
  - **Other:** everything else, such as potions, keys, dynamite, turrets, hearts, powers, buffs and weapon upgrades
- The inventory opens on the tab that was open last, at first on Wearable. R and the Read button open the letter on Notes.
- The level with its skill points, the coins and Close stay visible on every tab.

**Out of scope:** what items do, and how they are used or dropped; keys for changing tabs; marks for new items; sorting or searching; the windows of the shop and the crafters; Survival.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adventure-items`: the tabs of the inventory, what is on each, and how much fits without scrolling
- `adventure-gear`: the slots are on the Wearable tab

## Impact

- **Screen:** `src/ui/inventory.ts` and its styles in `index.html`, with tests in `src/ui/inventory.test.ts`.
- **Text:** one sentence about letters in `world/README.md`.
- No change to the rules, saves, messages, rooms or the server, and no new dependencies.
