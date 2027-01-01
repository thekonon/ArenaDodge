## MODIFIED Requirements

### Requirement: The same walking speed for everyone
In an adventure every character SHALL walk at 240 units per second, whatever their Movement Speed level or rank. Only the movement speed buffs they find in it make them faster, and only the ground changes how they walk (see `adventure-ground`). A touch movement stick pushed only part of the way moves them slower, as in Survival.

#### Scenario: Upgraded player
- **WHEN** a rank-10 solo player with Movement Speed level 5 and no buffs holds D for 1 second
- **THEN** the character moves 240 units

### Requirement: Colours of a room
A room SHALL be drawn in the colours of its theme: red for `laser`, orange for `blast`, green for `grass`, pale blue for `frost`, and today's for a room without one. That changes only its floor, walls and edges. Everything that players have to see in a fight stands out clearly in every theme.

#### Scenario: Entering a kingdom
- **WHEN** a player goes through the portal to the Grasslands
- **THEN** floor and walls are greenish

#### Scenario: Marks on a floor of a similar colour
- **WHEN** a sentry marks its strip in a room with the theme `laser`
- **THEN** the strip can be seen clearly

#### Scenario: Frost
- **WHEN** a player goes through the portal to a room with the theme `frost`
- **THEN** floor and walls are pale blue, and the blue player, teleports and shields stand out clearly
