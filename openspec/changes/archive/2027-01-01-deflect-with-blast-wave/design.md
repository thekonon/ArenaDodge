# Design

## Context

- A boss's ring is `BlastWave { x, y, radius, reach? }` in `state.waves`, growing 160 units per second from where it began. `reach` marks a bomber's. `waveHits` asks for distance and a clear line to the start.
- A player's wave is `PlayerWave` in `state.playerWaves`, and grows from 14 to 250 units in 30 ticks. `updateWeapons` runs once per tick for each room with players, in the browser and on the server, after all shots and rings have moved.
- Players are hurt after that (`hurtPlayers`), and only by the server. So whatever is deflected in a tick hurts nobody in it.
- Both kinds of ring are drawn by `drawWaves`, in 720 directions, as far as `waveReach` says.

## Goals / Non-Goals

**Goals:** a gap that is exactly where the two waves met and where it is drawn; the same result in the browser and on the server; no change for anyone without the weapon.

**Non-Goals:** see "Out of scope" in the proposal.

## Decisions

**1. Gaps by direction.** A ring is divided into 180 directions of 2 degrees from its start. `BlastWave.gone` is a list of ranges of directions that were deflected, missing while there are none. Each tick, for each pair of a player's wave and a ring in the room, a direction is met when the point of the ring there is within the radius of the player's wave, has a clear line to where that wave began, and isn't behind a wall for the ring itself. `waveHits` and the harm to turrets ask for the direction of whoever is hit. A ring without any direction left is removed.
*Instead of:* one angle and width per wave. That is shorter, but ignores walls between the two.

**2. Meeting counts for the whole area of the player's wave,** not only its edge. The ring needs a moment to come close, and a player who pressed in time shouldn't lose a life because the two edges jumped past each other between two ticks.

**3. What flies back** is a new list `state.thrown`: `{ x, y, radius, parts, damage, owner }`. The directions of a ring that are met in one tick become one entry, so all of its parts share a radius. Each tick the radius shrinks by 400 units per second, and the middle moves towards the boss by at most the same. Once it has closed in on the boss, the boss takes the damage through `damageBoss`, and the entry goes. So it always hits, also when the boss has moved on, and doesn't jump along when the boss charges.
*Instead of:* flying back to where the ring began. The boss has often left that place, so most would miss.

**4. Damage** is worked out when the ring is deflected: 20 + 4 × `extraDamage`. It doesn't change if the owner dies or leaves. It counts as damage dealt, so it brings power-ups like any other.

**5. One hit per ring and player.** A ring notes in `BlastWave.by` who has already thrown back a part of it. Only the first entry of a ring and player carries damage, later ones carry none. Two players who deflect the same ring split its directions: a direction that is gone can't be met again.

**6. Shots** leave `shooterShots` or `bossShots` and become a bullet through `pushBullet`'s form, at the same place with the direction turned round. They are then ordinary bullets in everything.

**7. Groups.** All of this is decided from the state alone, without chance, so a browser running ahead shows it at once. The damage of what was thrown back is the server's: `updateWeapons` leaves it out without `starts`.

## Risks / Trade-offs

- **Too strong against the main boss** → at most one wave in 5 seconds, so 60 to 120 health per 5 seconds with a bonus of 10. The boss bot measures the fight with and without deflecting. Measured with 10 tries each: the median went from 350 to 224 s on Medium and from 590 to 358 s on Hard. Most of that comes from not having to hide: without any damage it is still 250 and 430 s. The user decided to keep it.
- **Standing next to the boss deflects whole rings** → wanted as a reward for the risk: the boss hurts by touch, and its lasers can't be deflected.
- **Too much work in a tick** → 180 directions for each pair of waves, only in the half second of a player's wave. Measured with four waves at once and 200 enemies.
- **Larger updates for groups** → one entry per tick of a meeting, for about a second. Measured; places and radii have two decimals.
- **Hard to see among 40 enemies** → blue against orange, looked at in the browser on desktop and phone.
