# Spec Delta

## MODIFIED Requirements

### Requirement: Colours of a room
A room SHALL be drawn in the colours of its theme: red for `laser`, orange for `blast`, green for `grass`, pale blue for `frost`, sand for `fort`, dark red with glowing cracks for `lava`, and slate for a room without one. The theme changes only how a room looks: its floor, walls, edges and scenery (see `adventure-scenery`). Everything that players have to see in a fight stands out clearly in every theme.

#### Scenario: Entering a kingdom
- **WHEN** a player goes through the portal to the Grasslands
- **THEN** floor and walls are greenish

#### Scenario: Marks on a floor of a similar colour
- **WHEN** a sentry marks its strip in a room with the theme `laser`
- **THEN** the strip can be seen clearly

#### Scenario: Frost
- **WHEN** a player goes through the portal to a room with the theme `frost`
- **THEN** floor and walls are pale blue, and the blue player, teleports and shields stand out clearly

#### Scenario: Fortress
- **WHEN** a player enters a room with the theme `fort`
- **THEN** floor and walls are sand-coloured, and coins, sentries' strips, plates and targets stand out clearly

#### Scenario: Lava
- **WHEN** a player enters a room with the theme `lava`
- **THEN** floor and walls are dark and reddish, and fireballs, marks, lava and enemies stand out clearly
