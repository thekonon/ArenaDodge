## MODIFIED Requirements

### Requirement: Mouse stays mapped to the arena
A cursor position over the shown game SHALL map to the arena point under it, whatever the zoom and wherever the camera is: during a run the point on the map under the cursor, so aiming works as before; on screens such as the cannon layout popup the screen point, so dragging cannons works exactly as before.

#### Scenario: Aim at zoom 3
- **WHEN** the game is shown at zoom 3 and the cursor is at the shown game's centre
- **THEN** the aim target is the map point at the centre of the player's view: its top-left corner plus (480, 320)

#### Scenario: Dragging a cannon at zoom 2
- **WHEN** the popup is open at zoom 2 and the player presses on cannon 1's dot and drags it
- **THEN** cannon 1 follows the cursor around the ring as before

### Requirement: Arena floor
The arena SHALL be covered by a pixel-art floor tile from the sprite sheet, repeated across the whole map, with a pixel-art border along the map's edges. It moves with the camera, is drawn under everything else and shows on every screen.

#### Scenario: Floor on every screen
- **WHEN** the start screen, a run, the shop or the cannon layout popup is shown
- **THEN** the tiled floor and border are visible behind it
