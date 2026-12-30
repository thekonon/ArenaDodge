# graphics Specification

## Purpose

Defines how the game is drawn: a chunky low-resolution pixel look for the game world, scaled up to fit the window, pixel-art sprites for the characters, projectiles and arena floor taken from an editable sprite sheet, and the screens and effects drawn on top of them.

## Requirements

### Requirement: Low-resolution pixel look
The game world SHALL be drawn at 480×320 pixels, one pixel for every 2×2 arena units, and shown scaled up without smoothing, so each pixel is a sharp square block. The zoom SHALL be the largest whole number at which the game fits the window, or the exact fit when the window is smaller than 480×320 or the game is in touch mode (see `touch-controls`), so a phone is filled. The game is centred in the window and rescales when the window is resized.

#### Scenario: Full HD window
- **WHEN** the game runs in a 1920×1080 window
- **THEN** it is shown at zoom 3, 1440×960, centred

#### Scenario: Small window
- **WHEN** the window is 400×300
- **THEN** the game is shown 400 wide and about 267 tall, the largest size that fits

#### Scenario: Resizing
- **WHEN** a 1920×1080 window is resized to 1280×720
- **THEN** the game is shown at zoom 2, 960×640

#### Scenario: Sharp pixels
- **WHEN** the game is shown at zoom 3
- **THEN** every game pixel is a solid 3×3 block with no blurred edges

#### Scenario: Phone in landscape
- **WHEN** the game runs in touch mode on an 844×390 screen with no notch
- **THEN** it is shown 585 wide and 390 tall, centred

### Requirement: Mouse stays mapped to the arena
A cursor position over the shown game SHALL map to the arena point under it, whatever the zoom and wherever the camera is: during a run the point on the map under the cursor, so aiming works as before; on screens such as the cannon layout popup the screen point, so dragging cannons works exactly as before.

#### Scenario: Aim at zoom 3
- **WHEN** the game is shown at zoom 3 and the cursor is at the shown game's centre
- **THEN** the aim target is the map point at the centre of the player's view: its top-left corner plus (480, 320)

#### Scenario: Dragging a cannon at zoom 2
- **WHEN** the popup is open at zoom 2 and the player presses on cannon 1's dot and drags it
- **THEN** cannon 1 follows the cursor around the ring as before

### Requirement: Character sprites
The player, every enemy tier, the shooter, the boss and each pickup SHALL be drawn as a pixel-art sprite centred on its position and as wide as its collision circle: the player 28 units (14 pixels), enemies 24, 28, 32 and 36 units for tiers 1 to 4, the shooter 28, the boss 80 and pickups 20. Enemy sprites keep the tier colours: red, yellow, green, white; the shooter is purple. The five pickups look different from each other. When an enemy drops a tier, its sprite changes at once.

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
- **WHEN** a Shield, a Rapid Fire, a Speed Boost, a Grenade and a Laser pickup are compared
- **THEN** each has its own sprite

### Requirement: Projectile sprites
Bullets SHALL be drawn as 8-unit (4-pixel) pixel-art sprites, piercing bullets as larger 12-unit pink sprites, and boss shots as 10-unit orange sprites, each centred on the projectile's position. Shooter shots are drawn as short glowing segments of light (see `shooter-enemies`).

#### Scenario: Piercing bullet stands out
- **WHEN** a normal and a piercing bullet are in flight
- **THEN** the piercing one is drawn larger and pink

#### Scenario: Boss shot
- **WHEN** the boss fires
- **THEN** each shot is drawn as a 10-unit orange sprite

### Requirement: Arena floor
The arena SHALL be covered by a pixel-art floor tile from the sprite sheet, repeated across the whole map, with a pixel-art border along the map's edges. It moves with the camera, is drawn under everything else and shows on every screen.

#### Scenario: Floor on every screen
- **WHEN** the start screen, a run, the shop or the cannon layout popup is shown
- **THEN** the tiled floor and border are visible behind it

### Requirement: Editable sprite sheet
Every sprite SHALL come from one PNG sprite sheet with an atlas file that names each frame. Editing the PNG and reloading the page SHALL change the art with no code change, as long as frame positions and sizes stay the same. The sprite generator SHALL not overwrite an existing sheet unless run with `--force`.

#### Scenario: Recolouring a sprite
- **WHEN** the player sprite's pixels are recoloured in the PNG and the page is reloaded
- **THEN** the game shows the recoloured player

#### Scenario: Generator protects edits
- **WHEN** `npm run sprites` runs while the sprite sheet already exists
- **THEN** it leaves the sheet unchanged and says how to replace it

### Requirement: Screens and effects keep their content
The start screen, the HUD, the shop and the cannon layout popup SHALL look exactly as before, with the same information, places, font and sizes. They are drawn over the pixelated world at the window's full resolution, so text stays sharp. The shield ring, Speed Boost aura, post-shield flicker, aim and cannon lines and health bars keep working as before.

#### Scenario: Text stays sharp
- **WHEN** the game is shown at zoom 3
- **THEN** HUD and shop text has smooth, full-resolution edges, not 3×3 pixel blocks

#### Scenario: Popup covers the shop
- **WHEN** the cannon layout popup is open over the shop
- **THEN** the popup panel hides the shop text behind it, as before

#### Scenario: Shield ring
- **WHEN** the player is shielded
- **THEN** a ring is drawn around the player sprite in the shield colour

### Requirement: Graphics that cannot start
If the browser cannot start the PixiJS renderer, or the sprite sheet fails to load, the page SHALL show a short message saying the graphics could not start, instead of a blank or broken screen.

#### Scenario: Sprite sheet missing
- **WHEN** the sprite sheet fails to load
- **THEN** the page shows a message that the graphics could not start
