# Proposal

## Why

Apart from the boss, every enemy is a close-combat chaser, so the danger always comes from bodies walking at you, and standing still and shooting usually works. A slow enemy that shoots from a distance adds a second kind of threat: you have to dodge incoming fire while handling the chasers, and you have a reason to go after a target before it reaches you.

## What Changes

- **New enemy: the shooter.** It's a purple enemy that walks toward the nearest player at 60% of the wave's enemy speed. Every 3 seconds it fires a slow shot (150 units per second, slower than the player) aimed at where the nearest player is.
- **Spawning.** From wave 3, a quarter of each wave's enemies (rounded down, at least 1) are shooters; the total enemy count is unchanged. Waves 1–2 are exactly as now.
- **Toughness scales with the wave.** A shooter takes 1 hit in waves 3–6, 2 in waves 7–10, 3 in waves 11–14 and 4 from wave 15. White dots under it show the hits left when there are 2 or more.
- **Shots hurt like boss shots.** A shot puts an unshielded player out. A shield absorbs one shot. Touching the shooter itself works like touching any enemy.
- **The shot's look.** Each shot is a short glowing segment of light, with a bright pale-pink core in a fainter magenta glow, blended additively so it lights up what it passes over.
- **Auto-fire** (touch) treats shooters as enemies, so it aims at them when they're nearest.

## Capabilities

### New Capabilities

- `shooter-enemies`: the shooter enemy: how many spawn, toughness, movement, shots, being hit by a shot, and its look.

### Modified Capabilities

- `enemy-waves`: wave spawning includes shooters; chasing, tiers and tier unlocks now apply to close-combat enemies.
- `game-session`: a shooter shot is one of the things that end a run ("Touching an enemy ends the run").
- `graphics`: the shooter sprite, and shooter shots as glowing segments ("Character sprites", "Projectile sprites").

## Out of scope

- Shooters that keep their distance, strafe, lead their aim or fire spreads; they walk straight in and shoot straight.
- Player bullets shooting down enemy shots.
- New upgrades, pickups or score rules for shooters; a hit scores like any other hit.
- Changes to the boss and its shots, or to close-combat enemies' numbers per tier beyond giving some of the wave's slots to shooters.
- Sound.
