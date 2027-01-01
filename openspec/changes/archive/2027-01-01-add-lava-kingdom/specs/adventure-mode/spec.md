# Spec Delta

## ADDED Requirements

### Requirement: Portals
A portal SHALL be a teleport that stays closed until somebody has been in the room it leads to since the adventure began. Then it is open for everyone in the adventure, also after dying and continuing. It looks different from other teleports, open and closed. A player next to a closed one reads that they have to get there on foot first. In an arena it is also closed during the fight, like every teleport.

#### Scenario: Not yet
- **WHEN** a player steps on the portal to the Throne Room at the beginning
- **THEN** they stay where they are, and read why

#### Scenario: Once reached
- **WHEN** Ana enters the Throne Room for the first time while Ben is in the starting area
- **THEN** the portal there opens for both

#### Scenario: After continuing
- **WHEN** everyone dies at the main boss and the group continues
- **THEN** the portal to the Throne Room is open

#### Scenario: Starting over
- **WHEN** the adventure starts over
- **THEN** all portals are closed again

## MODIFIED Requirements

### Requirement: Colours of a room
A room SHALL be drawn in the colours of its theme: red for `laser`, orange for `blast`, green for `grass`, pale blue for `frost`, sand for `fort`, dark red with glowing cracks for `lava`, and today's for a room without one. That changes only its floor, walls and edges. Everything that players have to see in a fight stands out clearly in every theme.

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
