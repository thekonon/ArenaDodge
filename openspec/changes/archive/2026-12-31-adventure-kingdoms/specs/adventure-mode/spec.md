# Spec Delta

## MODIFIED Requirements

### Requirement: Completing the adventure
The adventure SHALL be complete when the centre of every living player's character is within 60 units of the exit's centre at the same time. An exit in an arena appears when its boss is defeated; until then it isn't shown and does nothing. While only some are there, everyone sees how many are, such as "At the exit: 1 / 3".

#### Scenario: Solo
- **WHEN** a solo player walks onto the exit
- **THEN** the adventure is complete

#### Scenario: Waiting for a teammate
- **WHEN** 2 of 3 players are at the exit
- **THEN** everyone sees "At the exit: 2 / 3" and the adventure goes on

#### Scenario: The missing player leaves
- **WHEN** 2 of 3 players are at the exit and the third leaves the group
- **THEN** the adventure is complete

#### Scenario: Dead teammate
- **WHEN** Ben is dead, and Ana, the only other player, walks onto the exit
- **THEN** the adventure is complete for both

#### Scenario: Before the main boss falls
- **WHEN** a player stands where the exit will be while the arena's boss is alive
- **THEN** they see no exit, and the adventure goes on

#### Scenario: The exit appears
- **WHEN** the boss is defeated
- **THEN** the exit is there for everyone at once, and works from then on

## ADDED Requirements

### Requirement: Signs on the floor
A sign SHALL show its text on the floor of its room, under everything that moves, exactly as written and with its line breaks, never as formatting or code. Characters, bullets and enemies pass over it. Where a sign names a control, it names the one of the player's device: keys and mouse, or thumbs and buttons on a touch screen. It stays readable on a phone-sized screen.

#### Scenario: Keyboard
- **WHEN** a player with a keyboard looks at the sign for moving
- **THEN** it says WASD or arrows

#### Scenario: Touch
- **WHEN** a player on a phone looks at the same sign
- **THEN** it says left thumb

#### Scenario: Walking over it
- **WHEN** an enemy walks over a sign
- **THEN** the enemy is drawn above the text, and isn't slowed down

### Requirement: Colours of a room
A room SHALL be drawn in the colours of its theme: red for `laser`, orange for `blast`, green for `grass`, and today's for a room without one. That changes only its floor, walls and edges. Everything that players have to see in a fight stands out clearly in every theme.

#### Scenario: Entering a kingdom
- **WHEN** a player goes through the portal to the Grasslands
- **THEN** floor and walls are greenish

#### Scenario: Marks on a floor of a similar colour
- **WHEN** a sentry marks its strip in a room with the theme `laser`
- **THEN** the strip can be seen clearly
