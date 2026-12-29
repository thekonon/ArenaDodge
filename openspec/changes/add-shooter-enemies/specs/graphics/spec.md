# Spec Delta

## MODIFIED Requirements

### Requirement: Character sprites
The player, every enemy tier, the shooter, the boss and each pickup SHALL be drawn as a pixel-art sprite centred on its position and as wide as its collision circle: the player 28 units (14 pixels), enemies 24, 28, 32 and 36 units for tiers 1 to 4, the shooter 28, the boss 80 and pickups 20. Enemy sprites keep the tier colours: red, yellow, green, white; the shooter is purple. The three pickups look different from each other. When an enemy drops a tier, its sprite changes at once.

#### Scenario: Green enemy
- **WHEN** a tier-3 enemy is in the arena
- **THEN** it is drawn as a green sprite 32 units wide

#### Scenario: Knocked down
- **WHEN** a tier-2 enemy drops to tier 1
- **THEN** it is drawn with the red 24-unit sprite from that frame on

#### Scenario: Boss
- **WHEN** a boss is alive
- **THEN** it is drawn as an 80-unit boss sprite, with its health bar above it

#### Scenario: Telling pickups apart
- **WHEN** a Shield, a Rapid Fire and a Speed Boost pickup are compared
- **THEN** each has its own sprite

### Requirement: Projectile sprites
Bullets SHALL be drawn as 8-unit (4-pixel) pixel-art sprites, piercing bullets as larger 12-unit pink sprites, and boss shots as 10-unit orange sprites, each centred on the projectile's position. Shooter shots are drawn as short glowing segments of light (see `shooter-enemies`).

#### Scenario: Piercing bullet stands out
- **WHEN** a normal and a piercing bullet are in flight
- **THEN** the piercing one is drawn larger and pink

#### Scenario: Boss shot
- **WHEN** the boss fires
- **THEN** each shot is drawn as a 10-unit orange sprite
